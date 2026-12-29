import * as THREE from 'three';
import { TRAITS } from '../content/matchups.ts';
import { DRIVE } from '../content/weapons.ts';
import { h } from '../engine/ui/dom.ts';
import type { Foe } from '../game/foes.ts';
import type { Game, Tag } from '../game/game.ts';
import { onFoot } from '../game/hull.ts';
import type { Ghost } from '../game/ghost.ts';
import { keyName, tipsOf } from '../content/controls.ts';

/** Size of a pixel on the glass pane. The picture behind it may be coarser, but this has to stay readable. */
const PIXEL = 2;
const p = new THREE.Vector3(), q = new THREE.Vector3(), WHITE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3();
const TAG: Record<Tag['kind'], string> = { hit: '#fff', weak: '#ffc94a', heal: '#5dffae', strong: '#ff9d5c', poor: '#8b9a96' };
const rgb = (v: THREE.Vector3) => `rgb(${v.toArray().map((c) => Math.round(c * 255)).join(' ')})`;

/** Bars and numbers are HTML. What belongs to a place in the world is drawn on a glass pane at the size of the game's own pixels. */
export class Hud {
  readonly glass = h('canvas', { class: 'glass' });
  private hp = h('b'); private max = h('span'); private hpBar = h('div', { class: 'gauge' }, h('u'), h('i'));
  private energy = h('div', { class: 'gauge thin', style: '--c:#e8f0ee' }, h('i'));
  private sync = h('div', { class: 'gauge thin', style: '--c:#ffc94a' }, h('i')); private syncText = h('span');
  private vitals = h('div', { class: 'corner vitals' }, h('div', { class: 'hp' }, this.hp, this.max), this.hpBar, h('small', {}, h('span', {}, 'ENERGY')), this.energy, h('small', {}, h('span', {}, 'SYNC'), this.syncText), this.sync);
  private wave = h('b'); private front = h('p', { class: 'front' }); private left = h('p'); private storm = h('p', { class: 'storm' }); private next = h('p', { class: 'next' }); private crew = h('ul', { class: 'crew' });
  private news = h('ul', { class: 'news', 'aria-live': 'polite' });
  private board = h('div', { class: 'board panel', hidden: true });
  private score = h('b'); private combo = h('em');
  private boss = h('div', { class: 'corner boss', hidden: true });
  /** Name of the last blow, and how far into a run it was. */
  private flair = h('div', { class: 'flair' }, h('b'), h('i'));
  private struck = '';
  private guns: { el: HTMLElement; name: HTMLElement; info: HTMLElement; bar: HTMLElement }[] = ['L CLICK', 'R CLICK', 'E', 'V'].map((key) => {
    const name = h('span'), info = h('em'), bar = h('div', { class: 'gauge' }, h('i'));
    return { el: h('div', { class: 'arm' }, h('kbd', {}, key), name, info, bar), name, info, bar };
  });
  /** How high up, how full the jump drive is, and what the one key for long distances does right now. */
  private helm = { high: h('b'), bar: h('div', { class: 'gauge thin' }, h('i')), note: h('span'), key: h('kbd'), what: h('span') };
  private call = h('p', {}, this.helm.key, this.helm.what);
  private flying = h('div', { class: 'corner helm', hidden: true }, this.helm.high, this.helm.bar, this.helm.note, this.call);
  private banner = h('div', { class: 'banner' });
  private tips = h('div', { class: 'tips' });
  readonly el = h('div', { class: 'hud' }, this.vitals, h('div', { class: 'corner status' }, this.wave, this.front, this.left, this.next, this.storm, this.crew), h('div', { class: 'corner points' }, this.score, this.combo), this.boss, h('div', { class: 'corner arms' }, this.guns.map((g) => g.el)), this.flair, this.flying, this.banner, this.news, this.board, this.tips);
  private ctx = this.glass.getContext('2d')!;
  private accent = '#2ff5a6';
  private ghost = 1;
  private ready = [true, true];
  private shown = 0;
  private listed = 0;

  constructor(private game: Game) {}

  /** Call when a sortie starts. */
  begin(accent: string) {
    this.accent = accent; this.ghost = 1; this.shown = 0;
    this.tips.className = 'tips';
    this.label();
  }

  /** Names the keys, or the buttons of the controller if there is one in use. */
  label() {
    const { input, pilot: { craft } } = this.game, brand = input.pad ? input.brand : null;
    [['L CLICK'], ['R CLICK'], onFoot(craft) ? ['E', 'F'] : ['E'], ['V']].forEach((keys, i) => { this.guns[i]!.el.firstChild!.textContent = keys.map((k) => keyName(k, brand)).join('  '); });
    this.tips.replaceChildren(...tipsOf(craft, brand).map(([k, v]) => h('span', {}, h('kbd', {}, k), v)));
  }

  say(title: string, sub: string, kind = '') {
    this.banner.className = `banner ${kind}`;
    this.banner.replaceChildren(h('b', {}, title), h('span', {}, sub));
    void this.banner.offsetWidth; // starts the animation again
    this.banner.classList.add('show');
  }

  /** A line in the list of what happened. */
  tell(text: string, kind = '') {
    const li = h('li', { class: kind }, text);
    this.news.append(li);
    while (this.news.children.length > 5) this.news.firstChild!.remove();
    setTimeout(() => li.remove(), 7000);
  }

  /** Everybody by score, best first. */
  table() {
    const { game } = this, rows = [...game.scores.values()].sort((a, b) => b.score - a.score || a.id - b.id);
    return h('table', { class: 'scores' }, h('thead', {}, h('tr', {}, ['PILOT', 'MACHINE', 'SCORE', 'KILLS', 'KAIJU', 'LOST'].map((t) => h('th', {}, t)))),
      h('tbody', {}, rows.map((r) => { const m = game.members.get(r.id); return h('tr', { class: r.id === game.me ? 'me' : '' }, h('td', {}, m?.name ?? '...'), h('td', {}, m?.machine ? m.machine.bp.name || 'UNNAMED' : 'in the hangar'), [r.score, r.kills, r.kaiju, r.downs].map((n) => h('td', {}, n.toLocaleString('en')))); })));
  }

  update(dt: number) {
    const { game } = this, { pilot, arsenal, foes } = game, life = pilot.hp / pilot.tuning.hp;
    const put = (el: HTMLElement, t: string) => { if (el.textContent !== t) el.textContent = t; }, fill = (el: HTMLElement, v: number) => el.style.setProperty('--v', Math.max(0, Math.min(1, v)).toFixed(3));
    // The pale end of the bar is what a blade can still win back.
    const back = onFoot(pilot.craft) ? life + game.grudge / pilot.tuning.hp : life;
    this.ghost = back > this.ghost ? back : Math.max(back, this.ghost - dt * 0.35);
    put(this.hp, String(Math.max(0, Math.ceil(pilot.hp)))); put(this.max, `/ ${pilot.tuning.hp}`);
    fill(this.hpBar, life); this.hpBar.style.setProperty('--w', this.ghost.toFixed(3));
    this.hpBar.style.setProperty('--c', life < 0.3 ? 'var(--warn)' : 'var(--accent)');
    this.vitals.classList.toggle('low', life < 0.3 && pilot.alive);
    fill(this.energy, pilot.energy / 100);
    const over = pilot.overdrive > 0, full = game.sync >= 100;
    fill(this.sync, over ? pilot.overdrive / DRIVE.time : game.sync / 100); this.sync.classList.toggle('full', over || full);
    put(this.syncText, over ? 'OVERDRIVE' : full ? (game.input.pad ? 'PRESS D-PAD UP' : game.input.touch ? 'READY' : 'PRESS Q') : `${Math.floor(game.sync)}%`);
    // Right after a kaiju wave the count is still 0, but the next one is a whole round away.
    const { wave } = game, [k] = foes.next, far = wave.next === 0 && wave.rest ? 5 : wave.next, pack = wave.kaiju > 1 ? `${wave.kaiju} KAIJU` : '';
    put(this.wave, wave.level ? `WAVE ${wave.level}` : 'STAND BY'); put(this.left, wave.left ? `敵影 ${wave.left} HOSTILES` : '敵影なし CLEAR');
    put(this.next, foes.boss?.kaiju ? (pack ? `${foes.bosses.filter((f) => f.kaiju && f.alive).length} OF ${pack}` : foes.boss.kaiju.title) : far > 1 ? `${pack || 'KAIJU'} IN ${far} WAVES` : k ? `NEXT: ${pack || k.name}` : ''); this.next.classList.toggle('soon', far <= 1);
    this.travel(put, fill);
    const show = game.input.held('Tab');
    if (show && (this.board.hidden || (this.listed += dt) > 0.5)) { this.board.replaceChildren(this.table()); this.listed = 0; }
    this.board.hidden = !show;
    this.roll();
    put(this.score, game.score.toLocaleString('en')); put(this.combo, game.combo > 1 ? `x${game.combo} CHAIN` : '');

    // One long bar for one of them, small ones side by side for a pack.
    const { bosses } = foes;
    this.boss.hidden = !bosses.length;
    this.boss.classList.toggle('many', bosses.length > 1);
    while (this.boss.children.length > bosses.length) this.boss.lastChild!.remove();
    bosses.sort((a, b) => a.id - b.id).forEach((f, i) => {
      const el = (this.boss.children[i] ?? this.boss.appendChild(h('div', {}, h('b'), h('div', { class: 'gauge' }, h('i')), h('div', { class: 'gauge strain' }, h('i'))))) as HTMLElement;
      put(el.firstChild as HTMLElement, bosses.length > 1 ? f.kind.name : `${f.kind.name} ${f.kaiju ? f.kaiju.temper.name : f.kind.jp} / ${TRAITS[f.kind.trait].name}`); fill(el.children[1] as HTMLElement, f.hp); fill(el.lastChild as HTMLElement, f.strain);
      el.classList.toggle('kaiju', !!f.kaiju); el.classList.toggle('open', f.state === 'reel'); el.classList.toggle('shut', f.soft < 1);
      el.classList.toggle('on', f === game.lock);
    });

    const { shield } = game, { names, ready: [some, most] } = arsenal, ship = !onFoot(pilot.craft), rows: [string, string, number][] = [
      [names.main, `${some}/${most}`, most ? some / most : 0],
      [names.salvo, arsenal.salvo >= 1 ? 'READY' : `${((1 - arsenal.salvo) * arsenal.pause.salvo).toFixed(1)}`, arsenal.salvo],
      [names.special, arsenal.special >= 1 ? 'READY' : `${((1 - arsenal.special) * arsenal.pause.special).toFixed(1)}`, arsenal.special],
      [shield.spec.name, shield.broken ? 'BROKEN' : shield.up ? 'UP' : shield.charge >= 1 ? 'READY' : `${Math.floor(shield.charge * 100)}%`, shield.charge],
    ];
    rows.forEach(([name, info, v], i) => {
      const g = this.guns[i]!;
      put(g.name, name); put(g.info, info); fill(g.bar, v);
      g.el.hidden = i === 1 ? !arsenal.hasSalvo : i === 0 && !most;
      g.el.classList.toggle('wait', i === 3 ? shield.broken : v < 1 && i > 0);
      g.el.classList.toggle('low', (i === 0 && pilot.craft === 'swarm' && v < 0.4) || (i === 3 && (shield.broken || v < 0.25)));
    });
    const { flair } = arsenal, blow = flair ? `${flair.name}/${flair.step}/${arsenal.used.special}` : '';
    if (flair && blow !== this.struck) {
      put(this.flair.firstChild as HTMLElement, flair.name); put(this.flair.lastChild as HTMLElement, flair.heavy ? '' : '/'.repeat(flair.step));
      this.flair.className = `flair ${flair.heavy ? 'heavy' : ''}`;
      void this.flair.offsetWidth; // starts the animation again
    }
    this.struck = blow;
    this.flair.classList.toggle('show', !!flair && flair.age < 0.9);
    const now = [arsenal.salvo >= 1, arsenal.special >= 1];
    if ((now[0] && !this.ready[0] && arsenal.hasSalvo) || (ship && now[1] && !this.ready[1])) game.sound.play('ready');
    this.ready = now;
    if ((this.shown += dt) > 16) this.tips.classList.add('gone');
    this.paint();
  }

  /** Everything about where on the planet this is, and the ways to somewhere else. */
  private travel(put: (el: HTMLElement, t: string) => void, fill: (el: HTMLElement, v: number) => void) {
    const { game, helm } = this, { flight, climate, view: { orb }, input } = game, { mode, push, spool } = flight, key = (k: string) => keyName(k, input.pad ? input.brand : null), far = `${Math.round(game.distance).toLocaleString('en')} M`;
    put(this.front, `${orb.planet.name} / ${game.site.name}`);
    const { now, sting, sheltered, spec } = climate, burning = sting > 0;
    put(this.storm, climate.bath ? `${orb.planet.liquid === 'lava' ? 'LAVA' : 'ACID'} // GET OUT OF THERE` : now.stage === 'warn' ? `${spec.name} IN ${Math.max(0, Math.ceil(now.left))}` : now.stage === 'storm' && climate.k > 0.15 ? `${spec.name}${burning ? ' // HULL DAMAGE' : spec.burn && sheltered ? ' // SHELTERED' : ''}` : '');
    this.storm.classList.toggle('bad', burning);
    const way = game.stray && !game.climbing, free = mode === 'free' && (game.pilot.pos.y > 90 || spool > 0), show = game.pilot.alive && (push > 0.06 || free || way || mode === 'hop');
    this.flying.hidden = !show; this.tips.classList.toggle('off', show);
    if (!show) return;
    const ready = flight.ready, up = key('SPACE');
    put(helm.high, `${Math.max(0, Math.round(flight.high)).toLocaleString('en')} M`); helm.high.hidden = mode === 'off';
    helm.bar.hidden = helm.note.hidden = mode === 'hop' || (mode === 'off' && push <= 0.06);
    fill(helm.bar, mode === 'free' ? spool : push); helm.bar.classList.toggle('full', ready);
    put(helm.note, mode !== 'free' ? `HOLD ${up} TO LEAVE THE GROUND BEHIND` : ready ? 'JUMP DRIVE READY' : `JUMP DRIVE ${Math.floor(spool * 100)}% // ${game.pilot.pos.y < 170 ? `HOLD ${up} TO CLIMB` : 'KEEP CLIMBING'}`);
    this.call.hidden = !ready && !way && mode !== 'hop';
    helm.key.hidden = mode === 'hop'; put(helm.key, key('G')); put(helm.what, ready ? 'FTL JUMP' : mode === 'hop' ? `TO THE FRONT // ${far}` : `BACK TO THE FRONT // ${far}`);
    this.flying.classList.toggle('ready', ready);
  }

  /** The others and how they are doing. */
  private roll() {
    const all = [...this.game.ghosts.values()].sort((a, b) => a.id - b.id).slice(0, 8);
    while (this.crew.children.length > all.length) this.crew.lastChild!.remove();
    all.forEach((g, i) => {
      const li = (this.crew.children[i] ?? this.crew.appendChild(h('li', {}, h('span'), h('i')))) as HTMLElement, name = li.firstChild as HTMLElement;
      if (name.textContent !== g.member.name) name.textContent = g.member.name;
      li.style.setProperty('--v', g.here ? (g.pilot.hp / g.pilot.tuning.hp).toFixed(2) : '0');
      li.classList.toggle('out', !g.here);
    });
  }

  private paint() {
    const { game, glass, ctx, accent } = this, { view, pilot, foes, lock } = game, k = PIXEL, w = Math.ceil(view.css.x / k), hh = Math.ceil(view.css.y / k);
    if (glass.width !== w || glass.height !== hh) { glass.width = w; glass.height = hh; }
    ctx.clearRect(0, 0, w, hh);
    this.names();
    if (!pilot.alive) return;
    const at = (v: THREE.Vector3) => { view.project(v, p); return p.z < 1 ? { x: Math.round(p.x / k), y: Math.round(p.y / k) } : null; };
    const box = (x: number, y: number, bw: number, bh: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), bw, bh); };
    const cx = w >> 1, cy = hh >> 1;

    // A bracket around the target, and how much it has left.
    if (lock) {
      const c = at(lock.center);
      if (c) {
        const far = lock.center.distanceTo(view.camera.position), r = Math.min(hh * 0.32, Math.max(8, (Math.min(lock.reach, lock.kind.radius * 1.9) / far / Math.tan((view.camera.fov * Math.PI) / 360)) * (hh / 2))), l = Math.max(3, Math.round(r * 0.3));
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = c.x + sx * r, y = c.y + sy * r; box(sx < 0 ? x : x - l + 1, y, l, 1, accent); box(x, sy < 0 ? y : y - l + 1, 1, l, accent); }
        if (!lock.kind.boss) { const bw = Math.max(16, Math.round(r * 1.6)); box(c.x - bw / 2 - 1, c.y - r - 6, bw + 2, 4, 'rgb(0 0 0 / .7)'); box(c.x - bw / 2, c.y - r - 5, Math.max(1, Math.round(bw * lock.hp)), 2, '#ff6a3d'); }
        this.text(`${Math.round(lock.center.distanceTo(pilot.pos))}M`, c.x + r + 3, c.y - r + 6, accent);
        // Its class, and what that means for this machine.
        const trait = TRAITS[lock.kind.trait], { power, verdict } = lock;
        this.text(trait.name, c.x + r + 3, c.y - r + 15, trait.color);
        if (verdict !== 'even') this.text(verdict === 'strong' ? `BONUS x${power.toFixed(1)}` : power < 0.8 ? `RESISTS x${power.toFixed(1)}` : 'HARD TO HIT', c.x + r + 3, c.y - r + 24, TAG[verdict]);
      }
    }

    // Crosshair. It turns into a cross for a moment when something is hit.
    const on = lock ? accent : '#dfe7e4', gap = 4 + Math.round(game.marker * 2);
    for (const [dx, dy, bw, bh] of [[gap, 0, 4, 1], [-gap - 3, 0, 4, 1], [0, gap, 1, 4], [0, -gap - 3, 1, 4]] as const) { box(cx + dx, cy + dy + 1, bw, bh, 'rgb(0 0 0 / .6)'); box(cx + dx, cy + dy, bw, bh, on); }
    box(cx, cy, 1, 1, on);
    if (game.marker > 0.1) for (let i = 3; i < 7; i++) for (const sx of [-1, 1]) for (const sy of [-1, 1]) box(cx + sx * i, cy + sy * i, 1, 1, game.markerWeak ? '#ffc94a' : '#fff');

    // What the shield still has, around the crosshair while it is up or was hit.
    const { shield } = game;
    if (shield.up || shield.broken) {
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgb(0 0 0 / .5)'; ctx.beginPath(); ctx.arc(cx + 0.5, cy + 0.5, 17, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
      ctx.strokeStyle = shield.broken || shield.charge < 0.25 ? '#ff6a3d' : accent; ctx.beginPath(); ctx.arc(cx + 0.5, cy + 0.5, 17, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * shield.charge)); ctx.stroke();
    }

    for (const t of game.tags) {
      const c = at(q.copy(t.p).setY(t.p.y + t.age * 4));
      if (!c) continue;
      ctx.globalAlpha = Math.min(1, (0.9 - t.age) * 4);
      this.text(t.text, c.x + t.drift * 16, c.y - 4, TAG[t.kind], t.kind === 'heal' || Number(t.text) > pilot.tuning.damage * 0.45 ? 16 : 8, 'center');
      ctx.globalAlpha = 1;
    }

    this.places();

    // Where the last hits came from.
    for (const o of game.hurts) {
      const a = this.bearing(o.from), r = Math.min(cx, cy) * 0.42;
      ctx.strokeStyle = `rgb(255 80 50 / ${(1 - o.age).toFixed(2)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, r, a - Math.PI / 2 - 0.28, a - Math.PI / 2 + 0.28); ctx.stroke();
    }
    this.pointers(cx, cy, foes.live);
    if (game.input.touch) this.radar(w - 34, 54, 24, foes.live); else this.radar(w - 46, 74, 32, foes.live);
    const low = pilot.hp / pilot.tuning.hp;
    if (low < 0.3) { const a = (0.3 - low) * (0.8 + 0.4 * Math.sin(view.time * 7)), g = ctx.createRadialGradient(cx, cy, hh * 0.35, cx, cy, hh * 0.95); g.addColorStop(0, 'rgb(255 40 20 / 0)'); g.addColorStop(1, `rgb(255 40 20 / ${a.toFixed(3)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, hh); }
  }

  /** Names of the places down there, once somebody is high enough to see more than one. The front always has one. */
  private places() {
    const { game, ctx } = this, { view, view: { orb }, flight } = game, high = game.pilot.pos.y;
    if (flight.mode === 'warp') return;
    orb.globe.sites.forEach((s, i) => {
      const front = i === game.base;
      if (!(front ? game.distance > 240 || high > 150 : high > 190)) return;
      const c = orb.globe.charts[i]!, spot = c.toPlanet(q.set(0, Math.max(0, orb.globe.heightAt(i, 0, 0)) + 26, 0), q);
      if (!orb.sees(spot)) return;
      view.spot(spot, p);
      if (p.z >= 1) return;
      const x = Math.round(p.x / PIXEL), y = Math.round(p.y / PIXEL), color = front ? '#ff6a3d' : '#dfe7e4';
      ctx.globalAlpha = front ? 1 : 0.7;
      ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = color; ctx.fillRect(x - 1, y - 1, 3, 3);
      this.text(s.name, x, y - 9, color, 8, 'center');
      if (front && (view.time % 1 < 0.7 || !game.foes.boss)) this.text('KAIJU', x, y - 18, color, 8, 'center');
      ctx.globalAlpha = 1;
    });
  }

  /** Names over the machines of the others, smaller the further away they are. */
  private names() {
    const { game, ctx } = this, k = PIXEL;
    for (const g of game.ghosts.values()) {
      if (!g.here) continue;
      game.view.project(g.top(q), p);
      if (p.z >= 1) continue;
      const x = Math.round(p.x / k), y = Math.round(p.y / k), d = q.distanceTo(game.view.camera.position), c = rgb(this.bright(g));
      ctx.globalAlpha = d > 160 ? 0.6 : 1;
      this.text(g.member.name, x, y - 6, c, d < 45 ? 16 : 8, 'center');
      ctx.fillStyle = 'rgb(0 0 0 / .7)'; ctx.fillRect(x - 13, y, 26, 3);
      ctx.fillStyle = c; ctx.fillRect(x - 12, y + 1, Math.max(1, Math.round((24 * g.pilot.hp) / g.pilot.tuning.hp)), 1);
      ctx.globalAlpha = 1;
    }
  }
  /** The glow of their machine, light enough to read. */
  private bright(g: Ghost) { const c = g.pilot.coat.color('glow').clone(), light = c.x * 0.3 + c.y * 0.59 + c.z * 0.11; return light < 0.62 ? c.lerp(WHITE, (0.62 - light) / (1 - light)) : c; }

  /** Angle to a point as seen from the camera: 0 is ahead, clockwise. */
  private bearing(to: THREE.Vector3) { const { pilot, rig } = this.game; return rig.yaw - Math.atan2(to.x - pilot.pos.x, to.z - pilot.pos.z); }

  /** Arrows at the edge for what is out of sight. */
  private pointers(cx: number, cy: number, live: Foe[]) {
    const { ctx, game: { view } } = this, r = Math.min(cx, cy) - 14;
    if (this.game.pilot.pos.y > 190) return; // they are all down there
    for (const f of live) {
      if (!f.solid) continue;
      view.project(f.center, p);
      if (p.z < 1 && p.x > 0 && p.x < view.css.x && p.y > 0 && p.y < view.css.y) continue;
      const a = this.bearing(f.center), x = Math.round(cx + Math.sin(a) * r), y = Math.round(cy - Math.cos(a) * r);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      const s = f.kind.boss ? 7 : 4;
      ctx.fillStyle = f.state === 'wind' || f.state === 'act' ? '#ff6a3d' : rgb(f.glow);
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, s * 0.7); ctx.lineTo(-s * 0.8, s * 0.7); ctx.fill(); ctx.restore();
    }
  }

  private radar(x: number, y: number, r: number, live: Foe[]) {
    const { ctx, accent, game } = this, { pilot } = game, range = onFoot(pilot.craft) ? 110 : 170;
    ctx.fillStyle = 'rgb(3 6 8 / .62)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = accent; ctx.globalAlpha = 0.45; ctx.lineWidth = 1;
    for (const k of [1, 0.55]) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, 7); ctx.stroke(); }
    // The kaiju do not leave their field. Everything past the end of it is red.
    const off = Math.hypot(pilot.pos.x, pilot.pos.z), size = game.world.layout.radius, turn = this.bearing(ZERO), ex = x + (Math.sin(turn) * off / range) * r, ey = y - (Math.cos(turn) * off / range) * r;
    if (game.near && off + range > size && off - range < size) {
      ctx.save(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
      ctx.beginPath(); ctx.rect(x - r, y - r, r * 2, r * 2); ctx.arc(ex, ey, (size / range) * r, 0, Math.PI * 2); ctx.fillStyle = 'rgb(255 70 30 / .34)'; ctx.fill('evenodd');
      ctx.beginPath(); ctx.arc(ex, ey, (size / range) * r, 0, Math.PI * 2); ctx.strokeStyle = '#ff6a3d'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
    const half = Math.atan(Math.tan((game.view.camera.fov * Math.PI) / 360) * game.view.camera.aspect);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(half * s) * r, y - Math.cos(half * s) * r); } ctx.stroke();
    ctx.globalAlpha = 1;
    for (const f of live) {
      if (!f.alive) continue;
      const a = this.bearing(f.pos), d = Math.min(1, Math.hypot(f.pos.x - pilot.pos.x, f.pos.z - pilot.pos.z) / range) * (r - 2), s = f.kind.boss ? 5 : f.kind.mass > 10 ? 3 : 2;
      ctx.fillStyle = f.kind.boss ? '#ff6a3d' : rgb(f.glow);
      ctx.fillRect(Math.round(x + Math.sin(a) * d - s / 2), Math.round(y - Math.cos(a) * d - s / 2), s, s);
    }
    for (const g of game.ghosts.values()) {
      if (!g.here) continue;
      const a = this.bearing(g.pilot.pos), d = Math.min(1, Math.hypot(g.pilot.pos.x - pilot.pos.x, g.pilot.pos.z - pilot.pos.z) / range) * (r - 2), gx = Math.round(x + Math.sin(a) * d), gy = Math.round(y - Math.cos(a) * d);
      ctx.fillStyle = '#fff'; ctx.fillRect(gx - 1, gy, 3, 1); ctx.fillRect(gx, gy - 1, 1, 3);
    }
    const t = game.rig.yaw - pilot.actor.yaw;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(3, 3); ctx.lineTo(-3, 3); ctx.fill(); ctx.restore();
  }

  private text(t: string, x: number, y: number, color: string, size = 8, align: CanvasTextAlign = 'left') {
    const { ctx } = this;
    ctx.font = `${size}px Silkscreen, monospace`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = '#000'; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) ctx.fillText(t, x + dx, y + dy);
    ctx.fillStyle = color; ctx.fillText(t, x, y);
  }

  clear() { this.ctx.clearRect(0, 0, this.glass.width, this.glass.height); }
}

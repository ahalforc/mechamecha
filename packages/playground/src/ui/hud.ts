import * as THREE from 'three';
import { h } from '../engine/ui/dom.ts';
import type { Foe } from '../game/foes.ts';
import type { Game } from '../game/game.ts';
import { KEYS } from './hangar.ts';

const p = new THREE.Vector3(), q = new THREE.Vector3();
const rgb = (v: THREE.Vector3) => `rgb(${v.toArray().map((c) => Math.round(c * 255)).join(' ')})`;

/** Bars and numbers are HTML. What belongs to a place in the world is drawn on a glass pane at the size of the game's own pixels. */
export class Hud {
  readonly glass = h('canvas', { class: 'glass' });
  private hp = h('b'); private max = h('span'); private hpBar = h('div', { class: 'gauge' }, h('u'), h('i'));
  private energy = h('div', { class: 'gauge thin', style: '--c:#e8f0ee' }, h('i'));
  private sync = h('div', { class: 'gauge thin', style: '--c:#ffc94a' }, h('i')); private syncText = h('span');
  private vitals = h('div', { class: 'corner vitals' }, h('div', { class: 'hp' }, this.hp, this.max), this.hpBar, h('small', {}, h('span', {}, 'ENERGY')), this.energy, h('small', {}, h('span', {}, 'SYNC'), this.syncText), this.sync);
  private wave = h('b'); private left = h('p');
  private score = h('b'); private combo = h('em');
  private bossName = h('b'); private bossBar = h('div', { class: 'gauge' }, h('i')); private boss = h('div', { class: 'corner boss', hidden: true }, this.bossName, this.bossBar);
  private guns: { el: HTMLElement; name: HTMLElement; info: HTMLElement; bar: HTMLElement }[] = ['L CLICK', 'R CLICK', 'E'].map((key) => {
    const name = h('span'), info = h('em'), bar = h('div', { class: 'gauge' }, h('i'));
    return { el: h('div', { class: 'arm' }, h('kbd', {}, key), name, info, bar), name, info, bar };
  });
  private banner = h('div', { class: 'banner' });
  private tips = h('div', { class: 'tips' });
  readonly el = h('div', { class: 'hud' }, this.vitals, h('div', { class: 'corner status' }, this.wave, this.left), h('div', { class: 'corner points' }, this.score, this.combo), this.boss, h('div', { class: 'corner arms' }, this.guns.map((g) => g.el)), this.banner, this.tips);
  private ctx = this.glass.getContext('2d')!;
  private accent = '#2ff5a6';
  private ghost = 1;
  private ready = [true, true];
  private shown = 0;

  constructor(private game: Game) {}

  /** Call when a sortie starts. */
  begin(accent: string) {
    this.accent = accent; this.ghost = 1; this.shown = 0;
    this.tips.className = 'tips';
    this.tips.replaceChildren(...KEYS[this.game.pilot.craft].map(([k, v]) => h('span', {}, h('kbd', {}, k), v)));
  }

  say(title: string, sub: string, kind = '') {
    this.banner.className = `banner ${kind}`;
    this.banner.replaceChildren(h('b', {}, title), h('span', {}, sub));
    void this.banner.offsetWidth; // starts the animation again
    this.banner.classList.add('show');
  }

  update(dt: number) {
    const { game } = this, { pilot, arsenal, foes } = game, life = pilot.hp / pilot.tuning.hp;
    const put = (el: HTMLElement, t: string) => { if (el.textContent !== t) el.textContent = t; }, fill = (el: HTMLElement, v: number) => el.style.setProperty('--v', Math.max(0, Math.min(1, v)).toFixed(3));
    this.ghost = life > this.ghost ? life : Math.max(life, this.ghost - dt * 0.35);
    put(this.hp, String(Math.max(0, Math.ceil(pilot.hp)))); put(this.max, `/ ${pilot.tuning.hp}`);
    fill(this.hpBar, life); this.hpBar.style.setProperty('--w', this.ghost.toFixed(3));
    this.hpBar.style.setProperty('--c', life < 0.3 ? 'var(--warn)' : 'var(--accent)');
    this.vitals.classList.toggle('low', life < 0.3 && pilot.alive);
    fill(this.energy, pilot.energy / 100);
    const over = pilot.overdrive > 0, full = game.sync >= 100;
    fill(this.sync, over ? pilot.overdrive / 9 : game.sync / 100); this.sync.classList.toggle('full', over || full);
    put(this.syncText, over ? 'OVERDRIVE' : full ? 'PRESS Q' : `${Math.floor(game.sync)}%`);
    put(this.wave, game.level ? `WAVE ${game.level}` : 'STAND BY'); put(this.left, game.left ? `敵影 ${game.left}` : '敵影なし');
    put(this.score, game.score.toLocaleString('en')); put(this.combo, game.combo > 1 ? `x${game.combo} CHAIN` : '');

    const boss = foes.boss;
    this.boss.hidden = !boss;
    if (boss) { put(this.bossName, `${boss.kind.name} ${boss.kind.jp}`); fill(this.bossBar, boss.hp / boss.max); }

    const { guns, names } = arsenal, ship = pilot.craft === 'dreadnought', rows: [string, string, number][] = [
      [ship ? 'BATTERIES' : 'MAIN GUNS', `${arsenal.bearing}/${guns.main.length}`, guns.main.length ? arsenal.bearing / guns.main.length : 0],
      [names.salvo, arsenal.salvo >= 1 ? 'READY' : `${((1 - arsenal.salvo) * arsenal.pause.salvo).toFixed(1)}`, arsenal.salvo],
      [names.special, arsenal.special >= 1 ? 'READY' : `${((1 - arsenal.special) * arsenal.pause.special).toFixed(1)}`, arsenal.special],
    ];
    rows.forEach(([name, info, v], i) => {
      const g = this.guns[i]!;
      put(g.name, name); put(g.info, info); fill(g.bar, v);
      g.el.hidden = i === 1 ? !arsenal.hasSalvo : i === 0 && !guns.main.length;
      g.el.classList.toggle('wait', v < 1 && i > 0);
    });
    const now = [arsenal.salvo >= 1, arsenal.special >= 1];
    if ((now[0] && !this.ready[0] && arsenal.hasSalvo) || (ship && now[1] && !this.ready[1])) game.sound.play('ready');
    this.ready = now;
    if ((this.shown += dt) > 16) this.tips.classList.add('gone');
    this.paint();
  }

  private paint() {
    const { game, glass, ctx, accent } = this, { view, pilot, foes, lock } = game, k = view.look.pixel, w = Math.ceil(view.css.x / k), hh = Math.ceil(view.css.y / k);
    if (glass.width !== w || glass.height !== hh) { glass.width = w; glass.height = hh; }
    ctx.clearRect(0, 0, w, hh);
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
        if (!lock.kind.boss) { const bw = Math.max(16, Math.round(r * 1.6)); box(c.x - bw / 2 - 1, c.y - r - 6, bw + 2, 4, 'rgb(0 0 0 / .7)'); box(c.x - bw / 2, c.y - r - 5, Math.max(1, Math.round(bw * (lock.hp / lock.max))), 2, '#ff6a3d'); }
        this.text(`${Math.round(lock.center.distanceTo(pilot.pos))}M`, c.x + r + 3, c.y - r + 6, accent);
      }
    }

    // Crosshair. It turns into a cross for a moment when something is hit.
    const on = lock ? accent : '#dfe7e4', gap = 4 + Math.round(game.marker * 2);
    for (const [dx, dy, bw, bh] of [[gap, 0, 4, 1], [-gap - 3, 0, 4, 1], [0, gap, 1, 4], [0, -gap - 3, 1, 4]] as const) { box(cx + dx, cy + dy + 1, bw, bh, 'rgb(0 0 0 / .6)'); box(cx + dx, cy + dy, bw, bh, on); }
    box(cx, cy, 1, 1, on);
    if (game.marker > 0.1) for (let i = 3; i < 7; i++) for (const sx of [-1, 1]) for (const sy of [-1, 1]) box(cx + sx * i, cy + sy * i, 1, 1, game.markerWeak ? '#ffc94a' : '#fff');

    for (const t of game.tags) {
      const c = at(q.copy(t.p).setY(t.p.y + t.age * 4));
      if (!c) continue;
      ctx.globalAlpha = Math.min(1, (0.9 - t.age) * 4);
      this.text(t.text, c.x + t.drift * 16, c.y - 4, t.kind === 'weak' ? '#ffc94a' : t.kind === 'heal' ? '#5dffae' : '#fff', t.kind === 'heal' || Number(t.text) > game.pilot.tuning.damage * 0.45 ? 16 : 8, 'center');
      ctx.globalAlpha = 1;
    }

    // Where the last hits came from.
    for (const o of game.hurts) {
      const a = this.bearing(o.from), r = Math.min(cx, cy) * 0.42;
      ctx.strokeStyle = `rgb(255 80 50 / ${(1 - o.age).toFixed(2)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, r, a - Math.PI / 2 - 0.28, a - Math.PI / 2 + 0.28); ctx.stroke();
    }
    this.pointers(cx, cy, foes.live);
    this.radar(w - 46, 74, 32, foes.live);
    const low = pilot.hp / pilot.tuning.hp;
    if (low < 0.3) { const a = (0.3 - low) * (0.8 + 0.4 * Math.sin(view.time * 7)), g = ctx.createRadialGradient(cx, cy, hh * 0.35, cx, cy, hh * 0.95); g.addColorStop(0, 'rgb(255 40 20 / 0)'); g.addColorStop(1, `rgb(255 40 20 / ${a.toFixed(3)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, hh); }
  }

  /** Angle to a point as seen from the camera: 0 is ahead, clockwise. */
  private bearing(to: THREE.Vector3) { const { pilot, rig } = this.game; return rig.yaw - Math.atan2(to.x - pilot.pos.x, to.z - pilot.pos.z); }

  /** Arrows at the edge for what is out of sight. */
  private pointers(cx: number, cy: number, live: Foe[]) {
    const { ctx, game: { view } } = this, r = Math.min(cx, cy) - 14;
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
    const { ctx, accent, game } = this, { pilot } = game, range = pilot.craft === 'mecha' ? 90 : 170;
    ctx.fillStyle = 'rgb(3 6 8 / .62)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = accent; ctx.globalAlpha = 0.45; ctx.lineWidth = 1;
    for (const k of [1, 0.55]) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, 7); ctx.stroke(); }
    const half = Math.atan(Math.tan((game.view.camera.fov * Math.PI) / 360) * game.view.camera.aspect);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(half * s) * r, y - Math.cos(half * s) * r); } ctx.stroke();
    ctx.globalAlpha = 1;
    for (const f of live) {
      if (!f.alive) continue;
      const a = this.bearing(f.pos), d = Math.min(1, Math.hypot(f.pos.x - pilot.pos.x, f.pos.z - pilot.pos.z) / range) * (r - 2), s = f.kind.boss ? 5 : f.kind.mass > 10 ? 3 : 2;
      ctx.fillStyle = f.kind.boss ? '#ff6a3d' : rgb(f.glow);
      ctx.fillRect(Math.round(x + Math.sin(a) * d - s / 2), Math.round(y - Math.cos(a) * d - s / 2), s, s);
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

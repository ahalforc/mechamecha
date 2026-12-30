import type { Blueprint } from '#engine';
import { TRAITS, preyOf } from '../content/matchups.ts';
import { h } from '../engine/ui/dom.ts';
import type { Game } from '../game/game.ts';
import { onFoot } from '../game/hull.ts';
import { CRAFTS, catalogues, randomBuild, readBuild, type Craft } from '../roster.ts';
import { keep, recall } from './store.ts';
import { Workshop } from './workshop.ts';

interface Guest { craft: Craft; bp: Blueprint }

const LABEL: Record<Craft, string> = { mecha: 'MECH', dreadmech: 'DREADMECH', animech: 'ANIMECH', exo: 'EXO', dreadnought: 'SHIP', swarm: 'SWARM' };
/** Full bars in the hangar. */
const BEST: Record<Craft, { hp: number; damage: number; speed: number }> = { mecha: { hp: 1520, damage: 296, speed: 16 }, dreadmech: { hp: 3100, damage: 400, speed: 11 }, animech: { hp: 1340, damage: 262, speed: 20 }, exo: { hp: 660, damage: 210, speed: 22 }, dreadnought: { hp: 5775, damage: 214, speed: 27 }, swarm: { hp: 1320, damage: 226, speed: 34 } };

/** Picks a machine. It stands on its pad behind this the whole time, and behind that the battle goes on. */
export class Hangar {
  readonly el = h('div', { class: 'hangar' });
  private craft: Craft = 'mecha';
  private bp: Blueprint;
  private guests: Guest[] = recall<Guest[]>('guests', []);
  /** What is going on out there. Changes while the rest of this stays. */
  private sky = h('div', { class: 'sky' });
  private note = '';
  private bad = false;

  /** Open while a build is being changed. Until it is saved, `was` can come back. */
  private shop: Workshop;
  private was: { bp: Blueprint; mine: Guest | undefined } | null = null;

  constructor(private game: Game, private fly: () => void, private help: () => void) {
    this.shop = new Workshop((bp) => { game.prepare(this.craft, bp); this.bp = bp; this.draw(); }, (path) => { game.picked = path; }, (bp) => this.closeShop(bp));
    const last = recall<{ craft: Craft; bp: Blueprint } | null>('last', null);
    this.craft = last && last.craft in catalogues ? last.craft : 'mecha';
    this.bp = last?.bp ?? catalogues[this.craft].presets[0]!;
  }

  /** Shows what was picked last, or the first factory build if that cannot be built any more. */
  open() {
    try { this.game.prepare(this.craft, this.bp); } catch (e) {
      console.warn(e);
      this.bp = catalogues[this.craft].presets[0]!;
      this.game.prepare(this.craft, this.bp);
    }
    this.draw();
  }

  pick(craft: Craft, bp: Blueprint) {
    try {
      this.game.prepare(craft, bp);
      Object.assign(this, { craft, bp });
      keep('last', { craft, bp });
    } catch (e) {
      // A link can hold anything. Whatever cannot be built leaves things as they were.
      console.warn(e);
      this.say('This build could not be loaded.', true);
    }
    this.draw();
  }

  /** Starts to change the build on the pad. A factory build stays as it is: the change goes into a copy. */
  private customize() {
    const { craft, bp, guests } = this, mine = guests.find((g) => g.craft === craft && g.bp === bp);
    this.was = { bp, mine };
    this.say('');
    this.shop.open(craft, mine ? bp : { ...bp, name: this.unused(bp.name || 'UNNAMED') });
    this.draw();
    // The button that was just pressed is gone. Keys and controllers go on where the work is.
    this.shop.el.querySelector<HTMLElement>('.mounts .on')?.focus({ preventScroll: true });
  }
  /** A name that none of the own builds has yet. */
  private unused(name: string) {
    const taken = new Set([...this.guests.map((g) => g.bp.name), ...catalogues[this.craft].presets.map((p) => p.name)]), stem = name.replace(/ MK\d+$/, '').slice(0, 19);
    for (let n = 2; ; n++) if (!taken.has(`${stem} MK${n}`)) return taken.has(name) ? `${stem} MK${n}` : name;
  }
  private closeShop(bp: Blueprint | null) {
    const { was, craft } = this;
    this.was = null; this.game.picked = null;
    if (bp) this.store({ craft, bp }, was?.mine);
    this.pick(craft, bp ?? was!.bp);
  }
  private store(g: Guest, instead?: Guest) {
    this.guests = [g, ...this.guests.filter((x) => x !== instead && !(x.craft === g.craft && x.bp.name === g.bp.name))].slice(0, 24);
    keep('guests', this.guests);
  }
  /** Whoever launches straight from the workshop keeps what they made. */
  launch = () => { if (this.was) { this.shop.flush(); this.closeShop(this.shop.bp); } this.fly(); };

  /** Takes a link, a code or JSON from one of the editors. */
  async take(text: string) {
    try {
      const { craft, bp, missing } = await readBuild(text);
      this.was = null; this.game.picked = null;
      this.store({ craft, bp });
      this.say(missing.length ? `Loaded without ${missing.length} unknown part${missing.length > 1 ? 's' : ''}: ${missing.slice(0, 3).join(', ')}` : `${bp.name || 'Build'} loaded.`, missing.length > 0);
      this.pick(craft, bp);
    } catch (e) { this.say((e as Error).message, true); this.draw(); }
  }

  private say(text: string, bad = false) { this.note = text; this.bad = bad; }

  private draw() {
    const { craft, bp, game } = this, c = catalogues[craft], scroll = this.el.querySelector('.builds')?.scrollTop ?? 0;
    const row = (b: Blueprint, on: boolean) => h('button', { class: `build ${on ? 'on' : ''}`, onclick: () => { this.say(''); this.pick(craft, b); } }, h('i', {}, b.number || '--'), h('span', {}, b.name || 'UNNAMED'));
    const field = h('input', { type: 'text', placeholder: 'SHARE link or JSON', 'aria-label': 'SHARE link or JSON of a build', spellcheck: false });
    const load = () => { if (field.value.trim()) void this.take(field.value); };
    field.onkeydown = (e) => { if (e.key === 'Enter') load(); };
    const mine = this.guests.filter((g) => g.craft === craft);
    const { tuning, size, supply } = game.pilot, { sheet, ready } = game.arsenal, { spec } = game.shield, best = BEST[craft], known = !!this.was || mine.some((g) => g.bp === bp) || c.presets.some((p) => p === bp || p.name === bp.name);
    const stat = (label: string, v: number, of: number, text = String(Math.round(v))) => h('div', { class: 'stat' }, h('span', {}, label), h('div', { class: 'meter', style: `--v:${Math.min(1, v / of).toFixed(3)}` }), h('b', {}, text));
    const left = () => h('section', { class: 'side l panel', 'aria-label': 'Builds' },
      h('div', { class: 'tabs crafts' }, CRAFTS.map((k) => h('button', { class: k === craft ? 'on' : '', onclick: () => { this.say(''); if (k !== craft) this.pick(k, catalogues[k].presets[0]!); } }, LABEL[k]))),
      h('div', { class: 'builds' },
        mine.length > 0 && h('h3', {}, 'YOURS'),
        mine.map((g) => h('div', { class: 'row' }, row(g.bp, g.bp === bp), h('button', { class: 'x', title: 'Remove', 'aria-label': `Remove ${g.bp.name}`, onclick: () => { this.guests = this.guests.filter((x) => x !== g); keep('guests', this.guests); this.draw(); } }, '×'))),
        h('h3', {}, 'FACTORY'),
        c.presets.map((p) => row(p, p === bp || (p.name === bp.name && !mine.some((g) => g.bp === bp)))),
      ),
      h('div', { class: 'import' },
        h('div', { class: 'line' }, h('button', { class: 'btn wide', onclick: () => { this.say(''); this.pick(craft, randomBuild(craft)); } }, 'RANDOM BUILD'), !known && h('button', { class: 'btn', title: 'Save it to your builds', onclick: () => { this.store({ craft, bp }); this.draw(); } }, 'SAVE')),
        h('div', { class: 'line' }, field, h('button', { class: 'btn', onclick: load }, 'LOAD')),
        h('p', { class: this.bad ? 'bad' : '' }, this.note || 'Paste a SHARE link from one of the editors to load it here.'),
      ));
    const prey = TRAITS[preyOf(craft)], right = h('section', { class: 'side r panel', 'aria-label': 'Sortie' },
      h('div', { class: 'title' }, h('i', {}, bp.number || '--'), h('span', {}, bp.name || 'UNNAMED')),
      h('div', { class: 'body' },
        stat(craft === 'swarm' ? 'CORE' : 'INTEGRITY', tuning.hp, best.hp), stat('DAMAGE', tuning.damage, best.damage), stat('SPEED', tuning.speed, best.speed), stat('SHIELD', spec.most, best.hp * 0.55), stat('RECHARGE', tuning.recharge, 52),
        stat('WEIGHT', 0.08 + tuning.heft * 0.92, 1, tuning.heft < 0.3 ? 'LIGHT' : tuning.heft < 0.65 ? 'MEDIUM' : 'HEAVY'),
        h('div', { class: 'stat' }, h('span', {}, { mecha: 'HEIGHT', dreadmech: 'HEIGHT', animech: 'LENGTH', exo: 'HEIGHT', dreadnought: 'LENGTH', swarm: 'DRONES' }[craft]), h('span'), h('b', {}, craft === 'swarm' ? String(ready[1]) : (onFoot(craft) && craft !== 'animech' ? size.y : size.z).toFixed(1))),
        // What the guns take of what the core gives.
        supply && h('div', { class: `stat ${supply.cold.size ? 'short' : ''}`, title: 'Energy the floating guns use, out of what the core supplies' }, h('span', {}, 'CORE'), h('div', { class: 'meter', style: `--v:${(supply.used / Math.max(1, supply.output)).toFixed(3)}` }), h('b', {}, `${supply.used}/${supply.output}`)),
        h('div', { class: 'stat' }, h('span', {}, 'BEST VS'), h('span'), h('b', { style: `color:${prey.color}` }, prey.name)),
        h('h3', {}, 'WEAPONS'), h('dl', { class: 'keys tall' }, sheet.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
        h('h3', {}, 'DEFENSE'), h('dl', { class: 'keys tall' }, h('dt', {}, spec.name), h('dd', {}, `${spec.say}. Takes ${spec.most} damage, recharges in ${spec.load.toFixed(1)} s`)),
      ),
      h('div', { class: 'go' }, h('div', { class: 'pair' }, !this.was && h('button', { class: 'btn', onclick: () => this.customize() }, 'CUSTOMIZE'), h('button', { class: 'btn', onclick: () => this.help() }, 'CONTROLS')), h('button', { class: 'launch', onclick: this.launch }, 'LAUNCH')),
    );
    // The workshop stays where it is while the numbers next to it change, or a slider would be torn out of somebody's hand.
    const old = this.el.querySelector('.side.r'), read = old?.querySelector('.body')?.scrollTop ?? 0;
    if (this.was && old && this.shop.el.isConnected) old.replaceWith(right);
    else this.el.replaceChildren(h('div', { class: 'brand' }, 'PLAYGROUND', h('span', {}, '試験場')), this.sky, this.was ? this.shop.el : left(), right);
    right.querySelector('.body')!.scrollTop = read;
    const list = this.el.querySelector('.builds'); if (list) list.scrollTop = scroll;
  }

  refresh() { this.draw(); this.watch(); }

  /** Who is fighting, and against what. */
  watch() {
    const { wave, foes, members, me, view, site } = this.game, out = [...members.values()].filter((m) => m.machine && m.id !== me), boss = foes.boss;
    const text = [`${view.orb.planet.name}, ${site.name}`, wave.level ? `WAVE ${wave.level}` : 'STAND BY', boss ? (foes.bosses.length > 1 ? `${foes.bosses.length} KAIJU ATTACKING` : `${boss.kind.name} ATTACKING`) : wave.next ? `${wave.kaiju > 1 ? `${wave.kaiju} ` : ''}KAIJU IN ${wave.next} WAVE${wave.next > 1 ? 'S' : ''}` : 'KAIJU', out.length ? `${out.length} FIGHTING: ${out.slice(0, 5).map((m) => m.name).join(', ')}${out.length > 5 ? ' ...' : ''}` : 'NO OTHER PLAYERS'].join('  /  ');
    if (this.sky.textContent !== text) this.sky.textContent = text;
  }
}

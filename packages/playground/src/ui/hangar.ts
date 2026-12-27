import type { Blueprint } from '#engine';
import { h } from '../engine/ui/dom.ts';
import type { Game } from '../game/game.ts';
import { onFoot } from '../game/hull.ts';
import { CRAFTS, catalogues, randomBuild, readBuild, type Craft } from '../roster.ts';
import { keep, recall } from './store.ts';

interface Guest { craft: Craft; bp: Blueprint }

export const KEYS: Record<Craft, readonly (readonly [string, string])[]> = {
  mecha: [['W A S D', 'move'], ['MOUSE', 'aim'], ['LEFT CLICK', 'main guns'], ['RIGHT CLICK', 'missiles'], ['E', 'light blows, hold to chain'], ['F', 'heavy blow, different after every light one'], ['C E', 'launch upward, or dive out of the air'], ['SHIFT', 'dash, hold to boost, E for a dash attack'], ['SPACE', 'jump, hold to fly, press at a wall to kick off'], ['C', 'drop'], ['Q', 'overdrive'], ['B', 'change machine'], ['TAB', 'scores'], ['ESC', 'menu']],
  exo: [['W A S D', 'move'], ['MOUSE', 'aim'], ['LEFT CLICK', 'floating guns'], ['RIGHT CLICK', 'floating missiles, or a cut that flies'], ['E', 'light blows, hold to chain'], ['F', 'heavy blow, different after every light one'], ['C E', 'launch upward, or dive out of the air'], ['SHIFT', 'dash, hold to sprint, also along and up walls'], ['AIR SHIFT', 'dash to where you look, hold to fly there'], ['SPACE', 'jump, again for a hop in the air, hold to rise'], ['C', 'slide, or drop'], ['Q', 'overdrive'], ['B', 'change machine'], ['TAB', 'scores'], ['ESC', 'menu']],
  dreadnought: [['W S', 'throttle'], ['A D', 'turn'], ['MOUSE', 'aim'], ['LEFT CLICK', 'batteries'], ['RIGHT CLICK', 'missiles'], ['E', 'prow or broadside'], ['SHIFT', 'afterburner'], ['SPACE C', 'climb, dive'], ['Q', 'overdrive'], ['B', 'change machine'], ['TAB', 'scores'], ['ESC', 'menu']],
  swarm: [['W S', 'throttle'], ['A D', 'turn'], ['MOUSE', 'aim'], ['LEFT CLICK', 'send the swarm, let go to call it back'], ['RIGHT CLICK', 'martyrs: some dive in and blow up'], ['E', 'formation'], ['SHIFT', 'afterburner'], ['SPACE C', 'climb, dive'], ['Q', 'overdrive'], ['B', 'change machine'], ['TAB', 'scores'], ['ESC', 'menu']],
};
/** Full bars in the hangar. */
const BEST: Record<Craft, { hp: number; damage: number; speed: number }> = { mecha: { hp: 1520, damage: 296, speed: 16 }, exo: { hp: 660, damage: 210, speed: 22 }, dreadnought: { hp: 5775, damage: 214, speed: 27 }, swarm: { hp: 1320, damage: 226, speed: 34 } };

/** Picks a machine. It stands on its pad behind this the whole time, and behind that the battle goes on. */
export class Hangar {
  readonly el = h('div', { class: 'hangar' });
  private craft: Craft = 'mecha';
  private bp: Blueprint;
  private guests: Guest[] = recall<Guest[]>('guests', []);
  /** What is going on out there. Changes while the rest of this stays. */
  private field = h('div', { class: 'field' });
  private note = '';
  private bad = false;

  constructor(private game: Game, private launch: () => void) {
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
      this.say('This build does not work here.', true);
    }
    this.draw();
  }

  /** Takes a link, a code or JSON from one of the editors. */
  async take(text: string) {
    try {
      const { craft, bp, missing } = await readBuild(text);
      this.guests = [{ craft, bp }, ...this.guests.filter((g) => !(g.craft === craft && g.bp.name === bp.name))].slice(0, 24);
      keep('guests', this.guests);
      this.say(missing.length ? `Loaded without ${missing.length} unknown part${missing.length > 1 ? 's' : ''}: ${missing.slice(0, 3).join(', ')}` : `${bp.name || 'Your build'} is on the pad.`, missing.length > 0);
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
    const { tuning, size, supply } = game.pilot, { sheet, ready } = game.arsenal, best = BEST[craft];
    const stat = (label: string, v: number, of: number, text = String(Math.round(v))) => h('div', { class: 'stat' }, h('span', {}, label), h('div', { class: 'meter', style: `--v:${Math.min(1, v / of).toFixed(3)}` }), h('b', {}, text));
    this.el.replaceChildren(
      h('div', { class: 'brand' }, 'PLAYGROUND', h('span', {}, '試験場')), this.field,
      h('section', { class: 'side l panel', 'aria-label': 'Builds' },
        h('div', { class: 'tabs' }, CRAFTS.map((k) => h('button', { class: k === craft ? 'on' : '', onclick: () => { this.say(''); if (k !== craft) this.pick(k, catalogues[k].presets[0]!); } }, k.toUpperCase()))),
        h('div', { class: 'builds' },
          mine.length > 0 && h('h3', {}, 'YOURS'),
          mine.map((g) => h('div', { class: 'row' }, row(g.bp, g.bp === bp), h('button', { class: 'x', title: 'Remove', 'aria-label': `Remove ${g.bp.name}`, onclick: () => { this.guests = this.guests.filter((x) => x !== g); keep('guests', this.guests); this.draw(); } }, '×'))),
          h('h3', {}, 'FACTORY'),
          c.presets.map((p) => row(p, p === bp || (p.name === bp.name && !mine.some((g) => g.bp === bp)))),
        ),
        h('div', { class: 'import' },
          h('button', { class: 'btn', onclick: () => { this.say(''); this.pick(craft, randomBuild(craft)); } }, 'RANDOM BUILD'),
          h('div', { class: 'line' }, field, h('button', { class: 'btn', onclick: load }, 'LOAD')),
          h('p', { class: this.bad ? 'bad' : '' }, this.note || `Bring your own from the ${craft} editor: press SHARE there, paste it here.`),
        ),
      ),
      h('section', { class: 'side r panel', 'aria-label': 'Sortie' },
        h('div', { class: 'title' }, h('i', {}, bp.number || '--'), h('span', {}, bp.name || 'UNNAMED')),
        h('div', { class: 'body' },
          stat(craft === 'swarm' ? 'CORE' : 'INTEGRITY', tuning.hp, best.hp), stat('DAMAGE', tuning.damage, best.damage), stat('SPEED', tuning.speed, best.speed), stat('RECHARGE', tuning.recharge, 52),
          stat('WEIGHT', 0.08 + tuning.heft * 0.92, 1, tuning.heft < 0.3 ? 'LIGHT' : tuning.heft < 0.65 ? 'MEDIUM' : 'HEAVY'),
          h('div', { class: 'stat' }, h('span', {}, { mecha: 'HEIGHT', exo: 'HEIGHT', dreadnought: 'LENGTH', swarm: 'DRONES' }[craft]), h('span'), h('b', {}, craft === 'swarm' ? String(ready[1]) : (onFoot(craft) ? size.y : size.z).toFixed(1))),
          // What the guns take of what the core gives.
          supply && h('div', { class: `stat ${supply.cold.size ? 'short' : ''}`, title: 'Energy that the floating guns take, of what the core gives' }, h('span', {}, 'CORE'), h('div', { class: 'meter', style: `--v:${(supply.used / Math.max(1, supply.output)).toFixed(3)}` }), h('b', {}, `${supply.used}/${supply.output}`)),
          h('h3', {}, 'WEAPONS'), h('dl', { class: 'keys tall' }, sheet.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
          h('h3', {}, 'CONTROLS'), h('dl', { class: 'keys' }, KEYS[craft].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
        ),
        h('button', { class: 'launch', onclick: this.launch }, 'LAUNCH'),
      ),
    );
    this.el.querySelector('.builds')!.scrollTop = scroll;
  }

  refresh() { this.draw(); this.watch(); }

  /** Who is fighting, and against what. */
  watch() {
    const { wave, foes, members, me, view } = this.game, out = [...members.values()].filter((m) => m.machine && m.id !== me), boss = foes.boss;
    const text = [view.sector.name, wave.level ? `WAVE ${wave.level}` : 'STAND BY', boss ? (foes.bosses.length > 1 ? `${foes.bosses.length} KAIJU ARE HERE` : `${boss.kind.name} IS HERE`) : wave.next ? `${wave.kaiju > 1 ? `${wave.kaiju} ` : ''}KAIJU IN ${wave.next} WAVE${wave.next > 1 ? 'S' : ''}` : 'KAIJU', out.length ? `${out.length} FIGHTING: ${out.slice(0, 5).map((m) => m.name).join(', ')}${out.length > 5 ? ' ...' : ''}` : 'NOBODY OUT THERE'].join('  /  ');
    if (this.field.textContent !== text) this.field.textContent = text;
  }
}

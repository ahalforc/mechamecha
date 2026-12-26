import type { Blueprint } from '#engine';
import { h } from '../engine/ui/dom.ts';
import { sectors, type Sector } from '../content/sectors.ts';
import type { Game } from '../game/game.ts';
import { catalogues, randomBuild, readBuild, type Craft } from '../roster.ts';
import { best, keep, recall } from './store.ts';

interface Guest { craft: Craft; bp: Blueprint }

export const KEYS: Record<Craft, readonly (readonly [string, string])[]> = {
  mecha: [['W A S D', 'move'], ['MOUSE', 'aim'], ['LEFT CLICK', 'main guns'], ['RIGHT CLICK', 'missiles'], ['E', 'blade or ram'], ['SHIFT', 'dash, hold to boost'], ['SPACE', 'jump, hold to fly'], ['C', 'drop'], ['Q', 'overdrive'], ['ESC', 'pause']],
  dreadnought: [['W S', 'throttle'], ['A D', 'turn'], ['MOUSE', 'aim'], ['LEFT CLICK', 'batteries'], ['RIGHT CLICK', 'missiles'], ['E', 'prow or broadside'], ['SHIFT', 'afterburner'], ['SPACE C', 'climb, dive'], ['Q', 'overdrive'], ['ESC', 'pause']],
};

/** Picks a build and a place. The build stands on its pad behind this the whole time. */
export class Hangar {
  readonly el = h('div', { class: 'hangar' });
  private craft: Craft = 'mecha';
  private bp: Blueprint;
  private sector: Sector = sectors[0]!;
  private guests: Guest[] = recall<Guest[]>('guests', []);
  private note = '';
  private bad = false;

  constructor(private game: Game, private launch: () => void) {
    const last = recall<{ craft: Craft; bp: Blueprint; sector: string } | null>('last', null);
    this.craft = last && last.craft in catalogues ? last.craft : 'mecha';
    this.bp = last?.bp ?? catalogues[this.craft].presets[0]!;
    this.sector = sectors.find((s) => s.id === last?.sector) ?? sectors[0]!;
  }

  /** Shows what was picked last, or the first factory build if that cannot be built any more. */
  open() {
    try { this.game.prepare(this.craft, this.bp, this.sector); } catch (e) {
      console.warn(e);
      this.bp = catalogues[this.craft].presets[0]!;
      this.game.prepare(this.craft, this.bp, this.sector);
    }
    this.draw();
  }

  pick(craft: Craft, bp: Blueprint, sector = this.sector) {
    const before = { craft: this.craft, bp: this.bp, sector: this.sector };
    try {
      this.game.prepare(craft, bp, sector);
      Object.assign(this, { craft, bp, sector });
      keep('last', { craft, bp, sector: sector.id });
    } catch (e) {
      // A link can hold anything. Whatever cannot be built leaves things as they were.
      console.warn(e);
      this.say('This build does not work here.', true);
      this.game.prepare(before.craft, before.bp, before.sector);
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
    const { tuning, size } = game.pilot, { guns, names } = game.arsenal, ship = craft === 'dreadnought';
    const stat = (label: string, v: number, of: number, text = String(Math.round(v))) => h('div', { class: 'stat' }, h('span', {}, label), h('div', { class: 'meter', style: `--v:${Math.min(1, v / of).toFixed(3)}` }), h('b', {}, text));
    const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
    const arms: [string, string][] = [
      ...(guns.main.length ? [['MAIN', count(guns.main.length, 'gun')] as [string, string]] : []),
      ...(game.arsenal.hasSalvo ? [[names.salvo, !guns.salvo.length ? 'from the blade' : names.salvo === 'FIGHTERS' ? `${guns.salvo.length} on call` : count(guns.salvo.length, 'tube')] as [string, string]] : []),
      [names.special, ship ? (guns.prow.length ? 'one very big shot' : 'all batteries at once') : guns.blade.length ? count(guns.blade.length, 'edge') : 'shoulder first'],
      ...(guns.flak.length ? [['FLAK', `${count(guns.flak.length, 'barrel')}, automatic`] as [string, string]] : []),
    ];
    this.el.replaceChildren(
      h('div', { class: 'brand' }, 'PLAYGROUND', h('span', {}, '試験場')),
      h('section', { class: 'side l panel', 'aria-label': 'Builds' },
        h('div', { class: 'tabs' }, (['mecha', 'dreadnought'] as const).map((k) => h('button', { class: k === craft ? 'on' : '', onclick: () => { this.say(''); if (k !== craft) this.pick(k, catalogues[k].presets[0]!); } }, k === 'mecha' ? 'MECHA' : 'DREADNOUGHT'))),
        h('div', { class: 'builds' },
          mine.length > 0 && h('h3', {}, 'YOURS'),
          mine.map((g) => h('div', { class: 'row' }, row(g.bp, g.bp === bp), h('button', { class: 'x', title: 'Remove', 'aria-label': `Remove ${g.bp.name}`, onclick: () => { this.guests = this.guests.filter((x) => x !== g); keep('guests', this.guests); this.draw(); } }, '×'))),
          h('h3', {}, 'FACTORY'),
          c.presets.map((p) => row(p, p === bp || (p.name === bp.name && !mine.some((g) => g.bp === bp)))),
        ),
        h('div', { class: 'import' },
          h('button', { class: 'btn', onclick: () => { this.say(''); this.pick(craft, randomBuild(craft)); } }, 'RANDOM BUILD'),
          h('div', { class: 'line' }, field, h('button', { class: 'btn', onclick: load }, 'LOAD')),
          h('p', { class: this.bad ? 'bad' : '' }, this.note || `Bring your own from the ${ship ? 'dreadnought' : 'mecha'} editor: press SHARE there, paste it here.`),
        ),
      ),
      h('section', { class: 'side r panel', 'aria-label': 'Sortie' },
        h('div', { class: 'title' }, h('i', {}, bp.number || '--'), h('span', {}, bp.name || 'UNNAMED')),
        h('div', { class: 'body' },
          stat('INTEGRITY', tuning.hp, ship ? 7700 : 1980), stat('DAMAGE', tuning.damage, ship ? 960 : 296), stat('SPEED', tuning.speed, ship ? 30 : 15), stat('RECHARGE', tuning.recharge, 52),
          h('div', { class: 'stat' }, h('span', {}, ship ? 'LENGTH' : 'HEIGHT'), h('span'), h('b', {}, (ship ? size.z : size.y).toFixed(1))),
          h('h3', {}, 'WEAPONS'), h('dl', { class: 'keys' }, arms.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
          h('h3', {}, 'SECTOR'),
          h('div', { class: 'sectors' }, sectors.map((s) => h('button', { class: `sector ${s === this.sector ? 'on' : ''}`, onclick: () => this.pick(craft, bp, s) }, h('u', { style: `background:linear-gradient(${s.zenith}, ${s.glow} 70%, ${s.ground.colors.primary} 70%)` }), h('span', {}, s.name), h('em', {}, s.jp)))),
          h('h3', {}, 'CONTROLS'), h('dl', { class: 'keys' }, KEYS[craft].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
        ),
        h('button', { class: 'launch', onclick: this.launch }, 'LAUNCH'),
        h('div', { class: 'best' }, h('span', {}, 'BEST'), h('b', {}, best(craft).score.toLocaleString('en')), h('span', {}, 'WAVE'), h('b', {}, String(best(craft).wave))),
      ),
    );
    this.el.querySelector('.builds')!.scrollTop = scroll;
  }

  refresh() { this.draw(); }
}

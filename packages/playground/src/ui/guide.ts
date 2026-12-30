import { BLADES, bladeOf, movesOf } from '../content/blades.ts';
import { COMBO, CONTROLS, keyName, padName, type Combo } from '../content/controls.ts';
import { TRAITS, gripOn, powerOn, type TraitId } from '../content/matchups.ts';
import type { Move, Moveset, Style, Wild } from '../content/melee.ts';
import { SHIELDS, makes, type ShieldId } from '../content/shields.ts';
import { wildlife } from '../content/wildlife.ts';
import { h } from '../engine/ui/dom.ts';
import { Arsenal } from '../game/arsenal.ts';
import type { Game } from '../game/game.ts';
import { onFoot } from '../game/hull.ts';
import { CRAFTS, catalogues, type Craft } from '../roster.ts';

const PAGES = ['KEYS', 'COMBOS', 'ENEMIES', 'SHIELDS'] as const;
export type Page = (typeof PAGES)[number];
const NAME: Record<Craft, string> = { mecha: 'MECH', dreadmech: 'DREADMECH', animech: 'ANIMECH', exo: 'EXO', dreadnought: 'DREADNOUGHT', swarm: 'SWARM' };
/** Those that fight up close, and have combos. */
const FIGHTERS = CRAFTS.filter(onFoot);
/** A key in its box. What stands behind it in small letters says when. */
const key = (text: string) => { const [, name, when] = /^([^a-z]*)(.*)$/.exec(text)!; return [name!.trim() && h('kbd', {}, name!.trim()), when && h('span', {}, when)]; };
/** What a move does besides its damage. */
const notes = (m: Move) => [
  m.wave && 'sends a cut across the field', m.through && 'goes through the target', m.thrown && 'throws the weapon', m.rise > 0 && 'lifts you up',
  m.quirk === 'grind' && 'hits four times', m.quirk === 'blast' && 'explodes', m.quirk === 'volley' && 'fires the gun', m.quirk === 'ram' && 'ignores armor',
  m.blows.some((b) => b.shape === 'spin') && 'hits all around', m.blows.some((b) => b.shape === 'slam') && 'hits the ground', m.blows.length > 1 && `${m.blows.length} hits`,
].filter((x): x is string => !!x);

/** The help page: keys, combos, enemies and shields. It covers whatever is behind it, and `back` closes it. */
export class Guide {
  readonly el = h('div', { class: 'veil guide', hidden: true, role: 'dialog', 'aria-label': 'Controls' });
  private page: Page = 'KEYS';
  private craft: Craft = 'mecha';
  /** Weapon whose moves are listed. Null is the one of the machine on the pad. */
  private blade: string | null = null;
  private closed: () => void = () => {};

  constructor(private game: Game) { this.el.onclick = (e) => { if (e.target === this.el) this.close(); }; }

  get shown() { return !this.el.hidden; }
  open(page: Page, closed: () => void = () => {}) { this.page = page; this.craft = this.game.pilot.craft; this.blade = null; this.closed = closed; this.el.hidden = false; this.draw(); this.el.querySelector<HTMLElement>('.shut')?.focus({ preventScroll: true }); }
  close() { if (!this.shown) return; this.el.hidden = true; this.el.replaceChildren(); this.closed(); }

  /** Call when the player has changed from keys to a controller or back. */
  refresh() { if (this.shown) this.draw(); }
  /** A key by its name on what the player holds. */
  private name(key: string) { const { pad, brand } = this.game.input; return keyName(key, pad ? brand : null); }

  private draw() {
    const { page } = this, tab = <T extends string>(all: readonly T[], on: T, set: (v: T) => void, text: (v: T) => string = (v) => v) => h('div', { class: 'tabs' }, all.map((v) => h('button', { class: v === on ? 'on' : '', onclick: () => { set(v); this.draw(); } }, text(v))));
    this.el.replaceChildren(h('div', { class: 'sheet book panel' },
      h('header', {}, h('h2', {}, 'CONTROLS'), h('button', { class: 'btn shut', onclick: () => this.close() }, 'CLOSE')),
      tab(PAGES, page, (v) => { this.page = v; }),
      (page === 'KEYS' || page === 'SHIELDS') && tab(CRAFTS, this.craft, (v) => { this.craft = v; this.blade = null; }, (v) => NAME[v]),
      page === 'COMBOS' && tab(FIGHTERS, onFoot(this.craft) ? this.craft : 'mecha', (v) => { this.craft = v; this.blade = null; }, (v) => NAME[v]),
      h('div', { class: 'leaf' }, { KEYS: () => this.keys(), COMBOS: () => this.combos(), ENEMIES: () => this.enemies(), SHIELDS: () => this.shields() }[page]())));
  }

  private keys() {
    const { brand } = this.game.input;
    return CONTROLS[this.craft].map((s) => [h('h3', {}, s.name), h('table', { class: 'binds all' }, h('thead', {}, h('tr', {}, ['KEY', 'CONTROLLER', 'TOUCH', 'ACTION'].map((t) => h('th', {}, t)))),
      h('tbody', {}, s.binds.map((b) => h('tr', {}, h('td', {}, b.keys.map(key)), h('td', {}, b.pad.map((p) => key(padName(p, brand)))), h('td', {}, b.touch), h('td', {}, b.does)))))]).flat();
  }

  private combos() {
    const craft = onFoot(this.craft) ? this.craft : 'mecha', { registry } = catalogues[craft], { game } = this, own = game.pilot.craft === craft && game.arsenal instanceof Arsenal ? game.arsenal.moves : null;
    const list = Object.keys(BLADES).filter((id) => registry.get(id)), styleOf = (id: string) => registry.template(id).fx.find((f) => f.def.kind === 'muzzle' && f.def.shot === 'slash')?.def.style as Style | Wild | undefined;
    if (!this.blade && !own) this.blade = list[0]!;
    const style = this.blade ? styleOf(this.blade) ?? 'sword' : 'sword', set: Moveset = this.blade ? movesOf(this.blade, style, style) : own!.set, kind = this.blade ? bladeOf(this.blade, style) : own!.kind;
    const row = (m: Move, { keys, when }: Combo) => h('tr', {}, h('td', {}, keys.map((k) => h('kbd', {}, this.name(k)))), h('td', {}, m.name), h('td', {}, [when, ...notes(m)].filter(Boolean).join(', ')));
    const table = (name: string, rows: HTMLElement[]) => [h('h3', {}, name), h('table', { class: 'binds moves' }, h('tbody', {}, rows))];
    return [
      h('p', {}, `Press ${this.name('E')} for light attacks and ${this.name('F')} for a heavy one. ${this.name('F')} ends the combo, and which heavy attack you get depends on how many light ones came first. A dash cancels any move without losing the combo.`),
      h('div', { class: 'picks' }, own && h('button', { class: this.blade ? '' : 'on', onclick: () => { this.blade = null; this.draw(); } }, `YOURS: ${own.set.title}`), list.map((id) => h('button', { class: id === this.blade ? 'on' : '', onclick: () => { this.blade = id; this.draw(); } }, BLADES[id]!.title))),
      h('p', {}, `${set.title}: ${kind.say}.`),
      ...table('LIGHT', set.light.map((m, i) => row(m, COMBO.light(i + 1)))), ...table('HEAVY', set.heavy.map((m, i) => row(m, COMBO.heavy(i)))),
      ...table('IN THE AIR', [...set.air.map((m, i) => row(m, COMBO.air(i + 1))), row(set.airHeavy, COMBO.airHeavy)]),
      ...table('SPECIAL', [row(set.dash, COMBO.dash), row(set.rise, COMBO.rise), row(set.dive, COMBO.dive), h('tr', {}, h('td', {}, h('kbd', {}, this.name('RIGHT CLICK'))), h('td', {}, kind.wave.name), h('td', {}, `only without missile launchers, every ${kind.wave.load} s`))]),
    ];
  }

  private enemies() {
    const say = (trait: TraitId, craft: Craft) => { const t = { trait }, p = powerOn(t, craft), g = gripOn(t, craft); return h('td', { class: p * g >= 1.2 ? 'up' : p * g <= 0.76 ? 'down' : '' }, `x${p.toFixed(2)}`, g < 0.9 && h('small', {}, 'hard to hit'), g > 1.1 && h('small', {}, 'easy to hit')); };
    return [
      h('p', {}, 'Every enemy belongs to a class, and each class is weak to one kind of machine. The numbers are damage multipliers. Against bosses they count for half.'),
      h('table', { class: 'binds matchups' }, h('thead', {}, h('tr', {}, h('th', {}, 'CLASS'), CRAFTS.map((c) => h('th', {}, NAME[c])))),
        h('tbody', {}, (Object.keys(TRAITS) as TraitId[]).map((id) => h('tr', {}, h('td', { style: `color:${TRAITS[id].color}` }, TRAITS[id].name), CRAFTS.map((c) => say(id, c)))))),
      ...(Object.keys(TRAITS) as TraitId[]).flatMap((id) => [h('h3', { style: `color:${TRAITS[id].color}` }, `${TRAITS[id].name}: BRING ${/^[AEIOU]/.test(NAME[TRAITS[id].hunter]) ? 'AN' : 'A'} ${NAME[TRAITS[id].hunter]}`), h('p', {}, TRAITS[id].say),
        h('table', { class: 'binds foes' }, h('tbody', {}, wildlife.filter((k) => k.trait === id).map((k) => h('tr', {}, h('td', {}, k.name), h('td', {}, `${k.hp} HP`), h('td', {}, k.say)))))]),
      h('h3', {}, 'KAIJU'), h('p', {}, 'Every fifth wave brings one or more. Each has a temper, and the temper decides its class. The name over its health bar shows both.'),
    ];
  }

  private shields() {
    const { craft } = this, { registry } = catalogues[craft], parts = registry.all().flatMap((p) => { const m = makes(craft, p.id); return m ? [{ name: p.name, kind: m[0], worth: m[1] }] : []; }).sort((a, b) => b.worth - a.worth);
    return [
      h('p', {}, `Hold ${this.name('V')} to raise your shield. The parts on your machine decide which one you get and how much it takes. Raise it just before a hit to parry. A shield that runs out stays down until it is 40% full again.`),
      h('table', { class: 'binds' }, h('thead', {}, h('tr', {}, ['SHIELD', 'STOPS', 'LASTS', 'LOADS', ''].map((t) => h('th', {}, t)))), h('tbody', {}, (Object.keys(SHIELDS) as ShieldId[]).map((id) => { const s = SHIELDS[id]; return h('tr', {}, h('td', {}, s.name), h('td', {}, `${Math.round(s.cut * 100)}%`), h('td', {}, `${s.hold} s`), h('td', {}, `${s.load} s`), h('td', {}, s.say)); }))),
      h('h3', {}, `SHIELD PARTS: ${NAME[craft]}`),
      h('table', { class: 'binds' }, h('tbody', {}, parts.map((p) => h('tr', {}, h('td', {}, p.name), h('td', {}, SHIELDS[p.kind].name), h('td', {}, p.worth >= 0.7 ? 'strong' : p.worth >= 0.3 ? 'medium' : 'small'))))),
    ];
  }
}

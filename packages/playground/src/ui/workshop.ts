import { DEFAULT_COLORS, EMBLEMS, PATTERNS, findNode, findSocket, mirrorPath, resolve, resolveParams, totalStats, walk, type Blueprint, type BlueprintNode, type PartDef } from '#engine';
import { Session } from '../engine/assembly/session.ts';
import { choiceField, h, slider, toggleField } from '../engine/ui/dom.ts';
import { makes, shieldOf, SHIELDS } from '../content/shields.ts';
import { loosen, tune } from '../game/pilot.ts';
import { supplyOf } from '../game/power.ts';
import { catalogues, randomBuild, randomLivery, randomParts, type Craft } from '../roster.ts';

const TABS = ['PARTS', 'SHAPE', 'PAINT'] as const;
/** The colours worth a field of their own. The rest comes with the livery. */
const COLOURS = [['primary', 'Main'], ['secondary', 'Second'], ['tertiary', 'Third'], ['white', 'Ceramic'], ['trim', 'Trim'], ['frame', 'Frame'], ['steel', 'Weapons'], ['glow', 'Lights'], ['energy', 'Beams'], ['heat', 'Exhaust']] as const;

/** What a build comes to in a fight. */
export function figures(craft: Craft, root: BlueprintNode) {
  const { registry } = catalogues[craft], node = resolve(registry, loosen(root)), stats = craft === 'exo' ? supplyOf(registry, node).stats : totalStats(registry, node), { hp, damage, speed } = tune(craft, stats);
  return { hp, damage, speed, shield: shieldOf(craft, [...walk(node)].map((n) => n.node.part), hp, stats.output).most };
}
type Figures = ReturnType<typeof figures>;
const FIGURES = [['hp', 'HP', 0], ['damage', 'DAMAGE', 0], ['speed', 'SPEED', 1], ['shield', 'SHIELD', 0]] as const;
const change = (now: Figures, then: Figures) => FIGURES.flatMap(([key, label, digits]) => { const d = Number((then[key] - now[key]).toFixed(digits)); return d ? [h('em', { class: d > 0 ? 'up' : 'down' }, `${d > 0 ? '+' : ''}${d} ${label}`)] : []; });

/** Changes a build part by part, in the hangar. The machine on the pad changes along with it. */
export class Workshop {
  readonly el = h('section', { class: 'side l panel shop', 'aria-label': 'Workshop' });
  private session!: Session;
  private craft: Craft = 'mecha';
  private tab: (typeof TABS)[number] = 'PARTS';
  private wait = 0;
  /** Goes up with every redraw, so that numbers still being worked out for an old list are dropped. */
  private turn = 0;
  private error = '';

  /** `show` puts a build on the pad and throws if it cannot be built. `mark` lights up the part on a mount. */
  constructor(private show: (bp: Blueprint) => void, private mark: (path: string | null) => void, private done: (bp: Blueprint | null) => void) {}

  get bp() { return this.session.bp; }

  open(craft: Craft, bp: Blueprint) {
    this.craft = craft; this.tab = 'PARTS'; this.error = '';
    this.session = new Session(catalogues[craft].registry, bp);
    this.session.selected = [...walk(this.session.resolved)].flatMap((n) => n.sockets)[0]?.path ?? '';
    this.session.on((c) => {
      clearTimeout(this.wait);
      // Sliders and colour fields fire many times a second, and building a ship takes longer than that.
      if (c === 'params' || c === 'livery' || c === 'meta') this.wait = window.setTimeout(() => this.put(), c === 'meta' ? 500 : 90);
      else { this.put(); this.draw(); }
    });
    this.draw();
    this.mark(this.session.selected);
  }

  /** Shows what is there now, without waiting. */
  flush() { clearTimeout(this.wait); this.put(); }

  private put() {
    this.error = '';
    try { this.show(this.bp); } catch (e) { console.warn(e); this.error = 'These parts do not fit together. Undo the last change.'; this.draw(); }
    this.mark(this.session.selected);
  }

  private select(path: string) { this.session.selected = path; this.mark(path); this.draw(); }

  /** Mounts worth listing: with both sides alike, one of the two is enough. */
  private mounts() {
    const { session } = this, { resolved } = session, seen = new Set<string>(), out: { path: string; label: string; depth: number; part: PartDef | null }[] = [];
    const part = (path: string) => findNode(resolved, path)?.node.part ?? null;
    const visit = (path: string, depth: number) => {
      for (const s of findNode(resolved, path)?.sockets ?? []) {
        const twin = mirrorPath(resolved, s.path);
        if (session.symmetric && twin && seen.has(twin) && part(twin) === part(s.path)) continue;
        seen.add(s.path);
        const id = part(s.path), both = session.symmetric && twin && part(twin) === id;
        out.push({ path: s.path, label: both ? s.def.label.replace(/ [LR]$/, 's') : s.def.label, depth, part: id ? session.registry.get(id) ?? null : null });
        visit(s.path, depth + 1);
      }
    };
    visit('', 0);
    return out;
  }

  private draw() {
    const { session, tab, craft } = this, { bp } = session, scroll = [...this.el.querySelectorAll('.mounts, .stock')].map((e) => e.scrollTop), turn = ++this.turn;
    const name = h('input', { type: 'text', value: bp.name, maxLength: 24, 'aria-label': 'Name', placeholder: 'NAME', spellcheck: false }), number = h('input', { type: 'text', value: bp.number, maxLength: 3, 'aria-label': 'Number', placeholder: '00', class: 'number', spellcheck: false });
    name.oninput = () => session.setMeta({ name: name.value }); number.oninput = () => session.setMeta({ number: number.value });
    const btn = (text: string, title: string, onclick: () => void, off = false) => h('button', { class: 'btn', title, onclick, disabled: off }, text);
    this.el.replaceChildren(
      h('div', { class: 'names' }, number, name),
      h('div', { class: 'dice' }, h('span', {}, 'RANDOM'),
        btn('ALL', 'Random parts and paint', () => session.load({ ...randomBuild(craft), pose: '' })),
        btn('PARTS', 'Random parts, keep the paint', () => session.load({ ...session.bp, root: randomParts(craft) })),
        btn('PAINT', 'Random paint, keep the parts', () => { session.setLivery(randomLivery(craft)); this.draw(); }),
        btn('UNDO', 'Undo the last change', () => session.undo(), !session.canUndo), btn('REDO', 'Redo the last change', () => session.redo(), !session.canRedo)),
      h('div', { class: 'tabs' }, TABS.map((t) => h('button', { class: t === tab ? 'on' : '', onclick: () => { this.tab = t; this.draw(); } }, t))),
      this.error ? h('p', { class: 'note bad' }, this.error) : '',
      ...(tab === 'PAINT' ? [this.paint()] : [this.list(), tab === 'PARTS' ? this.stock(turn) : this.shape()]),
      h('div', { class: 'end' }, h('button', { class: 'btn', onclick: () => { clearTimeout(this.wait); this.done(null); } }, 'CANCEL'), h('button', { class: 'btn main', onclick: () => { this.flush(); this.done(this.bp); } }, 'SAVE')),
    );
    [...this.el.querySelectorAll('.mounts, .stock')].forEach((e, i) => { e.scrollTop = scroll[i] ?? 0; });
    // An entry that is out of sight in the list is no help.
    const on = this.el.querySelector<HTMLElement>('.mounts .on'), box = on?.parentElement;
    if (on && box && (on.offsetTop < box.scrollTop || on.offsetTop + on.offsetHeight > box.scrollTop + box.clientHeight)) box.scrollTop = on.offsetTop - box.clientHeight / 2;
  }

  private list() {
    const { session } = this, root = session.registry.get(session.resolved.node.part);
    const row = (path: string, label: string, part: string, depth: number) => h('button', { class: `mount ${path === session.selected ? 'on' : ''}`, style: `--d:${depth}`, onclick: () => this.select(path) }, h('span', {}, label), h('b', {}, part));
    return h('div', { class: 'mounts', 'aria-label': 'Mounts' }, row('', { mecha: 'Torso', dreadmech: 'Chassis', animech: 'Body', exo: 'Suit', dreadnought: 'Hull', swarm: 'Core' }[this.craft], root?.name ?? '-', 0), this.mounts().map((m) => row(m.path, m.label, m.part?.name ?? 'empty', m.depth)));
  }

  /** Everything that fits on the chosen mount, and what each would change. */
  private stock(turn: number) {
    const { session, craft } = this, { registry, selected } = session, socket = selected ? findSocket(session.resolved, selected) : undefined, root = catalogues[craft].rootKind;
    const now = findNode(session.resolved, selected)?.node.part ?? null, all = registry.fitting(socket?.def.accepts ?? [root]).sort((a, b) => a.name.localeCompare(b.name)), group = session.group(selected);
    const pick = (id: string | null) => session.mount(selected, id);
    const jobs: { id: string | null; to: HTMLElement }[] = [];
    const row = (id: string | null, name: string, say: string, tags: readonly string[]) => {
      const to = h('p', { class: 'delta' });
      if (id !== now) jobs.push({ id, to });
      return h('button', { class: `item ${id === now ? 'on' : ''}`, onclick: () => pick(id) }, h('b', {}, name), h('span', {}, tags.join(' ')), h('p', {}, say), to);
    };
    const duty = (p: PartDef) => { const made = makes(craft, p.id); return [...registry.does(p.id).filter((d) => d !== 'shield'), ...(made ? [`${SHIELDS[made[0]].name.toLowerCase()} shield`] : [])]; };
    const rows = [...(socket?.def.optional ? [row(null, 'EMPTY', 'Leave this mount free', [])] : []), ...all.map((p) => row(p.id, p.name, p.blurb, duty(p)))];
    // Working out what a part would change means building it once, so that goes on in the background.
    const base = figures(craft, session.bp.root), next = () => {
      const until = performance.now() + 7;
      while (jobs.length && performance.now() < until) {
        if (turn !== this.turn) return;
        const { id, to } = jobs.shift()!;
        try { const s = new Session(registry, session.bp); s.symmetric = session.symmetric; s.mount(selected, id); const d = change(base, figures(craft, s.bp.root)); to.replaceChildren(...(d.length ? d : [h('em', {}, 'no change in numbers')])); } catch { to.replaceChildren(h('em', { class: 'down' }, 'does not fit')); }
      }
      if (jobs.length) setTimeout(next, 16);
    };
    setTimeout(next, 30);
    const roll = () => { const others = all.filter((p) => p.id !== now); if (others.length) { pick(others[Math.floor(Math.random() * others.length)]!.id); session.rollParams(selected); } };
    return h('div', { class: 'stock' },
      h('div', { class: 'tools' },
        h('button', { class: 'btn', onclick: roll }, 'RANDOM PART'),
        now && group.length > 1 ? h('button', { class: 'btn', title: 'Put this part on every mount of this type', onclick: () => session.mountGroup(selected, now) }, `USE ON ALL ${group.length}`) : '',
        toggleField('Both sides alike', session.symmetric, (v) => { session.symmetric = v; this.draw(); })),
      rows);
  }

  private shape() {
    const { session } = this, { selected } = session, node = findNode(session.resolved, selected), def = node && session.registry.get(node.node.part);
    if (!node || !def) return h('div', { class: 'stock' }, h('p', { class: 'note' }, 'Nothing is mounted here.'));
    const values = resolveParams(def.params, node.node.params), fields = Object.entries(def.params ?? {}).map(([key, d]) => {
      const set = (v: number | boolean | string) => session.setParam(selected, key, v);
      if (d.type === 'range') return slider({ label: d.label, min: d.min, max: d.max, step: d.step, value: values[key] as number, set });
      if (d.type === 'toggle') return toggleField(d.label, values[key] as boolean, set);
      return choiceField(d.label, d.options.map((o) => [o, o.toUpperCase()] as const), values[key] as string, set);
    });
    return h('div', { class: 'stock' }, h('p', { class: 'note' }, `${def.name}. ${def.blurb}`),
      fields.length ? h('div', { class: 'tools' }, h('button', { class: 'btn', onclick: () => session.rollParams(selected) }, 'RANDOM SHAPE'), h('button', { class: 'btn', onclick: () => session.resetParams(selected) }, 'DEFAULT')) : h('p', { class: 'note' }, 'This part has only one shape.'), fields);
  }

  private paint() {
    const { session, craft } = this, { livery, emblem } = session.bp, colour = (slot: string) => livery.colors[slot] ?? DEFAULT_COLORS[slot as keyof typeof DEFAULT_COLORS];
    const amount = (label: string, key: 'patternAmount' | 'circuit' | 'wear' | 'grime') => slider({ label, min: 0, max: 1, step: 0.01, value: livery[key], set: (v) => session.setLivery({ [key]: v }, `livery:${key}`) });
    return h('div', { class: 'stock paint' },
      h('h3', {}, 'LIVERIES'),
      h('div', { class: 'liveries' }, catalogues[craft].liveries.map((l) => h('button', { title: l.name, class: JSON.stringify(l.livery) === JSON.stringify(livery) ? 'on' : '', onclick: () => { session.setLivery(l.livery); this.draw(); } }, h('i', {}, (['primary', 'secondary', 'tertiary', 'glow'] as const).map((s) => h('u', { style: `background:${l.livery.colors[s] ?? DEFAULT_COLORS[s]}` }))), h('span', {}, l.name)))),
      h('h3', {}, 'COLORS'),
      h('div', { class: 'colours' }, COLOURS.map(([slot, label]) => { const i = h('input', { type: 'color', value: colour(slot), 'aria-label': label }); i.oninput = () => session.setLivery({ colors: { ...session.bp.livery.colors, [slot]: i.value } }, `color:${slot}`); return h('label', {}, i, h('span', {}, label)); })),
      h('h3', {}, 'PATTERN'),
      choiceField('Camouflage', PATTERNS.map((p) => [p, p.toUpperCase()] as const), livery.pattern, (pattern) => session.setLivery({ pattern })),
      amount('Coverage', 'patternAmount'), amount('Light lines', 'circuit'), amount('Scratches', 'wear'), amount('Dirt', 'grime'),
      choiceField('Emblem', Object.keys(EMBLEMS).map((e) => [e, e.toUpperCase()] as const), emblem, (e) => session.setMeta({ emblem: e })));
  }
}

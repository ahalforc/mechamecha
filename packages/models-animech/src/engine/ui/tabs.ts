import { findNode, findSocket, paintAt, walk, type ResolvedNode } from '../assembly/blueprint.ts';
import { resolveParams } from '../assembly/registry.ts';
import type { PartDef } from '../assembly/types.ts';
import type { Slot } from '../model/slots.ts';
import { DEFAULT_COLORS } from '../render/palette.ts';
import { FILMS, PATTERNS, type Look } from '../render/pipeline.ts';
import { BACKGROUNDS, hasDeck } from '../render/shaders.ts';
import { EMBLEMS } from '../render/textures.ts';
import { choiceField, copyCanvas, h, slider, toggleField } from './dom.ts';
import type { Lab } from './lab.ts';

export const TABS = ['PARTS', 'TUNE', 'RIG', 'PAINT', 'VISUAL'] as const;
export type Tab = (typeof TABS)[number];
type Panel = (lab: Lab) => HTMLElement[];

const COLOR_SLOTS: readonly (readonly [Slot, string])[] = [
  ['primary', 'Primary'], ['secondary', 'Secondary'], ['tertiary', 'Tertiary'], ['white', 'Ceramic'], ['trim', 'Trim'], ['frame', 'Frame'],
  ['joint', 'Joints'], ['dark', 'Rubber'], ['steel', 'Weapon steel'], ['gold', 'Contacts'], ['hazard', 'Hazard'], ['glass', 'Glass'],
  ['glow', 'Circuit light'], ['energy', 'Reactor'], ['heat', 'Exhaust'], ['light', 'Windows'],
];

const title = (text: string, sub = '', ...extra: (HTMLElement | false | undefined)[]) =>
  h('div', { class: 'section' }, h('b', {}, text), sub && h('span', {}, sub), h('div', { class: 'grow' }), ...extra);

/* -------------------------------------- PARTS ------------------------------------ */

/** Tags given by hand, then what the part turns out to do. */
const words = (lab: Lab, p: PartDef) => [...new Set([...(p.tags ?? []), ...lab.config.registry.does(p.id)])];
/** The word on its card. Its family is left out, and "gun" gives way to anything more exact. */
const duty = (lab: Lab, p: PartDef) => {
  const all = words(lab, p).filter((t) => !lab.config.styles?.includes(t));
  return all.find((t) => t !== 'gun' && t !== 'melee') ?? all[0];
};

/** Other words people search for, with the ones the catalogue uses. */
const ALSO: Record<string, string> = {
  laser: 'beam', cannon: 'gun', rifle: 'gun', turret: 'gun', artillery: 'gun', rocket: 'missile', torpedo: 'missile', sword: 'blade', katana: 'blade', axe: 'blade', knife: 'blade',
  hammer: 'blunt', mace: 'blunt', helmet: 'head', horn: 'antenna', body: 'chassis hull', foot: 'leg', hand: 'arm', jetpack: 'backpack', engine: 'drive thrust', thruster: 'thrust drive', generator: 'core reactor',
};
/** What a search looks for: for every word typed, the ways to say it. Batteries, torpedoes and knives lose their plural first. */
const senses = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean).map((word) => {
  const forms = word.length > 3 ? [word, ...([[/s$/, ''], [/ies$/, 'y'], [/oes$/, 'o'], [/ves$/, 'fe']] as const).map(([end, one]) => word.replace(end, one))] : [word];
  return [...forms, ...forms.flatMap((f) => (Object.hasOwn(ALSO, f) ? ALSO[f]!.split(' ') : []))];
});

function describe(lab: Lab, p: PartDef, current?: string): HTMLElement[] {
  const { registry, stats } = lab.config;
  const base = current ? registry.get(current)?.stats ?? {} : {}, on = p.id === current;
  return [
    h('b', {}, p.name), h('p', {}, p.blurb),
    h('div', { class: 'deltas' }, ...[...new Set([...Object.keys(p.stats ?? {}), ...Object.keys(base)])].flatMap((k) => {
      const v = p.stats?.[k] ?? 0, d = v - (base[k] ?? 0), shown = on ? v : d;
      if (!shown) return [];
      const stat = stats.find((s) => s.key === k), show = shown * (stat?.cost ? -1 : 1);
      const better = k === 'mass' ? d < 0 : d > 0;
      return [h('span', { class: on ? '' : better ? 'up' : 'down' }, `${stat?.label ?? k.toUpperCase()} ${!on && show > 0 ? '+' : ''}${Number(show.toFixed(1))}`)];
    })),
  ];
}

function partsTab(lab: Lab): HTMLElement[] {
  const { session, config, filter } = lab;
  const { registry, rootKind } = config;
  const path = session.selected, socket = path ? findSocket(session.resolved, path) : undefined;
  const accepts = lab.accepts();
  const current = socket ? socket.child?.node.part : session.resolved.node.part;
  const all = registry.fitting(accepts);

  const wanted = senses(filter.text);
  const finds = (text: string) => wanted.every((ways) => ways.some((w) => text.toLowerCase().includes(w)));
  const heading = (p: PartDef) => `${p.name} ${lab.kind(p.kind).label} ${words(lab, p).join(' ')}`;
  const matches = (p: PartDef) => finds(`${heading(p)} ${p.blurb}`);
  const order = (p: PartDef) => `${duty(lab, p) ?? '~'} ${p.name}`;
  const list = all.filter((p) => matches(p) && (!filter.tag || words(lab, p).includes(filter.tag))).sort((a, b) => order(a).localeCompare(order(b)));

  const info = h('div', { class: 'info' });
  const now = current ? registry.get(current) : undefined;
  const rest = () => info.replaceChildren(...(now ? describe(lab, now, current) : [h('p', {}, 'Nothing is mounted here.')]));
  rest();
  const card = (p: PartDef, run: () => void, on = false, where = duty(lab, p)) => {
    const pic = h('div', { class: 'thumb' });
    void lab.stage.thumbnail(p.id, 96).then((c) => pic.replaceChildren(copyCanvas(c), where ? h('i', {}, where) : ''));
    const c = h('button', { class: `card ${on ? 'on' : ''}`, title: p.blurb, onclick: run }, pic, h('span', { class: /\S{12}/.test(p.name) ? 'long' : '' }, p.name));
    c.onmouseenter = c.onfocus = () => info.replaceChildren(...describe(lab, p, current));
    return c;
  };

  const search = h('input', { class: 'search', placeholder: 'Search every part', value: filter.text, 'aria-label': 'Search parts' });
  search.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') search.blur(); };
  search.oninput = () => {
    filter.text = search.value;
    const at = search.selectionStart ?? 99;
    lab.renderPanel();
    const again = document.querySelector<HTMLInputElement>('.panel-body .search');
    again?.focus();
    again?.setSelectionRange(at, at);
  };
  // A chip for every tag that would split the list.
  const tags = new Map<string, number>();
  for (const t of all.flatMap((p) => words(lab, p))) tags.set(t, (tags.get(t) ?? 0) + 1);
  const useful = [...tags].filter(([t, n]) => t === filter.tag || (n > 1 && n < all.length)).map(([t]) => t);
  const isStyle = (t: string) => config.styles?.includes(t) ?? false;
  useful.sort((a, b) => Number(isStyle(a)) - Number(isStyle(b)) || a.localeCompare(b));
  const chips = h('div', { class: 'chips filters' }, ...useful.map((t) => h('button', { class: `chip ${t === filter.tag ? 'on' : ''}`, onclick: () => { filter.tag = filter.tag === t ? '' : t; lab.renderPanel(); } }, t.toUpperCase())));

  const grid = h('div', { class: 'grid', onmouseleave: rest },
    socket?.def.optional && h('button', { class: `card none ${current ? '' : 'on'}`, onclick: () => lab.mount(path, null) }, h('div', { class: 'thumb' }, '∅'), h('span', {}, 'NOTHING')),
    list.map((p) => card(p, () => lab.mount(path, p.id), p.id === current)));

  // Matches that go on another mount of this build. Clicking one takes you there.
  const elsewhere = filter.text.trim().length > 1 ? registry.all().filter((p) => !accepts.includes(p.kind) && matches(p)).sort((a, b) => Number(finds(heading(b))) - Number(finds(heading(a)))).flatMap((p) => {
    const spots = [...walk(session.resolved)].flatMap((n) => n.sockets.filter((s) => s.def.accepts.includes(p.kind)));
    const spot = spots.find((s) => !s.child) ?? spots[0];
    return spot || p.kind === rootKind ? [card(p, () => { lab.select(spot?.path ?? ''); lab.mount(spot?.path ?? '', p.id); }, false, lab.kind(p.kind).label)] : [];
  }) : [];

  const odd = path ? session.oddTwin(path) : null, group = current && session.group(path).length > 1 && socket?.def.group;
  const wide = (text: string, hint: string, onclick: () => void) => h('button', { class: 'wide', title: hint, onclick }, text);
  return [
    title(lab.mountName(path), accepts.map((k) => lab.kind(k).jp).filter(Boolean).join('・')),
    info,
    ...(group ? [wide(`COPY TO ALL ${group.toUpperCase()}`, 'Put this part on every mount of the group', () => session.mountGroup(path, current))] : []),
    ...(odd ? [current ? wide('COPY TO THE OTHER SIDE', 'The two sides differ. This makes them match.', () => session.mirror(path)) : wide('COPY FROM THE OTHER SIDE', 'Mount the same part here', () => session.mirror(odd))] : []),
    ...(now && findNode(session.resolved, path)?.sockets.length ? [wide(`FIT STANDARD ${now.name} KIT`, 'Put back everything this part comes with', () => session.refit(path))] : []),
    search,
    ...(all.length > 8 && useful.length ? [chips] : []),
    grid,
    ...(list.length ? [] : [h('p', { class: 'hint' }, 'Nothing for this mount matches.')]),
    ...(elsewhere.length ? [h('div', { class: 'sub' }, 'On other mounts'), h('div', { class: 'grid', onmouseleave: rest }, elsewhere.slice(0, 24))] : []),
  ];
}

/* --------------------------------------- TUNE ------------------------------------ */

function tuneTab(lab: Lab): HTMLElement[] {
  const { session } = lab;
  const path = session.selected;
  const node = findNode(session.resolved, path);
  const def = lab.part(node);
  if (!node || !def) return [title('EMPTY MOUNT'), h('p', { class: 'hint' }, 'Nothing is mounted here. Pick something in PARTS first.')];
  const values = resolveParams(def.params, node.node.params);
  const fields = Object.entries(def.params ?? {}).map(([key, d]) => {
    if (d.type === 'range') return slider({ label: d.label, min: d.min, max: d.max, step: d.step, value: values[key] as number, set: (v) => session.setParam(path, key, v) });
    if (d.type === 'toggle') return toggleField(d.label, values[key] as boolean, (v) => session.setParam(path, key, v));
    return choiceField(d.label, d.options.map((o) => [o, o.toUpperCase()] as const), values[key] as string, (v) => session.setParam(path, key, v));
  });
  return [
    title(def.name, lab.mountName(path)),
    h('p', { class: 'hint' }, def.blurb),
    ...(fields.length
      ? [...fields, h('div', { class: 'actions' }, h('button', { onclick: () => session.rollParams(path) }, 'ROLL SHAPE'), h('button', { onclick: () => session.resetParams(path) }, 'DEFAULTS'))]
      : [h('p', { class: 'hint' }, 'This part has no adjustments.')]),
  ];
}

/* --------------------------------------- RIG ------------------------------------- */

function rigTab(lab: Lab): HTMLElement[] {
  const { session, stage, config } = lab;
  const { controls } = stage;
  const poses = h('div', { class: 'chips big' }, ...config.poses.map((p) => h('button', { class: `chip ${p.id === lab.pose().id ? 'on' : ''}`, onclick: () => session.setPose(p.id) }, p.name)));
  const node = findNode(session.resolved, session.selected);
  // The selected part's joints, or every joint when it has none.
  const own = stage.unit.byPath.get(session.selected)?.joints.filter((j) => !j.def.hidden) ?? [];
  const list = own.length ? own : stage.unit.instances.flatMap((i) => i.joints.filter((j) => !j.def.hidden && (i.side !== 'R' || !session.symmetric)));
  let lastPath: string | null = null;
  const joints = list.flatMap((j) => {
    const { path, node: n } = j.inst;
    const head = path !== lastPath ? [h('div', { class: 'sub' }, lab.mountName(path))] : [];
    lastPath = path;
    const set = n.joints?.[j.def.channel];
    const base = stage.unit.stance(j, { pose: stage.pose, groundKinds: config.groundKinds });
    return [...head, slider({
      label: j.def.label, min: j.def.min, max: j.def.max, step: j.def.slide ? 0.01 : 1, value: set ?? base,
      format: (v) => (j.def.slide ? v.toFixed(2) : `${Math.round(v)}°`),
      reset: { changed: set !== undefined, run: () => { session.setJoints([{ path, channel: j.def.channel, value: null }], ''); return base; } },
      set: (v) => session.setJoints([{ path, channel: j.def.channel, value: v }], `joint:${path}:${j.def.channel}`),
    })];
  });
  return [
    title('POSE', '姿勢'), poses,
    toggleField('Idle motion', controls.idle, (v) => { controls.idle = v; }),
    choiceField('Animate on', [['0', 'SMOOTH'], ['24', 'ONES'], ['12', 'TWOS'], ['8', 'THREES']], String(controls.fps), (v) => { controls.fps = Number(v); }),
    toggleField('Puppet: drag limbs to bend them', controls.puppet, () => lab.flip('puppet')),
    title(own.length ? `JOINTS: ${lab.part(node)?.name ?? ''}` : 'ALL JOINTS', '', h('button', { class: 'tiny', onclick: () => { session.clearJoints(); lab.renderPanel(); } }, 'RESET ALL')),
    ...(joints.length ? joints : [h('p', { class: 'hint' }, 'No movable joints on this build.')]),
  ];
}

/* -------------------------------------- PAINT ------------------------------------ */

function paintTab(lab: Lab): HTMLElement[] {
  const { session, config, stage, partOnly } = lab;
  const { livery, emblem } = session.bp, { selected } = session;
  const node: ResolvedNode | undefined = findNode(session.resolved, selected);
  const own = node?.node.paint ?? {}, worn = paintAt(session.resolved, selected);
  const where = lab.mountName(selected), both = session.symmetric && !!lab.twin(selected);
  const scope = (text: string, on: boolean, value: boolean) => h('button', { class: `chip ${on ? 'on' : ''}`, onclick: () => { lab.partOnly = value; lab.renderPanel(); } }, text);
  const clear = h('button', { class: 'tiny', hidden: !partOnly || !Object.keys(own).length, onclick: () => { session.clearPaint(selected); lab.renderPanel(); } }, 'CLEAR');
  const liveries = h('div', { class: 'liveries' }, ...config.liveries.map((l) =>
    h('button', { class: JSON.stringify(l.livery) === JSON.stringify(livery) ? 'on' : '', title: l.name, onclick: () => { session.setLivery(l.livery); lab.renderPanel(); } },
      h('div', { class: 'strip' }, ...(['primary', 'secondary', 'tertiary', 'glow', 'energy'] as const).map((s) => h('i', { style: `background:${l.livery.colors[s] ?? DEFAULT_COLORS[s]}` }))), h('span', {}, l.name))));
  const colours = h('div', { class: 'colours' }, ...COLOR_SLOTS.map(([slot, label]) => {
    const value = (partOnly ? worn[slot] : undefined) ?? livery.colors[slot] ?? DEFAULT_COLORS[slot];
    const i = h('input', { type: 'color', value, 'aria-label': label });
    const field = h('label', { class: own[slot] && partOnly ? 'own' : '' }, i, h('span', {}, label));
    i.oninput = () => { session.setColor(slot, i.value, partOnly); if (partOnly) { field.className = 'own'; clear.hidden = false; } };
    return field;
  }));
  const amount = (label: string, key: 'patternAmount' | 'circuit' | 'wear' | 'grime') =>
    slider({ label, min: 0, max: 1, step: 0.01, value: livery[key], set: (v) => session.setLivery({ [key]: v }, `livery:${key}`) });
  const badged = stage.unit.instances.some((i) => i.template.marks.has('emblem'));
  return [
    title('LIVERY', '塗装'), liveries,
    title('COLOURS', '', clear),
    h('div', { class: 'chips' }, scope('WHOLE UNIT', !partOnly, false), scope(`${where.replace(/ [LR]$/, '').toUpperCase()}${both ? ' L + R' : / [LR]$/.exec(where)?.[0] ?? ''}`, partOnly, true)),
    h('p', { class: 'hint' }, partOnly ? 'Only the selected part and what is mounted on it.' : 'Select a part and switch to it here to paint it by itself.'),
    colours,
    title('PATTERN', '迷彩'),
    choiceField('Camouflage', PATTERNS.map((p) => [p, p.toUpperCase()] as const), livery.pattern, (pattern) => session.setLivery({ pattern })),
    amount('Coverage', 'patternAmount'), amount('Circuit traces', 'circuit'), amount('Chipped paint', 'wear'), amount('Grime', 'grime'),
    title('MARKINGS', '標識'),
    choiceField('Emblem', Object.keys(EMBLEMS).map((e) => [e, e.toUpperCase()] as const), emblem, (e) => session.setMeta({ emblem: e })),
    h('p', { class: 'hint' }, badged ? 'The hull number and name at the top of the screen are stencilled on the armour.' : 'No part of this build carries an emblem. Shoulders, flags and shields often do.'),
  ];
}

/* -------------------------------------- VISUAL ----------------------------------- */

function visualTab(lab: Lab): HTMLElement[] {
  const { stage, config } = lab, { look, controls } = stage;
  const num = (label: string, key: { [K in keyof Look]: Look[K] extends number ? K : never }[keyof Look], min: number, max: number, step = 0.01) =>
    slider({ label, min, max, step, value: look[key], set: (v) => { look[key] = v; if (key === 'pixel') stage.resize(); } });
  return [
    title('BACKDROP', '背景'),
    choiceField('Scene', Object.entries(BACKGROUNDS).map(([id, b]) => [id, b.label] as const), look.background, (v) => { look.background = v; lab.renderPanel(); }),
    ...(hasDeck(look.background) ? [toggleField('Holographic deck', look.floor, (v) => { look.floor = v; })] : [h('p', { class: 'hint' }, 'There is no deck out here.')]),
    ...(config.scenery && hasDeck(look.background) ? [toggleField(config.scenery.name, controls.scenery, (v) => { controls.scenery = v; })] : []),
    title('FILM', '画質'),
    choiceField('Stock', Object.entries(FILMS).map(([id, f]) => [id, f.label] as const), look.film, (v) => { look.film = v as Look['film']; look.dither = FILMS[look.film].dither; stage.clearThumbnails(); lab.renderPanel(); }),
    num('Pixel size', 'pixel', 1, 8, 0.5), num('Dither', 'dither', 0, 1.5), num('Colour levels', 'levels', 4, 48, 1), num('Glow', 'bloom', 0, 2),
    num('Contrast', 'contrast', 0.7, 1.5), num('Saturation', 'saturation', 0, 1.8),
    title('INK AND LIGHT', '線画'),
    num('Ink lines', 'outline', 0, 1), num('Panel lines', 'panels', 0, 1.5), num('Occlusion', 'ao', 0, 1.8), num('Metal shine', 'gloss', 0, 1.6), num('Rim light', 'rim', 0, 1.6),
    num('Light angle', 'lightYaw', -180, 180, 1), num('Light height', 'lightPitch', 5, 85, 1),
    toggleField('Light follows camera', look.lightFollow, (v) => { look.lightFollow = v; }),
    title('TUBE', '走査線'),
    num('Scanlines', 'scan', 0, 1), num('Film grain', 'grain', 0, 1.5), num('Colour fringe', 'chroma', 0, 3), num('Screen curve', 'curve', 0, 1), num('Vignette', 'vignette', 0, 1),
    h('div', { class: 'actions' }, h('button', { onclick: () => lab.resetLook() }, 'RESET LOOK')),
  ];
}

export const panels: Record<Tab, Panel> = { PARTS: partsTab, TUNE: tuneTab, RIG: rigTab, PAINT: paintTab, VISUAL: visualTab };

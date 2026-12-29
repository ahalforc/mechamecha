import * as THREE from 'three';
import { SLOTS, type Slot } from '#engine';
import { STYLES, type Style } from '../content/cities.ts';
import type { Flora } from '../content/sites.ts';
import { dice, type Plot } from '../game/plan.ts';

/**
 * Ordinary houses, by the thousand. They do not go through the part builder: a house is a few boxes with a number on
 * every wall that says which facade it has, and the shader in `game/ground.ts` draws the windows. That makes a street
 * cheap enough that a whole quarter can stand in one mesh, and still come down house by house.
 */

/** Windows of each style: width of one bay, height of one storey (a person is 0.62 tall), and the share of the bay that is glass. */
export const FACADES: Record<Style, readonly [bay: number, storey: number, wide: number, tall: number]> = {
  glass: [1, 1, 0.9, 0.74], office: [1.4, 1, 0.84, 0.48], deco: [0.9, 1, 0.46, 0.64], brick: [1.05, 1.05, 0.42, 0.56], mansard: [1, 1.2, 0.42, 0.68], house: [1.5, 1.25, 0.42, 0.5],
  slab: [1, 0.95, 0.6, 0.46], neon: [1.2, 1.1, 0.7, 0.5], shack: [1.6, 1.3, 0.34, 0.42], flat: [1.25, 1.05, 0.5, 0.46], terrace: [1.2, 1.15, 0.4, 0.58],
};
/** The number on a wall. Parts can use it too: `b.box(size, { circuit: facade('glass'), panel: 1 })`. */
export const facade = (style: Style, own = 0.5) => 2 + STYLES.indexOf(style) + Math.min(0.98, Math.max(0.01, own));

const S = Object.fromEntries(SLOTS.map((s, i) => [s, i])) as Record<Slot, number>;
const DEEP = 5;
type Walls = readonly [slot: Slot, bias?: number];

/** Pours boxes and roofs straight into vertex lists. */
export class Mason {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; dat: number[] = [];
  /** Goes on every bare wall. 1 is for what a camera behind somebody small may look through. */
  tag = 0;
  private x = 0; private y = 0; private z = 0; private c = 1; private s = 0;

  /** Everything after this is relative to here. */
  stand(x: number, y: number, z: number, turn: number) { this.x = x; this.y = y; this.z = z; this.c = Math.cos(turn); this.s = Math.sin(turn); }
  get count() { return this.pos.length / 3; }

  /** A flat piece with its corners against the clock. `uv` in windows. */
  face(p: readonly (readonly [number, number, number])[], slot: number, bias: number, mark = this.tag, uv: readonly (readonly [number, number])[] = []) {
    const { c, s } = this, w = p.map(([x, y, z]) => [this.x + c * x + s * z, this.y + y, this.z + c * z - s * x] as const), [a, b, d] = w as [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let i = 1; i + 1 < w.length; i++) for (const k of [0, i, i + 1]) { this.pos.push(...w[k]!); this.nor.push(nx, ny, nz); this.uv.push(...(uv[k] ?? [w[k]![0], w[k]![2]])); this.dat.push(slot, bias, mark, -1); }
  }

  /** A box from `y0` to `y1`, `taper` times as wide at the top. With a style it gets windows. */
  box(w: number, d: number, y0: number, y1: number, [slot, bias = 0]: Walls, style: Style | null = null, own = 0.5, o: { x?: number; z?: number; taper?: number; roof?: Slot | null } = {}) {
    const { x = 0, z = 0, taper = 1, roof = 'frame' } = o, a = w / 2, b = d / 2, A = a * taper, B = b * taper, k = style ? FACADES[style] : null, mark = style ? facade(style, own) : 0;
    const rows = k ? Math.max(1, Math.round((y1 - Math.max(0, y0)) / k[1])) : 0, below = k && y0 < 0 ? (y0 / (y1 || 1)) * rows : 0;
    const wall = (p: readonly (readonly [number, number, number])[], len: number) => { const n = k ? Math.max(1, Math.round(len / k[0])) : 0; this.face(p, S[slot], bias, mark, k ? [[0, below], [n, below], [n, rows], [0, rows]] : []); };
    wall([[x - a, y0, z + b], [x + a, y0, z + b], [x + A, y1, z + B], [x - A, y1, z + B]], w);
    wall([[x + a, y0, z - b], [x - a, y0, z - b], [x - A, y1, z - B], [x + A, y1, z - B]], w);
    wall([[x + a, y0, z + b], [x + a, y0, z - b], [x + A, y1, z - B], [x + A, y1, z + B]], d);
    wall([[x - a, y0, z - b], [x - a, y0, z + b], [x - A, y1, z + B], [x - A, y1, z - B]], d);
    if (roof && taper > 0.01) this.face([[x - A, y1, z + B], [x + A, y1, z + B], [x + A, y1, z - B], [x - A, y1, z - B]], S[roof], bias - 0.2);
  }

  /** A pitched roof with its ridge along Z. */
  gable(w: number, d: number, y: number, h: number, slot: Slot, wall: Slot, o: { x?: number; z?: number; bias?: number } = {}) {
    const { x = 0, z = 0, bias = 0 } = o, a = w / 2, b = d / 2, t = y + h;
    this.face([[x + a, y, z + b], [x + a, y, z - b], [x, t, z - b], [x, t, z + b]], S[slot], bias);
    this.face([[x - a, y, z - b], [x - a, y, z + b], [x, t, z + b], [x, t, z - b]], S[slot], bias);
    this.face([[x - a, y, z + b], [x + a, y, z + b], [x, t, z + b]], S[wall], 0);
    this.face([[x + a, y, z - b], [x - a, y, z - b], [x, t, z - b]], S[wall], 0);
  }

  /** A drum with a point or a flat top. */
  drum(r: number, y0: number, y1: number, slot: Slot, o: { x?: number; z?: number; top?: number; sides?: number; bias?: number } = {}) {
    const { x = 0, z = 0, top = 1, sides = 6, bias = 0 } = o, at = (i: number, k: number, y: number) => { const a = (i / sides) * Math.PI * 2; return [x + Math.sin(a) * r * k, y, z + Math.cos(a) * r * k] as const; };
    for (let i = 0; i < sides; i++) this.face(top > 0.02 ? [at(i, 1, y0), at(i + 1, 1, y0), at(i + 1, top, y1), at(i, top, y1)] : [at(i, 1, y0), at(i + 1, 1, y0), [x, y1, z]], S[slot], bias);
    if (top > 0.02) this.face(Array.from({ length: sides }, (_, i) => at(i, top, y1)), S[slot], bias);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, data, size] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['aDat', this.dat, 4]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    g.computeBoundingSphere();
    return g;
  }
}

const pick = <T,>(k: number, list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(k * list.length))]!;

/** Builds one house. What it looks like follows from its style and its dice. */
export function house(m: Mason, p: Plot) {
  const { w, d, h, style, dice: own } = p, r = (n: number) => dice(Math.floor(own * 1e6), n, 3, 5), side = Math.min(w, d);
  m.stand(p.x, p.y, p.z, p.turn);
  /** Machines, stairs and tanks on a flat roof. */
  const clutter = (y: number, a: number, b: number, tank = false) => {
    m.box(a * 0.36, b * 0.3, y, y + 1.3 + r(20), ['joint', -0.3], null, 0, { x: (r(21) - 0.5) * a * 0.5, z: (r(22) - 0.5) * b * 0.5 });
    if (tank) { const x = (r(23) - 0.5) * a * 0.6, z = (r(24) - 0.5) * b * 0.6; m.drum(0.9, y + 1, y + 2.6, 'hazard', { x, z, bias: -1.2 }); m.drum(1, y + 2.6, y + 3.4, 'frame', { x, z, top: 0 }); m.box(1, 1, y, y + 1, ['dark'], null, 0, { x, z, roof: null }); }
    else if (r(25) > 0.5) m.box(0.8, 0.8, y, y + 0.9, ['steel'], null, 0, { x: (r(26) - 0.5) * a * 0.7, z: (r(27) - 0.5) * b * 0.7 });
  };
  const mast = (y: number, l: number) => { m.box(0.24, 0.24, y, y + l, ['steel'], null, 0, { roof: null }); m.box(0.4, 0.4, y + l, y + l + 0.4, ['heat']); };

  if (style === 'glass') {
    const wall: Walls = [pick(r(1), ['steel', 'joint', 'secondary', 'white'] as const), r(2) * 0.8 - 0.5], cut = r(3) > 0.55 ? 0.6 + r(4) * 0.25 : 1;
    m.box(w * 1.06, d * 1.06, -DEEP, 1.6, ['joint', -0.4]);
    m.box(w, d, 1.6, h * cut, wall, 'glass', own);
    if (cut < 1) m.box(w * 0.72, d * 0.72, h * cut, h, wall, 'glass', r(5));
    const k = cut < 1 ? 0.72 : 1;
    if (r(6) > 0.6) m.box(w * k, d * k, h, h + 2.4, ['frame'], null, 0, { taper: 0.7 }); else clutter(h, w * k, d * k);
    if (h > 34) mast(h, 3 + r(7) * 6);
  } else if (style === 'office') {
    m.box(w, d, -DEEP, h, [pick(r(1), ['joint', 'white', 'tertiary', 'steel'] as const), r(2) - 0.6], 'office', own);
    m.box(w * 0.94, d * 0.94, h, h + 0.7, ['frame'], null, 0);
    clutter(h + 0.7, w, d);
  } else if (style === 'deco') {
    const wall: Walls = [pick(r(1), ['tertiary', 'white', 'primary', 'joint'] as const), r(2) * 0.8 - 0.4], a = h * (0.45 + r(3) * 0.15), b = h * (0.76 + r(4) * 0.08);
    m.box(w, d, -DEEP, a, wall, 'deco', own);
    m.box(w * 0.78, d * 0.78, a, b, wall, 'deco', r(5));
    m.box(w * 0.54, d * 0.54, b, h, wall, 'deco', r(6));
    if (h > 26) { m.box(w * 0.4, d * 0.4, h, h + 2.6, [pick(r(7), ['gold', 'trim', 'steel'] as const)], null, 0, { taper: 0.2 }); mast(h + 2.4, 2 + r(8) * 4); } else clutter(h, w * 0.54, d * 0.54, r(9) > 0.4);
  } else if (style === 'brick') {
    m.box(w, d, -DEEP, h, [pick(r(1), ['primary', 'primary', 'hazard', 'tertiary'] as const), r(2) * 1.2 - 1], 'brick', own);
    m.box(w * 1.05, d * 1.05, h, h + 0.5, ['white', -0.8]);
    clutter(h + 0.5, w, d, r(3) > 0.45);
  } else if (style === 'mansard') {
    const wall: Walls = ['white', r(2) * 0.8 - 0.7];
    m.box(w, d, -DEEP, h, wall, 'mansard', own, { roof: null });
    m.box(w * 1.04, d * 1.01, h, h + 0.35, ['white', 0.2], null, 0, { roof: null });
    m.box(w * 1.01, d * 0.99, h + 0.35, h + 2.7, ['secondary', r(3) * 0.6 - 0.3], 'mansard', r(4), { taper: 0.78, roof: 'steel' });
    for (const x of [-0.3, 0.32]) m.box(0.7, 1.5, h + 1.8, h + 3.9, ['hazard', -1], null, 0, { x: w * x, z: (r(5 + x) - 0.5) * d * 0.6 });
  } else if (style === 'house') {
    const wall = pick(r(1), ['white', 'tertiary', 'primary', 'trim', 'white', 'gold'] as const), pitch = side * (0.24 + r(3) * 0.14);
    m.box(w * 0.88, d * 0.96, -DEEP, h - pitch, [wall, r(2) - 0.5], 'house', own, { roof: null });
    if (r(4) > 0.35) m.gable(w * 0.96, d, h - pitch, pitch, pick(r(5), ['secondary', 'frame', 'secondary'] as const), wall, { bias: r(6) * 0.6 - 0.3 });
    else { m.box(w * 0.92, d, h - pitch, h - pitch + 0.45, ['white']); clutter(h - pitch + 0.45, w * 0.8, d * 0.8); }
    m.box(w * 0.3, 1, 0, (h - pitch) * 0.86, [wall, 0.3], 'house', r(7), { z: d * 0.5, x: w * (r(8) > 0.5 ? 0.2 : -0.2) });
  } else if (style === 'slab') {
    const wall: Walls = [pick(r(1), ['white', 'tertiary', 'joint', 'white'] as const), r(2) - 0.8], lane = pick(r(3), ['trim', 'hazard', 'secondary', 'gold'] as const);
    m.box(w * 0.98, d * 0.98, -DEEP, 2.4, ['joint', -0.5], 'neon', r(4));
    m.box(w * 0.92, d * 0.52, 2.4, h, wall, 'slab', own);
    m.box(w * 0.5, d * 0.92, 2.4, h - 0.6, wall, 'slab', r(5));
    for (const x of [-1, 1]) m.box(0.5, d * 0.54, 2.4, h + 0.5, [lane, -0.6], null, 0, { x: x * w * 0.46 });
    clutter(h, w * 0.7, d * 0.5);
  } else if (style === 'neon') {
    m.box(w, d, -DEEP, h, [pick(r(1), ['joint', 'white', 'frame', 'tertiary'] as const), r(2) - 0.8], 'neon', own);
    clutter(h, w, d, r(3) > 0.7);
    const glow = ['glow', 'heat', 'energy', 'light'] as const;
    const tall = Math.min(h * 0.62, 9), y = h * 0.94 - tall;
    m.box(1.1, 0.4, y, y + tall, [pick(r(4), glow), -0.6], null, 0, { x: w * (r(5) > 0.5 ? 0.42 : -0.42), z: d * 0.5 + 0.5 });
    m.box(0.4, 1.1, y * 0.7, y * 0.7 + tall * 0.7, [pick(r(6), glow), -0.8], null, 0, { x: w * 0.5 + 0.5, z: d * (r(7) - 0.5) * 0.7 });
    if (r(8) > 0.45) { const s = pick(r(9), glow); m.box(w * 0.7, 0.3, h + 0.8, h + 3.4, [s, -0.9], null, 0, { z: d * 0.36 }); for (const x of [-0.28, 0.28]) m.box(0.16, 0.16, h, h + 0.8, ['dark'], null, 0, { x: w * x, z: d * 0.36, roof: null }); }
  } else if (style === 'shack') {
    const walls = ['primary', 'trim', 'gold', 'white', 'hazard', 'tertiary', 'glow'] as const, a = h * (0.45 + r(1) * 0.2);
    const wall = (k: number): Walls => { const s = pick(r(k), walls); return s === 'glow' ? ['trim', 0.8] : [s, r(k + 9) - 0.6]; };
    m.box(w * 0.98, d * 0.98, -DEEP, a, wall(2), 'shack', own, { roof: 'joint' });
    m.box(w * 0.7, d * 0.74, a, h, wall(3), 'shack', r(4), { x: w * 0.12 * (r(5) > 0.5 ? 1 : -1), z: d * 0.1 * (r(6) > 0.5 ? 1 : -1), roof: r(7) > 0.5 ? 'hazard' : 'joint' });
    if (r(8) > 0.5) m.drum(0.55, a, a + 1, 'glass', { x: -w * 0.32, z: -d * 0.32 });
  } else if (style === 'flat') {
    m.box(w, d, -DEEP, h, [pick(r(1), ['tertiary', 'white', 'tertiary', 'joint'] as const), r(2) - 0.6], 'flat', own);
    m.box(w * 1.02, d * 1.02, h, h + 0.6, ['joint', -0.4]);
    for (let i = 1; i <= Math.min(4, Math.floor(h / 4)); i++) m.box(w * 0.6, 0.6, i * 3.2, i * 3.2 + 0.5, ['white', -0.4], null, 0, { z: d * 0.5 + 0.2 });
    clutter(h + 0.6, w, d, r(3) > 0.7);
  } else {
    const pitch = side * 0.26;
    m.box(w * 0.9, d, -DEEP, h - pitch, [pick(r(1), ['primary', 'primary', 'white', 'hazard'] as const), r(2) - 0.8], 'terrace', own, { roof: null });
    m.gable(w * 0.94, d, h - pitch, pitch, 'secondary', 'primary', { bias: r(3) * 0.5 - 0.2 });
    m.box(1.1, 0.8, h - pitch, h + 0.9, ['hazard', -1], null, 0, { x: w * 0.22, z: d * 0.36 });
  }
}

/** What is left of a house, in no more vertices than it had. */
export function rubble(m: Mason, p: Plot, most: number) {
  m.stand(p.x, p.y, p.z, p.turn);
  const r = (n: number) => dice(Math.floor(p.dice * 1e6), n, 11, 7);
  for (let i = 0; i < Math.min(5, Math.floor(most / 30)); i++) m.box(p.w * (0.25 + r(i) * 0.35), p.d * (0.25 + r(i + 9) * 0.3), -DEEP, 0.4 + r(i + 18) * 1.3, [i % 2 ? 'joint' : 'dark', -0.9 - r(i + 40)], null, 0, { x: (r(i + 27) - 0.5) * p.w * 0.7, z: (r(i + 36) - 0.5) * p.d * 0.7, taper: 0.55 + r(i + 5) * 0.3, roof: 'joint' });
}

export function tree(m: Mason, x: number, y: number, z: number, k: number, palm = false) {
  const h = palm ? 3.6 + k * 1.8 : 2.4 + k * 1.9;
  m.stand(x, y, z, k * 6);
  m.tag = 1;
  if (palm) {
    m.drum(0.16, -0.5, h, 'hazard', { sides: 3, bias: -1.6, top: 0.7 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, c = Math.sin(a), e = Math.cos(a), leaf = [[0, h, 0], [c * 1.1 + e * 0.35, h + 0.3, e * 1.1 - c * 0.35], [c * 2, h - 0.7, e * 2]] as const, bias = (i % 2) * 0.5 - 0.4;
      // Leaves are seen from below as well.
      m.face(leaf, S.trim, bias); m.face([leaf[0], leaf[2], leaf[1]], S.trim, bias - 0.5);
    }
    m.tag = 0;
    return;
  }
  m.drum(0.14, -0.5, h * 0.5, 'hazard', { sides: 3, bias: -2 });
  m.drum(h * 0.3, h * 0.26, h * 0.62, 'trim', { sides: 5, top: 1.12, bias: k - 0.9 });
  m.drum(h * 0.336, h * 0.62, h * 1.04, 'trim', { sides: 5, top: 0.3, bias: k - 0.3 });
  m.tag = 0;
}

/** How tall each kind of plant grows, for `k` between 0 and 1, and how far it reaches to the side as a share of that. */
export const PLANTS: Record<Exclude<Flora, 'none'>, readonly [low: number, more: number, wide: number]> = { tree: [2.4, 1.9, 0.3], palm: [3.6, 1.8, 0.3], pine: [3, 3, 0.24], dead: [2, 2, 0.16], cactus: [1.6, 2.2, 0.2], shroom: [1.6, 3.4, 0.4], crystal: [1.2, 2.6, 0.22], coral: [1.4, 2.4, 0.34] };

/** Whatever grows on a world. */
export function plant(m: Mason, kind: Exclude<Flora, 'none'>, x: number, y: number, z: number, k: number) {
  if (kind === 'tree' || kind === 'palm') { tree(m, x, y, z, k, kind === 'palm'); return; }
  const [low, more] = PLANTS[kind], h = low + more * k, r = (n: number) => dice(Math.floor(k * 1e6), n, 7, 3);
  m.stand(x, y, z, k * 40);
  m.tag = 1;
  if (kind === 'pine') {
    m.drum(0.13, -0.5, h * 0.3, 'hazard', { sides: 3, bias: -2.2 });
    for (let i = 0; i < 3; i++) m.drum(h * (0.24 - i * 0.055), h * (0.16 + i * 0.25), h * (0.56 + i * 0.22), 'trim', { sides: 5, top: 0, bias: k - 0.9 + i * 0.35 });
  } else if (kind === 'dead') {
    m.drum(0.13, -0.5, h, 'hazard', { sides: 3, top: 0.2, bias: -2 });
    for (let i = 0; i < 3; i++) { const a = r(i) * 6.28, y0 = h * (0.35 + i * 0.17), l = h * (0.34 - i * 0.06), c = Math.sin(a), e = Math.cos(a), leaf = [[0, y0, 0], [c * l, y0 + l * 0.8, e * l], [0, y0 + 0.24, 0]] as const; m.face(leaf, S.hazard, -1.6); m.face([leaf[0], leaf[2], leaf[1]], S.hazard, -2.2); }
  } else if (kind === 'cactus') {
    m.drum(h * 0.11, -0.4, h, 'trim', { sides: 6, top: 0.75, bias: k - 0.8 });
    for (const s of [-1, 1]) if (r(s + 3) > 0.3) { const y0 = h * (0.34 + r(s + 5) * 0.2); m.box(h * 0.2, h * 0.09, y0, y0 + h * 0.09, ['trim', -0.6], null, 0, { x: s * h * 0.16, roof: 'trim' }); m.drum(h * 0.055, y0, y0 + h * 0.34, 'trim', { sides: 5, x: s * h * 0.25, top: 0.7, bias: -0.3 }); }
  } else if (kind === 'shroom') {
    m.drum(h * 0.07, -0.4, h * 0.76, 'white', { sides: 5, top: 0.7, bias: -0.8 });
    m.drum(h * 0.22, h * 0.66, h * 0.78, 'trim', { sides: 7, top: 1.8, bias: -1.2 });
    m.drum(h * 0.4, h * 0.78, h, 'trim', { sides: 7, top: 0.25, bias: k - 0.2 });
    if (k > 0.7) m.drum(h * 0.07, h * 0.94, h * 1.04, 'glow', { sides: 5, top: 0.4, bias: -1 });
  } else if (kind === 'crystal') {
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(i) * 2, out = i ? h * 0.13 : 0, tall = i ? h * (0.4 + r(i + 4) * 0.3) : h, x1 = Math.sin(a) * out, z1 = Math.cos(a) * out, w = tall * 0.12; m.drum(w, -0.4, tall * 0.74, k > 0.82 ? 'glow' : 'trim', { sides: 5, x: x1, z: z1, top: 1.15, bias: k > 0.82 ? -1.5 : i * 0.5 }); m.drum(w * 1.15, tall * 0.74, tall, k > 0.82 ? 'glow' : 'trim', { sides: 5, x: x1, z: z1, top: 0, bias: k > 0.82 ? -0.6 : i * 0.5 + 0.9 }); }
  } else {
    // Coral: fans that stand up from one foot.
    m.drum(h * 0.12, -0.4, h * 0.2, 'secondary', { sides: 5, top: 0.6 });
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(i), c = Math.sin(a), e = Math.cos(a), l = h * (0.7 + r(i + 5) * 0.4), w = h * 0.17, fan = [[0, h * 0.1, 0], [c * l * 0.45 - e * w, l, e * l * 0.45 + c * w], [c * l * 0.45 + e * w, l * 0.92, e * l * 0.45 - c * w]] as const; m.face(fan, S.trim, i * 0.3 - 0.6); m.face([fan[0], fan[2], fan[1]], S.trim, i * 0.3 - 1.1); }
    if (k > 0.75) m.drum(h * 0.09, h * 0.2, h * 0.34, 'glow', { sides: 5, top: 0.3, bias: -1 });
  }
  m.tag = 0;
}

/** A stretch of a row of crops. `tall` in metres. */
export function crops(m: Mason, x: number, y: number, z: number, turn: number, long: number, wide: number, tall: number, slot: Slot, k: number) {
  m.stand(x, y, z, turn);
  m.box(wide, long, -0.6, tall, [slot, k * 0.9 - 0.7], null, 0, { taper: 0.8, roof: slot });
}

export function car(m: Mason, x: number, y: number, z: number, turn: number, k: number) {
  m.stand(x, y + 0.02, z, turn);
  const paint = pick(k, ['white', 'steel', 'dark', 'hazard', 'gold', 'secondary', 'white', 'dark'] as const), long = k > 0.9 ? 3.4 : 1.65, tall = k > 0.9 ? 1.1 : 0.34;
  m.box(0.72, long, 0.08, tall, [paint], null, 0, { roof: paint });
  if (k <= 0.9) m.box(0.62, 0.85, tall, tall + 0.24, ['glass'], null, 0, { taper: 0.8, z: -0.08, roof: paint });
  m.box(0.6, 0.06, 0.16, 0.28, ['light', -0.5], null, 0, { z: long / 2, roof: null });
}

export function boat(m: Mason, x: number, y: number, z: number, turn: number, k: number) {
  m.stand(x, y, z, turn);
  const l = 3.4 + k * 5, w = l * 0.27;
  m.box(w * 0.8, l, -0.8, 0.55, [k > 0.5 ? 'white' : 'hazard'], null, 0, { taper: 1.15, roof: 'joint' });
  m.box(w * 0.6, l * 0.34, 0.55, 1.5 + k, ['white'], 'house', k, { z: -l * 0.16 });
  if (k > 0.35) m.drum(w * 0.14, 1.4 + k, 2.6 + k, 'hazard', { z: -l * 0.2 }); else m.face([[0, 1, -l * 0.1], [0, 1, l * 0.44], [0, 5.4, -l * 0.08]], S.white, 0.4);
}

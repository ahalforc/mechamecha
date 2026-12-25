import type { Opt, PartBuilder, Solid, V2, V3 } from '#engine';

/**
 * Shared solids for torsos, heads, crests, pelvises and legs: tapered sweeps for
 * horns, ribs and tendons, and curved shells for skirts, collars and lamellar plates.
 */

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Skins a list of convex rings into a closed solid that faces outward. */
export function skin(rings: readonly (readonly V3[])[], closed = false): Solid {
  const out: Solid = { p: [], uv: [] };
  const n = rings[0]!.length;
  const tri = (a: V3, b: V3, c: V3, ua: V2, ub: V2, uc: V2) => {
    if (len(cross(sub(b, a), sub(c, a))) < 1e-7) return;
    out.p.push(...a, ...b, ...c);
    out.uv.push(...ua, ...ub, ...uc);
  };
  const us = [0];
  const wide = rings.reduce((m, r) => (span(r) > span(m) ? r : m), rings[0]!);
  for (let j = 0; j < n; j++) us.push(us[j]! + len(sub(wide[(j + 1) % n]!, wide[j]!)));
  let v = 0;
  const count = closed ? rings.length : rings.length - 1;
  for (let i = 0; i < count; i++) {
    const r0 = rings[i]!, r1 = rings[(i + 1) % rings.length]!;
    const v1 = v + Math.max(...r0.map((p, j) => len(sub(r1[j]!, p))));
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      tri(r0[j]!, r0[k]!, r1[k]!, [us[j]!, v], [us[j + 1]!, v], [us[j + 1]!, v1]);
      tri(r0[j]!, r1[k]!, r1[j]!, [us[j]!, v], [us[j + 1]!, v1], [us[j]!, v1]);
    }
    v = v1;
  }
  if (!closed) {
    const a = rings[0]!, z = rings[rings.length - 1]!;
    for (let j = 1; j < n - 1; j++) {
      tri(a[0]!, a[j + 1]!, a[j]!, [0, 0], [us[j + 1]!, 0], [us[j]!, 0]);
      tri(z[0]!, z[j]!, z[j + 1]!, [0, 0], [us[j]!, 0], [us[j + 1]!, 0]);
    }
  }
  let vol = 0;
  const p = out.p;
  for (let i = 0; i < p.length; i += 9) {
    vol += p[i]! * (p[i + 4]! * p[i + 8]! - p[i + 5]! * p[i + 7]!) - p[i + 1]! * (p[i + 3]! * p[i + 8]! - p[i + 5]! * p[i + 6]!) + p[i + 2]! * (p[i + 3]! * p[i + 7]! - p[i + 4]! * p[i + 6]!);
  }
  if (vol < 0) {
    for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]!; p[i + 3 + k] = p[i + 6 + k]!; p[i + 6 + k] = t; }
    for (let i = 0; i < out.uv.length; i += 6) for (let k = 0; k < 2; k++) { const t = out.uv[i + 2 + k]!; out.uv[i + 2 + k] = out.uv[i + 4 + k]!; out.uv[i + 4 + k] = t; }
  }
  return out;
}

const span = (r: readonly V3[]) => r.reduce((a, p, j) => a + len(sub(r[(j + 1) % r.length]!, p)), 0);

const catmull = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** Path point for `sweep`: position, radius, and optionally a second radius along `up`. */
export type Node = readonly [x: number, y: number, z: number, r: number, r2?: number];

/** Interpolates path nodes. Handy for placing things along the same curve a sweep follows. */
export function along(nodes: readonly Node[], t: number): { at: V3; r: number; r2: number; dir: V3 } {
  const n = nodes.length - 1;
  const f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), u = f - i;
  const g = (k: number) => nodes[Math.min(n, Math.max(0, k))]!;
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  const c3 = (k: 0 | 1 | 2, w: number) => catmull(a[k], b[k], c[k], d[k], w);
  const lin = (x: number, y: number) => x + (y - x) * u;
  const e = 0.01, lo = Math.max(0, u - e), hi = Math.min(1, u + e);
  return {
    at: [c3(0, u), c3(1, u), c3(2, u)],
    r: lin(b[3], c[3]), r2: lin(b[4] ?? b[3], c[4] ?? c[3]),
    dir: unit([c3(0, hi) - c3(0, lo), c3(1, hi) - c3(1, lo), c3(2, hi) - c3(2, lo)]),
  };
}

export interface SweepOpts {
  seg?: number;
  /** Rings per path segment. */
  steps?: number;
  /** Reference direction: `r2` is measured along it, `r` across it. */
  up?: V3;
  /** 2 = ellipse, 1 = diamond (keeled horn), 4 = boxy. */
  k?: number;
}

/** Tapered, curved limb through path nodes: horns, ribs, claws, tendons, tentacles. */
export function sweep(b: PartBuilder, nodes: readonly Node[], o: Opt & SweepOpts = {}) {
  const seg = o.seg ?? 6, steps = o.steps ?? 3, up = unit(o.up ?? [0.21, 0.13, 0.97]), k = o.k ?? 2;
  const total = (nodes.length - 1) * steps;
  const rings: V3[][] = [];
  for (let i = 0; i <= total; i++) {
    const { at, r, r2, dir } = along(nodes, i / total);
    let side = cross(dir, up);
    if (len(side) < 1e-3) side = cross(dir, [1, 0, 0]);
    side = unit(side);
    const nrm = unit(cross(side, dir));
    rings.push(Array.from({ length: seg }, (_, j) => {
      const a = ((j + (k === 1 ? 0 : 0.5)) / seg) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      const x = Math.sign(c) * Math.abs(c) ** (2 / k) * Math.max(r, 0.002), y = Math.sign(s) * Math.abs(s) ** (2 / k) * Math.max(r2, 0.002);
      return [at[0] + side[0] * x + nrm[0] * y, at[1] + side[1] * x + nrm[1] * y, at[2] + side[2] * x + nrm[2] * y] as const;
    }));
  }
  return b.solid(skin(rings), { crease: k === 1 ? 24 : 62, panel: 0, ...o });
}

export interface ShellOpts {
  /** Degrees covered, centred on +Z. */
  arc?: number;
  /** Turns the plate around Y, degrees. +90 faces +X. */
  turn?: number;
  /** Plate thickness. */
  t?: number;
  seg?: number;
  /** Depth relative to width. */
  squash?: number;
  /** Pulls the bottom edge down at the middle (+) or at the corners (-). */
  dip?: number;
  /** Same for the top edge. */
  peak?: number;
  /** Lifts the whole plate at the corners, keeping its height. */
  raise?: number;
  /** Bulge of the wall between top and bottom. */
  belly?: number;
}

/**
 * Curved plate standing on a circle: `r0` radius at the top `y0`, `r1` at the bottom
 * `y1`. The building block for skirts, neck guards, collars and flared greaves.
 */
export function shell(b: PartBuilder, r0: number, r1: number, y0: number, y1: number, o: Opt & ShellOpts = {}) {
  const arc = o.arc ?? 120, t = o.t ?? 0.06, sq = o.squash ?? 1, dip = o.dip ?? 0, peak = o.peak ?? 0, belly = o.belly ?? 0;
  const closed = arc >= 360;
  const seg = Math.max(2, o.seg ?? Math.round(arc / 18));
  const rings: V3[][] = [];
  const rm = (r0 + r1) / 2 + belly, ym = (y0 + y1) / 2;
  for (let i = 0; i <= (closed ? seg - 1 : seg); i++) {
    const f = i / seg, u = closed ? 0 : Math.abs(f - 0.5) * 2;
    const a = ((f - 0.5) * arc + (o.turn ?? 0)) * (Math.PI / 180);
    const s = Math.sin(a), c = Math.cos(a) * sq;
    const up = (o.raise ?? 0) * u;
    const top = up + y0 + Math.abs(peak) * (peak > 0 ? 1 - u : u), low = up + y1 - Math.abs(dip) * (dip > 0 ? 1 - u : u);
    const at = (r: number, y: number): V3 => [s * r, y, c * r];
    rings.push([
      at(r0 - t, top), at(r0, top), at(rm, ym), at(r1, low + t * 0.4), at(r1 - t * 0.4, low), at(r1 - t, low), at(rm - t, ym),
    ]);
  }
  return b.solid(skin(rings, closed), { crease: 30, ...o });
}

/** Stack of overlapping curved lames laced together, the way samurai armour hangs. */
export function lames(b: PartBuilder, n: number, r: number, h: number, o: Opt & ShellOpts & { flare?: number; trim?: 'gold' | 'trim' | 'steel'; lace?: 'tertiary' | 'white' | 'secondary'; laces?: number } = {}) {
  const { flare = 0.05, trim = 'gold', laces = 0, ...rest } = o;
  const step = h / n, arc = o.arc ?? 120, turn = o.turn ?? 0, sq = o.squash ?? 1;
  b.group(o, () => {
    for (let i = 0; i < n; i++) {
      const y = -i * step, ra = r + i * flare, rb = ra + flare * 1.6;
      const last = i === n - 1;
      shell(b, ra, rb, y, y - step * 1.16, { ...stripped(rest), panel: 0 });
      shell(b, rb + 0.012, rb + 0.02, y - step * 0.98, y - step * (last ? 1.26 : 1.16), { ...stripped(rest), t: (o.t ?? 0.06) + 0.02, mat: trim, panel: 0 });
      for (let k = 0; k < laces; k++) {
        const a = (((k + 0.5) / laces - 0.5) * arc * 0.92 + turn) * (Math.PI / 180), rm = (ra + rb) / 2 + 0.012;
        b.box([0.05, step * 0.62, 0.03], { at: [Math.sin(a) * rm, y - step * 0.5, Math.cos(a) * rm * sq], rot: [0, (a * 180) / Math.PI, 0], mat: o.lace ?? 'tertiary', bevel: 0, panel: 0 });
      }
    }
  });
}

function stripped<T extends Opt>(o: T): T {
  const { at: _a, rot: _r, scale: _s, ...rest } = o;
  return rest as T;
}

/** Twisted rope along a path. */
export function rope(b: PartBuilder, pts: readonly V3[], r: number, o: Opt & { turns?: number; steps?: number } = {}) {
  const nodes = pts.map((p) => [...p, r] as const);
  const n = (pts.length - 1) * (o.steps ?? 6);
  for (const phase of [0, Math.PI]) {
    const line: V3[] = [];
    for (let i = 0; i <= n; i++) {
      const { at, dir } = along(nodes, i / n);
      const side = unit(cross(dir, [0.1, 0.9, 0.3])), nrm = cross(side, dir);
      const a = phase + (i / n) * Math.PI * 2 * (o.turns ?? n / 5);
      const c = Math.cos(a) * r * 0.55, s = Math.sin(a) * r * 0.55;
      line.push([at[0] + side[0] * c + nrm[0] * s, at[1] + side[1] * c + nrm[1] * s, at[2] + side[2] * c + nrm[2] * s]);
    }
    b.tube(line, r * 0.72, { smooth: false, seg: 6, panel: 0, ...o, bias: (o.bias ?? 0) + (phase ? 0.5 : -0.4) });
  }
}

/** Row of vertebrae along a path, each with a spike pointing away from `out`. */
export function spine(b: PartBuilder, nodes: readonly Node[], n: number, o: { mat?: 'white' | 'steel' | 'primary'; spike?: number; out?: V3 } = {}) {
  const spike = o.spike ?? 0.3, back = o.out ?? [0, 0.25, -1];
  for (let i = 0; i < n; i++) {
    const { at, r, dir } = along(nodes, n > 1 ? i / (n - 1) : 0.5);
    const pitch = (Math.atan2(dir[2], -dir[1]) * 180) / Math.PI;
    b.group({ at, rot: [-pitch, 0, 0] }, () => {
      b.cyl(r, r * 1.05, { r2: r * 0.82, seg: 8, bevel: r * 0.2, mat: o.mat ?? 'white', panel: 0 });
      b.mirror(() => b.prism([[r * 0.6, -r * 0.3], [r * 1.9, r * 0.1], [r * 1.7, r * 0.5], [r * 0.5, r * 0.4]], r * 0.7, { mat: o.mat ?? 'white', bevel: r * 0.15, panel: 0 }));
    });
    if (spike > 0) {
      const s = spike * (0.55 + 0.45 * Math.sin((i / Math.max(1, n - 1)) * Math.PI));
      sweep(b, [[at[0], at[1], at[2], r * 0.55, r * 0.75], [at[0] + back[0] * s * 0.6, at[1] + back[1] * s * 0.2, at[2] + back[2] * s * 0.6, r * 0.34, r * 0.6], [at[0] + back[0] * s, at[1] + back[1] * s, at[2] + back[2] * s, 0.01]], { mat: o.mat ?? 'white', seg: 4, k: 1, steps: 2, up: [0, 1, 0] });
    }
  }
}

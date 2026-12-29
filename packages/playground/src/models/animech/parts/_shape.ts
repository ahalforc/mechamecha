import { PROFILE, piston, squircle, type Opt, type PartBuilder, type Placement, type Slot, type Solid, type V2, type V3 } from '#engine';

/**
 * Shapes shared by every animal. Under the armour all of them are the same dark machine: struts, rams and round caps on
 * every joint. The plates over it are what makes one a lion and the next one a rhino.
 */

/** Cross-section of a moulded armour shell. */
export const SHELL = squircle(3, 14);
/** Rounder one, for barrels of chests and for limbs. */
export const ROUND = squircle(2.3, 14);

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Smooth interpolation through a list of values. `t` runs 0..1 over the whole list. */
export function along(list: readonly number[], t: number): number {
  const n = list.length - 1, x = Math.min(0.99999, Math.max(0, t)) * n, i = Math.floor(x), f = x - i;
  const p1 = list[i]!, p2 = list[Math.min(n, i + 1)]!, p0 = i > 0 ? list[i - 1]! : 2 * p1 - p2, p3 = i + 2 <= n ? list[i + 2]! : 2 * p2 - p1;
  return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f);
}

/** Skins equal-length rings into a closed solid. For sweeps that `loft` cannot bend around. */
function skin(b: PartBuilder, rings: readonly (readonly V3[])[], o: Opt = {}) {
  const s: Solid = { p: [], uv: [] };
  const tri = (a: V3, c: V3, d: V3, ua: V2, uc: V2, ud: V2) => {
    const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    if (Math.hypot(e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!) < 1e-7) return;
    s.p.push(...a, ...c, ...d);
    s.uv.push(...ua, ...uc, ...ud);
  };
  const n = rings[0]!.length;
  let v = 0;
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i]!, r1 = rings[i + 1]!, v1 = v + Math.hypot(r1[0]![0] - r0[0]![0], r1[0]![1] - r0[0]![1], r1[0]![2] - r0[0]![2]);
    let u = 0;
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, a = r0[j]!, c = r0[k]!, d = r1[k]!, e = r1[j]!, u1 = u + Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      tri(a, c, d, [u, v], [u1, v], [u1, v1]);
      tri(a, d, e, [u, v], [u1, v1], [u, v1]);
      u = u1;
    }
    v = v1;
  }
  for (const [ring, rev] of [[rings[0]!, true], [rings[rings.length - 1]!, false]] as const) {
    const m = ring.reduce<[number, number, number]>((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n, a[2] + p[2] / n], [0, 0, 0]);
    for (let j = 0; j < n; j++) {
      const a = ring[j]!, c = ring[(j + 1) % n]!;
      if (rev) tri(m, c, a, [0, 0], [0.1, 0], [0.1, 0.1]); else tri(m, a, c, [0, 0], [0.1, 0], [0.1, 0.1]);
    }
  }
  // Signed volume tells whether the rings ran the wrong way round.
  let vol = 0;
  const p = s.p;
  for (let i = 0; i < p.length; i += 9) vol += p[i]! * (p[i + 4]! * p[i + 8]! - p[i + 5]! * p[i + 7]!) - p[i + 1]! * (p[i + 3]! * p[i + 8]! - p[i + 5]! * p[i + 6]!) + p[i + 2]! * (p[i + 3]! * p[i + 7]! - p[i + 4]! * p[i + 6]!);
  if (vol < 0) for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k]!, p[i + 3 + k]!];
  return b.solid(s, o);
}

/** A point on a horn: position and radius. */
export type Knot = readonly [x: number, y: number, z: number, r: number];

/** Horn, tusk, claw or fang: a round section through [x, y, z, radius]. `flat` squashes it sideways, `steps` rounds the bend. */
export function horn(b: PartBuilder, pts: readonly Knot[], o: Opt & { seg?: number; flat?: number; steps?: number } = {}) {
  const seg = o.seg ?? 8, flat = o.flat ?? 1, steps = o.steps ?? 1, n = (pts.length - 1) * steps;
  const at = (k: 0 | 1 | 2 | 3) => { const list = pts.map((p) => p[k]); return (i: number) => (steps === 1 ? list[i]! : along(list, i / n)); };
  const [px, py, pz, pr] = [at(0), at(1), at(2), at(3)];
  const path = Array.from({ length: n + 1 }, (_, i): Knot => [px(i), py(i), pz(i), Math.max(0.008, pr(i))]);
  const rings = path.map((s, i): V3[] => {
    const p = path[Math.max(0, i - 1)]!, q = path[Math.min(path.length - 1, i + 1)]!;
    let d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const;
    const l = Math.hypot(...d) || 1;
    d = [d[0] / l, d[1] / l, d[2] / l];
    // The side vector stays close to X so the frame never flips along a curve in the YZ plane.
    const ref: V3 = Math.abs(d[0]) > 0.95 ? [0, 0, 1] : [1, 0, 0], k = ref[0] * d[0] + ref[1] * d[1] + ref[2] * d[2];
    let sx = ref[0] - d[0] * k, sy = ref[1] - d[1] * k, sz = ref[2] - d[2] * k;
    const m = Math.hypot(sx, sy, sz) || 1;
    sx /= m; sy /= m; sz /= m;
    const ux = d[1] * sz - d[2] * sy, uy = d[2] * sx - d[0] * sz, uz = d[0] * sy - d[1] * sx;
    return Array.from({ length: seg }, (_, j) => {
      const a = (j / seg) * Math.PI * 2, c = Math.cos(a) * s[3] * flat, h = Math.sin(a) * s[3];
      return [s[0] + sx * c + ux * h, s[1] + sy * c + uy * h, s[2] + sz * c + uz * h] as const;
    });
  });
  return skin(b, rings, { crease: 60, panel: 0, ...o });
}

/** Round cap over a joint, axle along X: a coloured disc, a dark ring and a bolt. Every joint that shows has one. */
export function cap(b: PartBuilder, r: number, o: Placement & { depth?: number; mat?: Slot } = {}) {
  const d = o.depth ?? r * 0.7;
  b.group({ ...(o.at ? { at: o.at } : {}), ...(o.rot ? { rot: o.rot } : {}), panel: 0 }, () => {
    b.cyl(r, d, { axis: 'x', seg: 16, bevel: r * 0.22, mat: o.mat ?? 'tertiary' });
    b.cyl(r * 0.6, d * 1.18, { axis: 'x', seg: 12, bevel: r * 0.1, mat: 'frame' });
    b.cyl(r * 0.28, d * 1.34, { axis: 'x', seg: 6, mat: 'gold' });
  });
}

/** Dark strut down a limb, `l` long and about `w` thick, with a ram along its front (1), its back (-1), or none. */
export function strut(b: PartBuilder, l: number, w: number, ram: 1 | -1 | 0 = 1) {
  b.loft(PROFILE.plate, [[w * 0.35, w * 0.85, w * 1.05], [-l * 0.3, w * 0.7, w * 0.95], [-l * 0.75, w * 0.62, w * 0.72], [-l - w * 0.2, w * 0.75, w * 0.8]], { mat: 'frame' });
  if (ram) piston(b, [w * 0.15, -l * 0.1, ram * w * 0.72], [w * 0.1, -l * 0.86, ram * w * 0.58], w * 0.17);
}

/** Armour cut out of a side view, points as (z, y), standing `x` away from the middle of the limb. `inner` lays a second plate on it. */
export function slab(b: PartBuilder, pts: readonly V2[], x: number, thick: number, o: Opt & { inner?: Slot; bevel?: number } = {}) {
  b.prism(pts, thick, { axis: 'x', bevel: o.bevel ?? thick * 0.32, ...o, at: [x, 0, 0] });
  if (!o.inner) return;
  const cy = pts.reduce((a, p) => a + p[0], 0) / pts.length, cx = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  b.prism(pts.map(([z, y]) => [cy + (z - cy) * 0.62, cx + (y - cx) * 0.62]), thick, { axis: 'x', bevel: thick * 0.3, at: [x + thick * 0.22, 0, 0], mat: o.inner, bias: 0.3 });
}

/** Row of teeth along one side of a jaw, from the front corner to the back one. */
export function sideTeeth(b: PartBuilder, n: number, from: V3, to: V3, len: number, flip = false, mat: Slot = 'white') {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0, l = len * (0.6 + 0.4 * Math.abs(Math.cos(i * 1.9)));
    b.cyl(len * 0.21, l, { r2: 0.01, seg: 5, panel: 0, at: [lerp(from[0], to[0], t), lerp(from[1], to[1], t) + (flip ? l / 2 : -l / 2), lerp(from[2], to[2], t)], rot: [flip ? 0 : 180, 0, 0], mat });
  }
}

/** Long slanted eye in a dark socket. `turn` is how far it looks to the side, `tilt` how angry it is. */
export function eye(b: PartBuilder, w: number, at: V3, o: { turn?: number; tilt?: number; mat?: Slot; h?: number } = {}) {
  const h = o.h ?? w * 0.42, mat = o.mat ?? 'glow';
  b.group({ at, rot: [0, o.turn ?? 40, o.tilt ?? 18], panel: 0 }, () => {
    b.box([w * 1.45, h * 2, w * 0.3], { mat: 'dark', bevel: w * 0.08 });
    b.prism([[-w * 0.55, -h * 0.15], [w * 0.4, -h * 0.5], [w * 0.6, h * 0.1], [-w * 0.3, h * 0.45]], w * 0.36, { mat, bevel: w * 0.04 });
    b.flare({ at: [0, 0, w * 0.4], r: w * 0.95, color: mat });
  });
}

/** Paw or foot: `n` toes fanned out along +Z, each with a claw that curls down to the ground, which is `sole` below. */
export function toes(b: PartBuilder, n: number, o: { spread: number; width: number; r: number; len: number; sole: number; claw?: number; mat?: Slot; toe?: Slot; at?: V3 }) {
  const { r, len, sole, claw = 0.5 } = o;
  b.group({ at: o.at ?? [0, 0, 0], panel: 0 }, () => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, l = len * (1 - 0.16 * t * t);
      b.group({ at: [t * o.width, 0, 0], rot: [0, t * o.spread, 0] }, () => {
        b.loft(SHELL, [[-r * 0.6, r * 1.7, sole * 0.9, 0, -sole * 0.5], [l * 0.45, r * 1.9, sole * 0.95, 0, -sole * 0.52], [l * 0.8, r * 1.4, sole * 0.62, 0, -sole * 0.66]], { axis: 'z', mat: o.toe ?? 'secondary' });
        horn(b, [[0, -sole * 0.4, l * 0.62, r * 0.62], [0, -sole * 0.32, l * 0.62 + claw * 0.55, r * 0.46], [0, -sole * 0.98, l * 0.62 + claw * 1.15, 0.03]], { mat: o.mat ?? 'steel', seg: 7, steps: 2, flat: 0.7 });
      });
    }
  });
}

/**
 * Tail: a chain of links that sways from side to side. `lift` lists the heading of the links in degrees above the
 * horizontal, root to tip. `draw` gets the link number, 0..1 along the tail, its radius and its length. It builds toward -Z.
 */
export function chain(b: PartBuilder, o: { links: number; length: number; r: readonly number[]; lift: readonly number[]; sway?: number; limit?: number; draw: (i: number, t: number, r: number, l: number) => void; tip?: (r: number) => void }) {
  const n = o.links, l = o.length / n, head = (i: number) => along(o.lift, n > 1 ? i / (n - 1) : 0);
  const link = (i: number) => {
    b.joint(`tail${i}`, { at: [0, 0, i ? -l : 0], rot: [i ? head(i) - head(i - 1) : head(0), 0, 0], axis: 'y', min: -(o.limit ?? 40), max: o.limit ?? 40, sway: [(o.sway ?? 5) * (0.4 + i / n), 0.2, -i * 0.09], hidden: i > 1, label: i ? 'Tail curl' : 'Tail swing' }, () => {
      const r = along(o.r, i / n);
      o.draw(i, i / n, r, l);
      if (i < n - 1) return link(i + 1);
      b.group({ at: [0, 0, -l] }, () => o.tip?.(along(o.r, 1)));
    });
  };
  b.joint('tailLift', { axis: 'x', min: -50, max: 90, label: 'Tail lift' }, () => link(0));
}

/** One armoured link of a tail: a dark ball joint with a shell around it, and a ridge on top. */
export function link(b: PartBuilder, r: number, l: number, o: { mat?: Slot; ridge?: Slot | null; flat?: number } = {}) {
  const f = o.flat ?? 1;
  b.sphere(r * 0.86, { mat: 'joint', seg: 8, rows: 5, panel: 0 });
  b.loft(SHELL, [[-l * 0.16, r * 1.7, r * 1.8 * f], [-l * 0.5, r * 1.95, r * 2 * f], [-l * 0.98, r * 1.5, r * 1.55 * f]], { axis: 'z', mat: o.mat ?? 'primary' });
  if (o.ridge !== null) b.prism([[-l * 0.14, r * 0.8 * f], [-l * 0.75, r * 1.7 * f], [-l * 0.98, r * 1.55 * f], [-l * 0.9, r * 0.6 * f]], r * 0.5, { axis: 'x', mat: o.ridge ?? 'secondary', bevel: r * 0.1, panel: 0 });
}

/** Stack of dark rings along +Y with a ram on each side: what shows of a neck between its plates. */
export function bellowsNeck(b: PartBuilder, l: number, r0: number, r1: number, mat: Slot = 'frame') {
  const n = Math.max(2, Math.round(l / 0.55));
  b.loft(PROFILE.oct, [[-r0 * 0.4, r0 * 1.7, r0 * 1.8], [l + r1 * 0.2, r1 * 1.6, r1 * 1.7]], { mat: 'dark', panel: 0 });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, r = r0 + (r1 - r0) * t;
    b.cyl(r, (l / n) * 0.66, { at: [0, l * t, 0], seg: 12, bevel: r * 0.12, mat: i % 2 ? 'joint' : mat, panel: 0 });
  }
  b.mirror(() => piston(b, [r0 * 0.8, 0, r0 * 0.5], [r1 * 0.75, l, r1 * 0.5], r0 * 0.16));
}

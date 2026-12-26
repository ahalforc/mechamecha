import { squircle, type Opt, type PartBuilder, type Slot, type Solid, type V2, type V3 } from '#engine';

/**
 * Shapes shared by everything that grows. A kaiju is about 26 units tall, so a claw is as long as a mech's shin.
 * Hide is a `loft` through FLESH, plates are a `loft` through PLATE, and anything that tapers to a point is a `horn`.
 */

/** Soft cross-section for muscle and hide. */
export const FLESH = squircle(2.4, 12);
/** Squarer cross-section for bone plate and shell. */
export const PLATE = squircle(3.4, 10);

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Smooth interpolation through a list of values. `t` runs 0..1 over the whole list. */
export function along(list: readonly number[], t: number): number {
  const n = list.length - 1, x = Math.min(0.99999, Math.max(0, t)) * n, i = Math.floor(x), f = x - i;
  const p1 = list[i]!, p2 = list[Math.min(n, i + 1)]!, p0 = i > 0 ? list[i - 1]! : 2 * p1 - p2, p3 = i + 2 <= n ? list[i + 2]! : 2 * p2 - p1;
  return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f);
}

/** Skins equal-length rings into a closed solid. For sweeps that `loft` cannot bend around. */
export function skin(b: PartBuilder, rings: readonly (readonly V3[])[], o: Opt = {}) {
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
    const r0 = rings[i]!, r1 = rings[i + 1]!;
    const v1 = v + Math.hypot(r1[0]![0] - r0[0]![0], r1[0]![1] - r0[0]![1], r1[0]![2] - r0[0]![2]);
    let u = 0;
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, a = r0[j]!, c = r0[k]!, d = r1[k]!, e = r1[j]!;
      const u1 = u + Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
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
      if (rev) tri(m, c, a, [0, 0], [0.1, 0], [0.1, 0.1]);
      else tri(m, a, c, [0, 0], [0.1, 0], [0.1, 0.1]);
    }
  }
  // Signed volume tells whether the rings ran the wrong way round.
  let vol = 0;
  const p = s.p;
  for (let i = 0; i < p.length; i += 9) {
    vol += p[i]! * (p[i + 4]! * p[i + 8]! - p[i + 5]! * p[i + 7]!) - p[i + 1]! * (p[i + 3]! * p[i + 8]! - p[i + 5]! * p[i + 6]!) + p[i + 2]! * (p[i + 3]! * p[i + 7]! - p[i + 4]! * p[i + 6]!);
  }
  if (vol < 0) for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k]!, p[i + 3 + k]!];
  return b.solid(s, o);
}

/** A point on a horn: position and radius. */
export type Knot = readonly [x: number, y: number, z: number, r: number];

/** Horn, claw, bone or tentacle: a round section through [x, y, z, radius]. `flat` squashes it sideways, `steps` rounds the bend. */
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
    const ref: V3 = Math.abs(d[0]) > 0.95 ? [0, 0, 1] : [1, 0, 0];
    const k = ref[0] * d[0] + ref[1] * d[1] + ref[2] * d[2];
    let sx = ref[0] - d[0] * k, sy = ref[1] - d[1] * k, sz = ref[2] - d[2] * k;
    const m = Math.hypot(sx, sy, sz) || 1;
    sx /= m; sy /= m; sz /= m;
    const ux = d[1] * sz - d[2] * sy, uy = d[2] * sx - d[0] * sz, uz = d[0] * sy - d[1] * sx;
    return Array.from({ length: seg }, (_, j) => {
      const a = (j / seg) * Math.PI * 2, c = Math.cos(a) * s[3] * flat, h = Math.sin(a) * s[3];
      return [s[0] + sx * c + ux * h, s[1] + sy * c + uy * h, s[2] + sz * c + uz * h] as const;
    });
  });
  return skin(b, rings, { crease: 60, ...o });
}

/** Everything a part draws, without panel lines: hide has none. */
export const flesh = (b: PartBuilder, fn: () => void, scale: number | V3 = 1) => b.group({ panel: 0, crease: 44, scale }, fn);

/** A ridged plate across the back, seen from the front as a bent chevron. */
export function scute(b: PartBuilder, w: number, h: number, depth: number, o: { at: V3; rot?: number; mat?: Slot; bias?: number }) {
  const pts: V2[] = [[-w / 2, -h * 0.35], [-w * 0.32, h * 0.3], [0, h], [w * 0.32, h * 0.3], [w / 2, -h * 0.35], [w * 0.3, h * 0.02], [0, h * 0.55], [-w * 0.3, h * 0.02]];
  b.prism(pts, depth, { at: o.at, rot: [o.rot ?? -14, 0, 0], mat: o.mat ?? 'primary', bevel: Math.min(0.2, depth * 0.2), bias: o.bias ?? 0 });
}

/** A row of teeth along X, pointing down, or up with `flip`. The row bends back at the ends by `bow`. */
export function teeth(b: PartBuilder, n: number, w: number, len: number, at: V3, o: { flip?: boolean; bow?: number; mat?: Slot } = {}) {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, l = len * (0.65 + 0.35 * Math.abs(Math.sin(i * 2.4 + 1)));
    b.cyl(w * 0.03 + len * 0.13, l, { r2: 0.01, seg: 5, at: [at[0] + (t * w) / 2, at[1] + (o.flip ? l / 2 : -l / 2), at[2] - t * t * (o.bow ?? w * 0.35)], rot: [o.flip ? 0 : 180, 0, 0], mat: o.mat ?? 'white' });
  }
}

/** A row of teeth along one side of a jaw, from the front corner to the back one. */
export function sideTeeth(b: PartBuilder, n: number, from: V3, to: V3, len: number, flip = false, mat: Slot = 'white') {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0, l = len * (0.6 + 0.4 * Math.abs(Math.cos(i * 1.9)));
    b.cyl(len * 0.19, l, { r2: 0.01, seg: 5, at: [lerp(from[0], to[0], t), lerp(from[1], to[1], t) + (flip ? l / 2 : -l / 2), lerp(from[2], to[2], t)], rot: [flip ? 0 : 180, 0, 0], mat });
  }
}

/** Eye with a hard brow over it. `turn` is how far it looks to the side. */
export function eye(b: PartBuilder, r: number, at: V3, o: { turn?: number; tilt?: number; brow?: Slot; mat?: Slot; glint?: number } = {}) {
  b.group({ at, rot: [0, o.turn ?? 40, 0] }, () => {
    b.sphere(r * 1.3, { squash: [1.15, 0.9, 0.55], mat: 'dark', seg: 10, rows: 6 });
    b.sphere(r, { at: [0, 0, r * 0.35], squash: [1.1, 0.62, 0.6], mat: o.mat ?? 'glow', seg: 10, rows: 6 });
    b.box([r * 3.2, r * 0.8, r * 1.5], { at: [0, r * 0.95, r * 0.3], rot: [16, 0, o.tilt ?? -16], mat: o.brow ?? 'primary', bevel: r * 0.2 });
    b.flare({ at: [0, 0, r * 1.4], r: o.glint ?? r * 2.4, color: o.mat ?? 'glow' });
  });
}

/** Claws fanned out from a hand or a foot along +Z, curling down. */
export function talons(b: PartBuilder, n: number, o: { spread: number; r: number; len: number; hook?: number; width?: number; at?: V3; rot?: V3; toe?: Slot; mat?: Slot }) {
  b.group({ ...(o.at ? { at: o.at } : {}), ...(o.rot ? { rot: o.rot } : {}) }, () => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, l = o.len * (1 - 0.14 * t * t), r = o.r, hook = o.hook ?? 0.5;
      b.group({ at: [t * (o.width ?? 0), 0, 0], rot: [0, t * o.spread, 0] }, () => {
        horn(b, [[0, 0, -r * 0.6, r], [0, r * 0.25, l * 0.32, r * 1.08], [0, 0, l * 0.56, r * 0.86]], { mat: o.toe ?? 'secondary', seg: 8 });
        horn(b, [[0, r * 0.12, l * 0.42, r * 0.92], [0, r * 0.1, l * 0.68, r * 0.66], [0, -hook * l * 0.3, l, 0.03]], { mat: o.mat ?? 'white', seg: 7 });
      });
    }
  });
}

/** Lit cracks: thin glowing tubes that follow the points given, just proud of the hide. */
export const fissure = (b: PartBuilder, pts: readonly V3[], r: number, mat: Slot = 'glow') => b.tube(pts, r, { mat, seg: 5, steps: 2, bias: -0.4 });

/**
 * Tail: a chain of links that sways from side to side. `lift` lists the heading of the links in degrees above the
 * horizontal, root to tip. `draw` gets the link number, 0..1 along the tail, its radius and its length; it builds
 * toward -Z. `tip` draws the end. Every tail has `tailLift` and `tail0`, `tail1`... for poses to move.
 */
export function chain(b: PartBuilder, o: { links: number; length: number; r: readonly number[]; lift: readonly number[]; sway?: number; limit?: number; draw: (i: number, t: number, r: number, l: number) => void; tip: (r: number) => void }) {
  const n = o.links, l = o.length / n, head = (i: number) => along(o.lift, n > 1 ? i / (n - 1) : 0);
  const link = (i: number) => {
    b.joint(`tail${i}`, { at: [0, 0, i ? -l : 0], rot: [i ? head(i) - head(i - 1) : head(0), 0, 0], axis: 'y', min: -(o.limit ?? 40), max: o.limit ?? 40, sway: [(o.sway ?? 5) * (0.4 + i / n), 0.16, -i * 0.09], hidden: i > 1, label: i ? 'Tail curl' : 'Tail swing' }, () => {
      const r = along(o.r, i / n);
      o.draw(i, i / n, r, l);
      if (i < n - 1) return link(i + 1);
      b.group({ at: [0, 0, -l] }, () => o.tip(along(o.r, 1)));
    });
  };
  b.joint('tailLift', { axis: 'x', min: -50, max: 70, label: 'Tail lift' }, () => link(0));
}

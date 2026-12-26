import type { Opt, PartBuilder, Slot, Solid, V3 } from '#engine';
import type { Style } from '../../content/swings.ts';

/**
 * Shapes shared by hand weapons, shoulder mounts and forearm gear.
 * Weapon space: +Z out of the fist, +Y up, -Y is the side that leads in a downward cut.
 */

/** Skins equal-length rings into a closed solid. For sweeps that `loft` cannot bend around. */
export function skin(b: PartBuilder, rings: readonly (readonly V3[])[], o: Opt = {}) {
  const s: Solid = { p: [], uv: [] };
  const tri = (a: V3, c: V3, d: V3, ua: readonly number[], uc: readonly number[], ud: readonly number[]) => {
    const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    if (Math.hypot(e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!) < 1e-7) return;
    s.p.push(...a, ...c, ...d);
    s.uv.push(ua[0]!, ua[1]!, uc[0]!, uc[1]!, ud[0]!, ud[1]!);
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

/** One station of a curved blade: spine point (z, y), reach to the cutting side, reach to the back, thickness. */
export type Cut = readonly [z: number, y: number, edge: number, back: number, thick: number];

/**
 * Sharpened slab swept along a curve in the YZ plane, for anything `blade` cannot bend:
 * katanas, axe crescents, scythes, claws. `edge` lies to the right of the travel direction
 * (below a path that runs toward +Z). `spine` keeps the back edge blunt, 0..1.
 */
export function edge(b: PartBuilder, path: readonly Cut[], o: Opt & { ridge?: number; flat?: number; spine?: number } = {}) {
  const ridge = o.ridge ?? 0.55, flat = o.flat ?? 0.2, spine = o.spine ?? 0;
  const rings = path.map((s, i): V3[] => {
    const p = path[Math.max(0, i - 1)]!, q = path[Math.min(path.length - 1, i + 1)]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nz = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l;
    const w = s[2] + s[3], t = s[4] / 2, e = Math.min(0.006, t * 0.4), g = Math.max(e, t * spine);
    const at = (k: number, x: number): V3 => [x, s[1] + ny * (k * w - s[2]), s[0] + nz * (k * w - s[2])];
    const a = Math.max(0.02, ridge - flat / 2), c = Math.min(0.98, ridge + flat / 2);
    return [at(0, -e), at(a, -t), at(c, -t), at(1, -g), at(1, g), at(c, t), at(a, t), at(0, e)];
  });
  return skin(b, rings, { crease: 14, panel: 0, ...o });
}

/** Samples a curve into stations. */
export const sample = <T>(n: number, fn: (t: number, i: number) => T): T[] => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i));

/** Round tapering horn, claw or tentacle through a list of [x, y, z, radius]. */
export function horn(b: PartBuilder, pts: readonly (readonly [number, number, number, number])[], o: Opt & { seg?: number; flat?: number } = {}) {
  const seg = o.seg ?? 8, flat = o.flat ?? 1;
  const rings = pts.map((s, i): V3[] => {
    const p = pts[Math.max(0, i - 1)]!, q = pts[Math.min(pts.length - 1, i + 1)]!;
    let d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const;
    const l = Math.hypot(...d) || 1;
    d = [d[0] / l, d[1] / l, d[2] / l];
    // Side vector stays close to X so the frame never flips along a curve in the YZ plane.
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
  return skin(b, rings, { crease: 60, panel: 0, ...o });
}

/** Round grip through the fist with bands. Spans z0..z1. */
export function grip(b: PartBuilder, z0: number, z1: number, o: { mat?: Slot; band?: Slot; n?: number; r?: number } = {}) {
  const r = o.r ?? 0.062, len = z1 - z0, n = o.n ?? Math.max(3, Math.round(len / 0.15));
  b.cyl(r, len, { axis: 'z', at: [0, 0, (z0 + z1) / 2], mat: o.mat ?? 'dark', seg: 8, panel: 0 });
  b.group({ at: [0, 0, (z0 + z1) / 2] }, () => b.row(n, [0, 0, len / n], () => b.torus(r * 1.08, r * 0.3, { axis: 'z', mat: o.band ?? 'gold', tube: 4, seg: 8, panel: 0 })));
}

/**
 * Firearm handle. The fist closes around a bar along Z, so guns hang from a loop: the bar, a front
 * post into the receiver at `z1` and a lower rail at y = -`drop` that clears the fingers and the forearm.
 */
export function gunLoop(b: PartBuilder, o: { drop?: number; z0?: number; z1?: number; mat?: Slot } = {}) {
  const d = o.drop ?? 0.3, z0 = o.z0 ?? -0.36, z1 = o.z1 ?? 0.36, mat = o.mat ?? 'frame';
  grip(b, z0, z1, { band: 'joint', n: 4 });
  b.prism([[z0 - 0.08, 0.07], [z0 + 0.06, 0.07], [z0 + 0.1, -d + 0.04], [z0 + 0.02, -d - 0.05], [z0 - 0.14, -d + 0.02]], 0.13, { axis: 'x', mat, bevel: 0.025, panel: 0 });
  b.prism([[z0, -d + 0.05], [z1 + 0.1, -d + 0.05], [z1 + 0.1, -d - 0.05], [z0 + 0.02, -d - 0.05]], 0.11, { axis: 'x', mat, bevel: 0.02, panel: 0 });
}

/** Makes FIRE swing this weapon. `tip` is how far it reaches along +Z from the hand, `style` the moves it is swung with (content/swings.ts). */
export const slash = (b: PartBuilder, tip: number, color: Slot = 'energy', style: Style = 'sword') => b.muzzle({ at: [0, 0, 0.5], shot: 'slash', len: tip - 0.5, rate: 2.6, color, style });

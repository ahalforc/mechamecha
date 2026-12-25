import type { Opt, PartBuilder, Solid, V2, V3 } from '#engine';

/**
 * Two shapes the engine does not ship: a tapering horn swept along a curve and a
 * curved sheet of armour or cloth. Used by the limb, wing, tail and backpack parts.
 */

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V3, b: V3): V3 => add(a, b, -1);
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Smooth interpolation through a list of values. `t` runs 0..1 over the whole list. */
export function along(list: readonly number[], t: number): number {
  const n = list.length - 1, x = Math.min(0.99999, Math.max(0, t)) * n, i = Math.floor(x), f = x - i;
  const p1 = list[i]!, p2 = list[Math.min(n, i + 1)]!, p0 = i > 0 ? list[i - 1]! : 2 * p1 - p2, p3 = i + 2 <= n ? list[i + 2]! : 2 * p2 - p1;
  return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f);
}

export const alongV3 = (pts: readonly V3[], t: number): V3 =>
  [along(pts.map((p) => p[0]), t), along(pts.map((p) => p[1]), t), along(pts.map((p) => p[2]), t)];

const tri = (s: Solid, a: V3, b: V3, c: V3, ua: V2, ub: V2, uc: V2) => {
  const n = cross(sub(b, a), sub(c, a));
  if (dot(n, n) < 1e-14) return;
  s.p.push(...a, ...b, ...c);
  s.uv.push(...ua, ...ub, ...uc);
};

/**
 * Horn, claw, bone, tentacle: a round section swept through `pts` while its radius
 * follows `radii`. `flat` squashes the section across the bend, `side` hints which way
 * the wide axis points.
 */
export function horn(b: PartBuilder, pts: readonly V3[], radii: readonly number[], o: Opt & { seg?: number; steps?: number; flat?: number; side?: V3 } = {}) {
  const seg = o.seg ?? 7, steps = (o.steps ?? 4) * Math.max(1, pts.length - 1), flat = o.flat ?? 1;
  const path = Array.from({ length: steps + 1 }, (_, i) => alongV3(pts, i / steps));
  const s: Solid = { p: [], uv: [] };
  let side: V3 = o.side ?? [0.13, 0.21, 0.97];
  const rings: V3[][] = [];
  const vs: number[] = [];
  let v = 0;
  for (let i = 0; i <= steps; i++) {
    const c = path[i]!, t = unit(sub(path[Math.min(steps, i + 1)]!, path[Math.max(0, i - 1)]!));
    side = add(side, t, -dot(side, t));
    if (Math.hypot(...side) < 1e-3) side = cross(t, [0.3, 0.9, 0.2]);
    side = unit(side);
    const nrm = cross(t, side), r = Math.max(0.002, along(radii, i / steps));
    rings.push(Array.from({ length: seg }, (_, k) => {
      const a = ((k + 0.5) / seg) * Math.PI * 2;
      return add(add(c, side, Math.cos(a) * r), nrm, Math.sin(a) * r * flat);
    }));
    if (i) v += Math.hypot(...sub(c, path[i - 1]!));
    vs.push(v);
  }
  const w = 2 * Math.PI * Math.max(...radii) / seg;
  for (let i = 0; i < steps; i++) for (let k = 0; k < seg; k++) {
    const n = (k + 1) % seg, p = rings[i]!, q = rings[i + 1]!, v0 = vs[i]!, v1 = vs[i + 1]!;
    tri(s, p[k]!, p[n]!, q[n]!, [k * w, v0], [(k + 1) * w, v0], [(k + 1) * w, v1]);
    tri(s, p[k]!, q[n]!, q[k]!, [k * w, v0], [(k + 1) * w, v1], [k * w, v1]);
  }
  const first = rings[0]!, last = rings[steps]!;
  for (let k = 1; k < seg - 1; k++) {
    tri(s, first[0]!, first[k + 1]!, first[k]!, [0, 0], [w, w], [0, w]);
    tri(s, last[0]!, last[k]!, last[k + 1]!, [0, 0], [0, w], [w, w]);
  }
  return b.solid(s, { crease: 60, panel: 0, ...o });
}

/**
 * Curved sheet. `f(u, v)` with u and v in 0..1 gives the middle surface, `thick` its
 * thickness. Good for lacquer plates, wing cases, cloaks and cowls.
 */
export function shell(b: PartBuilder, f: (u: number, v: number) => V3, thick: number, o: Opt & { nu?: number; nv?: number } = {}) {
  const nu = o.nu ?? 6, nv = o.nv ?? 6, e = 1e-3;
  const s: Solid = { p: [], uv: [] };
  const front: V3[][] = [], back: V3[][] = [];
  for (let j = 0; j <= nv; j++) {
    front.push([]); back.push([]);
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, c = f(u, v);
      const cu = Math.min(1 - 2 * e, Math.max(2 * e, u)), cv = Math.min(1 - 2 * e, Math.max(2 * e, v));
      const n = unit(cross(sub(f(cu + e, cv), f(cu - e, cv)), sub(f(cu, cv + e), f(cu, cv - e))));
      front[j]!.push(add(c, n, thick / 2));
      back[j]!.push(add(c, n, -thick / 2));
    }
  }
  const len = (a: V3, c: V3) => Math.hypot(...sub(a, c));
  const mid = Math.floor(nv / 2), midU = Math.floor(nu / 2);
  const us = [0], vs = [0];
  for (let i = 1; i <= nu; i++) us.push(us[i - 1]! + len(front[mid]![i]!, front[mid]![i - 1]!));
  for (let j = 1; j <= nv; j++) vs.push(vs[j - 1]! + len(front[j]![midU]!, front[j - 1]![midU]!));
  const quad = (a: V3, c: V3, d: V3, g: V3, ua: V2, uc: V2, ud: V2, ug: V2) => { tri(s, a, c, d, ua, uc, ud); tri(s, a, d, g, ua, ud, ug); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const A: V2 = [us[i]!, vs[j]!], B: V2 = [us[i + 1]!, vs[j]!], C: V2 = [us[i + 1]!, vs[j + 1]!], D: V2 = [us[i]!, vs[j + 1]!];
    quad(front[j]![i]!, front[j]![i + 1]!, front[j + 1]![i + 1]!, front[j + 1]![i]!, A, B, C, D);
    quad(back[j]![i]!, back[j + 1]![i]!, back[j + 1]![i + 1]!, back[j]![i + 1]!, A, D, C, B);
  }
  // Rims, walked counter-clockwise as seen from the front.
  const rim = (p: V3, q: V3, r: V3, t: V3) => quad(q, t, r, p, [0, 0], [0, thick], [0.2, thick], [0.2, 0]);
  for (let i = 0; i < nu; i++) {
    rim(front[0]![i + 1]!, front[0]![i]!, back[0]![i + 1]!, back[0]![i]!);
    rim(front[nv]![i]!, front[nv]![i + 1]!, back[nv]![i]!, back[nv]![i + 1]!);
  }
  for (let j = 0; j < nv; j++) {
    rim(front[j]![0]!, front[j + 1]![0]!, back[j]![0]!, back[j + 1]![0]!);
    rim(front[j + 1]![nu]!, front[j]![nu]!, back[j + 1]![nu]!, back[j]![nu]!);
  }
  return b.solid(s, { crease: 40, ...o });
}

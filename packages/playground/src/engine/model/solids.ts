import * as THREE from 'three';
import { flip, orientOutward, pushTri, solid, type Solid, type V2, type V3 } from './mesh.ts';

/**
 * Primitive solids. Everything is closed, faces outward and carries UVs in real
 * units so the panel-line texture keeps a constant density across a model.
 */

export type Axis = 'x' | 'y' | 'z';

/* ---------------------------------- 2D profiles --------------------------------- */

/** Unit rectangle (-.5...5) with chamfered corners. `ch` is relative to the unit size. */
export function rect(ch = 0.12): V2[] {
  if (ch <= 0) return [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const c = Math.min(ch, 0.499);
  return [
    [-0.5 + c, -0.5], [0.5 - c, -0.5], [0.5, -0.5 + c], [0.5, 0.5 - c],
    [0.5 - c, 0.5], [-0.5 + c, 0.5], [-0.5, 0.5 - c], [-0.5, -0.5 + c],
  ];
}

/** Unit-diameter regular polygon. `turn` rotates it in fractions of one side. */
export function ngon(n: number, turn = 0.5): V2[] {
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * Math.PI * 2;
    return [Math.cos(a) * 0.5, Math.sin(a) * 0.5] as const;
  });
}

/** Rounded box / squircle profile, good for organic limbs. `k` 2 = ellipse, 4+ = boxy. */
export function squircle(k = 3, n = 12): V2[] {
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    return [Math.sign(c) * Math.abs(c) ** (2 / k) * 0.5, Math.sign(s) * Math.abs(s) ** (2 / k) * 0.5] as const;
  });
}

/** Mirrors a half outline (points with x >= 0, listed bottom to top) into a closed profile. */
export function symmetric(half: readonly V2[]): V2[] {
  const left = [...half].reverse().filter(([x]) => Math.abs(x) > 1e-6).map(([x, y]) => [-x, y] as const);
  return [...half, ...left];
}

function area2(pts: readonly V2[]) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!, q = pts[(i + 1) % pts.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

/** Moves every edge of a polygon inward by `d`. Falls back to scaling when a corner would explode. */
export function inset(pts: readonly V2[], d: number): V2[] {
  const n = pts.length;
  const s = area2(pts) > 0 ? 1 : -1;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n]!, b = pts[(i + 1) % n]!;
    let e1x = p[0] - a[0], e1y = p[1] - a[1], e2x = b[0] - p[0], e2y = b[1] - p[1];
    const l1 = Math.hypot(e1x, e1y) || 1, l2 = Math.hypot(e2x, e2y) || 1;
    e1x /= l1; e1y /= l1; e2x /= l2; e2y /= l2;
    const nx = -(e1y + e2y) * s, ny = (e1x + e2x) * s;
    const l = Math.hypot(nx, ny);
    if (l < 1e-6) return [p[0], p[1]] as const;
    const ux = nx / l, uy = ny / l;
    const cos = Math.max(0.35, (-e1y * s) * ux + (e1x * s) * uy);
    const k = Math.min(d / cos, Math.min(l1, l2) * 0.7);
    return [p[0] + ux * k, p[1] + uy * k] as const;
  });
}

/* -------------------------------------- loft ------------------------------------ */

/**
 * One cross-section of a loft: where it sits along the axis, its size, an offset
 * and (optionally) its own profile with the same number of points.
 */
export type Station =
  | readonly [t: number, sx: number, sy: number, ox?: number, oy?: number]
  | { t: number; s: V2; o?: V2; profile?: readonly V2[]; rot?: number; tilt?: number };

function place(axis: Axis, u: number, v: number, t: number): V3 {
  // y-axis: (x, z) profile. z-axis: (x, y) profile. x-axis: (z, y) profile.
  if (axis === 'y') return [u, t, v];
  if (axis === 'z') return [u, v, t];
  return [t, v, u];
}

export function loftRings(rings: readonly (readonly V3[])[], caps = true): Solid {
  const out = solid();
  const n = rings[0]!.length;
  // Perimeter positions from the longest ring keep panel lines from skewing.
  let best = 0;
  let us: number[] = [];
  for (const r of rings) {
    let acc = 0;
    const u = [0];
    for (let j = 0; j < n; j++) {
      const a = r[j]!, b = r[(j + 1) % n]!;
      acc += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      u.push(acc);
    }
    if (acc > best) { best = acc; us = u; }
  }
  if (!us.length) us = Array.from({ length: n + 1 }, (_, i) => i);
  let v = 0;
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i]!, r1 = rings[i + 1]!;
    let len = 0;
    for (let j = 0; j < n; j++) {
      len = Math.max(len, Math.hypot(r1[j]![0] - r0[j]![0], r1[j]![1] - r0[j]![1], r1[j]![2] - r0[j]![2]));
    }
    const v1 = v + len;
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      const a = r0[j]!, b = r0[k]!, c = r1[k]!, d = r1[j]!;
      const ua: V2 = [us[j]!, v], ub: V2 = [us[j + 1]!, v], uc: V2 = [us[j + 1]!, v1], ud: V2 = [us[j]!, v1];
      const ac = (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2;
      const bd = (b[0] - d[0]) ** 2 + (b[1] - d[1]) ** 2 + (b[2] - d[2]) ** 2;
      if (ac <= bd) {
        pushTri(out, a, b, c, ua, ub, uc);
        pushTri(out, a, c, d, ua, uc, ud);
      } else {
        pushTri(out, a, b, d, ua, ub, ud);
        pushTri(out, b, c, d, ub, uc, ud);
      }
    }
    v = v1;
  }
  if (caps) {
    cap(out, rings[0]!, true);
    cap(out, rings[rings.length - 1]!, false);
  }
  if (!caps && facesInward(out, rings)) flip(out);
  return caps ? orientOutward(out) : out;
}

/** Open shells have no volume to go by, so ask whether the walls face the middle of their own ring. */
function facesInward(s: Solid, rings: readonly (readonly V3[])[]) {
  const n = rings[0]!.length;
  const mid = rings.map((r) => r.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n, a[2] + p[2] / n] as V3, [0, 0, 0] as V3));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), out = new THREE.Vector3();
  let sum = 0;
  for (let i = 0; i < s.p.length; i += 9) {
    a.fromArray(s.p, i); b.fromArray(s.p, i + 3); c.fromArray(s.p, i + 6);
    // Nearest ring centre stands in for the axis of the shell at this height.
    let best = Infinity;
    for (const m of mid) { const d = (a.x - m[0]) ** 2 + (a.y - m[1]) ** 2 + (a.z - m[2]) ** 2; if (d < best) { best = d; out.set(a.x - m[0], a.y - m[1], a.z - m[2]); } }
    sum += b.sub(a).cross(c.sub(a)).dot(out);
  }
  return sum < 0;
}

function cap(out: Solid, ring: readonly V3[], reverse: boolean) {
  // Newell normal gives a stable plane even for slightly bent rings.
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = Math.hypot(nx, ny, nz);
  if (l < 1e-9) return;
  const n = new THREE.Vector3(nx / l, ny / l, nz / l);
  const u = new THREE.Vector3(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize();
  const w = new THREE.Vector3().crossVectors(n, u);
  const flat = ring.map((p) => new THREE.Vector2(p[0] * u.x + p[1] * u.y + p[2] * u.z, p[0] * w.x + p[1] * w.y + p[2] * w.z));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat, []) as [number, number, number][]) {
    const [i, j, k] = reverse ? [a, c, b] : [a, b, c];
    pushTri(out, ring[i]!, ring[j]!, ring[k]!,
      [flat[i]!.x, flat[i]!.y], [flat[j]!.x, flat[j]!.y], [flat[k]!.x, flat[k]!.y]);
  }
}

export function loft(profile: readonly V2[], stations: readonly Station[], axis: Axis = 'y', caps = true): Solid {
  const rings = stations.map((st) => {
    const s = Array.isArray(st)
      ? { t: st[0], s: [st[1], st[2]] as V2, o: [st[3] ?? 0, st[4] ?? 0] as V2 }
      : (st as Exclude<Station, readonly unknown[]>);
    const o = s.o ?? [0, 0];
    const rot = (('rot' in s && s.rot) || 0) * Math.PI / 180;
    const tilt = Math.tan((('tilt' in s && s.tilt) || 0) * Math.PI / 180);
    const pts = ('profile' in s && s.profile) || profile;
    const c = Math.cos(rot), sn = Math.sin(rot);
    return pts.map(([px, py]) => {
      const x = px * s.s[0], y = py * s.s[1];
      const u = x * c - y * sn, v = x * sn + y * c;
      return place(axis, u + o[0], v + o[1], s.t + v * tilt);
    });
  });
  return loftRings(rings, caps);
}

/* ---------------------------------- simple solids -------------------------------- */

export interface BoxOpts { bevel?: number; taper?: V2; shift?: V2 }

/** Chamfered box. `taper` scales the top (+Y) face, `shift` slides it. */
export function box(w: number, h: number, d: number, o: BoxOpts = {}): Solid {
  const [tx, tz] = o.taper ?? [1, 1];
  const [sx, sz] = o.shift ?? [0, 0];
  const bv = Math.min(o.bevel ?? 0.03, w * 0.45, h * 0.45, d * 0.45);
  const ring = (y: number, k: number): V3[] => {
    const f = (y + h / 2) / h;
    const ww = w * (1 + (tx - 1) * f) - k * 2, dd = d * (1 + (tz - 1) * f) - k * 2;
    const hx = Math.max(ww, 0.0005) / 2, hz = Math.max(dd, 0.0005) / 2;
    const c = Math.min(bv, hx * 0.9, hz * 0.9);
    const ox = sx * f, oz = sz * f;
    if (bv <= 0) return [[-hx + ox, y, -hz + oz], [hx + ox, y, -hz + oz], [hx + ox, y, hz + oz], [-hx + ox, y, hz + oz]];
    return [
      [-hx + c + ox, y, -hz + oz], [hx - c + ox, y, -hz + oz], [hx + ox, y, -hz + c + oz], [hx + ox, y, hz - c + oz],
      [hx - c + ox, y, hz + oz], [-hx + c + ox, y, hz + oz], [-hx + ox, y, hz - c + oz], [-hx + ox, y, -hz + c + oz],
    ];
  };
  if (bv <= 0) return loftRings([ring(-h / 2, 0), ring(h / 2, 0)]);
  return loftRings([ring(-h / 2, bv), ring(-h / 2 + bv, 0), ring(h / 2 - bv, 0), ring(h / 2, bv)]);
}

/**
 * Extruded polygon with chamfered rims, centred on the extrusion axis.
 * axis 'z': points are (x, y), a front silhouette. axis 'x': points are (z, y), a
 * side silhouette. axis 'y': points are (x, z), a top-down silhouette.
 */
export function prism(pts: readonly V2[], depth: number, bevel = 0.03, axis: Axis = 'z', taper = 1): Solid {
  const h = depth / 2;
  const b = Math.min(bevel, h * 0.9);
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const far = taper === 1 ? pts : pts.map(([x, y]) => [cx + (x - cx) * taper, cy + (y - cy) * taper] as const);
  const ring = (src: readonly V2[], t: number) => src.map(([u, v]) => place(axis, u, v, t));
  if (b <= 0) return loftRings([ring(pts, -h), ring(far, h)]);
  return loftRings([ring(inset(pts, b), -h), ring(pts, -h + b), ring(far, h - b), ring(inset(far, b), h)]);
}

/** Spins an [radius, height] profile around an axis. */
export function lathe(profile: readonly V2[], seg = 16, axis: Axis = 'y', closed = false): Solid {
  const ring = ([r, t]: V2) =>
    Array.from({ length: seg }, (_, i) => {
      const a = ((i + 0.5) / seg) * Math.PI * 2;
      return place(axis, Math.cos(a) * Math.max(r, 1e-4), Math.sin(a) * Math.max(r, 1e-4), t);
    });
  const rings = profile.map(ring);
  if (closed) rings.push(rings[0]!.map((p) => p));
  return loftRings(rings, !closed);
}

export function cyl(r1: number, r2: number, h: number, seg = 14, bevel = 0, axis: Axis = 'y'): Solid {
  const b = Math.min(bevel, h * 0.45, r1 * 0.9 || 1, r2 * 0.9 || 1);
  if (b <= 0) return lathe([[r1, -h / 2], [r2, h / 2]], seg, axis);
  return lathe([[r1 - b, -h / 2], [r1, -h / 2 + b], [r2, h / 2 - b], [r2 - b, h / 2]], seg, axis);
}

/** Open-ended pipe with wall thickness: barrels, exhaust bells, shrouds. */
export function pipe(rOut: number, rIn: number, h: number, seg = 14, axis: Axis = 'y', flare = 1): Solid {
  return lathe([[rIn, -h / 2], [rOut, -h / 2], [rOut * flare, h / 2], [rIn * flare, h / 2]], seg, axis, true);
}

export function sphere(r: number, seg = 14, rows = 8, squash: V3 = [1, 1, 1]): Solid {
  const prof: V2[] = [];
  for (let i = 0; i <= rows; i++) {
    const a = -Math.PI / 2 + (i / rows) * Math.PI;
    prof.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const s = lathe(prof, seg);
  for (let i = 0; i < s.p.length; i += 3) {
    s.p[i]! *= squash[0]; s.p[i + 1]! *= squash[1]; s.p[i + 2]! *= squash[2];
  }
  return s;
}

/** Ring or partial ring. `arc` in degrees, 360 closes it. `rect` gives a flat band section. */
export function torus(R: number, r: number, o: { seg?: number; tube?: number; arc?: number; start?: number; axis?: Axis; band?: V2 } = {}): Solid {
  const { seg = 24, tube = 6, arc = 360, start = 0, axis = 'y', band } = o;
  const closed = arc >= 360;
  const section: V2[] = band
    ? [[-band[0] / 2, -band[1] / 2], [band[0] / 2, -band[1] / 2], [band[0] / 2, band[1] / 2], [-band[0] / 2, band[1] / 2]]
    : ngon(tube).map(([x, y]) => [x * r * 2, y * r * 2] as const);
  const count = Math.max(2, Math.round((seg * Math.min(arc, 360)) / 360));
  const rings: V3[][] = [];
  for (let i = 0; i <= count; i++) {
    const a = ((start + (arc * i) / count) * Math.PI) / 180;
    rings.push(section.map(([u, v]) => place(axis, Math.cos(a) * (R + u), Math.sin(a) * (R + u), v)));
  }
  return loftRings(rings, !closed);
}

/** Round tube through a list of points: cables, pipes, hydraulic lines. */
export function tube(points: readonly V3[], r: number, seg = 6, smooth = true, steps = 4): Solid {
  const src = points.map((p) => new THREE.Vector3(...p));
  const path = smooth && src.length > 2
    ? new THREE.CatmullRomCurve3(src).getPoints((src.length - 1) * steps)
    : src;
  const rings: V3[][] = [];
  const up = new THREE.Vector3(0.31, 0.9, 0.17).normalize();
  const side = new THREE.Vector3(), nrm = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let i = 0; i < path.length; i++) {
    const prev = path[Math.max(0, i - 1)]!, next = path[Math.min(path.length - 1, i + 1)]!;
    dir.subVectors(next, prev).normalize();
    side.crossVectors(dir, up);
    if (side.lengthSq() < 1e-4) side.crossVectors(dir, nrm.set(1, 0, 0));
    side.normalize();
    nrm.crossVectors(side, dir).normalize();
    const c = path[i]!;
    rings.push(Array.from({ length: seg }, (_, k) => {
      const a = (k / seg) * Math.PI * 2;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      return [c.x + side.x * x + nrm.x * y, c.y + side.y * x + nrm.y * y, c.z + side.z * x + nrm.z * y] as const;
    }));
  }
  return loftRings(rings);
}

/**
 * Sword / fin / claw solid: a sharpened slab running along +Y in the XY plane.
 * Each station is [y, leftEdgeX, rightEdgeX, thickness]. `ridge` places the
 * thickest line between the two edges (0..1) and `flat` widens it into a fuller.
 */
export function blade(stations: readonly (readonly [number, number, number, number])[], ridge = 0.5, flat = 0.2): Solid {
  const rings = stations.map(([y, l, r, t]) => {
    const w = r - l;
    const a = l + w * Math.max(0.02, ridge - flat / 2), b = l + w * Math.min(0.98, ridge + flat / 2);
    const e = Math.min(0.006, t * 0.2);
    return [[l, y, -e], [a, y, -t / 2], [b, y, -t / 2], [r, y, -e], [r, y, e], [b, y, t / 2], [a, y, t / 2], [l, y, e]] as V3[];
  });
  return loftRings(rings);
}

import { greeble, inset, squircle, symmetric, type Opt, type PartBuilder, type Slot, type SocketOpt, type V2, type V3 } from '#engine';

/**
 * Shared hull-building tools. `Skin` describes a ship by its cross-section at any z and
 * then lays armour belts, windows and machinery exactly on that surface, however the
 * parameters bend it.
 */

const DEG = 180 / Math.PI;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** n evenly spaced values from a to b. */
export const span = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => (n === 1 ? (a + b) / 2 : lerp(a, b, i / (n - 1))));

/** Smooth curve through rows of `[z, ...values]`, sorted by z. Never overshoots a key. */
export function track(rows: readonly (readonly number[])[]): (z: number) => number[] {
  const n = rows.length, m = rows[0]!.length - 1;
  const slope = (i: number, k: number) => (rows[i + 1]![k]! - rows[i]![k]!) / (rows[i + 1]![0]! - rows[i]![0]!);
  const tan = rows.map((_, i) => Array.from({ length: m }, (_, j) => {
    const k = j + 1;
    if (i === 0) return slope(0, k);
    if (i === n - 1) return slope(n - 2, k);
    const a = slope(i - 1, k), b = slope(i, k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  }));
  return (z) => {
    let i = 0;
    while (i < n - 2 && z > rows[i + 1]![0]!) i++;
    const r = rows[i]!, q = rows[i + 1]!, h = q[0]! - r[0]!, t = clamp((z - r[0]!) / h);
    const t2 = t * t, t3 = t2 * t;
    return Array.from({ length: m }, (_, j) =>
      (2 * t3 - 3 * t2 + 1) * r[j + 1]! + (t3 - 2 * t2 + t) * h * tan[i]![j]! + (-2 * t3 + 3 * t2) * q[j + 1]! + (t3 - t2) * h * tan[i + 1]![j]!);
  };
}

export type BeltOpt = Opt & { z: V2; s: V2; t?: number; one?: boolean; soft?: number };

/**
 * `section(z)` returns the port half outline from keel centre up to deck centre, always with
 * the same number of points. The `s` coordinate below counts along those points: 0 is the
 * keel, 2.5 is halfway between the third and fourth point.
 */
export class Skin {
  constructor(readonly zs: readonly number[], readonly section: (z: number) => V2[]) {}

  get top() { return this.section(this.zs[0]!).length - 1; }

  point(z: number, s: number): V2 {
    const pts = this.section(z), i = Math.min(pts.length - 2, Math.max(0, Math.floor(s))), t = s - i;
    return [lerp(pts[i]![0], pts[i + 1]![0], t), lerp(pts[i]![1], pts[i + 1]![1], t)];
  }

  /** Position and rotation that put a surface detail on the port side at (z, s). */
  frame(z: number, s: number, lift = 0): { at: V3; rot: V3 } {
    const e = 0.02, lo = this.zs[0]!, hi = this.zs[this.zs.length - 1]!;
    const p = this.point(z, s), za = Math.max(lo, z - 0.15), zb = Math.min(hi, z + 0.15);
    const a = this.point(z, Math.max(0, s - e)), c = this.point(z, Math.min(this.top, s + e));
    const f = this.point(za, s), g = this.point(zb, s);
    const ux = c[0] - a[0], uy = c[1] - a[1], wx = g[0] - f[0], wy = g[1] - f[1], wz = zb - za;
    let nx = uy * wz, ny = -ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const flat = Math.abs(ny) > 0.97;
    return { at: [p[0] + nx * lift, p[1] + ny * lift, z + nz * lift], rot: [-Math.asin(clamp(ny, -1, 1)) * DEG, flat ? 0 : Math.atan2(nx, nz) * DEG, 0] };
  }

  /** The hull itself. */
  shell(b: PartBuilder, o: Opt = {}) {
    b.loft(symmetric(this.section(this.zs[0]!)), this.zs.map((t) => ({ t, s: [1, 1] as V2, profile: symmetric(this.section(t)) })), { axis: 'z', ...o });
  }

  /** Armour plate of thickness `t` hugging the surface between two z and two s values, on both sides. */
  belt(b: PartBuilder, o: BeltOpt) {
    const { z: [z0, z1], s: [s0, s1], t = 0.06, soft = 0.12 } = o;
    if (z1 - z0 < 0.05) return;
    const ss = [s0];
    for (let i = Math.floor(s0) + 1; i < s1 - 1e-4; i++) ss.push(i);
    ss.push(s1);
    const ring = (z: number, thick: number): V2[] => {
      const pts = ss.map((s) => this.point(z, s));
      const nrm = pts.map((p, i) => {
        const q = pts[Math.max(0, i - 1)]!, r = pts[Math.min(pts.length - 1, i + 1)]!;
        const l1 = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, l2 = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1;
        const ax = i ? (p[1] - q[1]) / l1 : 0, ay = i ? -(p[0] - q[0]) / l1 : 0;
        const cx = i < pts.length - 1 ? (r[1] - p[1]) / l2 : 0, cy = i < pts.length - 1 ? -(r[0] - p[0]) / l2 : 0;
        const l = Math.hypot(ax + cx, ay + cy) || 1;
        return [(ax + cx) / l, (ay + cy) / l] as const;
      });
      const out = pts.map((p, i) => [p[0] + nrm[i]![0] * thick, p[1] + nrm[i]![1] * thick] as V2);
      const inn = pts.map((p, i) => [p[0] - nrm[i]![0] * 0.06, p[1] - nrm[i]![1] * 0.06] as V2).reverse();
      return [...out, ...inn];
    };
    const e = Math.min(soft, (z1 - z0) * 0.3);
    const zs = [z0, z0 + e, ...this.zs.filter((z) => z > z0 + e + 0.02 && z < z1 - e - 0.02), z1 - e, z1];
    const make = () => b.loft(ring(z0, 0), zs.map((z, i) => ({ t: z, s: [1, 1] as V2, profile: ring(z, i === 0 || i === zs.length - 1 ? t * 0.35 : t) })), { axis: 'z', ...o });
    if (o.one) make(); else b.mirror(make);
  }

  /** Runs `fn` at n places along the port side (and mirrored), oriented so details face outward. */
  along(b: PartBuilder, o: { z: V2; s: number; n: number; lift?: number; one?: boolean }, fn: (i: number, z: number) => void) {
    const make = () => span(o.z[0], o.z[1], o.n).forEach((z, i) => b.group(this.frame(z, o.s, o.lift ?? 0), () => fn(i, z)));
    if (o.one) make(); else b.mirror(make);
  }

  /** Machinery packed between two s lines, in `n` patches that follow the curve. */
  machinery(b: PartBuilder, o: Opt & { z: V2; s: V2; n?: number; lift?: number; one?: boolean; density?: number; height?: number; unit?: number; mats?: readonly Slot[]; lights?: number }) {
    const n = o.n ?? Math.max(1, Math.round((o.z[1] - o.z[0]) / 2.2)), sm = (o.s[0] + o.s[1]) / 2, w = (o.z[1] - o.z[0]) / n;
    const { z: _z, s: _s, n: _n, lift, one, ...rest } = o;
    this.along(b, { z: [o.z[0] + w / 2, o.z[1] - w / 2], s: sm, n, lift: lift ?? 0, one: one ?? false }, (_, z) => {
      const p = this.point(z, o.s[0]), q = this.point(z, o.s[1]);
      greeble(b, [w, Math.hypot(p[0] - q[0], p[1] - q[1])], rest);
    });
  }

  /** Conformal rows of small lit windows. */
  ports(b: PartBuilder, o: { z: V2; s: number; n: number; lit?: number; size?: V2; lift?: number; mat?: Slot; one?: boolean }) {
    this.along(b, { ...o, lift: o.lift ?? 0.02 }, () => {
      const on = b.rng() < (o.lit ?? 0.7);
      b.box([o.size?.[0] ?? 0.1, o.size?.[1] ?? 0.08, 0.04], { mat: on ? (o.mat ?? 'light') : 'dark', bias: on ? b.rand(-1, 0.4) : 0, panel: 0, bevel: 0 });
    });
  }
}

/** A linked port and starboard socket. Write it for the +X side. */
export function pair(b: PartBuilder, id: string, o: SocketOpt) {
  b.mirror((s) => b.socket(`${id}.${s}`, { ...o, label: `${o.label ?? id} ${s}` }));
}

/** Two linked sockets on the centre line, for ships that carry their guns in a row. Both face the same way. */
export function inline(b: PartBuilder, id: string, o: SocketOpt, first: V3, second: V3, labels: readonly [string, string]) {
  b.socket(`${id}.L`, { ...o, at: first, label: labels[0] });
  b.socket(`${id}.R`, { ...o, at: second, label: labels[1] });
}

/** Square lattice girder from z0 to z1, `size` is [width, height]. */
export function truss(b: PartBuilder, z0: number, z1: number, size: V2, o: Opt & { r?: number; bays?: number; axis?: 'x' | 'y' | 'z' } = {}) {
  const r = o.r ?? 0.05, L = z1 - z0, bays = o.bays ?? Math.max(1, Math.round(L / size[1])), [w, h] = [size[0] / 2, size[1] / 2];
  const c: V2[] = [[-w, -h], [w, -h], [w, h], [-w, h]];
  b.group({ mat: 'joint', panel: 0, ...o }, () => {
    for (const [x, y] of c) b.box([r * 2, r * 2, L], { at: [x, y, (z0 + z1) / 2], bevel: 0 });
    for (let i = 0; i <= bays; i++) {
      const z = lerp(z0, z1, i / bays);
      for (let k = 0; k < 4; k++) {
        const p = c[k]!, q = c[(k + 1) % 4]!;
        b.tube([[p[0], p[1], z], [q[0], q[1], z]], r * 0.8, { smooth: false, seg: 4 });
        if (i < bays) {
          const u = i % 2 ? p : q, v = i % 2 ? q : p;
          b.tube([[u[0], u[1], z], [v[0], v[1], lerp(z0, z1, (i + 1) / bays)]], r * 0.6, { smooth: false, seg: 4 });
        }
      }
    }
  });
}

/** Pointed gothic arch outline, base centred on the origin. */
export function arch(w: number, h: number, n = 5): V2[] {
  const spring = h - w * 0.86, right: V2[] = [[w / 2, 0], [w / 2, spring]];
  // Two arcs of radius w, each centred on the opposite springing point.
  for (let i = 1; i <= n; i++) { const a = ((i / n) * 60) / DEG; right.push([-w / 2 + Math.cos(a) * w, spring + Math.sin(a) * w]); }
  return [...right, ...right.slice(0, -1).reverse().map(([x, y]) => [-x, y] as const)];
}

/** Leaded window in a stone frame, facing +Z, standing on `at`. */
export function lancet(b: PartBuilder, w: number, h: number, o: Opt & { glass?: Slot; bars?: number } = {}) {
  b.group(o, () => {
    b.prism(arch(w * 1.3, h * 1.1), 0.1, { bevel: 0.02, panel: 0, mat: o.mat ?? 'white' });
    b.prism(arch(w * 0.92, h * 0.96), 0.05, { at: [0, h * 0.04, 0.05], bevel: 0, panel: 0, mat: o.glass ?? 'light', bias: -0.6 });
    b.box([w * 0.1, h * 0.86, 0.04], { at: [0, h * 0.46, 0.08], bevel: 0, panel: 0, mat: 'dark' });
    b.row(o.bars ?? 2, [0, h * 0.26, 0], () => b.box([w * 0.9, h * 0.035, 0.04], { at: [0, h * 0.4, 0.08], bevel: 0, panel: 0, mat: 'dark' }));
  });
}

/** Octagonal gothic spire with crockets and a gilded finial. Base at the origin. */
export function spire(b: PartBuilder, r: number, h: number, o: Opt & { shaft?: number; light?: boolean } = {}) {
  const s = o.shaft ?? 0.4, y = h * s;
  b.group(o, () => {
    b.cyl(r, y, { at: [0, y / 2, 0], seg: 8, bevel: r * 0.1, panel: 1.4 });
    b.cyl(r * 1.22, h * 0.03, { at: [0, y, 0], seg: 8, mat: 'white', panel: 0 });
    b.lathe([[r * 1.05, y], [r * 0.62, y + (h - y) * 0.34], [r * 0.24, y + (h - y) * 0.74], [0.01, h]], { seg: 8, mat: 'secondary', crease: 10, panel: 0 });
    b.radial(4, () => { b.cyl(r * 0.16, h * 0.17, { r2: 0.004, at: [r * 0.98, y + h * 0.08, 0], seg: 4, mat: 'white', panel: 0 }); if (o.light ?? true) b.prism(arch(r * 0.42, y * 0.55), 0.04, { at: [0, y * 0.32, r * 0.95], bevel: 0, mat: 'light', bias: -0.8, panel: 0 }); }, { start: 45 });
    b.cyl(r * 0.08, h * 0.12, { at: [0, h * 1.03, 0], seg: 4, mat: 'gold', panel: 0 });
    b.box([r * 0.5, r * 0.09, r * 0.09], { at: [0, h * 1.05, 0], mat: 'gold', bevel: 0, panel: 0 });
  });
}

/** Corrugated freight container, `w` wide, `h` tall, `l` long along Z, centred. `bare` drops the ribs on boxes nobody sees. */
export function container(b: PartBuilder, w: number, h: number, l: number, mat: Slot, o: Opt & { bare?: boolean } = {}) {
  b.group({ bevel: 0, panel: 0, ...o } as Opt, () => {
    const bias = b.rand(-0.6, 0.4);
    b.box([w, h, l], { mat, bevel: 0, bias });
    if (o.bare) return;
    b.row(4, [0, 0, l * 0.22], () => b.box([w * 1.04, h * 0.74, l * 0.09], { mat, bias: bias - 0.8, bevel: 0 }));
    b.box([w * 0.8, h * 0.08, l * 1.02], { at: [0, h * 0.3, 0], mat: 'white', bias: -0.6, bevel: 0 });
  });
}

/** Raked smokestack with a hot throat, base at the origin. */
export function funnel(b: PartBuilder, w: number, l: number, h: number, o: Opt & { rake?: number; bands?: number } = {}) {
  const k = o.rake ?? 0.3, round = squircle(2.4, 14);
  b.group(o, () => {
    b.loft(round, [[0, w * 1.12, l * 1.12], [h * 0.2, w, l, 0, -k * h * 0.2], [h * 0.92, w * 0.92, l * 0.94, 0, -k * h * 0.92], [h * 0.93, w * 1.06, l * 1.06, 0, -k * h * 0.93], [h, w * 1.02, l * 1.02, 0, -k * h]], { crease: 40, panel: 0.8 });
    b.loft(round, [[h, w * 0.82, l * 0.84, 0, -k * h], [h + 0.02, w * 0.82, l * 0.84, 0, -k * h]], { mat: 'heat', bias: -1.6, panel: 0 });
    b.row(3, [w * 0.27, 0, 0], () => b.box([0.05, 0.06, l], { at: [0, h + 0.03, -k * h], mat: 'dark', bevel: 0, panel: 0 }));
    for (let i = 0; i < (o.bands ?? 1); i++) { const y = h * (0.7 - i * 0.16); b.loft(round, [[y, w * 1.0, l * 1.0, 0, -k * y], [y + h * 0.07, w * 1.0, l * 1.0, 0, -k * (y + h * 0.07)]], { mat: 'trim', panel: 0 }); }
    b.mirror(() => b.tube([[w * 0.36, 0, l * 0.44], [w * 0.36, h * 1.12, l * 0.44 - k * h]], 0.035, { smooth: false, mat: 'joint', panel: 0 }));
  });
}

/** Handrail: a thin wire on posts through points in local space. */
export function rail(b: PartBuilder, pts: readonly V3[], h = 0.16) {
  b.group({ mat: 'joint', panel: 0 }, () => {
    b.tube(pts.map((p) => [p[0], p[1] + h, p[2]] as V3), 0.014, { smooth: false, seg: 3 });
    for (const p of pts) b.box([0.022, h, 0.022], { at: [p[0], p[1] + h / 2, p[2]], bevel: 0 });
  });
}

/** Stepped gun ring that raises a turret above the deck. Top face at `h`. */
export function barbette(b: PartBuilder, r: number, h: number, at: V3, o: Opt = {}) {
  b.group({ at, ...o }, () => {
    b.cyl(r * 1.08, h + 0.5, { at: [0, h / 2 - 0.25, 0], seg: 18, bevel: 0.05, mat: o.mat ?? 'primary', panel: 0.8 });
    b.cyl(r * 1.17, 0.1, { at: [0, h - 0.04, 0], seg: 18, mat: 'joint', panel: 0 });
  });
}

export const polyInset = inset;

/** Rose window facing +Z: stone tracery over three rings of coloured glass. */
export function rose(b: PartBuilder, r: number, o: Opt & { petals?: number; stone?: Slot } = {}) {
  const n = o.petals ?? 12, stone = o.stone ?? 'white';
  b.group({ ...o, panel: 0 }, () => {
    b.cyl(r * 1.02, 0.08, { axis: 'z', seg: n * 2, mat: 'dark' });
    b.torus(r, r * 0.09, { axis: 'z', at: [0, 0, 0.05], seg: n * 2, tube: 5, mat: stone });
    b.torus(r * 0.62, r * 0.05, { axis: 'z', at: [0, 0, 0.06], seg: n * 2, tube: 4, mat: stone });
    b.radial(n, (i) => {
      b.box([r * 0.05, r * 0.66, 0.05], { at: [0, r * 0.62, 0.06], bevel: 0, mat: stone });
      b.group({ rot: [0, 0, 180 / n] }, () => {
        b.cyl(r * 0.13, 0.05, { axis: 'z', at: [0, r * 0.8, 0.04], seg: 6, mat: i % 2 ? 'light' : 'glow', bias: -0.8 });
        b.box([r * 0.13, r * 0.26, 0.04], { at: [0, r * 0.44, 0.04], bevel: 0, mat: i % 2 ? 'glow' : 'heat', bias: -1 });
      });
    }, { axis: 'z' });
    b.cyl(r * 0.24, 0.06, { axis: 'z', at: [0, 0, 0.06], seg: n, mat: 'energy', bias: -1 });
    b.torus(r * 0.25, r * 0.05, { axis: 'z', at: [0, 0, 0.09], seg: n, tube: 4, mat: 'gold' });
  });
}

/** Row of short lit dashes along +Z, for bellies and landing strips. Points down. */
export function dashes(b: PartBuilder, z: V2, x: number, y: number | ((z: number) => number), o: Opt & { step?: number; size?: V2 } = {}) {
  const n = Math.max(1, Math.round((z[1] - z[0]) / (o.step ?? 0.8))), [w, l] = o.size ?? [0.09, 0.34];
  for (const t of span(z[0], z[1], n)) b.box([w, 0.05, l], { mat: 'glow', bias: -0.6, bevel: 0, panel: 0, ...o, at: [x, typeof y === 'number' ? y : y(t), t] });
}

/** Folds of cloth: a circle whose radius alternates, so a loft through it gets vertical ridges. */
const pleats = (n: number, deep: number): V2[] => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? 0.5 : 0.5 - deep; return [Math.cos(a) * r, Math.sin(a) * r]; });

/** Hooded angel about 1 unit tall facing +Z, both hands on a sword that points at the keel. The wings sweep up and aft. */
export function saint(b: PartBuilder, o: Opt & { wings?: number } = {}) {
  b.group({ mat: 'white', ...o, panel: 0 }, () => {
    // Robe over a darker cloak that hangs open in front.
    b.loft(pleats(9, 0.08), [[-0.04, 0.4, 0.36, 0, 0.02], [0.06, 0.36, 0.32, 0, 0.02], [0.3, 0.27, 0.24], [0.52, 0.2, 0.17], [0.55, 0.23, 0.18], [0.68, 0.27, 0.17], [0.75, 0.13, 0.12]], { crease: 12 });
    b.loft(pleats(8, 0.09), [[-0.05, 0.52, 0.34, 0, -0.1], [0.2, 0.43, 0.27, 0, -0.08], [0.5, 0.35, 0.18, 0, -0.06], [0.7, 0.34, 0.15, 0, -0.03], [0.78, 0.17, 0.13, 0, -0.03]], { mat: 'tertiary', crease: 12 });
    b.box([0.24, 0.045, 0.2], { at: [0, 0.525, 0], mat: 'gold', bevel: 0.01 });
    b.box([0.09, 0.5, 0.02], { at: [0, 0.24, 0.155], rot: [-12, 0, 0], mat: 'gold', bevel: 0 });
    b.torus(0.21, 0.018, { at: [0, -0.03, 0.02], seg: 16, tube: 4, mat: 'gold' });
    // Hood: nothing inside but a light.
    b.loft(squircle(2.2, 10), [[-0.12, 0.05, 0.07, 0, 0.1], [-0.07, 0.15, 0.2, 0, 0.02], [0.03, 0.18, 0.22], [0.085, 0.15, 0.19, 0, -0.005]], { axis: 'z', at: [0, 0.85, 0], crease: 50 });
    b.prism([[-0.055, -0.06], [0, -0.095], [0.055, -0.06], [0.055, 0.03], [0, 0.08], [-0.055, 0.03]], 0.02, { at: [0, 0.845, 0.085], mat: 'dark', bevel: 0 });
    b.mirror(() => b.box([0.026, 0.012, 0.012], { at: [0.024, 0.85, 0.1], rot: [0, 0, 12], mat: 'glow', bevel: 0 }));
    // Halo with rays.
    b.group({ at: [0, 0.89, -0.08] }, () => {
      b.torus(0.2, 0.014, { axis: 'z', seg: 20, tube: 4, mat: 'gold' });
      b.radial(16, (i) => b.box([0.014, i % 2 ? 0.06 : 0.12, 0.012], { at: [0, i % 2 ? 0.24 : 0.27, 0], mat: 'gold', bevel: 0 }), { axis: 'z' });
    });
    // Sword.
    b.blade([[0, -0.034, 0.034, 0.03], [0.62, -0.028, 0.028, 0.026], [0.74, -0.002, 0.002, 0.004]], { at: [0, 0.5, 0.24], rot: [180, 0, 0], mat: 'steel' });
    b.box([0.012, 0.52, 0.036], { at: [0, 0.22, 0.24], mat: 'glow', bevel: 0 });
    b.box([0.24, 0.034, 0.045], { at: [0, 0.51, 0.24], mat: 'gold', bevel: 0.008 });
    b.cyl(0.018, 0.13, { at: [0, 0.58, 0.24], seg: 6, mat: 'dark' });
    b.sphere(0.032, { at: [0, 0.66, 0.24], mat: 'gold', seg: 8, rows: 5 });
    const k = o.wings ?? 1;
    b.mirror(() => {
      b.sphere(0.075, { at: [0.135, 0.69, 0], squash: [1, 0.8, 0.95], mat: 'gold', seg: 9, rows: 5 });
      b.tube([[0.14, 0.67, 0.01], [0.19, 0.53, 0.07], [0.12, 0.54, 0.16]], 0.042, { seg: 6, steps: 3 });
      b.cyl(0.045, 0.13, { r2: 0.06, at: [0.09, 0.545, 0.185], rot: [70, 34, 0], seg: 8 });
      b.cyl(0.048, 0.02, { at: [0.053, 0.522, 0.239], rot: [70, 34, 0], seg: 8, mat: 'dark' });
      b.box([0.05, 0.05, 0.05], { at: [0.028, 0.58, 0.24], mat: 'white', bevel: 0.012 });
      // Three layers of feathers along the arm of the wing.
      b.group({ at: [0.06, 0.62, -0.1], rot: [0, 80, 0], scale: k }, () => {
        const arm = (t: number): V2 => [0.42 * t, 0.42 * Math.sin(t * Math.PI * 0.62)];
        const fan = (n: number, a0: number, a1: number, l0: number, l1: number, w: number, lift: number, mat: Slot, t0: number) => span(0, 1, n).forEach((u) => {
          const [x, y] = arm(lerp(1, t0, u)), l = lerp(l0, l1, u ** 0.8);
          b.blade([[-0.03, -w * 0.4, w * 0.4, 0.016], [l * 0.6, -w * 0.52, w * 0.52, 0.018], [l * 0.92, -w * 0.3, w * 0.42, 0.01], [l, w * 0.1, w * 0.16, 0.004]], { at: [x, y, lift + u * 0.012], rot: [0, 0, -lerp(a0, a1, u)], mat, bias: (u * n) % 2 < 1 ? 0.3 : -0.4 });
        });
        fan(9, 24, 104, 1.0, 0.62, 0.115, 0, 'white', 0.1);
        fan(8, 34, 112, 0.6, 0.4, 0.105, 0.022, 'white', 0.05);
        fan(7, 44, 118, 0.32, 0.24, 0.1, 0.042, 'gold', 0);
        b.tube([0, 0.3, 0.6, 1].map((t): V3 => [...arm(t), 0.05]), 0.034, { mat: 'gold', seg: 6, steps: 3 });
      });
    });
  });
}

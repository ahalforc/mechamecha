import type { PartBuilder, Opt, Placement } from './builder.ts';
import type { V2, V3 } from './mesh.ts';
import type { Slot } from './slots.ts';
import { inset, ngon, rect } from './solids.ts';

/**
 * Reusable mechanical detail. These are plain functions over a builder: add your own
 * next to these, or keep them private to a part file.
 *
 * Surface details (vent, greeble, windows, strip, hatch) lie in the XY plane, face
 * +Z and are centred on `at`. Rotate them onto the surface you want.
 */

/** Recessed grille with angled slats. */
export function vent(b: PartBuilder, size: V2, o: Opt & { slats?: number; depth?: number; glow?: Slot } = {}) {
  const [w, h] = size;
  const n = o.slats ?? Math.max(2, Math.round(h / 0.09));
  const d = o.depth ?? 0.05;
  b.group(o, () => {
    b.box([w, h, d], { mat: o.glow ?? 'dark', bevel: 0.01, panel: 0 });
    b.row(n, [0, h / n, 0], () => b.box([w * 0.94, (h / n) * 0.42, d * 1.2], { at: [0, 0, d * 0.45], rot: [-28, 0, 0], mat: o.mat ?? 'frame', bevel: 0.005, panel: 0 }));
  });
}

/** Row or ring of small bolts. */
export function bolts(b: PartBuilder, points: readonly V2[], r = 0.025, o: Opt = {}) {
  b.group(o, () => points.forEach(([x, y]) => b.cyl(r, r * 1.2, { at: [x, y, 0], axis: 'z', seg: 6, mat: o.mat ?? 'joint', panel: 0 })));
}

/** Hydraulic ram between two points. */
export function piston(b: PartBuilder, from: V3, to: V3, r = 0.05, o: { mat?: Slot; rod?: Slot } = {}) {
  const mid: V3 = [from[0] * 0.45 + to[0] * 0.55, from[1] * 0.45 + to[1] * 0.55, from[2] * 0.45 + to[2] * 0.55];
  b.tube([from, mid], r, { mat: o.mat ?? 'frame', smooth: false, seg: 8 });
  b.tube([mid, to], r * 0.55, { mat: o.rod ?? 'steel', smooth: false, seg: 6 });
  b.sphere(r * 1.25, { at: from as V3, mat: 'joint', seg: 8, rows: 5 });
  b.sphere(r * 1.05, { at: to as V3, mat: 'joint', seg: 8, rows: 5 });
}

/** Sagging cable. `sag` bends the middle by a vector. */
export function hose(b: PartBuilder, from: V3, to: V3, sag: V3 = [0, -0.1, 0], r = 0.03, mat: Slot = 'dark') {
  const mid: V3 = [(from[0] + to[0]) / 2 + sag[0], (from[1] + to[1]) / 2 + sag[1], (from[2] + to[2]) / 2 + sag[2]];
  b.tube([from, mid, to], r, { mat, steps: 5 });
}

/** Ribbed flexible joint sleeve along Y. */
export function bellows(b: PartBuilder, r: number, h: number, ribs = 5, o: Opt = {}) {
  const pts: V2[] = [];
  for (let i = 0; i < ribs; i++) {
    const y = -h / 2 + (h * i) / ribs, s = h / ribs;
    pts.push([r * 0.82, y], [r, y + s * 0.3], [r, y + s * 0.7], [r * 0.82, y + s]);
  }
  b.lathe(pts, { seg: 12, mat: 'dark', panel: 0, ...o });
}

/** Rocket bell blowing toward -Z, with petals, hot throat and flame effect. */
export function nozzle(b: PartBuilder, r: number, len: number, o: Placement & { mat?: Slot; flame?: number; petals?: number; always?: boolean; seg?: number } = {}) {
  const seg = o.seg ?? 14;
  b.group(o, () => {
    b.lathe([[r * 0.5, 0], [r * 0.68, -len * 0.18], [r * 0.62, -len * 0.3], [r * 0.95, -len * 0.75], [r, -len], [r * 0.86, -len], [r * 0.5, -len * 0.35]], { axis: 'z', seg, mat: o.mat ?? 'joint', panel: 0 });
    b.torus(r * 0.72, r * 0.07, { axis: 'z', at: [0, 0, -len * 0.22], seg: seg + 2, tube: 5, mat: 'gold', panel: 0 });
    // The heat sits deep in the throat, so the bell keeps its shape when lit.
    b.torus(r * 0.66, r * 0.035, { axis: 'z', at: [0, 0, -len * 0.6], seg, tube: 4, mat: 'heat', panel: 0 });
    b.cyl(r * 0.56, 0.02, { axis: 'z', at: [0, 0, -len * 0.42], seg, mat: 'heat', panel: 0 });
    const petals = o.petals ?? 0;
    if (petals) b.radial(petals, () => b.box([r * 0.42, r * 0.1, len * 0.5], { at: [0, r * 0.98, -len * 0.72], rot: [6, 0, 0], mat: 'frame', bevel: 0.01 }), { axis: 'z' });
    if (o.flame !== 0) b.flame({ at: [0, 0, -len * 0.5], r: r * 0.6, len: o.flame ?? r * 5, always: o.always ?? false });
  });
}

/** Flat emissive strip. */
export function strip(b: PartBuilder, size: V2, o: Opt = {}) {
  b.box([size[0], size[1], 0.03], { bevel: 0.006, panel: 0, mat: 'glow', ...o });
}

/** Raised armour plate from a silhouette with an inset second layer. */
export function plate(b: PartBuilder, pts: readonly V2[], depth: number, o: Opt & { bevel?: number; axis?: 'x' | 'y' | 'z'; inner?: Slot; lift?: number; margin?: number } = {}) {
  b.group(o, () => {
    b.prism(pts, depth, { bevel: o.bevel ?? depth * 0.3, axis: o.axis ?? 'z' });
    if (o.inner) b.prism(inset(pts, o.margin ?? 0.08), depth + (o.lift ?? 0.04) * 2, { bevel: 0.02, axis: o.axis ?? 'z', mat: o.inner });
  });
}

/** Panel hatch with frame and handles. */
export function hatch(b: PartBuilder, size: V2, o: Opt = {}) {
  const [w, h] = size;
  b.group(o, () => {
    b.box([w, h, 0.04], { bevel: 0.012, panel: 0, bias: (o.bias ?? 0) - 0.6 });
    b.box([w * 0.82, h * 0.82, 0.07], { bevel: 0.02, panel: 0 });
    b.row(2, [w * 0.5, 0, 0], () => b.box([w * 0.05, h * 0.3, 0.1], { mat: 'joint', bevel: 0.005, panel: 0 }));
  });
}

/**
 * Scatters machinery over a rectangle: boxes, pipes, tanks, vents and domes. This
 * is what gives large hulls their sense of scale.
 */
export function greeble(b: PartBuilder, size: V2, o: Opt & { density?: number; height?: number; unit?: number; mats?: readonly Slot[]; lights?: number } = {}) {
  const [w, h] = size;
  const unit = o.unit ?? 0.28;
  const density = o.density ?? 0.6;
  const height = o.height ?? 0.16;
  const mats = o.mats ?? (['frame', 'frame', 'joint', 'secondary'] as const);
  const nx = Math.max(1, Math.round(w / unit)), ny = Math.max(1, Math.round(h / unit));
  const cw = w / nx, ch = h / ny;
  const used = new Set<number>();
  b.group(o, () => {
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        if (used.has(y * nx + x) || b.rng() > density) continue;
        const sx = x + 1 < nx && b.rng() < 0.45 ? 2 : 1;
        const sy = y + 1 < ny && b.rng() < 0.3 ? 2 : 1;
        for (let i = 0; i < sx; i++) for (let j = 0; j < sy; j++) used.add((y + j) * nx + x + i);
        const px = -w / 2 + (x + sx / 2) * cw, py = -h / 2 + (y + sy / 2) * ch;
        const bw = cw * sx * b.rand(0.65, 0.92), bh = ch * sy * b.rand(0.6, 0.92), d = height * b.rand(0.35, 1);
        const mat = mats[Math.floor(b.rng() * mats.length)]!;
        const bias = b.rand(-0.5, 0.5);
        const pick = b.rng();
        if (pick < 0.62) {
          // Tiny pieces are a pixel or two on screen: skip their chamfers.
          b.box([bw, bh, d], { at: [px, py, d / 2], mat, bias, bevel: unit > 0.35 ? Math.min(bw, bh) * 0.08 : 0, panel: 1.6 });
          if (b.rng() < 0.4) b.box([bw * 0.5, bh * 0.45, d * 0.5], { at: [px + bw * b.rand(-0.15, 0.15), py, d * 1.2], mat: 'joint', bias, bevel: 0, panel: 0 });
        } else if (pick < 0.76) {
          b.cyl(Math.min(bw, bh) * 0.42, d, { at: [px, py, d / 2], axis: 'z', seg: 8, mat, bias, bevel: d * 0.2, panel: 0 });
        } else if (pick < 0.88) {
          const along = bw > bh;
          const r = Math.min(bw, bh) * 0.24;
          b.row(2, along ? [0, r * 2.1, 0] : [r * 2.1, 0, 0], () => b.cyl(r, along ? bw : bh, { at: [px, py, r], axis: along ? 'x' : 'y', seg: 8, mat: 'joint', bias, bevel: r * 0.5, panel: 0 }));
        } else {
          vent(b, [bw, bh], { at: [px, py, 0.02], slats: 3 });
        }
        if (b.rng() < (o.lights ?? 0.08)) b.box([0.035, 0.035, 0.03], { at: [px, py, d + 0.03], mat: 'light', panel: 0, bevel: 0 });
      }
    }
  });
}

/** Grid of lit windows, some of them dark. */
export function windows(b: PartBuilder, size: V2, cols: number, rows: number, o: Opt & { lit?: number } = {}) {
  const [w, h] = size;
  b.group(o, () => {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const on = b.rng() < (o.lit ?? 0.75);
      b.box([(w / cols) * 0.62, (h / rows) * 0.5, 0.025], {
        at: [-w / 2 + ((x + 0.5) * w) / cols, -h / 2 + ((y + 0.5) * h) / rows, 0],
        mat: on ? 'light' : 'dark', bias: on ? b.rand(-1, 0.5) : 0, panel: 0, bevel: 0,
      });
    }
  });
}

/** Mast or whip antenna along +Y. */
export function antenna(b: PartBuilder, len: number, r = 0.03, o: Opt & { tip?: boolean } = {}) {
  b.group(o, () => {
    b.cyl(r * 1.8, len * 0.12, { at: [0, len * 0.06, 0], seg: 6, mat: 'joint', panel: 0 });
    b.cyl(r, len * 0.9, { r2: r * 0.35, at: [0, len * 0.55, 0], seg: 5, mat: o.mat ?? 'steel', panel: 0 });
    if (o.tip) b.box([r * 2.2, r * 2.2, r * 2.2], { at: [0, len, 0], mat: 'glow', panel: 0, bevel: 0 });
  });
}

/** Ball or drum joint with end caps, axle along X. */
export function hub(b: PartBuilder, r: number, w: number, o: Opt & { cap?: Slot } = {}) {
  b.group(o, () => {
    b.cyl(r, w, { axis: 'x', seg: 14, bevel: r * 0.15, mat: o.mat ?? 'joint', panel: 0 });
    b.cyl(r * 0.72, w * 1.12, { axis: 'x', seg: 12, bevel: r * 0.1, mat: o.cap ?? 'frame', panel: 0 });
    b.cyl(r * 0.32, w * 1.2, { axis: 'x', seg: 6, bevel: r * 0.06, mat: 'gold', panel: 0 });
  });
}

/** Gun barrel along +Z with sleeve, vents and brake. Starts at z = 0. */
export function barrel(b: PartBuilder, r: number, len: number, o: Placement & { mat?: Slot; brake?: boolean; rings?: number; seg?: number } = {}) {
  const seg = o.seg ?? 10, mat = o.mat ?? 'steel';
  b.group(o, () => {
    b.pipe(r, r * 0.62, len, { axis: 'z', at: [0, 0, len / 2], seg, mat });
    b.pipe(r * 1.35, r * 0.9, len * 0.32, { axis: 'z', at: [0, 0, len * 0.16], seg, mat: 'frame' });
    for (let i = 0; i < (o.rings ?? 2); i++) b.torus(r * 1.1, r * 0.18, { axis: 'z', at: [0, 0, len * (0.42 + i * 0.12)], seg: seg + 2, tube: 4, mat: 'joint', panel: 0 });
    if (o.brake ?? true) {
      b.pipe(r * 1.45, r * 0.7, len * 0.12, { axis: 'z', at: [0, 0, len * 0.95], seg, mat: 'frame', panel: 0 });
      b.box([r * 3.1, r * 0.5, len * 0.05], { at: [0, 0, len * 0.95], mat: 'dark', bevel: 0.005, panel: 0 });
    }
    b.cyl(r * 0.6, 0.01, { axis: 'z', at: [0, 0, len * 0.9], seg, mat: 'dark', panel: 0 });
  });
}

/** Lens or emitter: metal ring, dark throat, glowing core. Faces +Z. */
export function lens(b: PartBuilder, r: number, o: Placement & { color?: Slot; flare?: boolean; mat?: Slot } = {}) {
  b.group(o, () => {
    b.pipe(r, r * 0.74, r * 0.5, { axis: 'z', seg: 14, mat: o.mat ?? 'steel', panel: 0 });
    b.cyl(r * 0.76, r * 0.1, { axis: 'z', at: [0, 0, 0], seg: 12, mat: 'dark', panel: 0 });
    b.sphere(r * 0.5, { at: [0, 0, r * 0.08], squash: [1, 1, 0.5], mat: o.color ?? 'energy', seg: 10, rows: 6, panel: 0 });
    if (o.flare ?? true) b.flare({ at: [0, 0, r * 0.4], r: r * 1.6, color: o.color ?? 'energy' });
  });
}

/** Handy unit profiles for lofts. */
export const PROFILE = {
  /** Chamfered rectangle: the default armour cross-section. */
  plate: rect(0.18),
  /** Lightly chamfered rectangle. */
  block: rect(0.08),
  hex: ngon(6),
  oct: ngon(8),
  round: ngon(14),
} as const;

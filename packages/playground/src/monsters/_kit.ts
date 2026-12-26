import { squircle, type PartBuilder, type Slot, type V2 } from '#engine';

/**
 * Shapes shared by the monsters. They are parts like any other, built facing +Z with the ground at y = 0 (flyers around
 * their own middle). The game moves them by joint name, so names matter: `rise` and `pitch` carry the whole body, and
 * anything that comes in pairs ends in L or R.
 */
export { horn } from '../models/mecha/parts/weapons/_kit.ts';

export const FLESH = squircle(2.4, 12);
export const PLATE = squircle(3.4, 10);

/** The two joints that every monster hangs from: up and down, then nose up and down around `y`. */
export function body(b: PartBuilder, y: number, fn: () => void) {
  b.group({ panel: 0, crease: 44 }, () => {
    b.joint('rise', { slide: 'y', min: -40, max: 40 }, () => b.joint('pitch', { at: [0, y, 0], axis: 'x', min: -90, max: 90 }, fn));
  });
}

/** A ridged plate across the back, seen from the front as a bent chevron. */
export function scute(b: PartBuilder, w: number, h: number, depth: number, o: { at: readonly [number, number, number]; rot?: number; mat?: Slot; bias?: number }) {
  const pts: V2[] = [[-w / 2, -h * 0.35], [-w * 0.32, h * 0.3], [0, h], [w * 0.32, h * 0.3], [w / 2, -h * 0.35], [w * 0.3, h * 0.02], [0, h * 0.55], [-w * 0.3, h * 0.02]];
  b.prism(pts, depth, { at: o.at, rot: [o.rot ?? -14, 0, 0], mat: o.mat ?? 'primary', bevel: Math.min(0.08, depth * 0.2), bias: o.bias ?? 0 });
}

/** A row of teeth along X, pointing down. */
export function teeth(b: PartBuilder, n: number, w: number, len: number, at: readonly [number, number, number], flip = false) {
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * w, l = len * (0.7 + 0.3 * Math.abs(Math.sin(i * 2.4 + 1)));
    b.cyl(w * 0.05 + len * 0.1, l, { r2: 0.005, seg: 5, at: [at[0] + x, at[1] + (flip ? l / 2 : -l / 2), at[2] - Math.abs(x) * 0.25], rot: [flip ? 0 : 180, 0, 0], mat: 'white' });
  }
}

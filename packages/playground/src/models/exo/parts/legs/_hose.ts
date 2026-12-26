import { type PartBuilder, type Slot, type V2, squircle } from '#engine';

const soft = squircle(2.3, 16);

/** The dark layer on the thigh, which also carries the hip ball. */
export function thighHose(b: PartBuilder, up: number, k: number, o: { mat?: Slot } = {}) {
  b.sphere(0.27 * k, { mat: 'joint', panel: 0 });
  b.loft(soft, [[0.04, 0.48 * k, 0.54 * k], [-0.4, 0.6 * k, 0.7 * k, 0.01, 0.02], [-1.1, 0.48 * k, 0.56 * k, 0.01, 0.02], [-up + 0.12, 0.34 * k, 0.4 * k]], { mat: o.mat ?? 'dark', crease: 60, panel: 0 });
}

/** The same below the knee, with a calf. */
export function shinHose(b: PartBuilder, low: number, k: number, o: { mat?: Slot } = {}) {
  b.sphere(0.21 * k, { mat: 'joint', seg: 12, rows: 7, panel: 0 });
  b.loft(soft, [[-0.04, 0.35 * k, 0.38 * k], [-0.52, 0.4 * k, 0.52 * k, 0, -0.06], [-1.2, 0.28 * k, 0.35 * k, 0, -0.03], [-low + 0.04, 0.2 * k, 0.24 * k]], { mat: o.mat ?? 'dark', crease: 60, panel: 0 });
}

/**
 * Armoured shoe. `toe` is the length in front of the ankle and `lift` raises the heel. Drawn in plates that overlap toward
 * the toes, so that it reads as something that bends.
 */
export function shoe(b: PartBuilder, k: number, o: { toe?: number; lift?: number; point?: boolean; mat?: Slot; alt?: Slot; edge?: Slot } = {}) {
  const toe = o.toe ?? 0.74, h = o.lift ?? 0, mat = o.mat ?? 'primary', alt = o.alt ?? 'secondary', y = -0.42, w = 0.36 * k;
  b.cyl(0.13 * k, 0.3 * k, { axis: 'x', mat: 'joint', seg: 12, bevel: 0.03, panel: 0 });
  // Sole, then instep, then two plates over the toes, then the heel cup.
  const sole: V2[] = h > 0.02 ? [[-0.24, y + h], [-0.2, y + h * 0.4], [0.1, y + h * 0.7], [0.34, y], [toe, y], [toe + 0.02, y + 0.07], [0.34, y + 0.1], [-0.2, y + h + 0.1]] : [[-0.27, y], [toe, y], [toe + 0.02, y + 0.07], [-0.27, y + 0.08]];
  b.prism(sole, w * 1.06, { axis: 'x', mat: 'dark', bevel: 0.02, panel: 0 });
  b.prism([[-0.12, 0.06], [0.12, 0.1], [0.42, -0.16], [0.4, y + 0.06], [-0.16, y + 0.06 + h]], w * 0.94, { axis: 'x', mat, bevel: 0.05, panel: 0 });
  b.prism([[0.3, -0.07], [0.42, -0.12], [toe * 0.86, -0.24], [toe * 0.86, y + 0.06], [0.34, y + 0.06]], w, { axis: 'x', mat: alt, bevel: 0.05, panel: 0 });
  b.prism(o.point ? [[toe * 0.72, -0.2], [toe + 0.26, y + 0.1], [toe + 0.24, y + 0.03], [toe * 0.72, y + 0.05]] : [[toe * 0.72, -0.2], [toe * 0.98, -0.28], [toe + 0.04, y + 0.05], [toe * 0.72, y + 0.05]], w * (o.point ? 0.86 : 0.96), { axis: 'x', mat, bevel: 0.05, panel: 0 });
  b.prism([[-0.06, 0.02], [-0.24, 0.04], [-0.32, -0.16 + h * 0.5], [-0.28, y + 0.06 + h], [-0.08, y + 0.06 + h]], w * 0.9, { axis: 'x', mat: alt, bevel: 0.05, panel: 0 });
  if (o.edge) b.prism([[0.36, -0.1], [0.44, -0.13], [0.44, y + 0.07], [0.37, y + 0.07]], w * 1.05, { axis: 'x', mat: o.edge, bevel: 0.015, panel: 0 });
}

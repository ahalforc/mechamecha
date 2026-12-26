import { type PartBuilder, type Slot, squircle } from '#engine';

const soft = squircle(2.3, 14);

/** The dark sleeve under the armour, from the shoulder to the elbow. */
export function upperSleeve(b: PartBuilder, up: number, k: number, o: { mat?: Slot; rib?: Slot; ribs?: number } = {}) {
  b.loft(soft, [[0.06, 0.32 * k, 0.34 * k], [-0.4, 0.38 * k, 0.42 * k], [-0.8, 0.34 * k, 0.38 * k], [-up + 0.06, 0.25 * k, 0.28 * k]], { mat: o.mat ?? 'dark', crease: 60, panel: 0 });
  for (let i = 0; i < (o.ribs ?? 2); i++) b.torus(0.145 * k, 0.025, { at: [0, -up + 0.24 + i * 0.1, 0], mat: o.rib ?? 'joint', seg: 12, tube: 4, panel: 0 });
}

/** The same from the elbow to the wrist. */
export function lowerSleeve(b: PartBuilder, low: number, k: number, o: { mat?: Slot } = {}) {
  b.sphere(0.17 * k, { mat: 'joint', seg: 10, rows: 6, panel: 0 });
  b.loft(soft, [[-0.04, 0.27 * k, 0.29 * k], [-0.36, 0.33 * k, 0.36 * k], [-low + 0.04, 0.19 * k, 0.21 * k]], { mat: o.mat ?? 'dark', crease: 60, panel: 0 });
}

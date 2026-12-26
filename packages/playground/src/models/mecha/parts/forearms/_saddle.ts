import type { PartBuilder, Slot } from '#engine';

/**
 * Forearm working space: +Z runs down the arm past the fist, +X is out from the arm, +Y is the
 * front of a hanging arm (the top of a levelled one). Also bolts on a base plate with two straps.
 */
export function saddle(b: PartBuilder, fn: () => void, o: { len?: number; wide?: number; mat?: Slot } = {}) {
  const len = o.len ?? 0.8, wide = o.wide ?? 0.36;
  b.group({ rot: [90, 0, 0] }, () => {
    b.box([0.12, wide, len], { at: [0.03, 0, 0], mat: o.mat ?? 'frame', bevel: 0.03, panel: 0 });
    b.row(2, [0, 0, len * 0.72], () => b.box([0.18, wide + 0.12, 0.12], { at: [0, 0, 0], mat: 'joint', bevel: 0.03, panel: 0 }));
    fn();
  });
}

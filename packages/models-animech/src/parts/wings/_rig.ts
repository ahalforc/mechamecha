import type { PartBuilder } from '#engine';

/**
 * The joints of a wing that really flies. Spread along +X in the XZ plane. `flap` lifts it, `wingSweep` turns the tip to
 * the rear, and `wingFold` does the same to everything beyond the wrist. On the ground it is folded against the body.
 */
export function wing(b: PartBuilder, o: { wrist: number; inner: () => void; outer: () => void }) {
  b.joint('wingSweep', { axis: 'y', min: -25, max: 95, rest: 26, sway: [1.6, 0.13, 0.2], label: 'Wing sweep' }, () =>
    b.joint('flap', { axis: 'z', min: -65, max: 80, rest: 20, sway: [2.4, 0.16, 0], label: 'Wing beat' }, () => {
      o.inner();
      b.joint('wingFold', { at: [o.wrist, 0, 0], axis: 'y', min: -20, max: 150, rest: 24, label: 'Wing fold' }, () =>
        b.joint('wingTip', { axis: 'z', min: -50, max: 50, rest: -10, sway: [2.6, 0.16, -0.12], label: 'Wing tip' }, o.outer));
    }));
}

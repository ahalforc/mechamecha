import type { PartBuilder } from '#engine';

/** The joints of an arm that never touches the ground. `upper` hangs down -Y from the shoulder, `fore` starts at the elbow. */
export function arm(b: PartBuilder, o: { up: number; swing: number; spread: number; elbow: number; upper: () => void; fore: () => void }) {
  b.joint('shoulderPitch', { axis: 'x', min: -170, max: 80, rest: o.swing, sway: [2, 0.15, 0.1], label: 'Shoulder swing' }, () =>
    b.joint('shoulderRoll', { axis: 'z', min: -30, max: 120, rest: o.spread, sway: [1.4, 0.13, 0.4], label: 'Shoulder spread' }, () => {
      o.upper();
      b.joint('elbow', { at: [0, -o.up, 0], axis: 'x', min: -140, max: 12, rest: o.elbow, sway: [3, 0.17, 0.6], label: 'Elbow' }, o.fore);
    }));
}

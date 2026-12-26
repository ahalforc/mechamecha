import type { PartBuilder } from '#engine';
import { flesh } from '../_shape.ts';

/** The joints every arm shares. `upper` hangs down -Y from the shoulder ball, `fore` starts at the elbow. */
export function armRig(b: PartBuilder, o: { up: number; swing: number; spread: number; elbow: number; shoulder: () => void; upper: () => void; fore: () => void }) {
  flesh(b, () => b.joint('shoulderPitch', { axis: 'x', min: -190, max: 80, rest: o.swing, sway: [1.6, 0.13, 0.1], label: 'Shoulder swing' }, () => {
    o.shoulder();
    b.joint('shoulderRoll', { axis: 'z', min: -30, max: 120, rest: o.spread, sway: [1.4, 0.11, 0.4], label: 'Shoulder spread' }, () => {
      o.upper();
      b.joint('elbow', { at: [0, -o.up, 0], axis: 'x', min: -140, max: 12, rest: o.elbow, sway: [2, 0.15, 0.6], label: 'Elbow' }, o.fore);
    });
  }));
}

/** Makes FIRE swing the arm. The cut runs from `y` below the elbow to `reach` further down. */
export const rake = (b: PartBuilder, y: number, reach: number) => b.muzzle({ at: [0, y, 0.4], rot: [90, 0, 0], shot: 'slash', len: reach, rate: 0.6, size: 2.4, color: 'glow' });

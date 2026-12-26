import type { PartBuilder } from '#engine';
import { sweep } from '../_shapes.ts';

/**
 * A wing that opens like that of a bird. Two channels move all of it, in the editor and in a game: `wingYaw` sweeps it back,
 * and `wingFan` opens it, from 0 (folded, feathers down) to 100 (wide open). Every feather is geared to the second one.
 */
export function plumage(b: PartBuilder, o: {
  n: number;
  /** Length of the bone that carries the feathers. */
  arm: number;
  /** Angle of the last feather when the wing is open. 0 is level, more points up. */
  rise?: number;
  /** Angle of the bone, folded and open. */
  fold?: number;
  open?: number;
  /** Draws a feather that points along +Y. `t` goes from 0 near the body to 1 at the tip. */
  feather: (i: number, t: number) => void;
  bone?: () => void;
}) {
  const fold = o.fold ?? 74, open = o.open ?? 34, rise = o.rise ?? 24;
  b.joint('wingYaw', { axis: 'y', min: -50, max: 85, rest: 24, deploy: 8, sway: [2, 0.17, 0], label: 'Wing sweep' }, () => {
    b.joint('wingFan', { axis: 'z', min: -10, max: 130, rest: 34, deploy: 100, sway: [2.5, 0.19, 0.2], label: 'Wing spread' }, () => {});
    b.joint('wingArm', { axis: 'z', min: -180, max: 180, rest: fold, follow: ['wingFan', (open - fold) / 100], hidden: true }, () => {
      if (o.bone) o.bone();
      else sweep(b, [[-0.04, 0, 0, 0.13, 0.11], [o.arm * 0.35, 0.09, -0.02, 0.1, 0.09], [o.arm * 0.75, 0.05, -0.04, 0.08, 0.07], [o.arm * 1.06, -0.04, -0.06, 0.03]], { mat: 'primary', seg: 8, steps: 4 });
      for (let i = 0; i < o.n; i++) {
        const t = o.n > 1 ? i / (o.n - 1) : 1, shut = -88 + t * 5, wide = -76 + t * (76 + rise);
        b.joint(`quill${i}`, { at: [0.05 + t * o.arm, 0, -0.03 * i - 0.04], axis: 'z', min: -300, max: 180, rest: shut - fold, follow: ['wingFan', (wide - open - (shut - fold)) / 100], sway: [1.4, 0.31, i * 0.11], hidden: true }, () =>
          b.group({ rot: [0, 0, -90] }, () => o.feather(i, t)));
      }
    });
  });
}

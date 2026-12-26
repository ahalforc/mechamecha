import type { PartBuilder } from '#engine';
import { flesh } from '../_shape.ts';

/** The joints every wing shares: `wingYaw` beats it, `wingRoll` lifts it. Spread the wing out along +X in the XY plane. */
export function wingRig(b: PartBuilder, fn: () => void) {
  flesh(b, () => b.joint('wingYaw', { axis: 'y', min: -80, max: 80, rest: 24, deploy: 4, sway: [4, 0.14, 0], label: 'Wing beat' }, () =>
    b.joint('wingRoll', { axis: 'z', min: -70, max: 70, rest: 4, deploy: 14, sway: [3, 0.14, 0.2], label: 'Wing lift' }, () => b.group({ rot: [-14, 0, 0] }, fn))));
}

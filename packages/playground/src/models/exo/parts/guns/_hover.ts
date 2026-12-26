import type { PartBuilder } from '#engine';

/**
 * A gun that floats. Everything that belongs to it goes inside `fn`, built around its own middle with +Z ahead.
 *
 * The joints let the editor aim it. In a game the gun leaves its mounting point: it is found by its first joint, `hover`, and
 * from then on it follows the exo by itself. So nothing may be built outside of this function.
 */
export function hover(b: PartBuilder, o: { /** How far behind the middle the collector sits that takes in the power, and how wide it is. */ back: number; r?: number; size?: number; roll?: number }, fn: () => void) {
  const r = o.r ?? 0.2;
  b.joint('hover', { slide: 'y', min: -3, max: 3, rest: 0, sway: [0.07, 0.23, 0], hidden: true }, () =>
    b.joint('gunYaw', { axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Gun turn' }, () =>
      b.joint('gunPitch', { axis: 'x', min: -85, max: 85, aim: 'pitch', label: 'Gun tilt' }, () =>
        b.joint('gunRoll', { axis: 'z', min: -90, max: 90, rest: o.roll ?? 0, sway: [4, 0.17, 0.3], hidden: true }, () => b.group({ scale: o.size ?? 1, panel: 0 }, () => {
          // The collector: a ring with nothing in the middle but light. This is where the energy of the core arrives.
          b.torus(r, r * 0.17, { axis: 'z', at: [0, 0, -o.back], mat: 'gold', seg: 18, tube: 5, panel: 0 });
          b.torus(r * 0.7, r * 0.1, { axis: 'z', at: [0, 0, -o.back], mat: 'energy', seg: 16, tube: 4, panel: 0 });
          b.flare({ at: [0, 0, -o.back - 0.05], r: r * 1.5, color: 'energy' });
          fn();
        })))));
}

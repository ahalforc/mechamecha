import type { PartBuilder, Slot, SocketOpt, V3 } from '#engine';
import { FLESH, lerp } from '../_shape.ts';

/** Joints and mounts that every body shares, so that any pose moves any body and any limb fits it. */

/** The bend above the hips. Chest, arms, neck, wings and core go inside. Legs and tail stay outside. */
export function waist(b: PartBuilder, at: V3, fn: () => void) {
  b.joint('bodyYaw', { at, axis: 'y', min: -50, max: 50, sway: [1.2, 0.09, 0.2], label: 'Body turn' }, () =>
    b.joint('bodyPitch', { axis: 'x', min: -40, max: 60, sway: [1, 0.14, 0], label: 'Body bend' }, fn));
}

/**
 * Neck of three links that share one bend. It grows along +Y, tipped forward by `lean`, and curls by `curl` degrees a link.
 * It ends in the `head` socket, which stays level: say in `tilt` how far the chest itself leans forward. `draw` adds plates to a link.
 */
export function neck(b: PartBuilder, o: { at: V3; length: number; r: number; tip: number; lean: number; curl?: number; tilt?: number; head: string; mat?: Slot; draw?: (i: number, r0: number, r1: number, l: number) => void }) {
  const l = o.length / 3, curl = o.curl ?? 0;
  const link = (i: number) => {
    if (i === 3) { b.socket('head', { at: [0, 0, 0], rot: [-o.lean - curl * 2 - (o.tilt ?? 0), 0, 0], accepts: 'head', default: o.head, optional: false, label: 'Head' }); return; }
    const r0 = lerp(o.r, o.tip, i / 3), r1 = lerp(o.r, o.tip, (i + 1) / 3);
    const inside = () => {
      b.loft(FLESH, [[-l * 0.35, r0 * 2, r0 * 2], [l * 0.4, r0 * 2, r0 * 2.05], [l * 1.12, r1 * 1.9, r1 * 1.95]], { mat: o.mat ?? 'secondary' });
      o.draw?.(i, r0, r1, l);
      b.group({ at: [0, l, 0] }, () => link(i + 1));
    };
    if (i) b.joint(`neck${i}`, { axis: 'x', min: -60, max: 60, rest: curl, follow: ['neckPitch', 0.45], hidden: true }, inside);
    else inside();
  };
  b.joint('neckYaw', { at: o.at, axis: 'y', min: -65, max: 65, aim: 'yaw', label: 'Neck turn' }, () =>
    b.joint('neckPitch', { rot: [o.lean, 0, 0], axis: 'x', min: -45, max: 45, aim: 'pitch', sway: [1.6, 0.13, 0.3], label: 'Neck nod' }, () => link(0)));
}

/** Mounts along the back, neck to rump. In each one +Y points away from the back and +Z toward the head. `tilt` 0 lies flat, -90 stands up. */
export function spine(b: PartBuilder, first: number, spots: readonly (readonly [y: number, z: number, tilt: number])[], part: string | null) {
  spots.forEach(([y, z, tilt], i) => b.socket(`dorsal${first + i}`, { at: [0, y, z], rot: [tilt, 0, 0], accepts: 'dorsal', group: 'dorsal', default: part, label: `Dorsal ${first + i}` }));
}

/** A linked left and right mount for limbs. */
export const pair = (b: PartBuilder, id: string, o: SocketOpt) => b.mirror((s) => b.socket(`${id}.${s}`, o));

import type { PartBuilder } from '#engine';

/** Waist bearing shared by every lower body: `yaw` then `pitch`, in the usual channels. */
export function waist(b: PartBuilder, fn: () => void, o: { yaw?: number; pitch?: number } = {}) {
  const yaw = o.yaw ?? 50, pitch = o.pitch ?? 25;
  b.joint('waistYaw', { axis: 'y', min: -yaw, max: yaw, label: 'Waist twist' }, () => {
    b.joint('waistPitch', { axis: 'x', min: -pitch, max: pitch, label: 'Waist bend' }, fn);
  });
}

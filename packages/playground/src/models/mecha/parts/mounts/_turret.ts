import type { PartBuilder, Slot } from '#engine';

/** Swivel base bolted on the shoulder: foot, ring, and a yaw joint that follows the cursor in TRACK mode. */
export function swivel(b: PartBuilder, y: number, fn: () => void, o: { r?: number; foot?: Slot; ring?: Slot; yaw?: number; out?: number } = {}) {
  const r = o.r ?? 0.26, yaw = o.yaw ?? 50, out = o.out ?? 0.2;
  // Shifted outward so guns pass beside the head instead of through it. Long guns should rest muzzle up, so the face stays clear from the front.
  b.box([r * 2.3 + out, 0.18, r * 2.5], { at: [out / 2, 0.03, 0], taper: [0.8, 0.8], mat: o.foot ?? 'secondary', bevel: 0.04, panel: 0 });
  b.cyl(r, 0.1, { at: [out, 0.15, 0], mat: o.ring ?? 'gold', seg: 14, bevel: 0.02, panel: 0 });
  b.joint('mountYaw', { at: [out, 0.2, 0], axis: 'y', min: -yaw, max: yaw, aim: 'yaw', label: 'Turret yaw' }, () => {
    b.cyl(r * 0.82, Math.max(0.05, y - 0.2), { at: [0, (y - 0.2) / 2, 0], mat: 'joint', seg: 10, panel: 0 });
    b.group({ at: [0, y - 0.2, 0] }, fn);
  });
}

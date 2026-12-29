import type { PartBuilder } from '#engine';

/** A ring on the back that turns to its target all the way round, and a cradle on it that tips the guns up. */
export function turret(b: PartBuilder, o: { r: number; high: number; base?: () => void; guns: () => void }) {
  b.cyl(o.r * 1.12, 0.36, { at: [0, 0.14, 0], seg: 18, bevel: 0.08, mat: 'joint', panel: 0 });
  b.joint('turretYaw', { at: [0, 0.3, 0], axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Turret turn' }, () => {
    b.cyl(o.r, 0.4, { at: [0, 0.12, 0], seg: 16, bevel: 0.1, mat: 'frame' });
    o.base?.();
    b.joint('turretPitch', { at: [0, o.high, 0], axis: 'x', min: -60, max: 14, aim: 'pitch', label: 'Turret pitch' }, o.guns);
  });
}

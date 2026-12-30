import { PROFILE, choice, definePart, range } from '#engine';
import { elevate, gun, turret } from '../_rig.ts';
import { ladder, ports } from '../_shapes.ts';

export const tripleTurret = definePart({
  id: 'turret.triple',
  kind: 'turret',
  name: 'NAVAL TURRET',
  blurb: 'Main battery, unchanged. Even the brass plate with the yard number is still on it.',
  tags: ['citadel', 'gun'],
  stats: { mass: 18, firepower: 62, mobility: -4 },
  params: { length: range('Barrel length', 1.2, 3, 2.1), barrels: choice('Barrels', ['3', '2', '1'], '3'), size: range('Size', 0.75, 1.3, 1), rest: range('Resting elevation', 0, 40, 16, 1) },
  build(b, p) {
    const n = Number(p.barrels);
    b.group({ scale: p.size }, () => turret(b, { r: 0.56, yaw: 80 }, () => {
      b.loft(PROFILE.hex, [[0.04, 1.3, 1.5, 0, -0.1], [0.16, 1.36, 1.6, 0, -0.1], [0.5, 1.12, 1.24, 0, -0.16], [0.58, 0.96, 1.04, 0, -0.18]], { mat: 'primary' });
      b.box([0.9, 0.34, 0.4], { at: [0, 0.3, 0.5], mat: 'secondary', bevel: 0.07 });
      b.mirror(() => { b.box([0.16, 0.12, 0.3], { at: [0.62, 0.44, -0.3], mat: 'secondary', bevel: 0.03, panel: 0 }); b.cyl(0.05, 0.06, { axis: 'z', at: [0.62, 0.44, -0.13], mat: 'glass', seg: 8, panel: 0 }); });
      ports(b, 0.5, 4, { at: [0, 0.36, -0.86], rot: [12, 180, 0] });
      ladder(b, 0.42, { at: [0.36, 0.08, -0.84], rot: [0, 180, 0] });
      elevate(b, [0, 0.32, 0.56], -p.rest, () => { for (let i = 0; i < n; i++) gun(b, `recoil${i}`, [(i - (n - 1) / 2) * 0.32, 0, 0.04], 0.095, p.length, { shot: 'shell', rate: 0.6, delay: i * 0.18, size: 2.4 }); });
    }));
  },
});

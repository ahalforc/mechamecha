import { definePart, range, toggle } from '#engine';
import { elevate, gun, turret } from '../_rig.ts';
import { slab } from '../_shapes.ts';

export const flakTurret = definePart({
  id: 'turret.flak',
  kind: 'turret',
  name: 'TWIN MOUNT',
  blurb: 'Keeps the flies off. A fly is anything smaller than a house.',
  tags: ['titan', 'bulwark', 'citadel', 'gun'],
  stats: { mass: 8, firepower: 34, mobility: -1 },
  params: { length: range('Barrel length', 0.8, 2, 1.4), size: range('Size', 0.8, 1.4, 1), rest: range('Resting elevation', 0, 60, 24, 1), shield: toggle('Gun shield', true) },
  build(b, p) {
    b.group({ scale: p.size }, () => turret(b, { r: 0.32, yaw: 100 }, () => {
      slab(b, [0.6, 0.4, 0.66], { at: [0, 0.24, -0.1], mat: 'secondary', cut: 0.07 });
      b.cyl(0.05, 0.22, { at: [0.2, 0.5, -0.2], mat: 'joint', seg: 8, panel: 0 });
      elevate(b, [0, 0.36, 0.1], -p.rest, () => {
        b.cyl(0.13, 0.7, { axis: 'x', mat: 'joint', seg: 12, bevel: 0.02, panel: 0 });
        if (p.shield) b.mirror(() => b.box([0.3, 0.44, 0.07], { at: [0.22, 0.06, 0.24], rot: [-12, 14, 0], mat: 'primary', bevel: 0.025 }));
        for (const [i, x] of [-0.17, 0.17].entries()) gun(b, `recoil${i}`, [x, 0, 0.16], 0.065, p.length, { shot: 'bolt', rate: 1.6, delay: i * 0.3, size: 1.6 });
        b.cyl(0.14, 0.24, { axis: 'x', at: [0.46, 0, -0.04], mat: 'gold', seg: 12, bevel: 0.02, panel: 0 });
      });
    }));
  },
});

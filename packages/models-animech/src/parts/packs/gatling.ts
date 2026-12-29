import { definePart, hose, range } from '#engine';
import { SHELL, cap } from '../_shape.ts';
import { turret } from './_turret.ts';

export const gatlingPack = definePart({
  id: 'pack.gatling', kind: 'pack', name: 'STANDING OVATION',
  blurb: 'Two rotary guns, one belt, and no off position that anybody has found.',
  tags: ['feline', 'swift', 'saurian'],
  stats: { mass: 9, armor: 5, firepower: 46 },
  params: { length: range('Barrel length', 1.8, 4, 2.7, 0.1), barrels: range('Barrels', 4, 8, 6), spread: range('Spread', 0.7, 1.5, 1), drum: range('Drum', 0.6, 1.3, 1) },
  build(b, p) {
    const x = 0.95 * p.spread, d = p.drum;
    turret(b, {
      r: 0.85, high: 0.9,
      base: () => b.cyl(0.62 * d, 1.5, { axis: 'x', at: [0, 0.72, -1.05], seg: 14, bevel: 0.12, mat: 'secondary' }),
      guns: () => {
        b.cyl(0.3, x * 2, { axis: 'x', seg: 10, mat: 'joint', panel: 0 });
        b.mirror((s) => b.group({ at: [x, 0, 0] }, () => {
          b.loft(SHELL, [[-1.2, 0.7, 0.75], [-0.4, 0.95, 1.05], [0.7, 0.85, 0.9]], { axis: 'z', mat: 'primary' });
          cap(b, 0.34, { at: [0.5, 0, -0.1], depth: 0.2 });
          hose(b, [-0.2, -0.1, -1.1], [-0.5, -0.2, -1.5], [0, -0.2, -0.2], 0.12);
          b.joint(`spin${s}`, { at: [0, 0, 0.7], axis: 'z', fireSpin: s === 'L' ? 1100 : -1100, hidden: true }, () => {
            b.radial(p.barrels, () => b.cyl(0.075, p.length, { axis: 'z', at: [0, 0.26, p.length / 2], seg: 6, mat: 'steel', panel: 0 }), { axis: 'z' });
            for (const t of [0.15, 0.6, 0.97]) b.cyl(0.36, 0.13, { axis: 'z', at: [0, 0, p.length * t], seg: 12, mat: 'frame', panel: 0 });
          });
          b.muzzle({ at: [0, 0, 0.8 + p.length], shot: 'shell', rate: 9, delay: s === 'L' ? 0 : 0.055, size: 0.5 });
        }));
      },
    });
  },
});

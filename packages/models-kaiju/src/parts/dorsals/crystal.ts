import { definePart, range } from '#engine';
import { PLATE, flesh } from '../_shape.ts';

export const crystalDorsal = definePart({
  id: 'dorsal.crystal', kind: 'dorsal', name: 'COLD FORGE',
  blurb: 'Grows a hand a year. Someone has been measuring.',
  tags: ['umbral', 'primal', 'barrage'],
  stats: { mass: 7, hide: 10, fury: 16, dread: 6 },
  params: { count: range('Crystals', 3, 9, 6), height: range('Height', 0.6, 1.7, 1), lean: range('Lean', 0, 60, 34, 1) },
  build(b, p) {
    flesh(b, () => {
      b.loft(PLATE, [[-0.6, 3.4, 4.2], [0.35, 2.4, 3.2]], { mat: 'secondary' });
      for (let i = 0; i < p.count; i++) {
        const a = i * 2.4, d = i ? 0.5 + (i / p.count) * 1.2 : 0, h = p.height * (i ? 3.4 - (i / p.count) * 1.9 : 4.4), r = 0.62 - (i / p.count) * 0.22;
        b.group({ at: [Math.sin(a) * d * 0.9, 0, Math.cos(a) * d * 1.2], rot: [Math.cos(a) * d * 16 - p.lean * 0.6, 0, -Math.sin(a) * d * 22] }, () => {
          b.cyl(r * 0.8, h * 0.72, { r2: r, seg: 6, at: [0, h * 0.34, 0], mat: i % 3 === 2 ? 'energy' : 'glass', bias: 1, crease: 6 });
          b.cyl(r, h * 0.3, { r2: 0.02, seg: 6, at: [0, h * 0.85, 0], mat: i % 3 === 1 ? 'glow' : 'energy', crease: 6 });
        });
      }
      b.flare({ at: [0, 3 * p.height, -0.6], r: 2.2, color: 'energy' });
      b.muzzle({ at: [0, 4.2 * p.height, -1], rot: [-64, 0, 0], shot: 'homing', rate: 1.4, size: 1.6 });
    });
  },
});

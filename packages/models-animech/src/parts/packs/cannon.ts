import { barrel, definePart, lens, range, strip, toggle } from '#engine';
import { SHELL, cap } from '../_shape.ts';
import { turret } from './_turret.ts';

export const cannonPack = definePart({
  id: 'pack.cannon', kind: 'pack', name: 'LONG DISTANCE CALL',
  blurb: 'Twin beam cannon on a full turntable. It looks wherever the head looks, and disagrees with it loudly.',
  tags: ['canine', 'saurian', 'tyrant', 'hulk'],
  stats: { mass: 10, armor: 5, firepower: 48, power: -16 },
  params: { length: range('Barrel length', 2.6, 6, 4.2, 0.1), calibre: range('Calibre', 0.7, 1.5, 1), barrels: range('Barrels', 1, 3, 2), sight: toggle('Sight', true) },
  build(b, p) {
    const n = p.barrels, c = p.calibre, w = 0.62 * c;
    turret(b, {
      r: 0.95, high: 0.95,
      base: () => b.mirror(() => { b.prism([[-0.7, 0.2], [-0.4, 1.25], [0.4, 1.25], [0.8, 0.2]], 0.3, { axis: 'x', at: [n * w * 0.5 + 0.42, 0, 0], mat: 'secondary', bevel: 0.08 }); cap(b, 0.36, { at: [n * w * 0.5 + 0.6, 0.95, 0], depth: 0.24 }); }),
      guns: () => {
        b.loft(SHELL, [[-1.5, n * w * 0.8 + 0.3, 0.8 * c], [-0.6, n * w + 0.45, 1.05 * c], [0.9, n * w + 0.35, 0.95 * c], [1.3, n * w * 0.9, 0.7 * c]], { axis: 'z', mat: 'primary' });
        strip(b, [n * w * 0.6, 0.14], { at: [0, 0.52 * c, -0.2], rot: [-90, 0, 0], mat: 'glow' });
        for (let i = 0; i < n; i++) b.joint(`recoil${i}`, { at: [(i - (n - 1) / 2) * w, 0, 1.0], slide: 'z', min: -0.8, max: 0, rest: 0, recoil: -0.6, hidden: true }, () => {
          barrel(b, 0.2 * c, p.length, { seg: 10, rings: 3 });
          b.muzzle({ at: [0, 0, p.length], shot: 'bolt', rate: 1.1, delay: i * 0.18, size: 1.1 * c });
        });
        if (p.sight) { b.box([0.3, 0.34, 0.9], { at: [0, 0.72 * c, 0.3], mat: 'frame', bevel: 0.06 }); lens(b, 0.15, { at: [0, 0.74 * c, 0.78], color: 'glow' }); }
      },
    });
  },
});

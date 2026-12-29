import { antenna, barrel, definePart, greeble, range, toggle } from '#engine';
import { SHELL, cap } from '../_shape.ts';
import { turret } from './_turret.ts';

export const howdahPack = definePart({
  id: 'pack.howdah', kind: 'pack', name: 'UPSTAIRS NEIGHBOUR',
  blurb: 'A siege howitzer with a deck around it, and a rail for the people who thought they wanted to ride.',
  tags: ['hulk'],
  stats: { mass: 20, armor: 14, firepower: 58, sensors: 8 },
  params: { length: range('Barrel length', 2.6, 5.6, 4, 0.1), calibre: range('Calibre', 0.7, 1.4, 1), rail: toggle('Deck rail', true), mast: toggle('Mast', true) },
  build(b, p) {
    const c = p.calibre;
    b.box([3.7, 0.4, 4.4], { at: [0, 0.2, 0], mat: 'secondary', bevel: 0.14 });
    b.mirror(() => {
      b.prism([[-2.0, 0.3], [-1.6, -0.9], [1.6, -0.9], [2.0, 0.3]], 0.26, { axis: 'x', at: [1.85, 0, 0], rot: [0, 0, 14], mat: 'tertiary', bevel: 0.08 });
      greeble(b, [0.7, 3.4], { at: [1.4, 0.4, 0], rot: [-90, 0, 0], density: 0.7, height: 0.3, unit: 0.5, lights: 0.14 });
      if (p.rail) { b.tube([[1.72, 0.9, -2.05], [1.72, 0.9, 2.05]], 0.05, { mat: 'steel', smooth: false }); for (let i = 0; i < 5; i++) b.cyl(0.04, 0.6, { at: [1.72, 0.62, -2 + i], seg: 5, mat: 'steel', panel: 0 }); }
    });
    if (p.mast) antenna(b, 2.6, 0.05, { at: [-1.4, 0.4, -1.8], tip: true });
    b.group({ at: [0, 0.35, 0.1] }, () => turret(b, {
      r: 1.15, high: 1.05,
      base: () => b.mirror(() => { b.prism([[-1.2, 0.1], [-0.9, 1.5], [0.5, 1.6], [1.2, 0.1]], 0.34, { axis: 'x', at: [0.95, 0, 0], mat: 'primary', bevel: 0.1 }); cap(b, 0.42, { at: [1.18, 1.05, 0], depth: 0.26 }); }),
      guns: () => {
        b.loft(SHELL, [[-1.6, 1.0 * c, 1.0 * c], [-0.4, 1.35 * c, 1.4 * c], [1.2, 1.0 * c, 1.1 * c]], { axis: 'z', mat: 'joint' });
        b.joint('recoil', { at: [0, 0, 1.0], slide: 'z', min: -1.4, max: 0, rest: 0, recoil: -1.2, hidden: true }, () => { barrel(b, 0.36 * c, p.length, { seg: 12, rings: 4 }); b.muzzle({ at: [0, 0, p.length], shot: 'shell', rate: 0.6, size: 2.4 * c }); });
        b.mirror(() => { barrel(b, 0.1, 1.9, { at: [0.72 * c, 0.42 * c, 0.4], seg: 8, rings: 1 }); });
      },
    }));
  },
});

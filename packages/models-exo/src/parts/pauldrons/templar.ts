import { definePart, range, toggle } from '#engine';
import { lame } from '../_armour.ts';

export const templarPauldron = definePart({
  id: 'pauldron.templar', kind: 'pauldron', name: 'SPAULDER', blurb: 'A dome and three hoops. If it ever needed improving, somebody would have mentioned it.',
  tags: ['templar'], stats: { mass: 1, armor: 7 },
  params: { size: range('Size', 0.8, 1.5, 1.12), hoops: range('Hoops', 1, 5, 3, 1), haute: range('Neck guard', 0, 1.4, 0.7), boss: toggle('Cross', true) },
  build(b, p) {
    b.group({ scale: p.size, at: [0.04, 0.02, 0] }, () => {
      b.sphere(0.43, { squash: [1, 0.8, 1.08], at: [0.06, 0, 0], seg: 18, rows: 9, mat: 'primary', panel: 0 });
      b.torus(0.44, 0.03, { at: [0.06, -0.02, 0], scale: [1, 1, 1.08], mat: 'gold', seg: 24, tube: 5, panel: 0 });
      for (let i = 0; i < p.hoops; i++) lame(b, 0.42 + i * 0.012, 0.46 + i * 0.012, 0.0 - i * 0.17, -0.22 - i * 0.17, { arc: 210 - i * 10, turn: 90, squash: 1.06, t: 0.05, at: [0.07 + i * 0.01, 0, 0], mat: i % 2 ? 'steel' : 'primary', edge: i === p.hoops - 1 ? 'gold' : 'steel', rim: 0.04 });
      if (p.haute > 0.05) b.prism([[-0.4, 0.2], [0.4, 0.2], [0.3, 0.32 + 0.34 * p.haute], [-0.34, 0.36 + 0.4 * p.haute]], 0.06, { axis: 'x', at: [-0.14, 0, 0], rot: [0, 0, 14], mat: 'secondary', bevel: 0.03, panel: 0 });
      if (p.boss) b.group({ at: [0.47, 0.08, 0], rot: [0, 0, 14] }, () => { b.box([0.05, 0.3, 0.07], { mat: 'gold', bevel: 0.015, panel: 0 }); b.box([0.05, 0.07, 0.24], { at: [0, 0.04, 0], mat: 'gold', bevel: 0.015, panel: 0 }); });
    });
  },
});

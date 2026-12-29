import { barrel, definePart, range, toggle } from '#engine';
import { SHELL, cap, eye, slab } from '../_shape.ts';
import { skull } from './_skull.ts';

export const stegoHead = definePart({
  id: 'head.stegosaurus', kind: 'head', name: 'SMALL PRINT',
  blurb: 'Not much room in there. It was decided to fill it with guns.',
  tags: ['hulk', 'saurian'],
  stats: { mass: 4, armor: 12, firepower: 14, sensors: 14 },
  params: { size: range('Size', 0.8, 1.35, 1.05), snout: range('Snout', 0.8, 1.4, 1), crest: range('Neck plates', 0, 3, 2), guns: toggle('Chin guns', true) },
  build(b, p) {
    const s = p.snout, tip = 1.1 + 1.6 * s;
    skull(b, {
      size: p.size, jaw: [0, -0.35, 0.1], gape: 28,
      top: () => {
        b.loft(SHELL, [[-0.8, 1.2, 1.2], [0.3, 1.45, 1.35], [1.3, 0.95, 0.9, 0, -0.05], [tip, 0.55, 0.5, 0, -0.15]], { axis: 'z', mat: 'frame' });
        b.loft(SHELL, [[-0.9, 1.3, 0.7, 0, 0.55], [0.3, 1.55, 0.75, 0, 0.5], [1.3, 1.05, 0.6, 0, 0.26], [tip - 0.1, 0.7, 0.45, 0, 0.02]], { axis: 'z', mat: 'primary' });
        b.prism([[tip - 0.4, 0.2], [tip - 0.4, -0.35], [tip + 0.2, -0.45], [tip + 0.3, -0.1]], 0.56, { axis: 'x', mat: 'steel', bevel: 0.12 });
        b.mirror(() => {
          slab(b, [[-0.6, 0.45], [0.8, 0.35], [1.5, -0.05], [1.1, -0.45], [-0.4, -0.55]], 0.72, 0.24, { mat: 'secondary', rot: [0, 8, 0] });
          eye(b, 0.34, [0.7, 0.3, 0.95], { turn: 54, tilt: 8 });
          cap(b, 0.3, { at: [0.82, -0.3, 0.1], depth: 0.24 });
          for (let i = 0; i < p.crest; i++) b.group({ at: [0.32, 0.8, 0.1 - i * 0.65], rot: [-14, 0, -16], scale: 0.5 + i * 0.12 }, () => { b.prism([[-0.4, 0], [-0.7, 0.7], [0, 1.8], [0.6, 0.7], [0.4, 0]], 0.26, { axis: 'x', mat: 'primary', bevel: 0.08 }); b.prism([[-0.2, 0.2], [-0.36, 0.7], [0, 1.3], [0.3, 0.7], [0.2, 0.2]], 0.36, { axis: 'x', mat: 'tertiary', bevel: 0.04, panel: 0 }); });
        });
      },
      low: () => {
        b.loft(SHELL, [[-0.3, 1.05, 0.6, 0, -0.12], [0.9, 0.75, 0.45, 0, -0.2], [tip - 0.35, 0.45, 0.3, 0, -0.12]], { axis: 'z', mat: 'secondary' });
        if (p.guns) b.mirror(() => { b.box([0.3, 0.34, 0.8], { at: [0.42, -0.5, 0.5], mat: 'frame', bevel: 0.07 }); barrel(b, 0.08, 0.95, { at: [0.42, -0.5, 0.85], seg: 8, rings: 1 }); b.muzzle({ at: [0.42, -0.5, 1.8], shot: 'bolt', rate: 3.2, size: 0.5 }); });
      },
    });
  },
});

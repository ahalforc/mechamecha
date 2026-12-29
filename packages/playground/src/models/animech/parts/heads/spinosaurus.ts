import { definePart, range, toggle } from '#engine';
import { SHELL, cap, eye, slab } from '../_shape.ts';
import { bite, skull, teeth } from './_skull.ts';
import { throat } from './_tyrant.ts';

export const spinoHead = definePart({
  id: 'head.spinosaurus', kind: 'head', name: 'TIDE TABLE',
  blurb: 'A long narrow jaw for things that try to swim away. Nothing has so far managed.',
  tags: ['saurian', 'tyrant'],
  stats: { mass: 9, armor: 18, firepower: 36, sensors: 18 },
  params: { size: range('Size', 0.85, 1.25, 1), snout: range('Snout', 0.8, 1.35, 1), crest: range('Crest', 0, 1.6, 1), teeth: range('Teeth', 6, 11, 9), cannon: toggle('Throat cannon', false) },
  build(b, p) {
    const s = p.snout, tip = 1.4 + 3.6 * s, c = p.crest;
    skull(b, {
      size: p.size, jaw: [0, -0.4, -0.05], gape: 50, open: 22,
      top: () => {
        b.loft(SHELL, [[-0.9, 1.5, 1.6], [0.3, 1.8, 1.65, 0, 0.05], [1.5, 1.2, 1.05, 0, 0.05], [tip - 0.3, 0.62, 0.5, 0, -0.02]], { axis: 'z', mat: 'frame' });
        // The end of the snout is wider than what is behind it.
        b.loft(SHELL, [[-1.0, 1.5, 0.8, 0, 0.75], [0.2, 1.95, 0.9, 0, 0.72], [1.4, 1.3, 0.75, 0, 0.45], [tip * 0.62, 0.85, 0.58, 0, 0.25], [tip * 0.86, 0.95, 0.62, 0, 0.16], [tip + 0.12, 0.62, 0.42, 0, 0.06]], { axis: 'z', mat: 'primary' });
        if (c > 0.05) b.prism([[2.6, 0.5], [1.7, 0.95 + 0.55 * c], [0.7, 1.05 + 0.75 * c], [0.1, 0.9 + 0.3 * c], [0.4, 0.7]], 0.24, { axis: 'x', mat: 'tertiary', bevel: 0.07 });
        b.mirror(() => {
          b.prism([[0.9, 0.3], [tip - 0.1, 0.1], [tip - 0.1, -0.18], [tip * 0.62, -0.12], [0.9, -0.36]], 0.24, { axis: 'x', at: [0.44, 0, 0], rot: [0, -4.5, 0], mat: 'secondary', bevel: 0.08 });
          slab(b, [[-0.8, 0.65], [0.6, 0.5], [1.0, -0.1], [0.3, -0.7], [-0.7, -0.75], [-1.3, 0.1]], 0.9, 0.3, { mat: 'primary', inner: 'tertiary', rot: [0, 6, 0] });
          eye(b, 0.38, [0.78, 0.55, 1.3], { turn: 50, tilt: 18 });
          cap(b, 0.42, { at: [1.06, -0.4, -0.05], depth: 0.3 });
        });
        teeth(b, p.teeth, [0.36, -0.14, tip - 0.1], [0.66, -0.3, 0.95], 0.44);
        if (p.cannon) throat(b, 1.2, 2);
        bite(b, [0, -0.25, tip - 0.8], 5.4);
      },
      low: () => {
        b.loft(SHELL, [[-0.5, 1.45, 0.8, 0, 0.0], [0.8, 1.15, 0.6, 0, -0.18], [tip * 0.6, 0.62, 0.42, 0, -0.14], [tip * 0.88, 0.7, 0.42, 0, -0.1], [tip, 0.45, 0.28, 0, -0.04]], { axis: 'z', mat: 'secondary' });
        teeth(b, p.teeth - 1, [0.26, 0.04, tip - 0.2], [0.44, 0.06, 1.0], 0.36, true);
      },
    });
  },
});

import { definePart, range, toggle, vent } from '#engine';
import { SHELL, cap, eye, slab } from '../_shape.ts';
import { bite, skull, teeth } from './_skull.ts';
import { studs, throat } from './_tyrant.ts';

export const tyrantHead = definePart({
  id: 'head.tyrant', kind: 'head', name: 'FINAL PARAGRAPH',
  blurb: 'Closes with the force of a dry dock. If that is not enough, there is a particle cannon in the throat.',
  tags: ['saurian', 'tyrant'],
  stats: { mass: 12, armor: 26, firepower: 46, sensors: 12, power: -12 },
  params: { size: range('Size', 0.85, 1.25, 1.05), snout: range('Snout', 0.8, 1.35, 1), brow: range('Brow', 0.5, 1.6, 1), teeth: range('Teeth', 5, 9, 7), cannon: toggle('Throat cannon', true) },
  build(b, p) {
    const s = p.snout, tip = 1.5 + 2.7 * s, w = p.brow;
    skull(b, {
      size: p.size, jaw: [0, -0.6, -0.1], gape: 52, open: 24,
      top: () => {
        b.loft(SHELL, [[-1.0, 1.9, 2.1, 0, 0.1], [0.3, 2.3, 2.2, 0, 0.1], [1.6, 1.75, 1.5, 0, 0.1], [tip - 0.2, 1.1, 0.9, 0, 0.05]], { axis: 'z', mat: 'frame' });
        b.loft(SHELL, [[-1.15, 1.9, 1.0, 0, 0.95], [0.2, 2.45, 1.15, 0, 0.95], [1.5, 1.8, 1.0, 0, 0.62], [tip * 0.72, 1.45, 0.95, 0, 0.45], [tip, 1.15, 0.72, 0, 0.26], [tip + 0.22, 0.8, 0.42, 0, 0.16]], { axis: 'z', mat: 'primary' });
        b.prism([[-0.9, 1.3], [0.3, 1.7], [1.6, 1.3], [tip * 0.75, 1.02], [tip, 0.72], [tip * 0.6, 0.6], [-0.5, 0.8]], 0.5, { axis: 'x', mat: 'tertiary', bevel: 0.13 });
        b.mirror(() => {
          b.prism([[1.0, 0.45], [tip - 0.1, 0.25], [tip - 0.05, -0.22], [2.2, -0.4], [0.9, -0.5]], 0.34, { axis: 'x', at: [0.72, 0, 0], rot: [0, -7, 0], mat: 'secondary', bevel: 0.11 });
          slab(b, [[-0.9, 0.9], [0.6, 0.6], [1.1, -0.1], [0.5, -0.9], [-0.6, -1.0], [-1.2, 0]], 1.12, 0.36, { mat: 'primary', inner: 'secondary', rot: [0, 6, 0] });
          vent(b, [0.5, 0.42], { at: [0.98, 0.1, 2.15], rot: [0, 78, 0], slats: 3, depth: 0.08 });
          eye(b, 0.44, [0.98, 0.72, 1.5], { turn: 46, tilt: 20 });
          b.prism([[-0.4, 0.9], [0.7, 1.05 + 0.4 * w], [1.75, 0.98 + 0.12 * w], [1.7, 0.85], [0.4, 0.8]], 0.42, { axis: 'x', at: [1.0, 0, 0], rot: [0, -8, 0], mat: 'secondary', bevel: 0.12 });
          cap(b, 0.52, { at: [1.32, -0.6, -0.1], depth: 0.36 });
          studs(b, [[1.0, 1.35, -0.2], [0.98, 1.2, -0.8]], 0.7 * w);
          b.box([0.16, 0.14, 0.26], { at: [0.34, 0.5, tip + 0.02], mat: 'dark', panel: 0 });
        });
        teeth(b, p.teeth, [0.42, -0.2, tip - 0.05], [0.9, -0.42, 1.0], 0.62);
        teeth(b, 2, [0.14, -0.12, tip + 0.1], [0.32, -0.14, tip + 0.06], 0.42);
        if (p.cannon) throat(b, 1.7, 2.4);
        bite(b, [0, -0.3, tip - 0.5], 5.8);
      },
      low: () => {
        const t = tip - 0.05;
        b.loft(SHELL, [[-0.6, 1.9, 1.1, 0, 0.0], [0.7, 1.75, 0.9, 0, -0.25], [t * 0.7, 1.25, 0.65, 0, -0.2], [t, 0.8, 0.42, 0, -0.08]], { axis: 'z', mat: 'secondary' });
        b.prism([[t * 0.4, -0.45], [t * 0.98, -0.2], [t * 0.86, -0.72], [t * 0.5, -0.9]], 0.62, { axis: 'x', mat: 'primary', bevel: 0.14 });
        teeth(b, p.teeth - 1, [0.3, 0.06, t - 0.15], [0.66, 0.08, 1.05], 0.52, true);
        teeth(b, 1, [0.12, 0.08, t - 0.04], [0.12, 0.08, t - 0.04], 0.4, true);
      },
    });
  },
});

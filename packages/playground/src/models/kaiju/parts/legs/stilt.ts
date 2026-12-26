import { definePart, range, toggle } from '#engine';
import { PLATE, horn, talons } from '../_shape.ts';
import { legRig } from './_rig.ts';

export const stiltLeg = definePart({
  id: 'leg.stilt', kind: 'leg', name: 'LONG VIGIL',
  blurb: 'Can stand without moving for eleven years. Then takes one step.',
  tags: ['umbral', 'leap'],
  stats: { mass: 5, hide: 8, fury: 6, speed: 20, dread: 6 },
  params: { length: range('Length', 0.7, 1.3, 1), bone: range('Bone', 0.7, 1.5, 1), greaves: toggle('Greaves', true), lit: toggle('Lit marrow', true) },
  build(b, p) {
    const l = p.length, k = p.bone;
    legRig(b, {
      hip: -30, spread: 9, knee: 60, ankle: -30, thigh: 6.2 * l, shin: 6.6 * l,
      upper: () => {
        b.sphere(0.95 * k, { mat: 'white' });
        horn(b, [[0, 0.2, 0, 0.7 * k], [0.3, -2.0 * l, 0.2, 0.52 * k], [0.1, -4.6 * l, 0.1, 0.5 * k], [0, -6.2 * l, 0, 0.85 * k]], { mat: 'white', steps: 2 });
        if (p.lit) b.tube([[0.45, -0.8, 0.5], [0.75, -2.6 * l, 0.62], [0.4, -5.4 * l, 0.55]], 0.14, { mat: 'glow', seg: 5 });
        if (p.greaves) b.blade([[0, -0.9, 1.1, 0.4], [2.2 * l, -0.8, 0.7, 0.3], [4.6 * l, -0.05, 0.05, 0.04]], { at: [0.9 * k, 0.7, 0], rot: [180, 90, 0], mat: 'primary' });
      },
      lower: () => {
        b.sphere(0.8 * k, { mat: 'tertiary' });
        horn(b, [[0, 0, 0.5, 0.5 * k], [0, 0.9, 1.1, 0.34], [0, 2.3, 1.2, 0.03]], { mat: 'white', steps: 2 });
        horn(b, [[0, 0, 0, 0.72 * k], [0, -2.4 * l, -0.4, 0.48 * k], [0, -6.6 * l, 0, 0.5 * k]], { mat: 'white', steps: 2 });
        horn(b, [[0.3, -0.4, -0.5, 0.2], [0.4, -2.6 * l, -1.0, 0.24], [0.1, -6.2 * l, -0.4, 0.14]], { mat: 'steel', steps: 2, seg: 6 });
        if (p.greaves) b.blade([[-0.6, -0.75, 0.75, 0.4], [2.4 * l, -0.85, 0.85, 0.34], [5.6 * l, -0.1, 0.1, 0.06]], { at: [0, -0.4, 0.7 * k], rot: [180, 0, 0], mat: 'primary' });
      },
      foot: () => {
        b.sphere(0.56 * k, { mat: 'tertiary' });
        b.loft(PLATE, [[0.1, 0.8, 0.9], [-1.0, 1.4, 1.7, 0, 0.3]], { mat: 'white' });
        talons(b, 2, { at: [0, -0.9, 0.4], spread: 20, width: 0.45, r: 0.34, len: 3.0, hook: 0.6, toe: 'white', mat: 'steel' });
        horn(b, [[0, -0.7, -0.3, 0.34], [0, -0.7, -1.4, 0.24], [0, -1.3, -2.3, 0.02]], { mat: 'steel' });
      },
    });
  },
});

import { definePart, range } from '#engine';
import { PLATE, horn } from '../_shape.ts';
import { armRig, rake } from './_rig.ts';

export const pincerArm = definePart({
  id: 'arm.pincer', kind: 'arm', name: 'CUSTOMS HOUSE',
  blurb: 'Nothing gets through the strait without paying. Payment is the boat.',
  tags: ['carapace', 'swipe'],
  stats: { mass: 12, hide: 26, fury: 28 },
  params: { size: range('Claw size', 0.7, 1.6, 1.1), length: range('Length', 0.7, 1.4, 1), teeth: range('Teeth', 2, 6, 4), gape: range('Gape', 6, 40, 20, 1) },
  build(b, p) {
    const l = p.length, s = p.size;
    armRig(b, {
      up: 3.0 * l, spread: 34, swing: -48, elbow: -58,
      shoulder: () => { b.sphere(1.25, { mat: 'tertiary' }); b.loft(PLATE, [[-0.9, 1.6, 1.8], [0.6, 2.4, 2.4], [1.4, 1.2, 1.3]], { at: [0.3, 0.2, 0], mat: 'primary' }); },
      upper: () => { b.loft(PLATE, [[0, 1.4, 1.5], [-1.5 * l, 1.9, 1.9], [-3.1 * l, 1.3, 1.4]], { mat: 'primary' }); horn(b, [[0.7, -1.4 * l, 0, 0.4], [1.8, -1.0 * l, 0, 0.03]], { mat: 'white', seg: 6 }); },
      fore: () => {
        b.sphere(0.95, { mat: 'tertiary' });
        b.loft(PLATE, [[0, 1.4, 1.4], [-0.9, 1.7, 1.7], [-1.7, 1.2, 1.3]], { mat: 'secondary' });
        b.group({ at: [0, -1.7, 0], scale: s }, () => {
          // Palm, a fixed lower finger, and a thumb that snaps.
          b.loft(PLATE, [[0.2, 1.4, 1.4], [-1.3, 3.6, 2.4, 0.2, 0], [-2.8, 3.4, 2.2, 0.3, 0], [-3.6, 2.2, 1.6, 0.6, 0]], { mat: 'primary' });
          b.prism([[-1.3, -0.6], [0.4, -0.4], [1.9, -1.2], [1.7, -2.6], [0, -2.9], [-1.2, -2.2]], 2.7, { at: [0.2, 0.1, 0], mat: 'tertiary', bevel: 0.4 });
          horn(b, [[1.2, -3.0, 0, 1.0], [1.8, -4.8, 0.1, 0.85], [1.3, -6.6, 0.1, 0.5], [0.2, -7.6, 0, 0.05]], { mat: 'primary', steps: 3, flat: 1.1 });
          for (let i = 0; i < p.teeth; i++) b.cyl(0.32, 0.8, { r2: 0.05, seg: 6, at: [0.95 - i * 0.1, -3.9 - i * 0.72, 0.05], rot: [0, 0, 82], mat: 'white' });
          b.joint('thumb', { at: [-0.7, -2.9, 0], axis: 'z', min: -50, max: 8, rest: -4, deploy: -p.gape, sway: [4, 0.33, 0.2], label: 'Pincer' }, () => {
            b.sphere(0.72, { mat: 'tertiary' });
            horn(b, [[0, 0, 0, 0.72], [-0.6, -1.7, 0.1, 0.62], [-0.3, -3.3, 0.1, 0.38], [0.6, -4.4, 0, 0.04]], { mat: 'primary', steps: 3 });
            for (let i = 0; i < p.teeth - 1; i++) b.cyl(0.26, 0.7, { r2: 0.04, seg: 6, at: [-0.05 + i * 0.05, -1.0 - i * 0.74, 0.05], rot: [0, 0, -82], mat: 'white' });
          });
          rake(b, -3.0, 4.4);
        });
      },
    });
  },
});

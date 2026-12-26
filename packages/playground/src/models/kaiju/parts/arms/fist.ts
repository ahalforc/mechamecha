import { definePart, range, toggle } from '#engine';
import { FLESH, PLATE, horn, scute } from '../_shape.ts';
import { armRig, rake } from './_rig.ts';

export const fistArm = definePart({
  id: 'arm.fist', kind: 'arm', name: 'QUARRYMAN',
  blurb: 'Forearms like bridge piers. Has no word for door.',
  tags: ['primal', 'swipe', 'slam'],
  stats: { mass: 14, hide: 22, fury: 34, speed: -4 },
  params: { length: range('Length', 0.8, 1.5, 1.1), club: range('Forearm', 0.8, 1.5, 1.05), studs: range('Knuckle studs', 0, 4, 4), slate: toggle('Slate plates', true), lit: toggle('Lit seam', true) },
  build(b, p) {
    const l = p.length, c = p.club;
    armRig(b, {
      up: 4.6 * l, spread: 14, swing: -12, elbow: -26,
      shoulder: () => {
        b.sphere(2.3, { squash: [1, 1.05, 1.1], mat: 'primary' });
        scute(b, 4.4, 1.6, 2.6, { at: [0.6, 1.4, 0], rot: 0, mat: 'tertiary' });
        horn(b, [[1.0, 1.8, 0, 0.7], [2.2, 3.1, -0.2, 0.42], [2.4, 4.6, -1.0, 0.03]], { mat: 'white', steps: 2 });
      },
      upper: () => b.loft(FLESH, [[0.6, 2.8, 2.9], [-2.0 * l, 2.8, 3.0, 0.2, 0.1], [-4.8 * l, 2.0, 2.2]], { mat: 'secondary' }),
      fore: () => {
        b.sphere(1.3, { mat: 'tertiary' });
        b.loft(PLATE, [[0.2, 2.1, 2.2], [-2.0 * l, 3.6 * c, 3.5 * c, 0.2, 0.1], [-4.4 * l, 4.2 * c, 4.0 * c, 0.2, 0.2], [-5.8 * l, 3.2 * c, 3.2 * c, 0, 0.3]], { mat: 'primary' });
        if (p.slate) for (let i = 0; i < 3; i++) b.prism([[-1.5 * c, 0.9], [1.5 * c, 0.9], [1.7 * c, -0.5], [0, -1.2], [-1.7 * c, -0.5]], 0.8, { at: [1.75 * c - i * 0.02, (-1.6 - i * 1.5) * l, 0.1], rot: [0, 90, 0], mat: i % 2 ? 'primary' : 'tertiary', bevel: 0.22 });
        if (p.lit) b.torus(2.0 * c, 0.26, { at: [0.2, -3.2 * l, 0.1], axis: 'y', seg: 16, tube: 5, mat: 'glow', bias: -0.5 });
        const y = -6.0 * l;
        b.loft(PLATE, [[0.6, 2.6 * c, 2.6 * c], [-0.8, 3.7 * c, 3.0 * c, 0, 0.3], [-1.9, 3.3 * c, 2.7 * c, 0, 0.3]], { at: [0, y, 0], mat: 'secondary' });
        b.row(4, [0.86 * c, 0, 0], (i) => {
          b.box([0.8 * c, 1.3, 1.5], { at: [0, y - 1.6, 1.25 * c], rot: [-10, 0, 0], mat: 'tertiary', bevel: 0.3 });
          if (i < p.studs) horn(b, [[0, y - 1.5, 1.7 * c, 0.36], [0, y - 1.7, 2.6 * c, 0.03]], { mat: 'white', seg: 6 });
        });
        b.box([0.9, 1.7, 1.1], { at: [-1.9 * c, y - 0.8, 0.9], rot: [-20, 0, 14], mat: 'tertiary', bevel: 0.3 });
        rake(b, y - 0.8, 2.6);
      },
    });
  },
});

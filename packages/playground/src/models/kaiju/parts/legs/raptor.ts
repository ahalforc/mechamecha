import { definePart, range } from '#engine';
import { FLESH, PLATE, horn, talons } from '../_shape.ts';
import { legRig } from './_rig.ts';

export const raptorLeg = definePart({
  id: 'leg.raptor', kind: 'leg', name: 'GANTRY HOPPER',
  blurb: 'Clears a six-lane bridge from a standing start. The bridge does not clear anything.',
  tags: ['saurian', 'umbral', 'leap'],
  stats: { mass: 9, hide: 10, fury: 10, speed: 24 },
  params: { length: range('Length', 0.75, 1.35, 1), thigh: range('Thigh', 0.8, 1.4, 1), sickle: range('Sickle claw', 0, 1.8, 1), quills: range('Quills', 0, 5, 3) },
  build(b, p) {
    const l = p.length, t = p.thigh;
    legRig(b, {
      hip: -52, spread: 8, knee: 96, ankle: -76, thigh: 4.8 * l, shin: 4.8 * l,
      upper: () => {
        b.loft(FLESH, [[1.0, 2.0, 2.6], [-1.0 * l, 3.0 * t, 4.0 * t, 0.2, -0.1], [-3.4 * l, 2.0 * t, 2.4 * t, 0.1, 0], [-4.9 * l, 1.5, 1.6]], { mat: 'secondary' });
        b.prism([[-1.5, -1.6], [0.7, -2.6], [1.6, 0.2], [0.4, 1.4], [-1.3, 0.8]], 0.8, { axis: 'x', at: [1.4 * t, -0.8 * l, 0], mat: 'primary', bevel: 0.24 });
      },
      lower: () => {
        b.sphere(0.95, { mat: 'tertiary' });
        horn(b, [[0, 0.4, 0.5, 0.55], [0, 1.0, 1.3, 0.38], [0, 2.0, 1.6, 0.03]], { mat: 'white', steps: 2 });
        b.loft(FLESH, [[0.2, 1.5, 1.8], [-1.4 * l, 1.8 * t, 2.2 * t, 0, -0.3], [-4.8 * l, 0.95, 1.0]], { mat: 'secondary' });
        b.box([0.9, 3.0 * l, 0.5], { at: [0, -1.9 * l, 0.74], rot: [3, 0, 0], mat: 'primary', bevel: 0.18 });
        for (let i = 0; i < p.quills; i++) horn(b, [[0, (-0.8 - i * 0.7) * l, -1.0 + i * 0.12, 0.26], [0, (-0.4 - i * 0.7) * l, -2.1 + i * 0.16, 0.18], [0, (0.4 - i * 0.7) * l, -3.0 + i * 0.2, 0.02]], { mat: 'trim', seg: 5 });
      },
      foot: () => {
        // The instep is the third segment of the leg.
        b.sphere(0.66, { mat: 'tertiary' });
        b.loft(PLATE, [[0.1, 0.95, 1.0], [-1.9 * l, 1.0, 1.1, 0, 0.1], [-3.0 * l, 1.6, 1.3, 0, 0.3]], { mat: 'primary' });
        b.group({ at: [0, -3.0 * l, 0.3], rot: [32, 0, 0] }, () => {
          talons(b, 3, { at: [0, -0.1, 0.1], spread: 24, width: 0.55, r: 0.46, len: 3.0, hook: 0.5, toe: 'secondary' });
          horn(b, [[0, 0, -0.2, 0.42], [0, -0.1, -1.2, 0.3], [0, -0.6, -1.9, 0.03]], { mat: 'white' });
          if (p.sickle > 0.05) horn(b, [[-0.6, 0.2, 0.6, 0.34], [-0.8, 0.3 + 1.1 * p.sickle, 1.3, 0.26], [-0.8, 0.5 + 0.8 * p.sickle, 1.4 + 1.2 * p.sickle, 0.03]], { mat: 'steel', steps: 2, flat: 0.6 });
        });
      },
    });
  },
});

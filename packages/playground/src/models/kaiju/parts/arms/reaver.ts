import { definePart, range, toggle } from '#engine';
import { FLESH, PLATE, horn, talons } from '../_shape.ts';
import { armRig, rake } from './_rig.ts';

export const reaverArm = definePart({
  id: 'arm.reaver', kind: 'arm', name: 'REAVER',
  blurb: 'Short, for something this size. Still reaches the nineteenth floor.',
  tags: ['saurian', 'swipe'],
  stats: { mass: 6, hide: 8, fury: 22 },
  params: { length: range('Length', 0.75, 1.6, 1), muscle: range('Muscle', 0.8, 1.4, 1), claws: range('Claws', 2, 5, 4), talon: range('Claw length', 0.6, 1.7, 1), spur: toggle('Elbow spur', true) },
  build(b, p) {
    const l = p.length, m = p.muscle;
    armRig(b, {
      up: 3.4 * l, spread: 16, swing: -18, elbow: -52,
      shoulder: () => {
        b.sphere(1.6 * m, { mat: 'primary' });
        horn(b, [[0.8, 0.9, 0, 0.6], [1.9, 2.1, -0.2, 0.34], [2.1, 3.4, -1.0, 0.03]], { mat: 'white', steps: 2 });
        horn(b, [[1.2, 0.2, -0.3, 0.45], [2.3, 0.9, -0.7, 0.26], [2.8, 1.6, -1.5, 0.03]], { mat: 'white', steps: 2 });
      },
      upper: () => b.loft(FLESH, [[0.4, 2.0 * m, 2.2 * m], [-1.6 * l, 1.8 * m, 2.0 * m, 0.1, 0.1], [-3.5 * l, 1.4, 1.5]], { mat: 'secondary' }),
      fore: () => {
        b.sphere(0.88, { mat: 'tertiary' });
        if (p.spur) horn(b, [[0, 0.1, -0.4, 0.55], [0, 0.5, -1.6, 0.36], [0, 1.3, -2.7, 0.03]], { mat: 'white', steps: 2 });
        b.loft(PLATE, [[0.2, 1.3, 1.4], [-1.3 * l, 1.9 * m, 2.0 * m], [-3.0 * l, 1.25, 1.35]], { mat: 'primary' });
        for (let i = 0; i < 3; i++) b.box([0.5, 0.8 * l, 1.3 - i * 0.12], { at: [0.92 * m - i * 0.12, (-0.7 - i * 0.85) * l, 0], rot: [0, 0, -4], mat: 'tertiary', bevel: 0.16 });
        const wrist = -3.1 * l, t = p.talon;
        b.loft(FLESH, [[0.5, 1.2, 1.3], [-0.5, 2.2, 1.3, 0, 0.1], [-1.2, 2.3, 0.9, 0, 0.2]], { at: [0, wrist, 0], mat: 'secondary' });
        talons(b, p.claws, { at: [0, wrist - 0.9, 0.15], rot: [78, 0, 0], spread: 20, width: 0.8, r: 0.34, len: 3.0 * t, hook: -0.7 });
        horn(b, [[-0.9, wrist - 0.4, 0.3, 0.38], [-1.5, wrist - 1.0, 0.9, 0.28], [-1.4, wrist - 1.6 * t, 1.8, 0.03]], { mat: 'white', steps: 2 });
        rake(b, wrist - 0.6, 3.2 * t);
      },
    });
  },
});

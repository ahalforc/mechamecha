import { definePart, piston, range } from '#engine';
import { SHELL, cap, horn, slab, strut } from '../_shape.ts';
import { arm } from './_rig.ts';

export const hookArm = definePart({
  id: 'arm.hook', kind: 'arm', name: 'GAFF',
  blurb: 'Long arms, for a body that was built to pull ships out of the water.',
  tags: ['saurian', 'tyrant'],
  stats: { mass: 6, armor: 9, firepower: 18, mobility: 3 },
  params: { length: range('Length', 0.8, 1.35, 1), claw: range('Hook', 0.7, 1.8, 1.2), guard: range('Shoulder guard', 0.7, 1.4, 1) },
  build(b, p) {
    const l = 2.4 * p.length, c = p.claw, g = p.guard;
    arm(b, {
      up: l, swing: 26, spread: 16, elbow: -84,
      upper: () => b.group({ at: [0.25, 0, 0] }, () => {
        strut(b, l, 0.75, 1);
        b.loft(SHELL, [[0.2, 0.9, 1.1], [-l * 0.45, 1.05, 1.25], [-l * 0.92, 0.75, 0.85]], { mat: 'secondary' });
        slab(b, [[-1.0 * g, 0.2], [-0.2, 1.1 * g], [0.9 * g, 0.7 * g], [0.9 * g, -0.6], [0, -1.2 * g], [-0.9 * g, -0.6]], 0.55, 0.36, { mat: 'primary' });
        cap(b, 0.55, { at: [0.82, 0, 0], depth: 0.34 });
      }),
      fore: () => b.group({ at: [0.25, 0, 0] }, () => {
        cap(b, 0.5, { depth: 1.15 });
        b.loft(SHELL, [[-0.2, 0.85, 1.0], [-l * 0.45, 1.05, 1.2], [-l * 0.95, 0.75, 0.85]], { mat: 'primary' });
        piston(b, [0.3, -0.3, 0.6], [0.25, -l * 0.9, 0.45], 0.1);
        horn(b, [[0, -l * 0.95, 0.15, 0.36], [0, -l - 0.7 * c, 0.5, 0.3], [0, -l - 1.5 * c, 0.2, 0.18], [0, -l - 1.85 * c, -0.5, 0.02]], { mat: 'white', steps: 3, flat: 0.7 });
        for (const x of [-0.36, 0.36]) horn(b, [[x, -l * 0.95, 0, 0.22], [x * 1.4, -l - 0.55 * c, 0.2, 0.18], [x * 1.5, -l - 1.1 * c, -0.3, 0.02]], { mat: 'steel', steps: 2, seg: 6 });
        b.muzzle({ at: [0, -l, 0], rot: [90, 0, 0], shot: 'slash', style: 'claw', len: 4.4 + 0.8 * c, rate: 0.6, size: 2.2, color: 'glow' });
      }),
    });
  },
});

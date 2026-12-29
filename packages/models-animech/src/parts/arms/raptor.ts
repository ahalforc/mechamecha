import { definePart, range } from '#engine';
import { SHELL, cap, horn, strut } from '../_shape.ts';
import { arm } from './_rig.ts';

export const raptorArm = definePart({
  id: 'arm.raptor', kind: 'arm', name: 'PICKPOCKET',
  blurb: 'Small, quick, and usually already in the engine bay.',
  tags: ['saurian', 'swift'],
  stats: { mass: 1.5, armor: 3, firepower: 8, mobility: 4 },
  params: { length: range('Length', 0.7, 1.5, 1), claw: range('Claws', 0.5, 1.8, 1), blade: range('Arm blade', 0, 1.6, 0.9) },
  build(b, p) {
    const l = 1.35 * p.length, c = p.claw;
    arm(b, {
      up: l, swing: 34, spread: 10, elbow: -96,
      upper: () => { cap(b, 0.4, { at: [0.22, 0, 0], depth: 0.4 }); b.group({ at: [0.1, 0, 0] }, () => { strut(b, l, 0.42, 0); b.loft(SHELL, [[0.1, 0.55, 0.7], [-l * 0.5, 0.62, 0.78], [-l * 0.92, 0.42, 0.5]], { mat: 'primary' }); }); },
      fore: () => b.group({ at: [0.1, 0, 0] }, () => {
        cap(b, 0.28, { depth: 0.62 });
        b.loft(SHELL, [[-0.1, 0.42, 0.5], [-l * 0.5, 0.52, 0.6], [-l * 1.05, 0.36, 0.4]], { mat: 'secondary' });
        if (p.blade > 0.05) b.prism([[-0.2, 0.2], [-0.9 * p.blade, 0.7 * p.blade], [-0.7 * p.blade, -0.5], [-0.2, -l]], 0.12, { axis: 'x', mat: 'tertiary', bevel: 0.04, panel: 0 });
        for (const [i, x] of [-0.2, 0, 0.2].entries()) horn(b, [[x, -l * 1.0, 0.05, 0.13], [x * 1.5, -l * 1.0 - 0.45 * c, 0.16 + i * 0.02, 0.11], [x * 1.7, -l * 1.0 - 0.95 * c, -0.12, 0.02]], { mat: 'white', steps: 2, seg: 6 });
        b.muzzle({ at: [0, -l * 1.1, 0], rot: [90, 0, 0], shot: 'slash', style: 'claw', len: 2.6 + 0.6 * c, rate: 0.8, size: 1.6, color: 'glow' });
      }),
    });
  },
});

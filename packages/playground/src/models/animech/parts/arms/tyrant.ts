import { barrel, definePart, range } from '#engine';
import { SHELL, cap, horn, strut } from '../_shape.ts';
import { arm } from './_rig.ts';

export const tyrantArm = definePart({
  id: 'arm.tyrant', kind: 'arm', name: 'FOOTNOTE',
  blurb: 'There were jokes about the arms. Then somebody put guns in them.',
  tags: ['saurian', 'tyrant'],
  stats: { mass: 3, armor: 5, firepower: 16 },
  params: { size: range('Size', 0.7, 1.5, 1), barrel: range('Barrel', 0.6, 1.8, 1.1) },
  build(b, p) {
    const s = p.size, l = 1.3 * s;
    arm(b, {
      up: l, swing: 22, spread: 14, elbow: -98,
      upper: () => { cap(b, 0.56 * s, { at: [0.3, 0, 0], depth: 0.5 }); b.group({ at: [0.15, 0, 0] }, () => { strut(b, l, 0.6 * s, 0); b.loft(SHELL, [[0.2, 0.8 * s, 1.0 * s], [-l * 0.5, 0.9 * s, 1.1 * s], [-l * 0.95, 0.6 * s, 0.7 * s]], { mat: 'primary' }); }); },
      fore: () => b.group({ at: [0.15, 0, 0] }, () => {
        cap(b, 0.4 * s, { depth: 0.9 * s });
        b.loft(SHELL, [[-0.1, 0.62 * s, 0.75 * s], [-l * 0.5, 0.75 * s, 0.9 * s], [-l, 0.52 * s, 0.6 * s]], { mat: 'secondary' });
        for (const x of [-0.18, 0.2]) horn(b, [[x * s, -l * 0.95, -0.15, 0.17 * s], [x * 1.4 * s, -l - 0.45 * s, -0.1, 0.13 * s], [x * 1.5 * s, -l - 0.85 * s, -0.42, 0.02]], { mat: 'white', steps: 2, seg: 6 });
        b.group({ at: [0, -l * 0.35, 0.55 * s], rot: [90, 0, 0] }, () => { barrel(b, 0.17 * s, 1.5 * p.barrel, { seg: 9, rings: 1 }); b.muzzle({ at: [0, 0, 1.5 * p.barrel], shot: 'shell', rate: 5, size: 0.5 }); });
      }),
    });
  },
});

import { definePart, range, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { rope, shell, sweep } from '../_shapes.ts';
import { hang, hips } from './_belt.ts';
import { waist } from './_waist.ts';

export const archonBelt = definePart({
  id: 'belt.archon', kind: 'belt', name: 'CINCTURE', blurb: 'Gold cord, pearl petals. Tied in a knot that has only ever been undone by scissors.',
  tags: ['archon'], stats: { mass: 1, armor: 5, mobility: 4 },
  params: { width: range('Hip width', 0.8, 1.2, 0.98), petals: range('Petals', 0, 4, 3, 1), length: range('Petal length', 0.6, 1.8, 1), cord: toggle('Cord', true) },
  build(b, p) {
    const w = p.width;
    waist(b, () => {
      hips(b, w, { trim: 'gold' });
      b.mirror(() => {
        for (let i = p.petals - 1; i >= 0; i--) b.group({ at: [0.42 * w, -0.06, 0.16 - i * 0.26], rot: [0, 58 + i * 34, 0] }, () => b.group({ rot: [-9, 0, 0] }, () => lame(b, 0.3, 0.34, 0.08, -0.62 * p.length + i * 0.08, { arc: 92, dip: 0.24, belly: 0.05, t: 0.045, mat: i % 2 ? 'primary' : 'white', at: [0, 0, -0.2] })));
        sweep(b, [[0.04, -0.3, 0.42, 0.01], [0.22 * w, -0.16, 0.44, 0.03], [0.46 * w, -0.1, 0.28, 0.028], [0.58 * w, 0.04, 0.02, 0.008]], { mat: 'gold', seg: 5, steps: 4 });
      });
      shell(b, 0.46 * w, 0.52 * w, 0.1, -0.12, { arc: 360, squash: 0.78, t: 0.05, mat: 'white', panel: 0 });
      if (p.cord) { rope(b, [[0.5 * w, -0.04, 0.12], [0.26 * w, -0.08, 0.4], [0, -0.14, 0.46], [-0.26 * w, -0.08, 0.4], [-0.5 * w, -0.04, 0.12]], 0.04, { mat: 'gold' }); b.sphere(0.08, { at: [0, -0.14, 0.48], mat: 'energy', seg: 10, rows: 6, panel: 0 }); }
      hang(b, w, { family: 'archon', front: 'cloth.stole', rear: 'cloth.train', frontAt: [0, -0.18, 0.44], rearAt: [0, -0.08, -0.42] });
    });
  },
});

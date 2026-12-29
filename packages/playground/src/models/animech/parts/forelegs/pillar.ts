import { definePart, range, toggle } from '#engine';
import { SHELL, cap, slab, strut } from '../_shape.ts';
import { leg } from '../_rig.ts';
import { padFoot } from '../hindlegs/_feet.ts';

export const pillarForeleg = definePart({
  id: 'foreleg.pillar', kind: 'foreleg', name: 'COLUMN',
  blurb: 'Holds up a building that has decided to walk.',
  tags: ['hulk'],
  stats: { mass: 11, armor: 22, firepower: 3, mobility: 1 },
  params: { length: range('Length', 0.9, 1.2, 1), girth: range('Girth', 0.8, 1.3, 1), guard: range('Shoulder shield', 0.7, 1.35, 1), greave: toggle('Greave', true) },
  build(b, p) {
    const g = p.girth, s = p.guard, x = 0.4;
    leg(b, 'fore', {
      pitch: 8, knee: -14, roll: 2, segs: [2.6, 2.4], sole: 0.95, length: p.length,
      upper: (l) => b.group({ at: [x, 0, 0] }, () => {
        strut(b, l, 1.15 * g, 1);
        b.loft(SHELL, [[0.7, 1.5 * g, 1.9 * g], [-0.8, 1.95 * g, 2.3 * g], [-l * 0.74, 1.6 * g, 1.8 * g]], { mat: 'secondary' });
        slab(b, [[-1.35 * s, 0.9 * s], [0, 1.6 * s], [1.35 * s, 0.9 * s], [1.3 * s, -0.7 * s], [0, -1.5 * s], [-1.3 * s, -0.7 * s]], 0.95 * g, 0.5, { mat: 'primary', inner: 'tertiary' });
        cap(b, 0.62, { at: [0.95 * g + 0.36, 0, 0], depth: 0.4 });
      }),
      lower: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.82 * g, { depth: 2.0 * g });
        strut(b, l, 1.0 * g, 0);
        b.loft(SHELL, [[-0.5, 1.45 * g, 1.6 * g], [-l * 0.5, 1.8 * g, 1.95 * g], [-l * 0.95, 1.6 * g, 1.75 * g]], { mat: 'primary' });
        if (p.greave) b.prism([[-0.75 * g, -0.4], [0.75 * g, -0.4], [0.95 * g, -l * 0.6], [0, -l * 0.94], [-0.95 * g, -l * 0.6]], 0.4, { at: [0, 0, 0.95 * g], mat: 'tertiary', bevel: 0.12 });
      }),
      foot: () => b.group({ at: [x, 0, 0] }, () => padFoot(b, 1.12 * g, 0.95, 4)),
    });
  },
});

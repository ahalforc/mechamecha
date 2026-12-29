import { definePart, range, toggle } from '#engine';
import { SHELL, cap, slab, strut } from '../_shape.ts';
import { leg } from '../_rig.ts';
import { padFoot } from './_feet.ts';

export const pillarHindleg = definePart({
  id: 'hindleg.pillar', kind: 'hindleg', name: 'FOUNDATION',
  blurb: 'Rated for the weight above it, the recoil on top of that, and one bad landing a year.',
  tags: ['hulk', 'saurian'],
  stats: { mass: 12, armor: 22, firepower: 2, mobility: 2, thrust: 4 },
  params: { length: range('Length', 0.9, 1.2, 1), girth: range('Girth', 0.8, 1.3, 1), haunch: range('Haunch', 0.75, 1.35, 1), greave: toggle('Greave', true) },
  build(b, p) {
    const g = p.girth, h = p.haunch, x = 0.38;
    leg(b, 'hind', {
      pitch: -16, knee: 28, roll: 2, segs: [2.7, 2.4], sole: 0.95, length: p.length,
      upper: (l) => b.group({ at: [x, 0, 0] }, () => {
        strut(b, l, 1.15 * g, 1);
        b.loft(SHELL, [[0.8, 1.4 * g, 2.0 * h], [-0.7, 1.9 * g, 2.6 * h, 0, -0.1], [-l * 0.78, 1.55 * g, 1.75 * g]], { mat: 'secondary' });
        slab(b, [[-1.6 * h, 0.4], [-0.6 * h, 1.6 * h], [1.0 * h, 1.4 * h], [1.5 * h, 0], [0.9, -l * 0.7], [-0.5, -l * 0.72], [-1.5 * h, -0.8]], 0.92 * g, 0.5, { mat: 'primary', inner: 'secondary' });
        cap(b, 0.72, { at: [0.92 * g + 0.36, 0, 0], depth: 0.4 });
      }),
      lower: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.78 * g, { depth: 1.95 * g });
        strut(b, l, 1.0 * g, 0);
        b.loft(SHELL, [[-0.4, 1.4 * g, 1.6 * g], [-l * 0.45, 1.65 * g, 1.9 * g, 0, -0.08], [-l * 0.95, 1.5 * g, 1.65 * g]], { mat: 'primary' });
        if (p.greave) b.prism([[-0.7 * g, 0.1], [0.7 * g, 0.1], [0.9 * g, -l * 0.55], [0, -l * 0.92], [-0.9 * g, -l * 0.55]], 0.4, { at: [0, 0, 0.92 * g], mat: 'tertiary', bevel: 0.12 });
      }),
      foot: () => b.group({ at: [x, 0, 0] }, () => padFoot(b, 1.08 * g, 0.95, 3)),
    });
  },
});

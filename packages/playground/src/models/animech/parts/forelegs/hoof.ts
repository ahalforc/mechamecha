import { definePart, range, toggle } from '#engine';
import { SHELL, cap, slab, strut } from '../_shape.ts';
import { leg } from '../_rig.ts';
import { padFoot } from '../hindlegs/_feet.ts';

export const hoofForeleg = definePart({
  id: 'foreleg.hoof', kind: 'foreleg', name: 'BATTERING POST',
  blurb: 'Digs in, then pushes the planet away.',
  tags: ['hulk'],
  stats: { mass: 9, armor: 18, firepower: 4, mobility: 4 },
  params: { length: range('Length', 0.9, 1.2, 1), girth: range('Girth', 0.8, 1.3, 1), guard: range('Shoulder plate', 0.7, 1.35, 1), spur: toggle('Spur', true) },
  build(b, p) {
    const g = p.girth, s = p.guard, x = 0.38;
    leg(b, 'fore', {
      pitch: 18, knee: -30, roll: 2, segs: [2.5, 2.5], sole: 0.95, length: p.length,
      upper: (l) => b.group({ at: [x, 0, 0] }, () => {
        strut(b, l, 1.05 * g, 1);
        b.loft(SHELL, [[0.6, 1.4 * g, 1.9 * g], [-0.7, 1.75 * g, 2.2 * g], [-l * 0.76, 1.3 * g, 1.5 * g]], { mat: 'secondary' });
        slab(b, [[-1.5 * s, 0.2], [-0.7 * s, 1.5 * s], [1.0 * s, 1.3 * s], [1.5 * s, 0.1], [0.7 * s, -1.4 * s], [-0.6 * s, -1.2 * s]], 0.82 * g, 0.5, { mat: 'primary' });
        cap(b, 0.7, { at: [0.82 * g + 0.34, 0, 0], depth: 0.4 });
      }),
      lower: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.68 * g, { depth: 1.75 * g });
        strut(b, l, 0.85 * g, 0);
        b.loft(SHELL, [[-0.4, 1.15 * g, 1.35 * g], [-l * 0.45, 1.5 * g, 1.7 * g], [-l * 0.92, 1.2 * g, 1.3 * g]], { mat: 'primary' });
        b.prism([[0.62 * g, -0.4], [1.12 * g, -l * 0.45], [0.8 * g, -l * 0.95], [0.4 * g, -l * 0.6]], 0.7 * g, { axis: 'x', mat: 'tertiary', bevel: 0.14 });
        if (p.spur) b.prism([[-0.55 * g, -0.1], [-1.5 * g, 0.3], [-1.1 * g, -0.7], [-0.6 * g, -1.0]], 0.4, { axis: 'x', mat: 'steel', bevel: 0.1, panel: 0 });
      }),
      foot: () => b.group({ at: [x, 0, 0] }, () => padFoot(b, 0.98 * g, 0.95, 3)),
    });
  },
});

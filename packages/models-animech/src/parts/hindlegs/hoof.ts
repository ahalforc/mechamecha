import { definePart, nozzle, range, toggle } from '#engine';
import { SHELL, cap, slab, strut } from '../_shape.ts';
import { leg } from '../_rig.ts';
import { padFoot } from './_feet.ts';

export const hoofHindleg = definePart({
  id: 'hindleg.hoof', kind: 'hindleg', name: 'STARTING BLOCK',
  blurb: 'All of the charge comes from back here. The horn only takes the credit.',
  tags: ['hulk'],
  stats: { mass: 10, armor: 18, firepower: 3, mobility: 6, thrust: 8 },
  params: { length: range('Length', 0.9, 1.2, 1), girth: range('Girth', 0.8, 1.3, 1), haunch: range('Haunch', 0.75, 1.35, 1), jet: toggle('Calf jet', true) },
  build(b, p) {
    const g = p.girth, h = p.haunch, x = 0.36;
    leg(b, 'hind', {
      pitch: -28, knee: 58, ankle: -44, roll: 2, segs: [2.7, 2.2, 1.0], sole: 0.95, length: p.length,
      upper: (l) => b.group({ at: [x, 0, 0] }, () => {
        strut(b, l, 1.1 * g, 1);
        b.loft(SHELL, [[0.7, 1.3 * g, 2.0 * h], [-0.8, 1.7 * g, 2.5 * h, 0, -0.1], [-l * 0.8, 1.2 * g, 1.4 * g]], { mat: 'secondary' });
        slab(b, [[-1.6 * h, 0.2], [-0.7 * h, 1.45 * h], [1.0 * h, 1.25 * h], [1.4 * h, -0.3], [0.8, -l * 0.76], [-0.5, -l * 0.7], [-1.5 * h, -1.0]], 0.8 * g, 0.5, { mat: 'primary' });
        cap(b, 0.74, { at: [0.8 * g + 0.34, 0, 0], depth: 0.4 });
      }),
      lower: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.66 * g, { depth: 1.65 * g });
        strut(b, l, 0.85 * g, 0);
        b.loft(SHELL, [[-0.3, 1.1 * g, 1.3 * g], [-l * 0.4, 1.35 * g, 1.65 * g, 0, -0.12], [-l * 0.95, 0.95 * g, 1.05 * g]], { mat: 'primary' });
        b.prism([[0.4 * g, 0.4], [1.05 * g, 0], [0.85 * g, -l * 0.6], [0.4, -l * 0.5]], 0.75 * g, { axis: 'x', mat: 'tertiary', bevel: 0.14 });
        if (p.jet) nozzle(b, 0.36, 0.7, { at: [0, -l * 0.4, -0.9 * g], rot: [30, 0, 0], flame: 1.8 });
      }),
      instep: (l) => b.group({ at: [x, 0, 0] }, () => { cap(b, 0.52 * g, { depth: 1.3 * g }); b.loft(SHELL, [[0, 0.95 * g, 1.05 * g], [-l, 1.1 * g, 1.2 * g]], { mat: 'primary' }); }),
      foot: () => b.group({ at: [x, 0, 0] }, () => padFoot(b, 0.95 * g, 0.95, 3)),
    });
  },
});

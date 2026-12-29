import { definePart, nozzle, range, toggle } from '#engine';
import { SHELL, cap, slab, strut, toes } from '../_shape.ts';
import { leg } from '../_rig.ts';

export const catHindleg = definePart({
  id: 'hindleg.cat', kind: 'hindleg', name: 'COILED SPRING',
  blurb: 'Stores a hundred metres of road and lets go of it all at once.',
  tags: ['feline', 'canine', 'swift', 'pounce'],
  stats: { mass: 6, armor: 10, firepower: 3, mobility: 11, thrust: 6 },
  params: { length: range('Length', 0.88, 1.2, 1), haunch: range('Haunch', 0.75, 1.35, 1), paw: range('Paw', 0.8, 1.3, 1), jet: toggle('Heel jet', true) },
  build(b, p) {
    const h = p.haunch, f = p.paw, x = 0.34;
    leg(b, 'hind', {
      pitch: -34, knee: 78, ankle: -62, segs: [2.9, 2.6, 1.7], sole: 0.75 * f, length: p.length,
      upper: (l) => {
        b.group({ at: [x, 0, 0] }, () => { strut(b, l, 0.85, 1); b.loft(SHELL, [[0.5, 0.9, 1.5 * h], [-l * 0.35, 1.2, 1.9 * h, 0, -0.1], [-l * 0.8, 0.85, 1.05]], { mat: 'secondary' }); });
        slab(b, [[-1.4 * h, 0.4], [-0.5, 1.35 * h], [0.9 * h, 1.0 * h], [1.15 * h, -0.5], [0.75, -l * 0.78], [-0.3, -l * 0.7], [-1.35 * h, -0.9]], x + 0.62, 0.5, { mat: 'primary', inner: 'secondary' });
        cap(b, 0.74, { at: [x + 0.92, 0, 0], depth: 0.4 });
      },
      lower: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.55, { depth: 1.3 });
        strut(b, l, 0.6, 0);
        b.loft(SHELL, [[-0.3, 0.85, 1.0], [-l * 0.35, 1.1, 1.35, 0, -0.18], [-l * 0.9, 0.62, 0.7]], { mat: 'primary' });
        b.prism([[0.3, 0.45], [0.95, 0.1], [0.75, -l * 0.55], [0.35, -l * 0.45]], 0.66, { axis: 'x', mat: 'secondary', bevel: 0.12 });
        if (p.jet) nozzle(b, 0.3, 0.6, { at: [0, -l * 0.42, -0.75], rot: [38, 0, 0], flame: 1.5 });
      }),
      instep: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.4, { depth: 0.95 });
        b.loft(SHELL, [[0.1, 0.7, 0.8], [-l * 0.5, 0.75, 0.9, 0, 0.05], [-l, 0.7, 0.75]], { mat: 'primary' });
        b.prism([[-0.3, 0.2], [-1.0, 0.95], [-0.75, -0.2], [-0.35, -l * 0.6]], 0.2, { axis: 'x', mat: 'steel', bevel: 0.05, panel: 0 });
      }),
      foot: () => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.34 * f, { depth: 0.95 * f, mat: 'joint' });
        b.loft(SHELL, [[-0.45 * f, 0.85 * f, 0.7 * f, 0, -0.32 * f], [0.55 * f, 1.25 * f, 0.72 * f, 0, -0.34 * f]], { axis: 'z', mat: 'primary' });
        toes(b, 4, { at: [0, 0, 0.3 * f], spread: 12, width: 0.46 * f, r: 0.2 * f, len: 0.9 * f, sole: 0.75 * f, claw: 0.55, mat: 'white' });
      }),
    });
  },
});

import { definePart, range } from '#engine';
import { SHELL, cap, slab, strut, toes } from '../_shape.ts';
import { leg } from '../_rig.ts';

export const saurianForeleg = definePart({
  id: 'foreleg.saurian', kind: 'foreleg', name: 'LOW BRACE',
  blurb: 'Elbows out, weight down. It could stand like that through an earthquake, and has.',
  tags: ['hulk', 'saurian'],
  stats: { mass: 9, armor: 18, firepower: 4, mobility: 3 },
  params: { length: range('Length', 0.88, 1.2, 1), girth: range('Girth', 0.8, 1.3, 1), sprawl: range('Sprawl', 0, 16, 7), guard: range('Shoulder plate', 0.7, 1.4, 1) },
  build(b, p) {
    const g = p.girth, s = p.guard, x = 0.36;
    leg(b, 'fore', {
      pitch: 30, knee: -44, roll: p.sprawl, segs: [2.5, 2.6], sole: 0.8, length: p.length,
      upper: (l) => b.group({ at: [x, 0, 0] }, () => {
        strut(b, l, 1.0 * g, 1);
        b.loft(SHELL, [[0.6, 1.3 * g, 1.8 * g], [-0.8, 1.6 * g, 2.0 * g], [-l * 0.76, 1.2 * g, 1.4 * g]], { mat: 'secondary' });
        slab(b, [[-1.2 * s, 0.6 * s], [0.2 * s, 1.45 * s], [1.3 * s, 0.6 * s], [1.0 * s, -0.9 * s], [-0.2 * s, -1.5 * s], [-1.1 * s, -0.6 * s]], 0.76 * g, 0.48, { mat: 'primary', inner: 'secondary' });
        cap(b, 0.58, { at: [0.76 * g + 0.34, 0, 0], depth: 0.38 });
      }),
      lower: (l) => b.group({ at: [x, 0, 0] }, () => {
        cap(b, 0.62 * g, { depth: 1.6 * g });
        strut(b, l, 0.8 * g, 0);
        b.loft(SHELL, [[-0.3, 1.1 * g, 1.3 * g], [-l * 0.45, 1.4 * g, 1.55 * g], [-l * 0.92, 1.15 * g, 1.2 * g]], { mat: 'primary' });
        b.mirror(() => b.prism([[-0.3, -0.5], [0.5, -0.7], [0.4, -l * 0.8], [-0.2, -l * 0.7]], 0.16, { axis: 'x', at: [0.7 * g, 0, 0.1], mat: 'tertiary', bevel: 0.05 }));
      }),
      foot: () => b.group({ at: [x, 0, 0], rot: [0, 0, -p.sprawl] }, () => {
        cap(b, 0.5 * g, { depth: 1.4 * g, mat: 'joint' });
        b.loft(SHELL, [[-0.7, 1.3 * g, 0.75, 0, -0.42], [0.4, 1.65 * g, 0.85, 0, -0.38]], { axis: 'z', mat: 'primary' });
        toes(b, 4, { at: [0, 0, 0.2], spread: 17, width: 0.58 * g, r: 0.26 * g, len: 0.9, sole: 0.8, claw: 0.42 });
      }),
    });
  },
});

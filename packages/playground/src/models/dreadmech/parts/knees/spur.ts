import { definePart, range, toggle } from '#engine';
import { slab } from '../_shapes.ts';

export const spurKnee = definePart({
  id: 'knee.spur', kind: 'knee', name: 'ICEBREAKER', blurb: 'The ram of an icebreaker. Nobody walks into it twice.',
  tags: ['paladin', 'titan', 'citadel'], stats: { armor: 6, firepower: 8, mass: 4 },
  params: { length: range('Length', 0.6, 1.7, 1), trim: toggle('Painted edge', true) },
  build(b, p) {
    const l = p.length;
    slab(b, [0.7, 0.56, 0.36], { at: [0, 0, 0.06], mat: 'primary', cut: 0.12 });
    b.prism([[0.1, -0.26], [0.34, -0.2], [0.56 + 0.3 * l, 0.5 * l], [0.44 + 0.2 * l, 0.62 * l], [0.1, 0.34]], 0.26, { axis: 'x', mat: 'steel', bevel: 0.07 });
    if (p.trim) b.prism([[0.2, 0.0], [0.4, 0.04], [0.42, 0.18], [0.2, 0.2]], 0.3, { axis: 'x', mat: 'tertiary', bevel: 0.03, panel: 0 });
  },
});

import { definePart, range, toggle } from '#engine';
import { horn, flesh, type Knot } from '../_shape.ts';

export const bullHorn = definePart({
  id: 'horn.bull', kind: 'horn', name: 'GOAD', blurb: 'Out, up, and into whatever is in the way.', tags: ['saurian', 'primal', 'charge'],
  stats: { mass: 1, fury: 8 },
  params: { length: range('Length', 0.5, 1.8, 1), curve: range('Curve', 0, 1.6, 1), girth: range('Girth', 0.7, 1.5, 1), rings: toggle('Rings', true) },
  build(b, p) {
    const l = p.length, c = p.curve, g = p.girth, pts: Knot[] = [[-0.2, -0.3, 0, 0.62 * g], [1.2 * l, 0.6 * l, -0.4 * c, 0.5 * g], [2.0 * l, 2.2 * l, 0.1 * c, 0.3 * g], [1.8 * l, 3.9 * l, 1.5 * c, 0.03]];
    flesh(b, () => { horn(b, pts, { mat: 'white', steps: 3 }); if (p.rings) for (let i = 0; i < 3; i++) b.torus((0.62 - i * 0.05) * g, 0.12, { at: [0.35 * l + i * 0.4 * l, i * 0.32 * l - 0.02, -0.12 * c * (i + 1)], rot: [0, 0, -62 + i * 8], axis: 'y', seg: 10, tube: 5, mat: 'trim' }); });
  },
});

import { definePart, range, toggle } from '#engine';
import { lerp, horn, flesh, type Knot } from '../_shape.ts';

export const antlerHorn = definePart({
  id: 'horn.antler', kind: 'horn', name: 'WINTER ORCHARD', blurb: 'Still growing. The points are where lightning got in.', tags: ['umbral', 'primal', 'rain'],
  stats: { mass: 2, dread: 8, senses: 6 },
  params: { height: range('Height', 0.5, 1.7, 1), points: range('Points', 2, 6, 4), spread: range('Spread', 0.4, 1.5, 1), lit: toggle('Lit tips', true) },
  build(b, p) {
    const h = p.height, s = p.spread;
    flesh(b, () => {
      const beam = (t: number): [number, number, number] => [Math.sin(t * 1.9) * 2.4 * s, t * 4.6 * h, -Math.sin(t * 3) * 1.1];
      horn(b, [0, 0.25, 0.5, 0.75, 1].map((t): Knot => [...beam(t), lerp(0.42, 0.04, t)]), { mat: 'white', steps: 2, seg: 7 });
      for (let i = 0; i < p.points; i++) {
        const t = 0.18 + (i / p.points) * 0.68, [x, y, z] = beam(t), l = (1.9 - t) * h, side = i % 2 ? 1 : -0.35;
        horn(b, [[x, y, z, 0.26 - t * 0.1], [x + side * 0.6 * l, y + 0.4 * l, z + 0.5 * l, 0.17 - t * 0.05], [x + side * 0.7 * l, y + 1.25 * l, z + 0.9 * l, 0.02]], { mat: 'white', seg: 6 });
        if (p.lit) b.flare({ at: [x + side * 0.7 * l, y + 1.25 * l, z + 0.9 * l], r: 0.55 });
      }
    });
  },
});

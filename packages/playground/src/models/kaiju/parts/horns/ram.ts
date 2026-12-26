import { definePart, range } from '#engine';
import { lerp, horn, flesh, type Knot } from '../_shape.ts';

export const ramHorn = definePart({
  id: 'horn.ram', kind: 'horn', name: 'KNELL', blurb: 'Coiled once for every century. Rings when struck.', tags: ['primal', 'carapace', 'charge'],
  stats: { mass: 3, hide: 6, fury: 6 },
  params: { turns: range('Turns', 0.5, 1.8, 1.15), size: range('Size', 0.6, 1.4, 1), flare: range('Flare', 0, 1.4, 0.7) },
  build(b, p) {
    const n = 12;
    flesh(b, () => {
      const pts = Array.from({ length: n + 1 }, (_, i): Knot => { const t = i / n, a = 0.6 + t * p.turns * Math.PI * 2, r = p.size * lerp(1.7, 0.7, t); return [0.1 + t * 1.6 * p.flare + 0.2, Math.sin(a) * r - 0.6, Math.cos(a) * r - 1.4, p.size * lerp(0.72, 0.05, t ** 1.4)]; });
      horn(b, pts, { mat: 'white', steps: 2 });
      for (let i = 1; i < n - 3; i += 2) { const k = pts[i]!; b.sphere(k[3] * 1.12, { at: [k[0], k[1], k[2]], squash: [1.05, 1.05, 1.05], mat: 'trim', seg: 8, rows: 5, bias: -0.4 }); }
    });
  },
});

import { definePart, range } from '#engine';
import { flesh } from '../_shape.ts';

export const crystalHorn = definePart({
  id: 'horn.crystal', kind: 'horn', name: 'SALT CHOIR', blurb: 'Hums a note that empties swimming pools.', tags: ['umbral', 'abyssal', 'rupture'],
  stats: { mass: 2, fury: 6, senses: 8 },
  params: { length: range('Length', 0.6, 1.7, 1), shards: range('Shards', 1, 5, 3), sweep: range('Swept back', 0, 70, 34, 1) },
  build(b, p) {
    flesh(b, () => b.group({ rot: [-p.sweep, 0, -24] }, () => {
      for (let i = 0; i < p.shards; i++) {
        const l = p.length * (3.8 - i * 0.62), a = i * 137;
        b.group({ rot: [i ? Math.cos(a) * 26 : 0, a, i ? 20 : 0] }, () => b.cyl(0.42 - i * 0.04, l * 0.75, { r2: 0.34 - i * 0.03, seg: 5, at: [0, l * 0.36, 0], mat: 'glass', bias: 1, crease: 8 }).cyl(0.34 - i * 0.03, l * 0.3, { r2: 0.02, seg: 5, at: [0, l * 0.88, 0], mat: 'energy', crease: 8 }));
      }
      b.flare({ at: [0, p.length * 3.4, 0], r: 1.1, color: 'energy' });
    }));
  },
});

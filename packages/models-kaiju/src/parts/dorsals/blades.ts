import { definePart, range, toggle, type Slot } from '#engine';
import { horn, flesh } from '../_shape.ts';

export const bladesDorsal = definePart({
  id: 'dorsal.blades', kind: 'dorsal', name: 'SKYLINE',
  blurb: 'They light from the tail up. When the last one lights, be elsewhere.',
  tags: ['saurian', 'breath'],
  stats: { mass: 5, hide: 6, dread: 14 },
  params: { height: range('Height', 0.5, 1.7, 1), count: range('Blades', 1, 4, 2), jag: range('Jagged', 0, 1.4, 0.8), side: toggle('Side rows', true) },
  build(b, p) {
    flesh(b, () => {
      for (let i = 0; i < p.count; i++) {
        const t = p.count > 1 ? i / (p.count - 1) - 0.5 : 0, h = p.height * (4.4 - Math.abs(t) * 1.8), z = -t * 3.4, j = p.jag;
        const cut = (k: number, d: number, mat: Slot, bias: number) => b.prism([[-1.25 * k, -0.5], [1.15 * k, -0.5], [1.35 * k, h * 0.28], [0.8 * k, h * 0.34 - 0.1 * j], [0.75 * k, h * 0.62], [0.2 * k, h * 0.66 - 0.15 * j], [-0.55 * k, h * (0.55 + 0.45 * k)], [-0.75 * k, h * 0.6], [-1.3 * k, h * 0.5], [-1.0 * k, h * 0.26]], d, { axis: 'x', at: [0, 0, z], mat, bevel: Math.min(0.18, d * 0.3), bias });
        cut(1, 0.42, 'primary', 0);
        cut(0.62, 0.56, 'glow', -0.5);
        if (p.side) b.mirror(() => horn(b, [[1.3, -0.4, z, 0.5], [1.9, 0.8 * p.height, z - 0.5, 0.32], [2.0, 1.8 * p.height, z - 1.3, 0.03]], { mat: 'white', seg: 6 }));
      }
      b.flare({ at: [0, 1.6 * p.height, 0], r: 3 });
    });
  },
});

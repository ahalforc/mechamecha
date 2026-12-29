import { definePart, range, toggle } from '#engine';
import { slab } from '../_shape.ts';
import { catHead } from './_cat.ts';

export const lionHead = definePart({
  id: 'head.lion', kind: 'head', name: 'CROWN PROSECUTOR',
  blurb: 'The mane is a heat sink. It opens when the lion is angry, and the lion is rarely not.',
  tags: ['feline'],
  stats: { mass: 5, armor: 12, firepower: 18, sensors: 16 },
  params: { size: range('Size', 0.85, 1.3, 1.06), fang: range('Fangs', 0.6, 2.2, 1), mane: range('Mane', 0.6, 1.5, 1), rows: range('Mane plates', 3, 6, 5), canopy: toggle('Canopy', true) },
  build(b, p) {
    const m = p.mane, n = p.rows;
    catHead(b, {
      size: p.size, fang: p.fang, ears: 0.8, canopy: p.canopy, face: 'white', brow: 'primary',
      mane: () => b.joint('mane', { at: [0, 0.2, -0.3], axis: 'x', min: -30, max: 30, rest: 0, deploy: -10, label: 'Mane' }, () => {
        // From the crown down to the jaw, each plate lying over the one below it.
        b.mirror(() => {
          for (let i = 0; i < n; i++) {
            const t = i / (n - 1), a = -16 - t * 106, l = (1.75 - 0.45 * t) * m;
            b.group({ rot: [0, 0, a], at: [0, 0, 0.05 - t * 0.12] }, () => b.group({ at: [0, 1.0, 0], rot: [-38 + t * 8, 0, 0] }, () => {
              b.prism([[-0.36, -0.25], [0.36, -0.25], [0.52, l * 0.55], [0.1, l * 1.12], [-0.42, l * 0.72]], 0.2, { mat: i % 2 ? 'secondary' : 'primary', bevel: 0.07 });
              b.prism([[-0.16, 0.1], [0.18, 0.1], [0.24, l * 0.5], [0.06, l * 0.82], [-0.2, l * 0.56]], 0.26, { mat: 'tertiary', bevel: 0.04, panel: 0 });
            }));
          }
        });
        slab(b, [[0.5, 0.95], [-0.2, 1.7 * m + 0.2], [-1.9 * m, 2.3 * m], [-0.9, 0.9]], 0, 0.3, { mat: 'secondary' });
      }),
    });
  },
});

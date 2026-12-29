import { definePart, range, toggle } from '#engine';
import { slab } from '../_shape.ts';
import { catHead } from './_cat.ts';

export const tigerHead = definePart({
  id: 'head.tiger', kind: 'head', name: 'SMALL HOURS',
  blurb: 'You will see the stripes first. If you see the teeth first it is too late for advice.',
  tags: ['feline'],
  stats: { mass: 4, armor: 9, firepower: 24, sensors: 18 },
  params: { size: range('Size', 0.85, 1.3, 1), fang: range('Fangs', 0.6, 3.4, 1.2), ruff: range('Cheek plates', 0.5, 1.5, 1), stripes: range('Stripes', 0, 4, 3), canopy: toggle('Canopy', true) },
  build(b, p) {
    const r = p.ruff;
    catHead(b, {
      size: p.size, fang: p.fang, ears: 1.05, canopy: p.canopy, face: 'white', brow: 'primary',
      mane: () => {
        b.mirror(() => {
          slab(b, [[0.5, 0.35], [-0.2, 0.95], [-1.5 * r, 0.75], [-1.1 * r, 0.1], [-0.2, -0.2]], 1.12, 0.24, { mat: 'primary', inner: 'tertiary', rot: [0, 12, 0] });
          slab(b, [[0.45, -0.25], [-0.3, 0.05], [-1.45 * r, -0.65], [-0.6 * r, -1.1], [0.2, -0.9]], 1.04, 0.24, { mat: 'white', rot: [0, 12, 0] });
          for (let i = 0; i < p.stripes; i++) b.prism([[0.1, 0], [0.85 - i * 0.1, 0.12], [0.8 - i * 0.1, 0.24], [0.1, 0.2]], 0.1, { at: [0.12, 1.34 - i * 0.02, 0.2 - i * 0.42], rot: [-90 + 10, 0, -14], mat: 'tertiary', bevel: 0.03, panel: 0 });
        });
      },
    });
  },
});

import { definePart, range, toggle } from '#engine';
import { horn, flesh, chain } from '../_shape.ts';

export const whipTail = definePart({
  id: 'tail.whip', kind: 'tail', name: 'KITE STRING',
  blurb: 'Steers in the air, hits like a snapped cable on the ground.',
  tags: ['saurian', 'umbral', 'sweep'],
  stats: { mass: 5, fury: 16, speed: 8 },
  params: { length: range('Length', 12, 28, 20, 0.5), vane: range('Vane', 0.5, 1.8, 1), barbs: toggle('Barbs', true) },
  build(b, p) {
    flesh(b, () => chain(b, {
      links: 11, length: p.length, r: [1.1, 0.8, 0.55, 0.4, 0.26], lift: [-10, -16, -4, 14, 24], sway: 7,
      draw: (i, _t, r, l) => {
        horn(b, [[0, 0, 0.3 * l, r * 0.95], [0, 0, -l * 0.5, r], [0, 0, -l * 1.06, r * 0.86]], { mat: i % 3 === 2 ? 'tertiary' : 'secondary', seg: 8 });
        if (p.barbs) horn(b, [[0, r * 0.7, -l * 0.3, r * 0.45], [0, r * 1.9, -l * 0.8, 0.03]], { mat: 'white', seg: 5 });
      },
      tip: (r) => {
        const v = p.vane;
        horn(b, [[0, 0, 0.3, r], [0, 0.1, -3.4 * v, 0.03]], { mat: 'white' });
        b.prism([[0, 0.2], [1.5 * v, -1.2 * v], [1.1 * v, -2.4 * v], [0, -3.6 * v], [-1.1 * v, -2.4 * v], [-1.5 * v, -1.2 * v]], 0.22, { axis: 'y', mat: 'primary', bevel: 0.05 });
      },
    }));
  },
});

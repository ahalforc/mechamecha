import { definePart, range, toggle } from '#engine';
import { chain, link } from '../_shape.ts';

export const vaneTail = definePart({
  id: 'tail.vane', kind: 'tail', name: 'WIND SOCK',
  blurb: 'A long whip with a rudder at the end. In a dive it is the only thing that steers.',
  tags: ['winged', 'saurian'],
  stats: { mass: 1, armor: 2, mobility: 8 },
  params: { length: range('Length', 3, 8, 5, 0.2), vane: range('Vane', 0.6, 1.8, 1), lamp: toggle('Tail lamp', true) },
  build(b, p) {
    const v = p.vane;
    chain(b, {
      links: 7, length: p.length, r: [0.34, 0.22, 0.15, 0.11], lift: [-6, -10, 0, 10], sway: 6,
      draw: (i, _, r, l) => link(b, r, l, { mat: i % 2 ? 'joint' : 'primary', ridge: null }),
      tip: () => {
        b.prism([[0, 0.3], [0.85 * v, -0.7 * v], [0.5 * v, -1.5 * v], [0, -2.1 * v], [-0.5 * v, -1.5 * v], [-0.85 * v, -0.7 * v]], 0.14, { axis: 'y', mat: 'primary', bevel: 0.04 });
        b.prism([[0.1, 0.05], [-0.9 * v, 0.9 * v], [-1.5 * v, 0.95 * v], [-1.2 * v, 0.05]], 0.12, { axis: 'x', mat: 'tertiary', bevel: 0.03, panel: 0 });
        if (p.lamp) b.flare({ at: [0, 0, -2.1 * v], r: 0.6, blink: 0.9, color: 'heat' });
      },
    });
  },
});

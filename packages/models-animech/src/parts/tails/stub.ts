import { definePart, range } from '#engine';
import { chain, horn, link } from '../_shape.ts';

export const stubTail = definePart({
  id: 'tail.stub', kind: 'tail', name: 'AFTERTHOUGHT',
  blurb: 'For flies the size of helicopters.',
  tags: ['hulk'],
  stats: { mass: 1, armor: 3, mobility: 2 },
  params: { length: range('Length', 2, 5.5, 3.4, 0.1), tuft: range('Tuft', 0, 1.6, 1) },
  build(b, p) {
    chain(b, {
      links: 6, length: p.length, r: [0.34, 0.24, 0.2, 0.18], lift: [-52, -72, -66, -48], sway: 9,
      draw: (i, _, r, l) => link(b, r, l, { mat: i % 2 ? 'joint' : 'primary', ridge: null }),
      tip: (r) => { b.sphere(r * 1.5, { mat: 'steel', seg: 8, rows: 6, panel: 0 }); if (p.tuft > 0.05) for (const a of [0, 120, 240]) b.group({ rot: [0, 0, a] }, () => horn(b, [[0, 0.06, 0, 0.12], [0, 0.32 * p.tuft, -0.5 * p.tuft, 0.14], [0, 0.1, -1.3 * p.tuft, 0.02]], { mat: 'tertiary', seg: 6 })); },
    });
  },
});

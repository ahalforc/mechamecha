import { definePart, range, toggle } from '#engine';
import { chain, link } from '../_shape.ts';

export const rudderTail = definePart({
  id: 'tail.rudder', kind: 'tail', name: 'COUNTERWEIGHT',
  blurb: 'Stiff as a boom. It steers with it, and turns on the spot at full speed.',
  tags: ['saurian', 'swift'],
  stats: { mass: 3, armor: 6, mobility: 9, firepower: 2 },
  params: { length: range('Length', 5, 10, 7.4, 0.2), thick: range('Thickness', 0.7, 1.6, 1), fins: range('Fins', 0, 5, 3), blade: toggle('Tip blade', true) },
  build(b, p) {
    const t = p.thick;
    chain(b, {
      links: 8, length: p.length, r: [0.78 * t, 0.52 * t, 0.36 * t, 0.24 * t, 0.16 * t], lift: [4, -5, 0, 6, 8], sway: 4, limit: 26,
      draw: (i, _, r, l) => {
        link(b, r, l, { mat: i % 2 ? 'secondary' : 'primary', ridge: i % 2 ? null : 'tertiary' });
        if (i >= 8 - p.fins - 1 && i < 7) b.mirror(() => b.prism([[r * 0.7, 0], [r * 1.2 + 0.75 * t, -l * 0.9], [r * 1.1 + 0.6 * t, -l * 1.35], [r * 0.6, -l * 0.8]], 0.12, { axis: 'y', mat: 'tertiary', bevel: 0.03, panel: 0 }));
      },
      tip: (r) => { if (p.blade) b.blade([[-0.2, -r, r, 0.2], [0.8, -0.34 * t, 0.34 * t, 0.16], [2.0, 0, 0.02, 0.03]], { rot: [-90, 90, 0], mat: 'steel' }); else b.sphere(r * 1.2, { mat: 'joint', seg: 8, rows: 6 }); },
    });
  },
});

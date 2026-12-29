import { definePart, range, toggle } from '#engine';
import { chain, horn, link } from '../_shape.ts';

export const tyrantTail = definePart({
  id: 'tail.tyrant', kind: 'tail', name: 'DEMOLITION LINE',
  blurb: 'Half of the machine is behind it. Check twice before you stand there.',
  tags: ['saurian', 'tyrant'],
  stats: { mass: 9, armor: 16, firepower: 8, mobility: 5 },
  params: { length: range('Length', 7, 14, 10.4, 0.2), thick: range('Thickness', 0.75, 1.35, 1), spikes: toggle('Ridge', true) },
  build(b, p) {
    const t = p.thick;
    chain(b, {
      links: 10, length: p.length, r: [1.3 * t, 1.0 * t, 0.72 * t, 0.48 * t, 0.26 * t], lift: [-6, -13, -7, 5, 15], sway: 5, limit: 30,
      draw: (i, _, r, l) => {
        link(b, r, l, { mat: i % 3 === 2 ? 'tertiary' : 'primary', ridge: p.spikes ? 'secondary' : null });
        if (i < 7) b.mirror(() => b.box([0.16, r * 0.7, l * 0.5], { at: [r * 0.96, -r * 0.1, -l * 0.5], mat: 'secondary', bevel: 0.05, panel: 0 }));
      },
      tip: (r) => horn(b, [[0, 0, 0.1, r * 0.95], [0, 0.05, -0.8, r * 0.7], [0, 0.25, -1.9, 0.03]], { mat: 'steel' }),
    });
  },
});

import { definePart, range } from '#engine';
import { chain, horn, link } from '../_shape.ts';

export const thagomizerTail = definePart({
  id: 'tail.thagomizer', kind: 'tail', name: 'MINORITY REPORT',
  blurb: 'Four spikes on the end of a very long argument.',
  tags: ['hulk', 'saurian'],
  stats: { mass: 7, armor: 12, firepower: 24, mobility: 2 },
  params: { length: range('Length', 6, 11, 8.2, 0.2), spikes: range('Spike pairs', 1, 4, 2), spike: range('Spike length', 0.6, 1.8, 1.15) },
  build(b, p) {
    const s = p.spike;
    chain(b, {
      links: 8, length: p.length, r: [1.0, 0.76, 0.56, 0.44, 0.4], lift: [-22, -14, 4, 16, 14], sway: 6, limit: 34,
      draw: (i, _, r, l) => link(b, r, l, { mat: i % 2 ? 'secondary' : 'primary', ridge: 'tertiary' }),
      tip: (r) => {
        b.sphere(r * 1.25, { mat: 'steel', seg: 10, rows: 7, squash: [1, 1, 1.5], panel: 0 });
        b.mirror(() => { for (let i = 0; i < p.spikes; i++) horn(b, [[r * 0.5, r * 0.3, -0.35 + i * 0.75, 0.26], [r + 0.7 * s, 0.75 * s, -0.6 + i * 0.72, 0.19], [r + 1.6 * s, 1.35 * s, -1.35 + i * 0.68, 0.02]], { mat: 'white', steps: 2, seg: 7 }); });
        b.muzzle({ at: [0, 0.2, 0.4], rot: [0, 180, 0], shot: 'slash', style: 'tail', len: 6.2 + s, rate: 0.5, size: 2.6, color: 'glow' });
      },
    });
  },
});

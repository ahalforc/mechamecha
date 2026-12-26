import { definePart, range, choice } from '#engine';
import { horn, flesh, chain } from '../_shape.ts';

export const dragTail = definePart({
  id: 'tail.drag', kind: 'tail', name: 'SLOW PENDULUM',
  blurb: 'Takes four seconds to arrive and one district with it.',
  tags: ['saurian', 'sweep'],
  stats: { mass: 14, hide: 12, fury: 18 },
  params: { length: range('Length', 12, 24, 18, 0.5), girth: range('Girth', 0.75, 1.3, 1), blades: range('Blades', 0, 1.8, 1), tip: choice('Tip', ['spikes', 'fork', 'point'], 'spikes') },
  build(b, p) {
    const g = p.girth;
    flesh(b, () => chain(b, {
      links: 9, length: p.length, r: [2.2 * g, 1.75 * g, 1.2 * g, 0.72 * g, 0.4 * g], lift: [-34, -20, -4, 8, 14],
      draw: (i, t, r, l) => {
        horn(b, [[0, 0, 0.35 * l, r * 0.95], [0, 0, -l * 0.5, r], [0, 0, -l * 1.06, r * 0.86]], { mat: 'secondary', seg: 10 });
        b.box([r * 1.1, r * 0.4, l * 0.8], { at: [0, -r * 0.84, -l * 0.5], mat: 'tertiary', bevel: r * 0.1 });
        if (p.blades > 0.05) b.blade([[0, -0.9 * (1 - t * 0.5), 0.8 * (1 - t * 0.5), 0.34], [(r * 0.8 + 0.7) * p.blades, -0.03, 0.03, 0.04]], { at: [0, r * 0.78, -l * 0.5], rot: [-26, 90, 0], mat: i % 2 ? 'glow' : 'primary', bias: i % 2 ? -0.6 : 0 });
        b.mirror(() => horn(b, [[r * 0.8, r * 0.1, -l * 0.4, r * 0.24], [r * 1.35, r * 0.2, -l * 0.8, 0.03]], { mat: 'white', seg: 5 }));
      },
      tip: (r) => {
        if (p.tip === 'spikes') for (const a of [-44, 0, 44]) b.group({ rot: [0, a, 0] }, () => horn(b, [[0, 0, 0.3, r * 1.2], [0, 0.2, -1.5, r * 0.8], [0, 0.7, -3.0, 0.03]], { mat: 'white', steps: 2 }));
        else if (p.tip === 'fork') b.mirror(() => horn(b, [[0, 0, 0.3, r * 1.1], [1.1, 0.2, -1.6, r * 0.9], [1.0, 0.6, -4.0, 0.03]], { mat: 'white', steps: 3 }));
        else horn(b, [[0, 0, 0.2, r], [0, 0.1, -2.6, 0.03]], { mat: 'secondary' });
      },
    }));
  },
});

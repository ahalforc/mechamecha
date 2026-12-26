import { definePart, range, toggle } from '#engine';
import { horn, flesh, chain } from '../_shape.ts';

export const maceTail = definePart({
  id: 'tail.mace', kind: 'tail', name: 'PARISH BELL',
  blurb: 'Rung at noon, whether or not there is a building there.',
  tags: ['carapace', 'primal', 'sweep', 'slam'],
  stats: { mass: 22, hide: 18, fury: 26, speed: -4 },
  params: { length: range('Length', 8, 17, 12, 0.5), head: range('Head', 0.7, 1.6, 1.1), studs: range('Studs', 4, 9, 6), bands: toggle('Bone bands', true) },
  build(b, p) {
    const h = p.head;
    flesh(b, () => chain(b, {
      links: 7, length: p.length, r: [1.7, 1.4, 1.1, 0.95, 0.9], lift: [-14, 0, 12, 14, 6], sway: 4,
      draw: (i, _t, r, l) => {
        horn(b, [[0, 0, 0.3 * l, r * 0.9], [0, 0, -l * 0.5, r], [0, 0, -l * 1.08, r * 0.88]], { mat: 'secondary', seg: 9 });
        if (p.bands) b.torus(r * 1.02, 0.3, { at: [0, 0, -l * 0.5], axis: 'z', band: [0.5, l * 0.5], seg: 12, mat: i % 2 ? 'tertiary' : 'primary' });
      },
      tip: () => {
        b.sphere(2.1 * h, { at: [0, 0, -1.6 * h], squash: [1.15, 0.85, 1.05], mat: 'primary' });
        b.torus(2.0 * h, 0.3, { at: [0, 0, -1.6 * h], axis: 'y', seg: 16, tube: 5, mat: 'glow', bias: -0.5 });
        b.group({ at: [0, 0, -1.6 * h] }, () => {
          b.radial(p.studs, () => horn(b, [[0, 0, 1.7 * h, 0.7 * h], [0, 0.1, 3.3 * h, 0.04]], { mat: 'white', seg: 6 }), { start: 30 });
          for (const s of [1, -1]) b.radial(4, () => horn(b, [[0, s * 1.1 * h, 1.0 * h, 0.55 * h], [0, s * 2.3 * h, 1.9 * h, 0.04]], { mat: 'white', seg: 6 }), { start: 45 });
        });
      },
    }));
  },
});

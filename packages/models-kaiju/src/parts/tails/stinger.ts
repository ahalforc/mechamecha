import { definePart, range, toggle } from '#engine';
import { PLATE, horn, flesh, chain } from '../_shape.ts';

export const stingerTail = definePart({
  id: 'tail.stinger', kind: 'tail', name: 'VERDICT',
  blurb: 'Arches over the back and looks where the head looks. Rarely agrees to an appeal.',
  tags: ['carapace', 'umbral', 'barrage'],
  stats: { mass: 12, hide: 8, fury: 34, senses: 6 },
  params: { reach: range('Reach', 0.75, 1.35, 1), girth: range('Girth', 0.75, 1.3, 1), sting: range('Sting', 0.7, 1.7, 1.1), sac: toggle('Venom sac', true) },
  build(b, p) {
    const g = p.girth;
    flesh(b, () => chain(b, {
      links: 9, length: 21 * p.reach, r: [1.5 * g, 1.35 * g, 1.2 * g, 1.05 * g, 0.9 * g], lift: [16, 58, 92, 122, 158, 196], sway: 2.4, limit: 26,
      draw: (i, _t, r, l) => {
        b.sphere(r * 0.86, { mat: 'tertiary', seg: 9, rows: 6 });
        b.loft(PLATE, [[-0.1, r * 1.5, r * 1.5], [-l * 0.35, r * 2.2, r * 2.1], [-l * 0.9, r * 1.6, r * 1.5]], { axis: 'z', mat: i % 2 ? 'secondary' : 'primary' });
        b.prism([[-l * 0.15, r * 0.7], [-l * 0.75, r * 0.7], [-l * 0.45, r * 1.7]], r * 0.6, { axis: 'x', mat: 'white', bevel: 0.1 });
      },
      tip: () => {
        const s = p.sting;
        b.sphere(1.35 * s, { at: [0, 0, -0.9 * s], squash: [1, 0.95, 1.2], mat: 'primary' });
        if (p.sac) b.mirror(() => b.sphere(0.72 * s, { at: [0.85 * s, 0, -0.8 * s], mat: 'glow', bias: -0.4 }));
        horn(b, [[0, 0, -1.6 * s, 0.85 * s], [0, 0.6 * s, -3.0 * s, 0.6 * s], [0, 0.2 * s, -4.6 * s, 0.3 * s], [0, -1.3 * s, -5.6 * s, 0.03]], { mat: 'white', steps: 3 });
        b.orb({ at: [0, -1.2 * s, -5.6 * s], r: 0.6 * s, deployed: true });
        b.muzzle({ at: [0, -1.4 * s, -5.8 * s], rot: [0, 180, 0], shot: 'homing', rate: 1.6, size: 1.8, color: 'energy' });
      },
    }));
  },
});

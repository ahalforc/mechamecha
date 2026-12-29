import { definePart, range } from '#engine';
import { SHELL, chain, link } from '../_shape.ts';

export const clubTail = definePart({
  id: 'tail.club', kind: 'tail', name: 'CLOSING BELL',
  blurb: 'Nine tonnes on a flexible stick. It rings once.',
  tags: ['hulk', 'saurian', 'tyrant'],
  stats: { mass: 10, armor: 15, firepower: 22 },
  params: { length: range('Length', 5.5, 10, 7.4, 0.2), club: range('Club', 0.7, 1.5, 1.1), knobs: range('Knobs', 3, 8, 6) },
  build(b, p) {
    const c = p.club;
    chain(b, {
      links: 8, length: p.length, r: [0.95, 0.66, 0.48, 0.4, 0.4], lift: [-24, -14, 6, 14, 8], sway: 5, limit: 34,
      draw: (i, _, r, l) => link(b, r, l, { mat: i % 2 ? 'joint' : 'primary', ridge: i % 2 ? null : 'secondary' }),
      tip: () => {
        b.loft(SHELL, [[0.2, 0.8 * c, 0.8 * c], [-0.5 * c, 2.1 * c, 1.7 * c], [-1.4 * c, 2.3 * c, 1.8 * c], [-2.1 * c, 1.3 * c, 1.1 * c]], { axis: 'z', mat: 'steel' });
        b.radial(p.knobs, () => b.cyl(0.4 * c, 0.7 * c, { r2: 0.14 * c, at: [0, 1.0 * c, -0.95 * c], seg: 6, mat: 'white', panel: 0 }), { axis: 'z' });
        b.torus(0.95 * c, 0.09, { axis: 'z', at: [0, 0, -0.35 * c], mat: 'heat', seg: 16, tube: 5, panel: 0 });
        b.muzzle({ at: [0, 0, 0.4], rot: [0, 180, 0], shot: 'slash', style: 'tail', len: 5.8 + c, rate: 0.45, size: 3, color: 'heat' });
      },
    });
  },
});

import { barrel, definePart, range, toggle } from '#engine';
import { SHELL, chain, link } from '../_shape.ts';

export const lashTail = definePart({
  id: 'tail.lash', kind: 'tail', name: 'METRONOME',
  blurb: 'Keeps the balance, keeps the time, and covers whoever is behind.',
  tags: ['feline'],
  stats: { mass: 2, armor: 3, firepower: 10, mobility: 5 },
  params: { length: range('Length', 5, 11, 7.6, 0.2), thick: range('Thickness', 0.7, 1.5, 1), curl: range('Curl', -10, 40, 18, 1), gun: toggle('Tail gun', true) },
  build(b, p) {
    const t = p.thick, n = 9;
    chain(b, {
      links: n, length: p.length, r: [0.46 * t, 0.34 * t, 0.27 * t, 0.24 * t, 0.26 * t], lift: [8, -22, -14, p.curl, p.curl + 14], sway: 6,
      draw: (i, _, r, l) => link(b, r, l, { mat: i % 3 === 1 ? 'tertiary' : i % 3 ? 'primary' : 'joint', ridge: null }),
      tip: (r) => {
        b.loft(SHELL, [[0.15, r * 1.8, r * 2.0], [-0.5, r * 2.9, r * 3.0], [-1.1, r * 2.0, r * 2.2]], { axis: 'z', mat: 'primary' });
        if (!p.gun) return b.blade([[0, -0.3, 0.3, 0.16], [1.1, -0.42, 0.5, 0.18], [2.3, 0, 0.05, 0.03]], { rot: [-90, 0, 0], at: [0, 0, -0.8], mat: 'steel' });
        b.group({ at: [0, 0.05, -0.9], rot: [0, 180, 0] }, () => { b.mirror(() => barrel(b, 0.09, 1.15, { at: [0.14, 0, 0], seg: 8, rings: 1 })); b.muzzle({ at: [0, 0, 1.1], shot: 'bolt', rate: 2.4, size: 0.55 }); });
      },
    });
  },
});

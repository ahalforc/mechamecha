import { definePart, range } from '#engine';
import { SHELL, slab } from '../_shape.ts';
import { saurianBody } from './_saurian.ts';

export const spinoBeast = definePart({
  id: 'beast.spinosaurus', kind: 'beast', name: 'LOW TIDE',
  blurb: 'Spinosaurus chassis. Longer than the tyrant, better with its hands, and it can hold its breath.',
  tags: ['saurian', 'tyrant'],
  stats: { mass: 52, armor: 106, firepower: 54, mobility: 22, thrust: 54, sensors: 16 },
  params: { length: range('Body length', 3.6, 5.8, 4.7), rise: range('Posture', 0.2, 2.4, 0.9), bulk: range('Bulk', 1.05, 1.6, 1.3), lames: range('Lames', 3, 6, 4) },
  build(b, p) {
    const k = p.bulk, n = p.lames;
    saurianBody(b, {
      k, length: p.length, rise: p.rise, girth: 1.25 * k,
      armour: (at) => {
        for (let i = 0; i < n; i++) { const [, y0, z0] = at(i / n), [, y1, z1] = at((i + 1.15) / n), w = (1.8 + 0.35 * Math.sin((i / (n - 1)) * Math.PI)) * k; b.loft(SHELL, [[z0 - 0.1, w * 0.94, 1.05 * k, 0, y0 + 0.86 * k], [z1, w, 1.15 * k, 0, y1 + 0.92 * k]], { axis: 'z', mat: i % 2 ? 'secondary' : 'primary' }); }
        const [, y, z] = at(0.84);
        b.mirror(() => slab(b, [[z - 1.4, y + 0.2], [z - 0.6, y + 1.2 * k], [z + 0.9, y + 1.0 * k], [z + 0.9, y - 0.1], [z - 0.1, y - 0.7]], 1.0 * k, 0.34, { mat: 'tertiary', rot: [0, 0, 6] }));
      },
      neck: { up: 2.0, ahead: 1.7, head: 'head.spinosaurus', r: [0.78 * k, 0.66] },
      parts: { arm: 'arm.hook', hind: 'hindleg.tyrant', tail: 'tail.tyrant', pack: 'pack.sail' },
    });
  },
});

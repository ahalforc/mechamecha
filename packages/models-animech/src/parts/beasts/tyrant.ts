import { definePart, range, toggle } from '#engine';
import { SHELL, slab } from '../_shape.ts';
import { saurianBody } from './_saurian.ts';

export const tyrantBeast = definePart({
  id: 'beast.tyrant', kind: 'beast', name: 'LAST WORD',
  blurb: 'Tyrannosaurus chassis. Nobody has ever asked it to repeat itself.',
  tags: ['saurian', 'tyrant'],
  stats: { mass: 58, armor: 124, firepower: 58, mobility: 14, thrust: 52, sensors: 12 },
  params: { length: range('Body length', 3.2, 5.2, 4.1), rise: range('Posture', 0.4, 3, 1.5), bulk: range('Bulk', 1.2, 1.75, 1.48), ridge: toggle('Back ridge', true) },
  build(b, p) {
    const k = p.bulk;
    saurianBody(b, {
      k, length: p.length, rise: p.rise, girth: 1.25 * k,
      armour: (at) => {
        // Three broad lames down the back, the front one over the next.
        for (let i = 0; i < 3; i++) { const [, y0, z0] = at(i * 0.34), [, y1, z1] = at(i * 0.34 + 0.4), w = [1.75, 2.15, 1.85][i]! * k; b.loft(SHELL, [[z0 - 0.1, w * 0.92, 1.15 * k, 0, y0 + 0.92 * k], [z1, w, 1.3 * k, 0, y1 + 1.0 * k]], { axis: 'z', mat: i % 2 ? 'tertiary' : 'primary' }); }
        if (p.ridge) for (let i = 0; i < 4; i++) { const [, y, z] = at(0.08 + i * 0.27); b.prism([[z + 0.5, y + 1.45 * k], [z, y + 2.05 * k], [z - 0.7, y + 2.15 * k], [z - 0.45, y + 1.4 * k]], 0.4, { axis: 'x', mat: 'secondary', bevel: 0.1 }); }
        const [, y, z] = at(0.82);
        b.mirror(() => slab(b, [[z - 1.7, y + 0.3], [z - 1.1, y + 1.35 * k], [z + 0.7, y + 1.25 * k], [z + 1.0, y + 0.2], [z - 0.2, y - 0.6]], 1.02 * k, 0.4, { mat: 'primary', inner: 'secondary', rot: [0, 0, 6] }));
      },
      hips: () => b.prism([[1.4, 1.55 * k], [0, 2.1 * k], [-1.6, 1.75 * k], [-2.1, 1.05 * k]], 0.55 * k, { axis: 'x', mat: 'secondary', bevel: 0.16 }),
      neck: { up: 1.9, ahead: 1.55, head: 'head.tyrant', r: [0.82 * k, 0.86] },
      parts: { arm: 'arm.tyrant', hind: 'hindleg.tyrant', tail: 'tail.tyrant', pack: 'pack.cannon' },
    });
  },
});

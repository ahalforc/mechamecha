import { definePart, range, toggle } from '#engine';
import { SHELL, slab } from '../_shape.ts';
import { saurianBody } from './_saurian.ts';

export const raptorBeast = definePart({
  id: 'beast.raptor', kind: 'beast', name: 'SECOND OPINION',
  blurb: 'Velociraptor chassis. The one you can see is there to be looked at.',
  tags: ['saurian', 'swift'],
  stats: { mass: 15, armor: 34, firepower: 32, mobility: 62, thrust: 48, sensors: 24 },
  params: { length: range('Body length', 2.4, 4.2, 3.2), rise: range('Posture', 0.2, 2, 0.9), bulk: range('Bulk', 0.75, 1.15, 0.9), quills: toggle('Quill plates', true) },
  build(b, p) {
    const k = p.bulk;
    saurianBody(b, {
      k, length: p.length, rise: p.rise, girth: 1.15 * k,
      armour: (at) => {
        const [, y0, z0] = at(0.1), [, y1, z1] = at(0.55), [, y2, z2] = at(1.0);
        b.loft(SHELL, [[z0, 1.5 * k, 0.7 * k, 0, y0 + 1.0 * k], [z1, 2.0 * k, 0.95 * k, 0, y1 + 1.15 * k], [z2, 1.4 * k, 0.8 * k, 0, y2 + 0.95 * k]], { axis: 'z', mat: 'primary' });
        if (p.quills) for (let i = 0; i < 4; i++) { const [, y, z] = at(0.12 + i * 0.27); b.prism([[z + 0.35, y + 1.3 * k], [z - 0.2, y + 1.55 * k], [z - 1.0, y + 2.1 * k], [z - 0.45, y + 1.25 * k]], 0.16, { axis: 'x', mat: 'tertiary', bevel: 0.04, panel: 0 }); }
        b.mirror(() => slab(b, [[z1 - 0.2, y1 + 0.2], [z1 + 0.3, y1 + 1.35 * k], [z2 - 0.1, y2 + 1.2 * k], [z2 + 0.15, y2 + 0.1], [z1 + 0.7, y1 - 0.4]], 0.98 * k, 0.24, { mat: 'primary', inner: 'tertiary', rot: [0, 0, 6] }));
      },
      hips: () => b.prism([[0.9, 1.5 * k], [-0.3, 2.0 * k], [-1.4, 1.5 * k], [-1.6, 1.0 * k]], 0.4 * k, { axis: 'x', mat: 'tertiary', bevel: 0.1 }),
      neck: { up: 1.7, ahead: 0.95, head: 'head.raptor', r: [0.68 * k, 0.46] },
      parts: { arm: 'arm.raptor', hind: 'hindleg.raptor', tail: 'tail.rudder', pack: 'pack.missile' },
    });
  },
});

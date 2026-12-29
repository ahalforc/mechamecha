import { definePart, range, toggle, vent } from '#engine';
import { SHELL, slab } from '../_shape.ts';
import { catBody } from './_cat.ts';

export const lionBeast = definePart({
  id: 'beast.lion', kind: 'beast', name: 'SOVEREIGN',
  blurb: 'Lion chassis. The armour was drawn up first, and the reactor had to fit what was left.',
  tags: ['feline'],
  stats: { mass: 34, armor: 74, firepower: 26, mobility: 34, thrust: 40, sensors: 10 },
  params: { span: range('Body length', 6.6, 9.6, 7.8), bulk: range('Bulk', 0.88, 1.25, 1.04), waist: range('Waist', 0.75, 1.15, 0.92), ribs: range('Rib plates', 2, 5, 3), collar: toggle('Collar plates', true) },
  build(b, p) {
    const k = p.bulk;
    catBody(b, {
      span: p.span, bulk: k, waist: p.waist, ribs: p.ribs,
      yoke: () => {
        b.loft(SHELL, [[-1.95, 1.7 * k, 0.7, 0, 1.75 * k], [-0.3, 2.5 * k, 1.0, 0, 1.8 * k], [1.35, 1.9 * k, 0.8, 0, 1.75 * k]], { axis: 'z', mat: 'secondary' });
        b.prism([[-2.0, 1.9 * k], [-0.9, 2.75 * k], [0.9, 2.45 * k], [1.4, 1.9 * k]], 0.5, { axis: 'x', mat: 'primary', bevel: 0.14 });
        if (p.collar) b.mirror(() => slab(b, [[0.6, 0.9], [1.1, 2.7 * k], [2.2, 2.5 * k], [2.6, 0.6], [1.7, -0.5]], 1.12 * k, 0.3, { mat: 'secondary', inner: 'primary', rot: [0, -8, 14] }));
      },
      croup: () => {
        b.prism([[1.3, 1.6 * k], [0.1, 2.25 * k], [-1.2, 1.85 * k], [-1.7, 1.2 * k]], 0.55, { axis: 'x', mat: 'secondary', bevel: 0.14 });
        b.mirror(() => vent(b, [0.7, 0.9], { at: [0.75 * k, 1.85 * k, -0.2], rot: [-90, 0, 0], slats: 4, depth: 0.12 }));
      },
      neck: { head: 'head.lion' },
      parts: { fore: 'foreleg.claw', hind: 'hindleg.cat', tail: 'tail.lash', pack: 'pack.blades' },
    });
  },
});

import { definePart, range, toggle } from '#engine';
import { SHELL, slab } from '../_shape.ts';
import { catBody } from './_cat.ts';

export const tigerBeast = definePart({
  id: 'beast.tiger', kind: 'beast', name: 'NIGHT AUDIT',
  blurb: 'Tiger chassis. Longer, lower and quieter than the lion, and it does not announce visits.',
  tags: ['feline'],
  stats: { mass: 29, armor: 60, firepower: 30, mobility: 44, thrust: 44, sensors: 14 },
  params: { span: range('Body length', 6.8, 10, 8.6), bulk: range('Bulk', 0.85, 1.2, 0.96), waist: range('Waist', 0.7, 1.1, 0.84), bars: range('Stripe plates', 2, 6, 4), keel: toggle('Back keel', true) },
  build(b, p) {
    const k = p.bulk;
    catBody(b, {
      span: p.span, bulk: k, waist: p.waist, ribs: p.bars, plate: 'tertiary',
      yoke: () => {
        // Bars across the shoulders, one behind the other, each a little lower.
        for (let i = 0; i < 3; i++) b.loft(SHELL, [[1.1 - i * 1.05, (2.35 - i * 0.15) * k, 0.8, 0, (1.75 - i * 0.05) * k], [0.25 - i * 1.05, (2.6 - i * 0.15) * k, 0.95, 0, (1.85 - i * 0.05) * k]], { axis: 'z', mat: i % 2 ? 'tertiary' : 'primary' });
        if (p.keel) b.prism([[-1.9, 1.95 * k], [-1.3, 2.75 * k], [0.2, 2.6 * k], [1.2, 2.0 * k]], 0.34, { axis: 'x', mat: 'secondary', bevel: 0.1 });
        b.mirror(() => slab(b, [[0.4, 0.4], [0.9, 2.0 * k], [2.0, 1.7 * k], [2.5, 0.4], [1.5, -0.9]], 1.1 * k, 0.28, { mat: 'primary', inner: 'tertiary', rot: [0, -8, 10] }));
      },
      croup: () => {
        for (let i = 0; i < 2; i++) b.loft(SHELL, [[0.9 - i * 1.1, (2.3 - i * 0.35) * k, 0.7, 0, (1.55 - i * 0.12) * k], [0.1 - i * 1.1, (2.45 - i * 0.35) * k, 0.8, 0, (1.6 - i * 0.12) * k]], { axis: 'z', mat: i % 2 ? 'primary' : 'tertiary' });
        if (p.keel) b.prism([[1.2, 1.7 * k], [-0.4, 2.4 * k], [-1.3, 2.0 * k], [-1.6, 1.3 * k]], 0.34, { axis: 'x', mat: 'secondary', bevel: 0.1 });
      },
      neck: { head: 'head.tiger', up: 1.05, ahead: 1.75 },
      parts: { fore: 'foreleg.claw', hind: 'hindleg.cat', tail: 'tail.lash', pack: 'pack.gatling' },
    });
  },
});

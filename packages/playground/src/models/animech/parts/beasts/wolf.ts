import { antenna, definePart, range, toggle } from '#engine';
import { SHELL, slab } from '../_shape.ts';
import { catBody } from './_cat.ts';

export const wolfBeast = definePart({
  id: 'beast.wolf', kind: 'beast', name: 'LONG WINTER',
  blurb: 'Wolf chassis. Built to run all night next to eleven others, and it still listens for them.',
  tags: ['feline', 'canine'],
  stats: { mass: 24, armor: 50, firepower: 24, mobility: 52, thrust: 46, sensors: 26 },
  params: { span: range('Body length', 6, 9, 7.2), bulk: range('Bulk', 0.8, 1.15, 0.9), waist: range('Waist', 0.65, 1.05, 0.8), ruff: range('Ruff', 0, 5, 4), mast: toggle('Radio mast', true) },
  build(b, p) {
    const k = p.bulk;
    catBody(b, {
      span: p.span, bulk: k, waist: p.waist, ribs: 3,
      yoke: () => {
        b.loft(SHELL, [[-1.9, 1.5 * k, 0.6, 0, 1.7 * k], [-0.2, 2.3 * k, 0.95, 0, 1.75 * k], [1.3, 1.7 * k, 0.7, 0, 1.8 * k]], { axis: 'z', mat: 'primary' });
        // Hackles: thin plates that lie over the shoulders, tips to the rear.
        for (let i = 0; i < p.ruff; i++) b.mirror(() => slab(b, [[1.5 - i * 0.35, 2.3 * k], [0.7 - i * 0.55, 3.25 * k - i * 0.12], [-1.5 - i * 0.5, 2.75 * k - i * 0.2], [0.2 - i * 0.4, 1.9 * k]], 0.35 + i * 0.27, 0.16, { mat: i % 2 ? 'white' : 'secondary', rot: [0, 6, -12 - i * 14] }));
        if (p.mast) antenna(b, 2.6, 0.05, { at: [0.5, 2.0 * k, -1.2], rot: [-24, 0, -6], tip: true });
      },
      croup: () => b.prism([[1.3, 1.5 * k], [0, 2.1 * k], [-1.3, 1.7 * k], [-1.7, 1.1 * k]], 0.6, { axis: 'x', mat: 'secondary', bevel: 0.16 }),
      neck: { head: 'head.wolf', up: 1.75, ahead: 1.35, r: [0.9 * k, 0.66] },
      parts: { fore: 'foreleg.claw', hind: 'hindleg.cat', tail: 'tail.brush', pack: 'pack.cannon' },
    });
  },
});

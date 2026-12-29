import { definePart, range, toggle } from '#engine';
import { SHELL, slab } from '../_shape.ts';
import { hulkBody } from './_hulk.ts';

export const elephantBeast = definePart({
  id: 'beast.elephant', kind: 'beast', name: 'STANDING ORDER',
  blurb: 'Elephant chassis. Roads are something that forms behind it.',
  tags: ['hulk'],
  stats: { mass: 82, armor: 168, firepower: 40, mobility: 4, thrust: 56, sensors: 12 },
  params: { span: range('Body length', 5.6, 8.4, 6.8), girth: range('Girth', 4.6, 6.4, 5.4), hump: range('Hump', 2.6, 4.2, 3.4), blanket: toggle('Side skirts', true) },
  build(b, p) {
    const w = p.girth, up = p.hump, h = p.span / 2;
    hulkBody(b, {
      span: p.span, width: w, low: 1.5, top: [up * 0.86, up, up * 0.9], pack: 0.1,
      armour: () => {
        for (const [i, t] of [-0.62, -0.02, 0.58].entries()) b.loft(SHELL, [[h * t - h * 0.3, w * 0.86, up * 0.5, 0, up * 0.72 + (i === 1 ? 0.12 : 0)], [h * t + h * 0.34, w * 0.9, up * 0.54, 0, up * 0.74 + (i === 1 ? 0.12 : 0)]], { axis: 'z', mat: i === 1 ? 'secondary' : 'primary' });
        if (p.blanket) b.mirror(() => slab(b, [[-h * 0.42, up * 0.72], [h * 0.42, up * 0.72], [h * 0.5, -0.2], [h * 0.18, -1.1], [-h * 0.18, -1.1], [-h * 0.5, -0.2]], w * 0.47, 0.34, { mat: 'primary', inner: 'tertiary', rot: [0, 0, -5] }));
      },
      chest: () => {
        b.loft(SHELL, [[-1.0, w * 0.88, up * 0.62, 0, up * 0.66], [0.7, w * 0.8, up * 0.62, 0, up * 0.64], [1.7, w * 0.5, up * 0.4, 0, up * 0.6]], { axis: 'z', mat: 'primary' });
        b.prism([[-1.0, up * 0.9], [-0.2, up * 1.12], [1.1, up * 1.0], [1.7, up * 0.7]], w * 0.24, { axis: 'x', mat: 'tertiary', bevel: 0.16 });
      },
      rump: () => {
        b.loft(SHELL, [[0.9, w * 0.88, up * 0.6, 0, up * 0.58], [-0.8, w * 0.8, up * 0.62, 0, up * 0.5], [-2.0, w * 0.44, up * 0.4, 0, up * 0.3]], { axis: 'z', mat: 'primary' });
        b.prism([[0.8, up * 0.86], [-0.7, up * 0.92], [-1.9, up * 0.52], [-1.4, up * 0.4]], w * 0.24, { axis: 'x', mat: 'secondary', bevel: 0.16 });
      },
      neck: { at: [0, up * 0.36, 1.5], up: up * 0.24, ahead: 1.5, r: [1.35, 1.1], head: 'head.elephant' },
      parts: { fore: 'foreleg.pillar', hind: 'hindleg.pillar', tail: 'tail.stub', pack: 'pack.howdah' },
    });
  },
});

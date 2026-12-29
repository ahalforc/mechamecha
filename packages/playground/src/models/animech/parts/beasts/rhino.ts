import { definePart, range, toggle } from '#engine';
import { SHELL, slab } from '../_shape.ts';
import { hulkBody } from './_hulk.ts';

export const rhinoBeast = definePart({
  id: 'beast.rhino', kind: 'beast', name: 'FORECLOSURE',
  blurb: 'Rhino chassis. Has one idea, and enough engine to see it through any number of walls.',
  tags: ['hulk'],
  stats: { mass: 64, armor: 146, firepower: 28, mobility: 16, thrust: 70, sensors: 6 },
  params: { span: range('Body length', 5.8, 8.6, 7), girth: range('Girth', 4.2, 6, 4.9), hump: range('Shoulder hump', 2, 3.6, 2.9), rivets: toggle('Hide folds', true) },
  build(b, p) {
    const w = p.girth, up = p.hump, h = p.span / 2;
    hulkBody(b, {
      span: p.span, width: w, low: 1.65, top: [up * 0.84, up * 0.78, up], pack: 0.12,
      armour: () => {
        b.loft(SHELL, [[-h * 0.6, w * 0.98, up * 1.0, 0, up * 0.3], [0, w * 1.02, up * 1.02, 0, up * 0.3], [h * 0.6, w * 0.98, up * 1.05, 0, up * 0.34]], { axis: 'z', mat: 'primary' });
        // Folds of plate, the way its hide falls.
        if (p.rivets) for (const t of [-0.55, 0, 0.55]) b.loft(SHELL, [[h * t - 0.22, w * 1.06, up * 1.14, 0, up * 0.3], [h * t + 0.22, w * 1.06, up * 1.14, 0, up * 0.3]], { axis: 'z', mat: 'secondary' });
      },
      chest: () => {
        b.loft(SHELL, [[-1.3, w * 1.0, up * 1.2, 0, up * 0.44], [0.4, w * 0.96, up * 1.25, 0, up * 0.46], [1.7, w * 0.6, up * 0.8, 0, up * 0.5]], { axis: 'z', mat: 'primary' });
        b.prism([[-1.5, up * 0.9], [-0.4, up * 1.3], [0.9, up * 1.12], [1.8, up * 0.78]], w * 0.3, { axis: 'x', mat: 'secondary', bevel: 0.18 });
        b.mirror(() => slab(b, [[-0.9, 0.4], [-0.7, up * 1.02], [0.9, up * 0.95], [1.5, 0.3], [0.6, -0.5]], w * 0.49, 0.32, { mat: 'tertiary', rot: [0, -4, 5] }));
      },
      rump: () => {
        b.loft(SHELL, [[1.2, w * 0.98, up * 1.05, 0, up * 0.36], [-0.6, w * 0.92, up * 1.05, 0, up * 0.32], [-2.0, w * 0.46, up * 0.6, 0, up * 0.26]], { axis: 'z', mat: 'primary' });
        b.prism([[1.1, up * 0.82], [-0.4, up * 1.0], [-1.7, up * 0.7], [-1.9, up * 0.44]], w * 0.3, { axis: 'x', mat: 'secondary', bevel: 0.18 });
      },
      neck: { at: [0, up * 0.3, 1.5], up: -0.25, ahead: 1.55, r: [1.3, 1.05], head: 'head.rhino' },
      parts: { fore: 'foreleg.hoof', hind: 'hindleg.hoof', tail: 'tail.stub', pack: 'pack.booster', pod: 'pod.shock' },
    });
  },
});

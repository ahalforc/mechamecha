import { definePart, range, toggle } from '#engine';
import { SHELL, horn, slab } from '../_shape.ts';
import { hulkBody } from './_hulk.ts';

export const trikeBeast = definePart({
  id: 'beast.triceratops', kind: 'beast', name: 'SIEGE CALENDAR',
  blurb: 'Triceratops chassis. The part that faces you is mostly shield, and the shield is mostly horns.',
  tags: ['hulk', 'saurian'],
  stats: { mass: 70, armor: 158, firepower: 32, mobility: 10, thrust: 60, sensors: 8 },
  params: { span: range('Body length', 6, 9, 7.4), girth: range('Girth', 4.2, 6.2, 5), arch: range('Arch', 2, 3.6, 2.9), knobs: toggle('Back knobs', true) },
  build(b, p) {
    const w = p.girth, up = p.arch, h = p.span / 2;
    hulkBody(b, {
      span: p.span, width: w, low: 1.45, top: [up * 0.92, up, up * 0.82], pack: 0.1, tail: up * 0.3,
      armour: () => {
        for (let i = 0; i < 4; i++) { const z = (i - 1.5) * h * 0.36; b.loft(SHELL, [[z - h * 0.2, w * 0.94, up * 0.86, 0, up * 0.52], [z + h * 0.17, w * 0.99, up * 0.92, 0, up * 0.53]], { axis: 'z', mat: i % 2 ? 'primary' : 'secondary' }); }
        if (p.knobs) b.mirror(() => { for (let i = 0; i < 4; i++) horn(b, [[w * 0.4, up * 0.68, (i - 1.5) * h * 0.36, 0.34], [w * 0.5, up * 0.94, (i - 1.5) * h * 0.36 - 0.25, 0.02]], { mat: 'white', seg: 6 }); });
      },
      chest: () => {
        b.loft(SHELL, [[-1.2, w * 0.94, up * 0.92, 0, up * 0.42], [0.5, w * 0.86, up * 0.92, 0, up * 0.4], [1.7, w * 0.5, up * 0.62, 0, up * 0.42]], { axis: 'z', mat: 'primary' });
        b.mirror(() => slab(b, [[-1.2, 0.3], [-0.9, up * 0.82], [0.7, up * 0.8], [1.3, 0.2], [0.2, -0.6]], w * 0.46, 0.3, { mat: 'tertiary', rot: [0, -5, 7] }));
      },
      rump: () => b.loft(SHELL, [[1.2, w * 0.94, up * 0.96, 0, up * 0.46], [-0.7, w * 0.82, up * 0.9, 0, up * 0.36], [-2.1, w * 0.4, up * 0.55, 0, up * 0.24]], { axis: 'z', mat: 'primary' }),
      neck: { at: [0, up * 0.3, 1.4], up: 0.15, ahead: 1.5, r: [1.2, 1.0], head: 'head.triceratops' },
      parts: { fore: 'foreleg.saurian', hind: 'hindleg.pillar', tail: 'tail.rudder', pack: 'pack.cannon', pod: 'pod.missile' },
    });
  },
});

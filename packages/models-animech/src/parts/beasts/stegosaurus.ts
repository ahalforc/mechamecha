import { definePart, range } from '#engine';
import { SHELL } from '../_shape.ts';
import { hulkBody } from './_hulk.ts';

export const stegoBeast = definePart({
  id: 'beast.stegosaurus', kind: 'beast', name: 'SLOW THEOREM',
  blurb: 'Stegosaurus chassis. The thinking happens in the hips, and it always concludes with the tail.',
  tags: ['hulk', 'saurian'],
  stats: { mass: 72, armor: 150, firepower: 44, mobility: 6, thrust: 54, sensors: 22 },
  params: { span: range('Body length', 6, 9, 7.6), girth: range('Girth', 3.8, 5.6, 4.5), arch: range('Arch', 2.8, 4.6, 3.7) },
  build(b, p) {
    const w = p.girth, up = p.arch, h = p.span / 2;
    hulkBody(b, {
      span: p.span, width: w, low: 1.35, top: [up * 0.95, up, up * 0.62], pack: -0.1, tail: up * 0.42,
      armour: () => { for (let i = 0; i < 5; i++) { const t = (i - 2) / 2, z = t * h * 0.62, high = up * (0.98 - Math.max(0, t) * 0.24); b.loft(SHELL, [[z - h * 0.17, w * 0.9, high * 0.86, 0, high * 0.5], [z + h * 0.15, w * 0.95, high * 0.9, 0, high * 0.51]], { axis: 'z', mat: i % 2 ? 'secondary' : 'primary' }); } },
      chest: () => b.loft(SHELL, [[-1.4, w * 0.92, up * 0.68, 0, up * 0.36], [0.4, w * 0.8, up * 0.6, 0, up * 0.3], [1.8, w * 0.42, up * 0.36, 0, up * 0.24]], { axis: 'z', mat: 'primary' }),
      rump: () => b.loft(SHELL, [[1.3, w * 0.94, up * 0.92, 0, up * 0.5], [-0.6, w * 0.84, up * 0.86, 0, up * 0.46], [-2.1, w * 0.42, up * 0.5, 0, up * 0.4]], { axis: 'z', mat: 'primary' }),
      neck: { at: [0, up * 0.14, 1.5], up: -0.1, ahead: 1.9, r: [0.95, 0.66], head: 'head.stegosaurus' },
      parts: { fore: 'foreleg.saurian', hind: 'hindleg.pillar', tail: 'tail.thagomizer', pack: 'pack.plates', pod: 'pod.missile' },
    });
  },
});

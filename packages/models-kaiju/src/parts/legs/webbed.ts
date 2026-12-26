import { definePart, range, toggle } from '#engine';
import { FLESH, horn } from '../_shape.ts';
import { legRig } from './_rig.ts';

export const finLeg = definePart({
  id: 'leg.webbed', kind: 'leg', name: 'SLUICE GATE',
  blurb: 'Clumsy ashore. Then the street floods.',
  tags: ['abyssal', 'saurian', 'stomp'],
  stats: { mass: 12, hide: 14, speed: 12 },
  params: { length: range('Length', 0.7, 1.3, 1), web: range('Web', 0.6, 1.6, 1.1), fin: range('Calf fin', 0, 1.6, 1), lit: toggle('Lit spots', true) },
  build(b, p) {
    const l = p.length, w = p.web;
    legRig(b, {
      hip: -34, spread: 12, knee: 62, ankle: -28, thigh: 4.0 * l, shin: 3.8 * l,
      upper: () => { b.loft(FLESH, [[1.0, 2.4, 2.9], [-1.4 * l, 3.4, 3.7, 0.2, 0], [-4.0 * l, 2.0, 2.2]], { mat: 'secondary' }); if (p.lit) for (let i = 0; i < 4; i++) b.sphere(0.32 - i * 0.04, { at: [1.7 - i * 0.12, 0.1 - i * 0.85 * l, 0.6 - i * 0.2], mat: 'glow', seg: 8, rows: 5 }); },
      lower: () => {
        b.sphere(1.15, { mat: 'tertiary' });
        b.loft(FLESH, [[0.3, 2.0, 2.2], [-1.6 * l, 2.1, 2.5, 0, -0.2], [-3.8 * l, 1.5, 1.6]], { mat: 'secondary' });
        if (p.fin > 0.05) for (let i = 0; i < 3; i++) b.prism([[-0.8, 0.1 - i * 1.1 * l], [-1.1 - 2.4 * p.fin * (1 - i * 0.18), 0.9 - i * 1.1 * l], [-0.8 - 1.4 * p.fin * (1 - i * 0.18), -0.9 - i * 1.1 * l], [-0.6, -1.3 - i * 1.1 * l]], 0.24, { axis: 'x', mat: i % 2 ? 'hazard' : 'primary', bevel: 0.06 });
      },
      foot: () => {
        b.sphere(0.85, { mat: 'primary' });
        b.loft(FLESH, [[0.3, 1.6, 1.8], [-0.9, 2.4, 2.8, 0, 0.5], [-1.6, 2.8, 3.4, 0, 0.7]], { mat: 'secondary' });
        for (const a of [-34, -11, 12, 35]) b.group({ at: [0, -1.35, 1.1], rot: [0, a, 0] }, () => {
          horn(b, [[0, 0.2, 0, 0.42], [0, 0.15, 1.8 * w, 0.32], [0, -0.15, 3.6 * w, 0.05]], { mat: 'primary', steps: 2, seg: 6 });
          if (a < 30) b.prism([[0, 0.2], [0, 3.2 * w], [1.0 * w, 2.5 * w], [0.35, 0.3]], 0.16, { axis: 'y', at: [0, -0.02, 0], mat: 'hazard', bevel: 0.03, bias: -0.3 });
        });
      },
    });
  },
});

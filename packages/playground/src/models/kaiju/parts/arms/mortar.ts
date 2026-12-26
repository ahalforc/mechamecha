import { definePart, range } from '#engine';
import { FLESH, PLATE, horn, scute } from '../_shape.ts';
import { armRig } from './_rig.ts';

export const cannonArm = definePart({
  id: 'arm.mortar', kind: 'arm', name: 'SEED CANNON',
  blurb: 'It grew this after the third air raid. Nobody has offered a second explanation.',
  tags: ['carapace', 'abyssal', 'primal', 'barrage'],
  stats: { mass: 12, hide: 14, fury: 30, speed: -2 },
  params: { length: range('Length', 0.8, 1.4, 1), bore: range('Bore', 0.7, 1.5, 1), pods: range('Seed pods', 0, 5, 4), petals: range('Muzzle petals', 3, 7, 5) },
  build(b, p) {
    const l = p.length, r = 1.05 * p.bore;
    armRig(b, {
      up: 3.2 * l, spread: 22, swing: -30, elbow: -54,
      shoulder: () => { b.sphere(1.7, { mat: 'primary' }); scute(b, 3.2, 1.3, 2, { at: [0.5, 1.1, 0], rot: 0, mat: 'tertiary' }); },
      upper: () => b.loft(FLESH, [[0.4, 2.0, 2.1], [-1.6 * l, 2.0, 2.2, 0.1, 0], [-3.4 * l, 1.6, 1.7]], { mat: 'secondary' }),
      fore: () => {
        b.sphere(1.05, { mat: 'tertiary' });
        b.loft(PLATE, [[0.3, 1.7, 1.8], [-1.6 * l, r * 3.2, r * 3.3], [-3.6 * l, r * 2.9, r * 2.9], [-5.0 * l, r * 2.2, r * 2.2]], { mat: 'primary' });
        for (let i = 0; i < p.pods; i++) b.sphere(0.72 - i * 0.05, { at: [r * 1.5, (-0.8 - i * 0.95) * l, i % 2 ? 0.55 : -0.45], squash: [0.8, 1, 1], mat: i % 2 ? 'hazard' : 'glow', bias: -0.5, seg: 9, rows: 6 });
        b.group({ at: [0, -5.0 * l, 0] }, () => {
          b.radial(p.petals, (i) => b.joint(`petal${i}`, { at: [0, 0.2, r * 0.95], axis: 'x', min: -50, max: 30, rest: 6, deploy: -30, hidden: true }, () => horn(b, [[0, 0.3, 0, 0.6], [0, -1.0, 0.35, 0.5], [0, -2.2, -0.1, 0.04]], { mat: 'tertiary', steps: 2, seg: 6 })));
          b.pipe(r * 1.0, r * 0.66, 1.6, { at: [0, -0.4, 0], seg: 12, mat: 'secondary' });
          b.sphere(r * 0.62, { at: [0, 0.1, 0], mat: 'heat', seg: 10, rows: 6 });
          b.muzzle({ at: [0, -2, 0], rot: [90, 0, 0], shot: 'shell', rate: 1.2, size: 2.4 * p.bore, color: 'heat' });
        });
      },
    });
  },
});

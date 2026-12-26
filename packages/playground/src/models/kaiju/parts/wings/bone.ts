import { definePart, range, toggle } from '#engine';
import { horn } from '../_shape.ts';
import { wingRig } from './_rig.ts';

export const boneWing = definePart({
  id: 'wing.bone', kind: 'wing', name: 'ORGAN PIPES',
  blurb: 'No skin on them, no reason to fly. It flies.',
  tags: ['umbral', 'gale', 'barrage'],
  stats: { mass: 5, fury: 20, speed: 18, dread: 10 },
  params: { blades: range('Blades', 4, 8, 6), length: range('Length', 0.7, 1.4, 1), fan: range('Fan', 50, 130, 96, 1), lit: toggle('Lit edges', true) },
  build(b, p) {
    const n = p.blades, l = p.length;
    wingRig(b, () => {
      horn(b, [[0, 0, 0, 0.8], [1.8, 1.4, -0.5, 0.6], [3.2, 2.2, -0.4, 0.8]], { mat: 'white', steps: 3 });
      b.sphere(0.95, { at: [3.2, 2.2, -0.4], mat: 'tertiary' });
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), a = 72 - t * p.fan, len = l * (9.6 - Math.abs(t - 0.25) * 5.2);
        b.joint(`pipe${i}`, { at: [3.2, 2.2, -0.4 - i * 0.16], axis: 'z', min: -90, max: 90, rest: a, deploy: a + (0.5 - t) * 24, sway: [1.6, 0.2, i * 0.11], hidden: true }, () => {
          b.blade([[0.8, -0.34, 0.34, 0.3], [len * 0.34, -0.72, 0.6, 0.34], [len * 0.8, -0.46, 0.3, 0.2], [len, -0.03, 0.03, 0.03]], { rot: [0, 0, -90], mat: i % 2 ? 'primary' : 'white' });
          if (p.lit) b.blade([[1.6, -0.1, 0.1, 0.42], [len * 0.7, -0.06, 0.06, 0.3]], { rot: [0, 0, -90], mat: 'energy' });
          if (i % 2 === 0) b.muzzle({ at: [len, 0, 0], rot: [0, 40, 0], shot: 'homing', rate: 0.7, delay: i * 0.12, size: 1.2 });
        });
      }
      b.orb({ at: [3.2, 2.2, 0.4], r: 0.9 });
    });
  },
});

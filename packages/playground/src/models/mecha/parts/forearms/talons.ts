import { definePart, range, toggle } from '#engine';
import { edge, horn, sample, type Cut } from '../weapons/_kit.ts';
import { saddle } from './_saddle.ts';

export const talons = definePart({
  id: 'forearm.talons',
  kind: 'forearm',
  name: 'OSSUARY TALONS',
  blurb: 'Bone grown over the wrist until it stopped being a wrist.',
  tags: ['relic', 'blade'],
  stats: { mass: 2, firepower: 16, armor: 5 },
  params: {
    count: range('Talons', 1, 4, 3),
    length: range('Length', 0.7, 2.8, 1.6),
    hook: range('Hook', -0.4, 1, 0.5),
    fan: range('Fan', 0, 24, 9, 1),
    spurs: toggle('Elbow spurs', true),
  },
  build(b, p) {
    saddle(b, () => {
      // Overlapping carapace scales.
      for (let i = 0; i < 4; i++) {
        const z = 0.42 - i * 0.28, s = 1 - i * 0.1;
        b.loft([[-0.5, -0.5], [0.2, -0.42], [0.5, -0.12], [0.5, 0.12], [0.2, 0.42], [-0.5, 0.5]], [[z - 0.24, 0.16 * s, 0.4 * s, 0.05, 0], [z, 0.34 * s, 0.56 * s, 0.13, 0], [z + 0.16, 0.2 * s, 0.42 * s, 0.09, 0]], { axis: 'z', mat: i % 2 ? 'primary' : 'white', panel: 0 });
      }
      b.sphere(0.11, { at: [0.29, 0, 0.18], mat: 'energy', seg: 8, rows: 5, squash: [0.7, 1, 1.4], panel: 0 });
      for (let i = 0; i < p.count; i++) {
        const k = i - (p.count - 1) / 2;
        // Sheathed at rest, driven forward past the knuckles in combat mode.
        b.joint(`talon${i}`, { at: [0.16, k * 0.19, 0.3], slide: 'z', min: -1.2, max: 0.6, rest: -p.length * 0.42, deploy: 0.1, hidden: true }, () => {
          b.group({ rot: [-k * p.fan, 0, 0] }, () => {
            const L = p.length * (1 - Math.abs(k) * 0.12);
            edge(b, sample(8, (t): Cut => [L * t, -p.hook * 0.34 * L * t * t, 0.13 * (1 - t) ** 0.6 + 0.004, 0.1 * (1 - t) ** 0.6 + 0.004, 0.15 * (1 - t) + 0.01]), { mat: 'white', bias: 0.3, ridge: 0.6, spine: 0.5 });
          });
        });
      }
      b.muzzle({ at: [0.16, 0, 0.5], shot: 'slash', len: p.length, rate: 2.2, color: 'energy', style: 'fist' });
      if (p.spurs) for (const k of [0, 1]) horn(b, [[0.14, 0.06 - k * 0.1, -0.5 + k * 0.2, 0.09], [0.24, 0.1 - k * 0.14, -0.86 + k * 0.1, 0.06], [0.26, 0.24 - k * 0.2, -1.26 + k * 0.24, 0.006]], { mat: 'white' });
    }, { len: 0.7 });
  },
});

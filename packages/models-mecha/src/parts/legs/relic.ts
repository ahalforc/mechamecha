import { definePart, range, toggle } from '#engine';
import { sweep } from '../torsos/_shapes.ts';

export const relicLeg = definePart({
  id: 'leg.relic',
  kind: 'leg',
  name: 'CARRION STILT',
  blurb: 'Grown, not built. The tendons still twitch when the power is off.',
  tags: ['relic'],
  stats: { mass: 7, armor: 10, mobility: 20, firepower: 6 },
  params: {
    length: range('Length', 0.8, 1.35, 1.02),
    muscle: range('Muscle', 0.6, 1.6, 1.15),
    talons: range('Talon size', 0.6, 1.8, 1.1),
    spines: range('Calf spines', 0, 6, 4, 1),
    knee: range('Knee spur', 0, 1.6, 0.8),
    lit: toggle('Lit marrow', true),
  },
  build(b, p) {
    const up = 2.05 * p.length, low = 2.35 * p.length, m = p.muscle, T = p.talons;
    b.joint('hipPitch', { axis: 'x', min: -120, max: 60, label: 'Hip swing' }, () => {
      b.joint('hipRoll', { axis: 'z', min: -20, max: 80, rest: 5, label: 'Hip spread' }, () => {
        b.joint('hipTwist', { axis: 'y', min: -45, max: 60, rest: 6, label: 'Hip turnout' }, () => {
          b.sphere(0.27, { mat: 'white', panel: 0 });
          // Femur, visible between the muscle groups.
          sweep(b, [[0, -0.05, 0, 0.13], [0.03, -up * 0.5, 0.05, 0.1], [0, -up + 0.02, 0, 0.17]], { mat: 'white', seg: 8 });
          if (p.lit) b.tube([[0.08, -0.4, 0.13], [0.12, -up * 0.5, 0.18], [0.09, -up + 0.4, 0.14]], 0.03, { mat: 'glow', seg: 5, panel: 0 });
          sweep(b, [[0.1, 0.1, 0.1, 0.1], [0.12, -0.45, 0.24, 0.26 * m, 0.22 * m], [0.1, -1.05, 0.22, 0.2 * m, 0.18 * m], [0.04, -up + 0.16, 0.22, 0.05]], { mat: 'primary', seg: 9, circuit: 0.6, bias: 0.4 });
          sweep(b, [[0.18, 0.06, -0.06, 0.1], [0.32, -0.5, -0.04, 0.19 * m, 0.26 * m], [0.27, -1.1, -0.04, 0.14 * m, 0.2 * m], [0.16, -up + 0.12, 0, 0.05]], { mat: 'secondary', seg: 8, circuit: 1 });
          sweep(b, [[-0.08, 0.02, -0.14, 0.1], [-0.08, -0.55, -0.26, 0.23 * m, 0.2 * m], [-0.03, -1.2, -0.24, 0.15 * m, 0.14 * m], [0.02, -up + 0.06, -0.16, 0.05]], { mat: 'frame', seg: 8 });
          sweep(b, [[-0.16, -0.02, 0.06, 0.09], [-0.24, -0.6, 0.06, 0.13 * m, 0.2 * m], [-0.13, -up + 0.2, 0.06, 0.05]], { mat: 'secondary', seg: 7 });
          // Overlapping bone scales run down the front of the thigh.
          for (let i = 0; i < 4; i++) sweep(b, [[0.12, -0.2 - i * 0.32, 0.42 * m - i * 0.02, 0.13 - i * 0.012, 0.04], [0.11, -0.42 - i * 0.32, 0.5 * m - i * 0.03, 0.17 - i * 0.02, 0.05], [0.09, -0.66 - i * 0.32, 0.5 * m - i * 0.02, 0.01]], { mat: 'white', seg: 6, k: 1.4, up: [0, 0.2, 1] });
          // Bone hip guard.
          b.prism([[-0.36, 0.24], [0.2, 0.34], [0.48, 0.04], [0.34, -0.56], [0.06, -1.12], [-0.14, -0.6], [-0.42, -0.14]], 0.14, { axis: 'x', at: [0.44 * Math.sqrt(m), -0.02, 0], rot: [0, 0, 4], mat: 'white', bevel: 0.04, panel: 0.6 });

          b.joint('knee', { at: [0, -up, 0], axis: 'x', min: -5, max: 145, rest: 14, label: 'Knee' }, () => {
            b.sphere(0.2, { mat: 'joint', seg: 10, rows: 7, panel: 0 });
            b.mirror(() => b.sphere(0.14, { at: [0.14, 0, -0.02], mat: 'white', seg: 8, rows: 6, panel: 0 }));
            // Kneecap grown into a spur.
            sweep(b, [[0, -0.3, 0.2, 0.09, 0.07], [0, -0.06, 0.3, 0.17, 0.09], [0, 0.18, 0.31, 0.13, 0.08], [0, 0.3 + 0.34 * p.knee, 0.42 + 0.16 * p.knee, 0.01]], { mat: 'white', seg: 8, up: [0, 0.2, 1] });
            b.socket('knee', { at: [0, 0.03, 0.4], accepts: 'knee', label: 'Knee mount' });
            // Tibia: a bone keel in front, muscle bundled behind.
            b.prism([[0.06, -0.12], [0.34, -0.24], [0.46, -0.62], [0.3, -1.3], [0.18, -low + 0.05], [0.0, -low + 0.05], [0.04, -1.0]], 0.26, { axis: 'x', mat: 'white', bevel: 0.07, panel: 0.6 });
            // Flared shin wings.
            sweep(b, [[0.12, -0.2, 0.16, 0.06, 0.12], [0.27, -0.6, 0.16, 0.05, 0.2], [0.22, -1.1, 0.12, 0.04, 0.13], [0.1, -1.6, 0.06, 0.01]], { mat: 'white', seg: 6, k: 1.4, up: [0, 0, 1] });
            sweep(b, [[0.06, -0.08, -0.16, 0.08], [0.12, -0.55, -0.26, 0.24 * m, 0.24 * m], [0.08, -1.05, -0.2, 0.14 * m, 0.15 * m], [0.02, -low + 0.1, -0.14, 0.045]], { mat: 'primary', seg: 9, circuit: 0.6 });
            sweep(b, [[-0.08, -0.08, -0.1, 0.07], [-0.15, -0.6, -0.12, 0.17 * m, 0.24 * m], [-0.08, -1.15, -0.08, 0.1 * m, 0.13 * m], [-0.04, -low + 0.1, -0.08, 0.04]], { mat: 'secondary', seg: 8, circuit: 1 });
            sweep(b, [[0.16, -0.2, 0.06, 0.06], [0.24, -0.7, 0.02, 0.09 * m, 0.14 * m], [0.1, -low + 0.08, 0.0, 0.04]], { mat: 'frame', seg: 7 });
            for (let i = 0; i < p.spines; i++) {
              const t = i / 5, y = -0.34 - i * 0.26, z = -0.4 * m + t * 0.18, l = 0.5 - t * 0.24;
              sweep(b, [[0.04, y, z + 0.1, 0.07], [0.04, y + 0.06, z - l * 0.5, 0.05], [0.04, y + l * 0.62, z - l, 0.006]], { mat: 'trim', k: 1, seg: 4 });
            }
            b.socket('calf', { at: [0, -0.95, -0.46], accepts: 'calf', label: 'Calf mount' });

            b.joint('ankle', { at: [0, -low, 0.02], axis: 'x', min: -70, max: 70, rest: -14, label: 'Ankle' }, () => {
              b.sphere(0.16, { mat: 'white', seg: 9, rows: 6, panel: 0 });
              sweep(b, [[0, 0.04, -0.06, 0.13], [0, -0.16, 0.04, 0.17, 0.15], [0, -0.28, 0.16, 0.14, 0.11]], { mat: 'secondary', seg: 8 });
              // Three talons forward, one back. Knuckle high, tip down.
              for (const [a, l] of [[-24, 0.9], [2, 1.1], [30, 0.88]] as const) b.group({ rot: [0, a, 0] }, () => {
                sweep(b, [[0, -0.2, 0.1, 0.09], [0, -0.14, 0.34 * T, 0.09], [0, -0.3, 0.6 * l * T, 0.075]], { mat: 'white', seg: 7 });
                b.sphere(0.1, { at: [0, -0.145, 0.34 * T], mat: 'joint', seg: 7, rows: 5, panel: 0 });
                sweep(b, [[0, -0.27, 0.54 * l * T, 0.075, 0.09], [0, -0.3, 0.76 * l * T, 0.055, 0.075], [0, -0.46, 0.98 * l * T, 0.006]], { mat: 'steel', k: 1.2, seg: 6, up: [0, 1, 0] });
              });
              sweep(b, [[0, -0.18, -0.06, 0.09], [0, -0.16, -0.26 * T, 0.08], [0, -0.3, -0.42 * T, 0.05], [0, -0.46, -0.52 * T, 0.006]], { mat: 'steel', k: 1.2, seg: 6 });
            });
          });
        });
      });
    });
  },
});

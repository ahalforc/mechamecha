import { definePart, range } from '#engine';
import { ring, sight } from './_mount.ts';

export const rocketPod = definePart({
  id: 'flak.rocket',
  kind: 'flak',
  name: 'HORNET POD',
  blurb: 'Two drums of small rockets with short tempers.',
  tags: ['industrial', 'naval'],
  stats: { mass: 3, firepower: 9, defense: 7 },
  params: { tubes: range('Tubes per pod', 3, 7, 5), length: range('Pod length', 0.3, 0.9, 0.52), size: range('Pod size', 0.7, 1.4, 1) },
  build(b, p) {
    const R = 0.17 * p.size, L = p.length, r = Math.min(R * 0.42, R * 0.62 * Math.sin(Math.PI / p.tubes) * 0.9);
    ring(b, 0.27);
    b.joint('traverse', { axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Traverse' }, () => {
      b.box([0.3, 0.3, 0.32], { at: [0, 0.24, 0], mat: 'primary', bevel: 0.03, panel: 0, taper: [0.6, 0.7] });
      b.box([0.1, 0.07, 0.04], { at: [0, 0.27, 0.13], rot: [-14, 0, 0], mat: 'glow', bevel: 0, panel: 0 });
      b.box([0.2, 0.05, 0.05], { at: [0, 0.18, 0.16], mat: 'hazard', bevel: 0.01, panel: 0 });
      b.joint('elevation', { at: [0, 0.4, 0], axis: 'x', min: -80, max: 10, rest: -4, deploy: -26, aim: 'pitch', label: 'Elevation' }, () => {
        b.cyl(0.07, 0.4, { axis: 'x', mat: 'joint', seg: 8, panel: 0 });
        sight(b, [0, 0.06, 0.03], 0.045);
        b.mirror((s) => {
          const x = R + 0.13;
          b.group({ at: [x, 0, 0.04] }, () => {
            // Drum with a deep front rim, a waistband, and an open back for the blast.
            b.pipe(R, R * 0.86, L, { axis: 'z', mat: 'primary', seg: 9, panel: 0 });
            b.cyl(R * 0.88, L * 0.86, { axis: 'z', at: [0, 0, -L * 0.02], mat: 'frame', seg: 9, panel: 0 });
            b.cyl(R * 1.08, L * 0.16, { axis: 'z', at: [0, 0, L * 0.26], mat: 'hazard', seg: 9, panel: 0 });
            b.cyl(R * 1.06, L * 0.07, { axis: 'z', at: [0, 0, -L * 0.34], mat: 'joint', seg: 9, panel: 0 });
            b.box([R * 0.5, 0.05, L * 0.5], { at: [0, R, -L * 0.06], mat: 'joint', bevel: 0, panel: 0 });
            b.cyl(R * 0.6, 0.03, { axis: 'z', at: [0, 0, -L * 0.46], mat: 'heat', bias: -1.6, seg: 8, panel: 0 });
          });
          b.group({ at: [x, 0, 0.04 + L * 0.42] }, () => b.radial(p.tubes, () => {
            b.cyl(r, 0.03, { axis: 'z', at: [0, R * 0.55, 0.005], mat: 'dark', bias: -1, seg: 6, panel: 0 });
            b.cyl(r * 0.6, 0.1, { r2: 0.01, axis: 'z', at: [0, R * 0.55, 0.05], mat: 'white', seg: 5, panel: 0 });
          }, { axis: 'z' }));
          b.muzzle({ at: [x, 0, L / 2 + 0.1], shot: 'missile', rate: 1.1, delay: (s === 'L' ? 0 : 0.45) + b.rand(0, 0.3), size: 0.5, color: 'heat' });
        });
      });
    });
  },
});

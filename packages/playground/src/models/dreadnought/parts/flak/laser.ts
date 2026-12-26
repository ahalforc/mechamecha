import { definePart, range } from '#engine';
import { ring } from './_mount.ts';

export const laser = definePart({
  id: 'flak.laser',
  kind: 'flak',
  name: 'BASILISK EYE',
  blurb: 'A glass eye in a steel socket. Whatever it looks at gets warm.',
  tags: ['alien', 'leviathan', 'cathedral'],
  stats: { mass: 2, firepower: 5, defense: 12, power: -4 },
  params: { size: range('Eye', 0.7, 1.5, 1), lashes: range('Lashes', 0, 9, 5), lid: range('Lid', 0.1, 1, 0.5) },
  build(b, p) {
    const r = 0.21 * p.size, y = 0.12 + r * 0.55;
    ring(b, 0.29, 8);
    b.lathe([[0.25, 0.08], [r * 1.3, 0.13], [r * 1.2, y], [r * 1.02, y + 0.02]], { seg: 12, mat: 'secondary', panel: 0 });
    b.joint('traverse', { axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Traverse' }, () => {
      b.torus(r * 1.18, 0.028, { at: [0, y, 0], seg: 12, tube: 4, mat: 'gold', panel: 0 });
      b.joint('elevation', { at: [0, y + r * 0.42, 0], axis: 'x', min: -88, max: 0, rest: -24, deploy: -18, aim: 'pitch', label: 'Elevation' }, () => {
        b.sphere(r, { mat: 'white', seg: 12, rows: 7, panel: 0 });
        // Iris in a dark rim, with a slit pupil in the middle of the light.
        b.lathe([[r * 0.4, r * 0.7], [r * 0.72, r * 0.68], [r * 0.7, r * 0.86], [r * 0.52, r * 0.96], [r * 0.44, r * 0.86]], { axis: 'z', seg: 10, mat: 'dark', closed: true, panel: 0 });
        b.sphere(r * 0.5, { at: [0, 0, r * 0.76], squash: [1, 1, 0.45], mat: 'glow', bias: -0.9, seg: 10, rows: 4, panel: 0 });
        b.sphere(r * 0.34, { at: [0, 0, r * 0.88], squash: [0.26, 1, 0.42], mat: 'dark', bias: -1, seg: 6, rows: 4, panel: 0 });
        // Armoured lids over and under the eye, the upper one with lashes.
        b.joint('lid', { axis: 'x', min: -60, max: 40, rest: 26 * p.lid, deploy: -30, label: 'Lid' }, () => {
          b.torus(r * 1.1, 0, { axis: 'x', arc: 110, start: 38, seg: 20, band: [r * 0.2, r * 1.5], mat: 'primary', panel: 0 });
          b.torus(r * 1.22, 0, { axis: 'x', arc: 74, start: 42, seg: 20, band: [r * 0.12, r * 0.34], mat: 'white', panel: 0 });
          b.row(p.lashes, [(r * 1.3) / Math.max(1, p.lashes - 1), 0, 0], () => b.cyl(0.018, r * 0.9, { r2: 0.002, at: [0, r * 1.0, r * 0.86], rot: [40, 0, 0], mat: 'gold', seg: 4, panel: 0 }));
        });
        b.joint('lidLow', { axis: 'x', min: -40, max: 60, rest: -16 * p.lid, deploy: 12, label: 'Lower lid' }, () => b.torus(r * 1.09, 0, { axis: 'x', arc: 62, start: -108, seg: 20, band: [r * 0.18, r * 1.4], mat: 'secondary', panel: 0 }));
        b.muzzle({ at: [0, 0, r * 1.2], shot: 'beam', rate: 1.5, delay: b.rand(0, 0.5), size: 0.45, color: 'glow' });
      });
    });
  },
});

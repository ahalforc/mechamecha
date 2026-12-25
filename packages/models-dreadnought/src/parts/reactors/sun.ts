import { definePart, greeble, hose, range } from '#engine';
import { shutter } from './_shapes.ts';

export const sun = definePart({
  id: 'reactor.sun',
  kind: 'reactor',
  name: 'CAGED SUN',
  blurb: 'Shutters stay closed in port so the harbour can sleep.',
  tags: ['cathedral', 'leviathan', 'naval'],
  stats: { mass: 44, output: 500, heat: 80, armor: 10 },
  params: {
    size: range('Star size', 0.6, 1.5, 1),
    shutters: range('Shutters', 4, 10, 7),
    open: range('Combat opening', 20, 100, 68, 1),
    peek: range('Idle gap', 0, 24, 9, 1),
    spikes: range('Rays', 0, 12, 7),
  },
  build(b, p) {
    const S = 0.56 * p.size, R = S * 1.42, y = R + 0.34, n = p.shutters;
    b.lathe([[R * 1.12, -0.05], [R * 1.16, 0.12], [R * 0.96, 0.24], [R * 0.6, 0.3], [R * 0.52, 0.5], [R * 0.3, 0.52]], { seg: 18, mat: 'secondary', panel: 0.8 });
    b.radial(6, (i) => {
      greeble(b, [0.34, 0.2], { at: [0, 0.2, R * 1.0], rot: [-60, 0, 0], unit: 0.12, height: 0.12, density: 0.8 });
      if (i % 2) hose(b, [0, 0.16, R * 1.1], [0, 0.44, R * 0.5], [0, 0.18, 0.06], 0.05, 'joint');
    });
    // Fixed cage: meridian bars and an equator that stay up when the shutters drop.
    b.group({ at: [0, y, 0] }, () => {
      b.sphere(S * 0.8, { mat: 'heat', seg: 16, rows: 10, panel: 0, bias: 1 });
      b.orb({ r: S, color: 'heat', swirl: 0.7 });
      b.radial(Math.ceil(n / 2), () => b.torus(R * 0.93, 0, { axis: 'x', start: -90, arc: 180, seg: 32, band: [0.05, 0.06], mat: 'gold', panel: 0 }), { arc: 360, start: 180 / n });
      b.radial(Math.ceil(n / 2), () => b.torus(R * 0.93, 0, { axis: 'x', start: 90, arc: 180, seg: 32, band: [0.05, 0.06], mat: 'gold', panel: 0 }), { arc: 360, start: 180 / n });
      b.cyl(0.13, 0.2, { at: [0, R * 0.98, 0], mat: 'gold', seg: 8, bevel: 0.03, panel: 0 });
      b.cyl(0.06, 0.8 * p.size, { r2: 0.005, at: [0, R + 0.46 * p.size, 0], mat: 'gold', seg: 4, panel: 0 });
      b.joint('rays', { axis: 'y', spin: 7, hidden: true }, () => b.radial(p.spikes, (i) => b.prism([[-0.05, R * 1.12], [0.05, R * 1.12], [0, R * (i % 2 ? 1.42 : 1.62)]], 0.04, { rot: [90, 0, 0], mat: 'gold', bevel: 0.01, panel: 0 })));
      if (p.spikes) b.joint('band', { axis: 'y', spin: 7, hidden: true }, () => b.torus(R * 1.12, 0, { seg: 36, band: [0.05, 0.07], mat: 'gold', panel: 0 }));
      const f = -58, hinge = (f * Math.PI) / 180;
      b.radial(n, (i) => {
        b.joint(`shutter${i}`, { at: [0, Math.sin(hinge) * R, Math.cos(hinge) * R], axis: 'x', min: 0, max: 110, rest: p.peek, deploy: p.open, hidden: true }, () => {
          b.group({ at: [0, -Math.sin(hinge) * R, -Math.cos(hinge) * R] }, () => {
            shutter(b, R * 1.02, 0.07, (360 / n) * 0.93, f, 82, { mat: 'primary', panel: 0.8 });
            shutter(b, R * 1.06, 0.06, (360 / n) * 0.34, f + 8, 58, { mat: i % 2 ? 'white' : 'trim', panel: 0 }, 6);
          });
          b.box([0.22, 0.12, 0.12], { mat: 'joint', bevel: 0.03, panel: 0 });
        });
      });
    });
  },
});

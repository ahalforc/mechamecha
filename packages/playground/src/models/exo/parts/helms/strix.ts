import { definePart, hose, range, squircle, strip, toggle } from '#engine';
import { sweep } from '../_shapes.ts';
import { crown, neck } from './_neck.ts';

export const strixHelm = definePart({
  id: 'helm.strix', kind: 'helm', name: 'NULL OWL', blurb: 'No eyes where eyes would go. Six where they would not. It has already seen you.',
  tags: ['strix'],
  stats: { mass: 1, sensors: 26, armor: 3, mobility: 4 },
  params: { size: range('Size', 0.85, 1.25, 1), fins: range('Fins', 0, 2, 1), tilt: range('Fin tilt', -20, 40, 8, 1), cables: range('Cables', 0, 4, 3, 1), lights: range('Pin lights', 0, 6, 4, 1), line: toggle('Red line', true) },
  build(b, p) {
    neck(b, p.size, () => {
      const soft = squircle(2.1, 20);
      // One smooth shell, drawn out behind, over a dark throat.
      b.loft(squircle(2.2, 14), [[0.0, 0.34, 0.4, 0, 0.04], [0.2, 0.44, 0.52, 0, 0.08], [0.44, 0.5, 0.56, 0, 0.06]], { mat: 'dark', crease: 60, panel: 0 });
      b.loft(soft, [[0.18, 0.2, 0.18, 0, 0.32], [0.34, 0.46, 0.5, 0, 0.2], [0.56, 0.64, 0.92, 0, 0.0], [0.76, 0.6, 1.0, 0, -0.1], [0.94, 0.4, 0.72, 0, -0.18], [1.02, 0.12, 0.26, 0, -0.24]], { mat: 'primary', crease: 64, panel: 0 });
      b.loft(soft, [[-0.34, 0.5, 0.4, 0, 0.66], [-0.6, 0.38, 0.32, 0, 0.7], [-0.86, 0.12, 0.12, 0, 0.76]], { axis: 'z', mat: 'secondary', crease: 60, panel: 0 });
      // Seam down the face, and a ridge.
      b.prism([[0.42, 0.72], [0.5, 0.54], [0.46, 0.3], [0.36, 0.14], [0.34, 0.3]], 0.06, { axis: 'x', mat: 'white', bevel: 0.02, panel: 0 });
      b.mirror((s) => {
        for (let i = 0; i < p.lights; i++) strip(b, [0.035, 0.05], { at: [0.16 + i * 0.045, 0.42 + i * 0.055, 0.41 - i * 0.06], rot: [-14, 34 + i * 9, 0], bias: -0.6 });
        if (p.lights > 0) b.flare({ at: [0.2, 0.46, 0.44], r: 0.12 });
        b.prism([[0.24, 0.24], [0.42, 0.34], [0.2, 0.42], [-0.14, 0.36], [-0.22, 0.2], [0.04, 0.16]], 0.07, { axis: 'x', at: [0.23, 0, 0.06], rot: [0, 14, 0], mat: 'secondary', bevel: 0.025, panel: 0 });
        if (p.fins > 0.05) {
          const f = p.fins;
          b.group({ at: [0.26, 0.6, 0.0], rot: [-p.tilt, 0, 0] }, () => {
            sweep(b, [[0, -0.06, 0.2, 0.02, 0.05], [0.1, 0.02, -0.08, 0.035, 0.13], [0.14, 0.12, -0.5 * f, 0.03, 0.12], [0.1, 0.3 * f, -1.0 * f, 0.006, 0.02]], { mat: 'primary', seg: 6, steps: 4, up: [0, 1, 0] });
            sweep(b, [[0.02, -0.18, 0.14, 0.02, 0.04], [0.11, -0.14, -0.1, 0.03, 0.09], [0.14, -0.12, -0.4 * f, 0.025, 0.08], [0.1, -0.06, -0.74 * f, 0.006, 0.02]], { mat: 'white', seg: 6, steps: 4, up: [0, 1, 0] });
          });
        }
        if (p.line && s === 'R') sweep(b, [[0.1, 0.78, 0.34, 0.012], [0.24, 0.72, 0.2, 0.02], [0.28, 0.74, -0.2, 0.018], [0.2, 0.84, -0.5, 0.005]], { mat: 'hazard', seg: 5, steps: 4 });
      });
      for (let i = 0; i < p.cables; i++) b.mirror(() => hose(b, [0.1 + i * 0.05, 0.36, -0.42 + i * 0.05], [0.14 + i * 0.08, -0.06, -0.16 + i * 0.08], [0.08, 0, -0.12], 0.028, i % 2 ? 'joint' : 'dark'));
      crown(b, { plumeAt: [0, 1.0, -0.24], hornAt: [0.32, 0.72, -0.1] });
    });
  },
});

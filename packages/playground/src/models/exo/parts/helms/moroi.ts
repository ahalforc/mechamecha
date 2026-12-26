import { definePart, range, squircle, toggle } from '#engine';
import { shell, sweep } from '../_shapes.ts';
import { crown, neck } from './_neck.ts';

export const moroiHelm = definePart({
  id: 'helm.moroi', kind: 'helm', name: 'REVENANT', blurb: 'A mask with no mouth. It has been asked about this and did not answer.',
  tags: ['moroi'],
  stats: { mass: 1, sensors: 18, armor: 6, mobility: 2 },
  params: { size: range('Size', 0.85, 1.25, 0.98), muzzle: range('Muzzle', 0.4, 1.6, 1), gills: range('Gills', 0, 6, 4, 1), stare: toggle('Lit eyes', true) },
  build(b, p) {
    neck(b, p.size, () => {
      const m = p.muzzle, soft = squircle(2.2, 18);
      b.loft(soft, [[0.12, 0.44, 0.5, 0, -0.06], [0.34, 0.62, 0.78, 0, -0.03], [0.62, 0.7, 0.9, 0, -0.05], [0.86, 0.6, 0.8, 0, -0.09], [1.0, 0.34, 0.5, 0, -0.13], [1.05, 0.1, 0.16, 0, -0.15]], { mat: 'primary', crease: 60, panel: 0 });
      // Wedge of a face that narrows to the chin.
      b.loft(squircle(1.8, 14), [[0.02, 0.16, 0.14, 0, 0.26 + 0.08 * m], [0.24, 0.36, 0.34, 0, 0.24 + 0.05 * m], [0.46, 0.5, 0.42, 0, 0.22], [0.62, 0.5, 0.34, 0, 0.22]], { mat: 'secondary', crease: 44, panel: 0 });
      b.prism([[0.42, 0.64], [0.5, 0.44], [0.5 + 0.1 * m, 0.2], [0.42, 0.02], [0.36, 0.2]], 0.07, { axis: 'x', mat: 'steel', bevel: 0.02, panel: 0 });
      b.mirror(() => {
        b.prism([[0.05, 0], [0.24, 0.09], [0.3, 0.2], [0.16, 0.13], [0.05, 0.08]], 0.06, { at: [0, 0.48, 0.38], rot: [-8, 32, 0], mat: p.stare ? 'glow' : 'dark', bevel: 0.01, panel: 0 });
        if (p.stare) b.flare({ at: [0.14, 0.58, 0.42], r: 0.14 });
        // Gills run from the jaw to the back of the skull.
        for (let i = 0; i < p.gills; i++) {
          const y = 0.24 + i * 0.13;
          sweep(b, [[0.2, y - 0.1, 0.32 - i * 0.02, 0.02], [0.33 + i * 0.008, y, 0.12, 0.034, 0.05], [0.34 - Math.max(0, i - 3) * 0.05, y + 0.08, -0.2, 0.03, 0.05], [0.22, y + 0.14, -0.5 - i * 0.03, 0.006]], { mat: i % 2 ? 'steel' : 'secondary', seg: 6, steps: 3, up: [0, 1, 0] });
        }
      });
      shell(b, 0.34, 0.46, 0.3, 0.02, { arc: 200, turn: 180, squash: 1, t: 0.05, mat: 'secondary', panel: 0 });
      crown(b, { plume: 'plume.mohawk', plumeAt: [0, 1.02, -0.1], hornAt: [0.33, 0.72, -0.08] });
    });
  },
});

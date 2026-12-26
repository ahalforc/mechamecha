import { definePart, hub, ngon, range, strip } from '#engine';
import { trunnion, turntable } from './_mount.ts';

export const prism = definePart({
  id: 'battery.prism',
  kind: 'battery',
  name: 'REFRACTOR',
  blurb: 'A cut crystal and a queue of lenses. Light goes in polite and comes out furious.',
  tags: ['cathedral', 'alien'],
  stats: { mass: 12, firepower: 46, sensors: 6, power: -26 },
  params: {
    lenses: range('Lenses', 2, 6, 4),
    aperture: range('Aperture', 0.7, 1.5, 1),
    train: range('Lens train', 1, 3.2, 1.9),
    facets: range('Crystal facets', 4, 10, 6),
    petals: range('Mirror petals', 0, 8, 6),
  },
  build(b, p) {
    const A = 0.44 * p.aperture, L = p.train;
    turntable(b, 0.72, () => {
      b.lathe([[0.62, 0.28], [0.7, 0.38], [0.5, 0.5], [0.3, 0.56], [0.26, 0.7]], { seg: 16, mat: 'primary', panel: 0 });
      b.radial(8, () => b.box([0.05, 0.1, 0.3], { at: [0, 0.45, 0.46], rot: [28, 0, 0], mat: 'gold', bevel: 0.01, panel: 0 }));
      // Tuning-fork yoke.
      const y = A + 0.86;
      b.torus(A + 0.2, 0, { axis: 'z', at: [0, y, -0.1], arc: 200, start: 170, seg: 26, band: [0.13, 0.24], mat: 'primary', panel: 0 });
      b.mirror(() => { hub(b, 0.13, 0.16, { at: [A + 0.2, y, -0.1] }); b.prism([[-0.06, 0], [0.06, 0], [0, 0.42]], 0.08, { at: [A + 0.24, y + 0.12, -0.1], mat: 'gold', bevel: 0.02, panel: 0 }); });
      trunnion(b, [0, y, -0.1], { min: -80, max: 10, rest: -4, deploy: -10 }, () => {
        // Brilliant-cut crystal at the back of the train.
        b.loft(ngon(p.facets), [[-0.62, 0.03, 0.03], [-0.24, A * 1.05, A * 1.05], [0.0, A * 1.1, A * 1.1], [0.26, A * 0.5, A * 0.5]], { axis: 'z', mat: 'glass', crease: 0, panel: 0, bias: 1.4 });
        b.sphere(A * 0.3, { at: [0, 0, 0.18], mat: 'energy', seg: 8, rows: 5, panel: 0 });
        b.torus(A * 0.68, 0, { axis: 'z', at: [0, 0, -0.1], seg: 20, band: [0.1, 0.12], mat: 'gold', panel: 0 });
        b.mirror(() => b.box([A * 0.7, 0.07, 0.1], { at: [A * 0.98, 0, -0.05], mat: 'joint', bevel: 0.02, panel: 0 }));
        b.radial(p.petals, () => b.prism([[-0.1, A * 0.62], [0.1, A * 0.62], [0.16, A * 1.3], [0, A * 1.62], [-0.16, A * 1.3]], 0.05, { at: [0, 0, A * 0.17 - 0.12], rot: [-16, 0, 0], mat: 'steel', bevel: 0.015, panel: 0 }), { axis: 'z' });
        for (let i = 0; i < p.lenses; i++) {
          const t = (i + 1) / p.lenses, k = 1 - t * 0.5;
          // Stowed lenses nest together, then telescope forward for combat.
          b.joint(`lens${i}`, { at: [0, 0, 0.2], slide: 'z', min: 0, max: 4, rest: L * t * 0.62, deploy: L * t, recoil: -0.16 * t, hidden: true }, () => {
            b.torus(A * k * 0.96, 0, { axis: 'z', seg: 16, band: [0.09, 0.13], mat: i % 2 ? 'steel' : 'gold', panel: 0 });
            b.sphere(A * k * 0.9, { squash: [1, 1, 0.16], mat: 'glass', seg: 12, rows: 5, panel: 0, bias: 0.6 });
            b.box([0.1, A * (1 - k) + 0.16, 0.08], { at: [0, (A * (1 + k) + 0.16) / 2, 0], mat: 'frame', bevel: 0, panel: 0 });
            b.box([0.16, 0.13, 0.16], { at: [0, A + 0.14, 0], mat: 'joint', bevel: 0.02, panel: 0 });
            if (i === p.lenses - 1) {
              b.flare({ at: [0, 0, 0.08], r: A * 0.9, color: 'energy' });
              b.muzzle({ at: [0, 0, 0.1], shot: 'beam', rate: 0.9, size: 2.2 * p.aperture });
            }
          });
        }
        // Rail the lens carriers run on, held by the crystal's collar.
        b.box([0.14, A * 0.55 + 0.12, 0.12], { at: [0, A * 0.88 + 0.08, -0.06], mat: 'joint', bevel: 0.02, panel: 0 });
        b.box([0.07, 0.07, L + 0.3], { at: [0, A + 0.14, L / 2 + 0.05], mat: 'steel', bevel: 0.015, panel: 0 });
        strip(b, [0.05, L * 0.5], { at: [0, A + 0.19, L * 0.5], rot: [-90, 0, 0] });
      });
    });
  },
});

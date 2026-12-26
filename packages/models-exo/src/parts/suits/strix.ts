import { definePart, hose, range, squircle, strip, toggle } from '#engine';
import { fittings, undersuit } from '../_armour.ts';
import { shell, spine, sweep } from '../_shapes.ts';

export const strixSuit = definePart({
  id: 'suit.strix', kind: 'suit', name: 'STRIX', blurb: 'Grown to fit, by something that had only heard descriptions of people. The fit is perfect.',
  tags: ['strix'],
  stats: { mass: 5, armor: 20, mobility: 28 },
  params: {
    chest: range('Chest width', 0.8, 1.2, 0.94), waist: range('Waist length', 0.8, 1.5, 1.14),
    sweep: range('Fin sweep', 0, 1.6, 1), cables: range('Cables', 0, 5, 3, 1), lit: toggle('Pin lights', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.42 - 0.88 * p.waist, soft = squircle(2.2, 16);
    undersuit(b, w, wy, { ribs: 6, rib: 'frame' });
    b.mirror((s) => {
      // One long shell from the collarbone to the hip, and a second that slides out from below it.
      shell(b, 0.4, 0.86 * w, 1.02, 0.3, { arc: 74, turn: 42, squash: 0.68, belly: 0.09, dip: 0.24, t: 0.07, mat: 'primary', panel: 0 });
      shell(b, 0.8 * w, 0.5, 0.36, -0.7, { arc: 62, turn: 60, squash: 0.74, belly: 0.03, dip: 0.3, t: 0.05, mat: 'white', panel: 0 });
      shell(b, 0.66 * w, 0.46, -0.1, -0.96, { arc: 40, turn: 26, squash: 0.8, dip: -0.2, t: 0.045, mat: 'secondary', panel: 0 });
      // Fins that leave the ribs and trail behind.
      if (p.sweep > 0.05) for (let i = 0; i < 3; i++) {
        const y = 0.42 - i * 0.34, l = p.sweep * (0.8 - i * 0.16);
        sweep(b, [[0.6 * w, y - 0.08, 0.34, 0.03, 0.05], [0.84 * w, y, 0.0, 0.05, 0.12], [0.86 * w, y + 0.1, -0.42, 0.045, 0.12], [0.8 * w, y + 0.26 * l, -0.5 - l * 0.6, 0.008, 0.02]], { mat: i % 2 ? 'secondary' : 'primary', seg: 6, steps: 4, up: [0, 1, 0] });
      }
      b.loft(soft, [[0.2, 0.4, 0.3, -0.06, 0.94], [0.6 * w, 0.44, 0.26, -0.06, 0.93], [0.98 * w, 0.34, 0.2, -0.04, 0.84]], { axis: 'x', mat: 'primary', crease: 60, panel: 0 });
      for (let i = 0; i < p.cables; i++) hose(b, [0.12 + i * 0.07, 1.12 - i * 0.03, 0.14 - i * 0.07], [0.34 * w + i * 0.1, 0.72, 0.42 - i * 0.05], [0.05, -0.04, 0.12], 0.026, i % 2 ? 'joint' : 'dark');
      // A red line on one side only.
      if (s === 'L') sweep(b, [[0.3, 0.92, 0.34, 0.015], [0.5 * w, 0.62, 0.62, 0.028], [0.52 * w, 0.2, 0.66, 0.02], [0.4 * w, -0.1, 0.62, 0.006]], { mat: 'hazard', seg: 5, steps: 4 });
      if (p.lit) for (let i = 0; i < 3; i++) strip(b, [0.05, 0.05], { at: [0.7 * w - i * 0.02, 0.5 - i * 0.12, 0.5 + i * 0.02], rot: [0, 44, 0] });
    });
    b.loft(soft, [[-0.2, 0.1, 0.08, 0, 0.58], [0.12, 0.3, 0.2, 0, 0.6], [0.5, 0.26, 0.2, 0, 0.56], [0.86, 0.12, 0.1, 0, 0.36]], { mat: 'frame', crease: 60, panel: 0 });
    spine(b, [[0, 0.94, -0.42, 0.075], [0, 0.3, -0.48, 0.085], [0, -0.5, -0.36, 0.075], [0, wy + 0.08, -0.32, 0.07]], 10, { mat: 'white', spike: 0 });
    fittings(b, w, wy, { family: 'strix', core: 'core.prism', coreAt: [0, 0.32, 0.7], back: 'pack.vane', guns: ['gun.hailer'] });
  },
});

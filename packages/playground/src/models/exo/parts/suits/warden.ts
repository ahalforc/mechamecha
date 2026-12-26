import { definePart, range, strip, toggle } from '#engine';
import { fittings, lame, undersuit } from '../_armour.ts';
import { shell } from '../_shapes.ts';

export const wardenSuit = definePart({
  id: 'suit.warden', kind: 'suit', name: 'WARDEN', blurb: 'Black steel, folded over itself nine times and hemmed in gold. It was built to stand in a gate and not move.',
  tags: ['warden'],
  stats: { mass: 13, armor: 48, mobility: 2 },
  params: {
    chest: range('Chest width', 0.85, 1.3, 1.12), waist: range('Waist length', 0.8, 1.3, 1),
    folds: range('Folds', 2, 5, 4, 1), collar: range('Collar', 0, 1.8, 1), runes: toggle('Lit seams', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.42 - 0.88 * p.waist, n = p.folds;
    undersuit(b, w, wy, { ribs: 3 });
    b.group({ scale: [w, 1, 1] }, () => {
      lame(b, 0.58, 0.96, 1.02, 0.3, { arc: 180, turn: 180, squash: 0.68, belly: 0.06, t: 0.08, mat: 'primary' });
      lame(b, 0.92, 0.7, 0.32, -0.4, { arc: 180, turn: 180, squash: 0.68, t: 0.08, mat: 'secondary' });
      // Each fold of the breast comes to a point lower than the one above it.
      for (let i = 0; i < n; i++) {
        const t = i / n, y = 0.98 - t * 1.2, r = 0.56 + Math.sin(Math.min(1, t * 1.6 + 0.25) * Math.PI * 0.5) * 0.4 - Math.max(0, t - 0.55) * 0.3;
        lame(b, r - 0.05, r + 0.03, y, y - 1.2 / n - 0.06, { arc: 158 - i * 4, squash: 0.74, dip: 0.16, belly: 0.03, t: 0.07, mat: i % 2 ? 'secondary' : 'primary', rim: 0.055 });
      }
      lame(b, 0.72, 0.6, -0.2, -0.56, { arc: 160, squash: 0.78, dip: 0.18, t: 0.06, mat: 'primary' });
    });
    for (let i = 0; i < 3; i++) shell(b, 0.53 - i * 0.02, 0.55 - i * 0.01, wy + 0.7 - i * 0.24, wy + 0.42 - i * 0.24, { arc: 360, squash: 0.76, t: 0.05, mat: i % 2 ? 'gold' : 'secondary', panel: 0 });
    if (p.collar > 0.05) {
      const c = p.collar;
      // Stands up around the jaw, highest behind the ears.
      shell(b, 0.62, 0.5, 1.06 + 0.34 * c, 0.86, { arc: 236, turn: 180, squash: 0.86, peak: -0.18 * c, t: 0.07, mat: 'primary', panel: 0 });
      shell(b, 0.635, 0.62, 1.1 + 0.34 * c, 1.02 + 0.34 * c, { arc: 236, turn: 180, squash: 0.86, peak: -0.18 * c, t: 0.09, mat: 'gold', panel: 0 });
    }
    b.mirror(() => {
      b.prism([[0.24, 0.92], [0.36, 1.1], [0.98 * w, 0.98], [1.02 * w, 0.8]], 0.66, { at: [0, 0, -0.04], mat: 'primary', bevel: 0.06, panel: 0 });
      // Clasps that a cape would hang from.
      b.cyl(0.15, 0.1, { axis: 'z', at: [0.6 * w, 0.84, 0.42], rot: [-34, 14, 0], mat: 'gold', seg: 12, bevel: 0.03, panel: 0 });
      b.sphere(0.07, { at: [0.6 * w, 0.88, 0.48], mat: p.runes ? 'glow' : 'tertiary', seg: 8, rows: 5, panel: 0 });
      if (p.runes) { strip(b, [0.36, 0.028], { at: [0.36 * w, 0.3, 0.74], rot: [0, 26, 24] }); strip(b, [0.24, 0.028], { at: [0.34 * w, 0.02, 0.76], rot: [0, 24, 24] }); }
    });
    fittings(b, w, wy, { family: 'warden', core: 'core.ember', coreAt: [0, 0.26, 0.78], back: 'cape.regal', guns: [null, 'gun.needle'], spread: 1.18 });
  },
});

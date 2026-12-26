import { definePart, hose, range, squircle, toggle } from '#engine';
import { fittings, undersuit } from '../_armour.ts';
import { shell, spine, sweep } from '../_shapes.ts';

export const moroiSuit = definePart({
  id: 'suit.moroi', kind: 'suit', name: 'MOROI', blurb: 'Ribs worn on the outside. The leather in between was never on any animal.',
  tags: ['moroi'],
  stats: { mass: 7, armor: 26, mobility: 20 },
  params: {
    chest: range('Chest width', 0.8, 1.2, 0.98), waist: range('Waist length', 0.8, 1.4, 1.08),
    ribs: range('Ribs', 3, 8, 6, 1), hook: range('Rib reach', 0.5, 1.4, 1), spine: toggle('Bare spine', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.42 - 0.88 * p.waist, n = p.ribs;
    undersuit(b, w, wy, { ribs: 5, rib: 'frame' });
    b.mirror(() => {
      // Ribs sweep from the spine around the side and hook down over the belly, longest in the middle.
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n - 1), y = 0.5 - t * 1.05, r = (0.86 - Math.max(0, t - 0.2) * 0.42) * w, k = p.hook * (0.75 + 0.4 * Math.sin(t * Math.PI));
        sweep(b, [[0.12, y + 0.2, -0.46, 0.05, 0.07], [r * 0.86, y + 0.14, -0.3, 0.07, 0.11], [r, y, 0.12, 0.06, 0.12], [r * (1 - 0.42 * k), y - 0.12, 0.52, 0.05, 0.1], [r * (1 - 0.74 * k), y - 0.3, 0.6 - t * 0.14, 0.01, 0.02]], { mat: i % 2 ? 'secondary' : 'primary', seg: 8, steps: 4, up: [0, 1, 0] });
      }
      // Two smooth plates over the breast, and a yoke above.
      shell(b, 0.42, 0.84 * w, 1.0, 0.56, { arc: 74, turn: 40, squash: 0.68, belly: 0.06, dip: 0.1, t: 0.07, mat: 'primary', panel: 0 });
      shell(b, 0.8 * w, 0.82 * w, 0.62, 0.24, { arc: 56, turn: 36, squash: 0.72, belly: 0.05, dip: 0.2, t: 0.07, mat: 'secondary', panel: 0 });
      b.prism([[0.2, 0.92], [0.34, 1.1], [0.94 * w, 0.94], [0.98 * w, 0.8]], 0.5, { at: [0, 0, -0.06], mat: 'primary', bevel: 0.08, panel: 0 });
      for (let k = 0; k < 3; k++) hose(b, [0.16 + k * 0.09, 1.1 - k * 0.03, 0.12 - k * 0.1], [0.42 * w + k * 0.12, 0.84, 0.3 - k * 0.12], [0.05, -0.03, 0.08], 0.03, k % 2 ? 'joint' : 'dark');
      shell(b, 0.8 * w, 0.62 * w, 0.84, 0.2, { arc: 70, turn: 142, squash: 0.62, dip: 0.2, t: 0.07, mat: 'primary', panel: 0 });
    });
    // Sternum the ribs grow from.
    b.loft(squircle(2, 10), [[-0.34, 0.06, 0.06, 0, 0.6], [0.0, 0.22, 0.16, 0, 0.62], [0.34, 0.3, 0.2, 0, 0.58], [0.74, 0.2, 0.14, 0, 0.44]], { mat: 'steel', crease: 50, panel: 0 });
    if (p.spine) spine(b, [[0, 0.92, -0.46, 0.08], [0, 0.3, -0.52, 0.09], [0, -0.4, -0.42, 0.085], [0, wy + 0.1, -0.34, 0.075]], 9, { mat: 'steel', spike: 0.14 });
    fittings(b, w, wy, { family: 'moroi', core: 'core.heart', coreAt: [0, 0.3, 0.68], back: 'cape.wolf', guns: ['gun.votive'] });
  },
});

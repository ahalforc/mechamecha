import { definePart, range, strip, toggle } from '#engine';
import { fittings, lame, undersuit } from '../_armour.ts';
import { rope, shell, sweep } from '../_shapes.ts';

export const archonSuit = definePart({
  id: 'suit.archon', kind: 'suit', name: 'ARCHON', blurb: 'Pearl and gold leaf, cut close. It hums one note, and people argue about which.',
  tags: ['archon'],
  stats: { mass: 7, armor: 28, mobility: 18, sensors: 6 },
  params: {
    chest: range('Chest width', 0.8, 1.2, 0.98), waist: range('Waist length', 0.8, 1.4, 1.06),
    filigree: range('Filigree', 0, 4, 3, 1), collar: range('Collar', 0, 1.6, 0.9), cords: toggle('Cords', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.42 - 0.88 * p.waist;
    undersuit(b, w, wy, { ribs: 4, rib: 'gold' });
    b.group({ scale: [w, 1, 1] }, () => {
      lame(b, 0.54, 0.9, 1.0, 0.3, { arc: 170, turn: 180, squash: 0.64, belly: 0.05, dip: 0.12, t: 0.07, mat: 'primary' });
      lame(b, 0.84, 0.62, 0.3, -0.44, { arc: 164, turn: 180, squash: 0.66, dip: 0.2, t: 0.06, mat: 'white' });
    });
    b.mirror(() => {
      b.group({ scale: [w, 1, 1] }, () => {
        lame(b, 0.44, 0.88, 1.0, 0.44, { arc: 78, turn: 40, squash: 0.7, belly: 0.08, t: 0.07, mat: 'primary' });
        lame(b, 0.9, 0.78, 0.44, 0.0, { arc: 82, turn: 42, squash: 0.72, belly: 0.05, dip: 0.12, t: 0.07, mat: 'white' });
        lame(b, 0.76, 0.54, -0.04, -0.52, { arc: 70, turn: 40, squash: 0.78, dip: -0.18, t: 0.06, mat: 'primary' });
      });
      // Vines of gold that climb from the waist to the collarbone.
      for (let i = 0; i < p.filigree; i++) {
        const x = 0.16 + i * 0.16, z = 0.7 - i * i * 0.045;
        sweep(b, [[x * 0.6, -0.42 + i * 0.12, 0.56, 0.015], [x + 0.12, -0.02 + i * 0.05, z, 0.03], [x - 0.02, 0.34, z + 0.05, 0.03], [x + 0.14, 0.62, z - 0.08, 0.026], [x + 0.02, 0.8, z - 0.14, 0.008]], { mat: 'gold', seg: 5, steps: 4 });
      }
      b.prism([[0.2, 0.92], [0.34, 1.08], [0.92 * w, 0.95], [0.96 * w, 0.82]], 0.5, { at: [0, 0, -0.05], mat: 'white', bevel: 0.07, panel: 0 });
      b.sphere(0.08, { at: [0.52 * w, 0.88, 0.36], mat: 'glow', seg: 8, rows: 5, panel: 0 });
      b.torus(0.1, 0.025, { axis: 'z', at: [0.52 * w, 0.88, 0.38], rot: [-30, 0, 0], mat: 'gold', seg: 14, tube: 4, panel: 0 });
      if (p.cords) rope(b, [[0.52 * w, 0.84, 0.44], [0.42 * w, 0.5, 0.8], [0.72 * w, 0.24, 0.66], [0.94 * w, 0.4, 0.2]], 0.035, { mat: 'gold' });
      strip(b, [0.028, 0.4], { at: [0.2, -0.86, 0.36], rot: [-6, 14, 0] });
    });
    if (p.collar > 0.05) {
      lame(b, 0.6, 0.44, 1.02 + 0.3 * p.collar, 0.88, { arc: 210, turn: 180, squash: 0.84, peak: 0.16 * p.collar, t: 0.05, mat: 'white' });
      shell(b, 0.61, 0.59, 1.05 + 0.3 * p.collar, 0.99 + 0.3 * p.collar, { arc: 210, turn: 180, squash: 0.84, peak: 0.16 * p.collar, t: 0.07, mat: 'gold', panel: 0 });
    }
    fittings(b, w, wy, { family: 'archon', core: 'core.reliquary', coreAt: [0, 0.22, 0.72], back: 'pack.spine', guns: [null, 'gun.choir'], spread: 1.05 });
  },
});

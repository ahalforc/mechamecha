import { bolts, definePart, range, strip, toggle, vent } from '#engine';
import { fittings, lame, undersuit } from '../_armour.ts';
import { shell } from '../_shapes.ts';

export const templarSuit = definePart({
  id: 'suit.templar', kind: 'suit', name: 'TEMPLAR', blurb: 'A globe of plate with a person somewhere in the middle. Slow to put on. Not slow once it is on.',
  tags: ['templar'],
  stats: { mass: 12, armor: 44, mobility: 6 },
  params: {
    chest: range('Chest width', 0.85, 1.25, 1.08), waist: range('Waist length', 0.8, 1.3, 1),
    globe: range('Breastplate', 0.8, 1.3, 1), collar: range('Gorget', 0, 1.6, 1), rivets: toggle('Rivets', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.42 - 0.88 * p.waist, g = p.globe;
    undersuit(b, w, wy, { ribs: 3 });
    b.group({ scale: [w, 1, g] }, () => {
      // Backplate, then the globe in front with a ridge down the middle.
      lame(b, 0.6, 0.94, 1.0, 0.4, { arc: 176, turn: 180, squash: 0.66, belly: 0.06, t: 0.08, mat: 'secondary' });
      lame(b, 0.93, 0.74, 0.42, -0.34, { arc: 176, turn: 180, squash: 0.68, t: 0.08, mat: 'primary' });
      lame(b, 0.52, 0.95, 1.0, 0.46, { arc: 150, squash: 0.7, belly: 0.1, t: 0.08, mat: 'primary', edge: 'steel' });
      lame(b, 0.98, 0.9, 0.48, -0.16, { arc: 164, squash: 0.74, belly: 0.05, dip: 0.12, t: 0.08, mat: 'primary' });
      lame(b, 0.86, 0.66, -0.14, -0.5, { arc: 160, squash: 0.76, dip: 0.12, t: 0.07, mat: 'secondary' });
    });
    b.prism([[0.42 * g, 0.92], [0.76 * g, 0.46], [0.83 * g, 0.1], [0.78 * g, -0.24], [0.66 * g, -0.24], [0.66 * g, 0.4], [0.36 * g, 0.86]], 0.1, { axis: 'x', mat: 'gold', bevel: 0.03, panel: 0 });
    // Faulds: hoops around the waist that slide over each other.
    for (let i = 0; i < 3; i++) shell(b, 0.52 - i * 0.012, 0.55, wy + 0.72 - i * 0.24, wy + 0.44 - i * 0.24, { arc: 360, squash: 0.76, t: 0.05, mat: i % 2 ? 'steel' : 'primary', panel: 0 });
    if (p.collar > 0.05) {
      lame(b, 0.42, 0.56, 1.02 + 0.22 * p.collar, 0.84, { arc: 300, turn: 180, squash: 0.92, t: 0.06, mat: 'primary', edge: 'gold' });
      shell(b, 0.4, 0.42, 1.02 + 0.24 * p.collar, 0.97 + 0.2 * p.collar, { arc: 300, turn: 180, squash: 0.92, t: 0.07, mat: 'gold', panel: 0 });
    }
    b.mirror(() => {
      // Straps over the shoulder, and a vent under each arm for the motors.
      b.prism([[0.24, 0.9], [0.36, 1.06], [0.98 * w, 0.96], [1.02 * w, 0.8]], 0.62, { at: [0, 0, -0.04], mat: 'secondary', bevel: 0.06, panel: 0 });
      b.box([0.17, 0.34, 0.06], { at: [0.62 * w, 0.82, 0.4 * g], rot: [-48, 12, 0], mat: 'tertiary', bevel: 0.02, panel: 0 });
      vent(b, [0.3, 0.34], { at: [0.92 * w, 0.02, 0], rot: [0, 90, 0], slats: 4, glow: 'glow' });
      vent(b, [0.34, 0.3], { at: [0.4 * w, 0.55, -0.68 * g], rot: [8, 180, 0], slats: 3, glow: 'heat' });
      strip(b, [0.3, 0.03], { at: [0.5 * w, 0.2, 0.69 * g], rot: [0, 34, 0] });
      if (p.rivets) b.group({ at: [0.56 * w, -0.02, 0.64 * g], rot: [0, 40, 0] }, () => bolts(b, [[-0.24, 0], [0, 0], [0.24, 0]], 0.035, { mat: 'gold' }));
    });
    fittings(b, w, wy, { family: 'templar', core: 'core.ember', coreAt: [0, 0.3, 0.83 * g], back: 'pack.spine', guns: ['gun.needle'], spread: 1.12 });
  },
});

import { definePart, range, strip, toggle } from '#engine';
import { fittings, lame, undersuit } from '../_armour.ts';
import { shell } from '../_shapes.ts';

export const gryphonSuit = definePart({
  id: 'suit.gryphon', kind: 'suit', name: 'GRYPHON', blurb: 'Marble laid over green enamel, buckled on with real belts. Somebody polished it before you were born.',
  tags: ['gryphon'],
  stats: { mass: 9, armor: 34, mobility: 14 },
  params: {
    chest: range('Chest width', 0.85, 1.25, 1.02), waist: range('Waist length', 0.8, 1.3, 1),
    feathers: range('Breast feathers', 0, 5, 4, 1), belts: toggle('Belts', true), seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.42 - 0.88 * p.waist;
    undersuit(b, w, wy, { ribs: 3 });
    b.group({ scale: [w, 1, 1] }, () => {
      lame(b, 0.56, 0.92, 1.0, 0.34, { arc: 176, turn: 180, squash: 0.66, belly: 0.05, t: 0.08, mat: 'white' });
      lame(b, 0.88, 0.66, 0.36, -0.42, { arc: 172, turn: 180, squash: 0.68, t: 0.07, mat: 'primary' });
      lame(b, 0.94, 0.8, 0.36, -0.26, { arc: 158, squash: 0.72, belly: 0.03, dip: 0.2, t: 0.07, mat: 'primary' });
    });
    b.mirror(() => {
      // Marble over the breast, cut like a pair of folded wings.
      b.group({ scale: [w, 1, 1] }, () => lame(b, 0.46, 0.96, 1.0, 0.36, { arc: 78, turn: 42, squash: 0.7, belly: 0.08, dip: -0.16, t: 0.09, mat: 'white', edge: 'gold' }));
      for (let i = 0; i < p.feathers; i++) {
        const t = i / 5;
        b.group({ at: [(0.18 + t * 0.7) * w, 0.36 - t * 0.02, 0.72 - t * t * 0.62], rot: [6, 14 + t * 62, 10 + t * 8] }, () => b.prism([[-0.1, 0.12], [0.1, 0.14], [0.12, -0.2], [0.02, -0.44 + t * 0.12], [-0.09, -0.2]], 0.07, { mat: i % 2 ? 'white' : 'steel', bevel: 0.025, panel: 0 }));
      }
      b.prism([[0.22, 0.9], [0.36, 1.08], [0.98 * w, 0.95], [1.0 * w, 0.8]], 0.58, { at: [0, 0, -0.04], mat: 'primary', bevel: 0.06, panel: 0 });
      if (p.seams) strip(b, [0.34, 0.026], { at: [0.4 * w, -0.06, 0.62], rot: [-4, 32, -30] });
    });
    // Beak over the core.
    b.prism([[0.5, 0.96], [0.76, 0.74], [0.9, 0.52], [0.8, 0.5], [0.58, 0.6], [0.44, 0.8]], 0.26, { axis: 'x', mat: 'gold', bevel: 0.05, panel: 0 });
    if (p.belts) {
      // One across the chest and two around the waist, each with a buckle.
      shell(b, 0.98 * w, 0.98 * w, 0.08, -0.06, { arc: 340, squash: 0.72, t: 0.05, rot: [0, 0, 32], at: [0, 0.18, 0.02], mat: 'tertiary', panel: 0 });
      for (let i = 0; i < 2; i++) {
        shell(b, 0.5 + i * 0.03, 0.52 + i * 0.03, wy + 0.5 - i * 0.24, wy + 0.36 - i * 0.24, { arc: 360, squash: 0.78, t: 0.05, rot: [0, 0, i ? -7 : 6], mat: 'tertiary', panel: 0 });
        b.box([0.2, 0.2, 0.06], { at: [i ? -0.1 : 0.08, wy + 0.43 - i * 0.24, 0.42], mat: 'gold', bevel: 0.03, panel: 0 });
        b.box([0.1, 0.1, 0.08], { at: [i ? -0.1 : 0.08, wy + 0.43 - i * 0.24, 0.42], mat: 'dark', bevel: 0.01, panel: 0 });
      }
    }
    lame(b, 0.44, 0.58, 1.18, 0.88, { arc: 280, turn: 180, squash: 0.9, t: 0.06, mat: 'primary', edge: 'gold' });
    fittings(b, w, wy, { family: 'gryphon', core: 'core.ember', coreAt: [0, 0.26, 0.76], back: 'pack.spine', guns: ['gun.arbalest'], spread: 1.08 });
  },
});

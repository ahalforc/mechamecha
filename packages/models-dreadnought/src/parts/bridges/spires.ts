import { definePart, range, toggle } from '#engine';
import { lancet, rose, spire } from '../hulls/_kit.ts';

export const spires = definePart({
  id: 'bridge.spires',
  kind: 'bridge',
  name: 'CANTORUM',
  blurb: 'The captain gives orders from behind a rose window. The organ relays them.',
  tags: ['cathedral'],
  stats: { mass: 34, sensors: 40, crew: 320, armor: 12 },
  params: { height: range('Main spire', 2, 8, 4.4), cluster: range('Lesser spires', 0, 8, 6), base: range('Tower height', 0.6, 3, 1.4), width: range('Width', 0.7, 1.5, 1), halo: toggle('Gilded halo', true) },
  build(b, p) {
    const w = p.width, h = p.base;
    b.box([2.0 * w, 0.24, 2.0 * w], { at: [0, 0.08, 0], mat: 'white', bevel: 0.05, panel: 0 });
    b.box([1.6 * w, h, 1.6 * w], { at: [0, 0.18 + h / 2, 0], mat: 'tertiary', bevel: 0.05, taper: [0.94, 0.94], panel: 1.2 });
    b.box([1.72 * w, 0.1, 1.72 * w], { at: [0, 0.2 + h, 0], mat: 'white', bevel: 0, panel: 0 });
    // Gable on each face, the bow one filled with the great rose.
    b.radial(4, (i) => {
      const z = 0.8 * w;
      b.prism([[-0.72 * w, 0], [0.72 * w, 0], [0, 0.95 * w]], 0.2, { at: [0, 0.2 + h, z - 0.12], mat: 'tertiary', bevel: 0.02, panel: 0 });
      if (i === 0) { rose(b, Math.min(0.56 * w, h * 0.48), { at: [0, 0.22 + h * 0.56, z] }); b.flare({ at: [0, 0.22 + h * 0.56, z + 0.3], r: 0.5, color: 'light' }); }
      else b.row(2, [0.56 * w, 0, 0], () => lancet(b, 0.34 * w, h * 0.72, { at: [0, 0.26, z - 0.01], glass: i % 2 ? 'light' : 'glow', bars: 2 }));
      b.cyl(0.05, 0.26, { r2: 0.005, at: [0, 0.2 + h + 0.95 * w + 0.08, z - 0.12], seg: 4, mat: 'gold', panel: 0 });
    });
    b.cyl(0.55 * w, 0.8, { at: [0, 0.5 + h, 0], seg: 8, mat: 'tertiary', panel: 0 });
    spire(b, 0.5 * w, p.height, { at: [0, 0.6 + h, 0], shaft: 0.26, mat: 'tertiary' });
    b.radial(p.cluster, (i) => {
      const y = 0.2 + h * (i % 2 ? 0.4 : 0.75);
      // Corbel: every lesser spire stands on a bracket that grows out of the tower.
      b.cyl(0.05 * w, 0.32 * w, { r2: 0.22 * w, at: [0, y - 0.12 * w, 1.04 * w], seg: 8, mat: 'white', panel: 0 });
      b.box([0.2 * w, 0.14 * w, 0.5 * w], { at: [0, y - 0.06 * w, 0.86 * w], mat: 'white', bevel: 0.02, panel: 0 });
      spire(b, 0.17 * w, p.height * (i % 2 ? 0.42 : 0.56), { at: [0, y, 1.06 * w], shaft: 0.42, light: false, mat: 'tertiary' });
    }, { start: 45 });
    if (p.halo) b.joint('halo', { at: [0, 0.6 + h + p.height * 0.62, 0], axis: 'y', spin: 9, hidden: true }, () => {
      b.torus(0.78 * w, 0.03, { seg: 28, tube: 4, mat: 'gold', panel: 0 });
      b.radial(12, () => b.box([0.03, 0.03, 0.2], { at: [0, 0, 0.86 * w], mat: 'gold', bevel: 0, panel: 0 }));
    });
    b.flare({ at: [0, 0.6 + h + p.height * 1.08, 0], r: 0.5, color: 'light', blink: 0.25 });
  },
});

import { definePart, range, toggle } from '#engine';
import { drum, gun, ring, sight } from './_mount.ts';

export const pompom = definePart({
  id: 'flak.pompom',
  kind: 'flak',
  name: 'CHICAGO QUAD',
  blurb: 'Four barrels, one shield, one very loud gunner.',
  tags: ['naval', 'cathedral'],
  stats: { mass: 3, firepower: 8, defense: 11, crew: 6 },
  params: { length: range('Barrel length', 0.4, 1.6, 0.9), splay: range('Spacing', 0.7, 1.5, 1), shield: toggle('Splinter shield', true) },
  build(b, p) {
    const L = p.length, x = 0.12 * p.splay;
    ring(b, 0.3);
    b.joint('traverse', { axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Traverse' }, () => {
      b.cyl(0.27, 0.07, { at: [0, 0.13, 0], mat: 'joint', seg: 12, panel: 0 });
      // Trunnion cheeks and the crew's splinter wall behind them.
      b.torus(0.29, 0, { at: [0, 0.21, 0], seg: 16, arc: 180, start: 180, band: [0.03, 0.14], mat: 'secondary', panel: 0 });
      b.mirror(() => {
        b.prism([[-0.16, 0.14], [0.14, 0.14], [0.08, 0.44], [-0.06, 0.44]], 0.05, { axis: 'x', at: [x + 0.12, 0, 0.02], mat: 'frame', bevel: 0.01, panel: 0 });
        if (!p.shield) return;
        // Armoured glass gunner's shield: tall cheeks swept back, a sill between the barrels.
        b.prism([[0.0, 0.0], [0.24, 0.0], [0.3, 0.14], [0.24, 0.42], [0.08, 0.5], [0.0, 0.42]], 0.035, { at: [x + 0.09, 0.14, 0.2], rot: [-14, 24, 0], mat: 'primary', bias: 0.5, bevel: 0.012, panel: 0 });
        b.box([0.1, 0.045, 0.02], { at: [x + 0.22, 0.48, 0.09], rot: [-14, 24, 0], mat: 'light', bevel: 0, panel: 0 });
      });
      b.joint('elevation', { at: [0, 0.37, 0.04], axis: 'x', min: -85, max: 5, rest: -18, deploy: -34, aim: 'pitch', label: 'Elevation' }, () => {
        b.box([x * 2 + 0.13, 0.22, 0.28], { at: [0, 0, 0], mat: 'joint', bevel: 0.02, panel: 0 });
        b.box([x * 2 + 0.17, 0.05, 0.1], { at: [0, 0.1, -0.06], mat: 'hazard', bevel: 0, panel: 0 });
        sight(b, [0, 0.12, 0.08], 0.055);
        b.mirror((s) => {
          drum(b, 0.12, 0.08, [x, 0.17, -0.12]);
          for (const y of [-0.06, 0.06]) {
            b.joint(`recoil${s}${y > 0 ? 'T' : 'B'}`, { at: [x, y, 0.1], slide: 'z', min: -0.2, max: 0, recoil: y > 0 ? -0.1 : -0.06, hidden: true }, () => {
              gun(b, 0.026, L, { seg: 5, fins: 2, slots: false });
              b.muzzle({ at: [0, 0, L + 0.03], shot: 'shell', rate: 4, delay: (y > 0 ? 0 : 0.12) + (s === 'L' ? 0 : 0.06), size: 0.32, color: 'heat' });
            });
          }
        });
      });
    });
  },
});

import { definePart, range, type V2 } from '#engine';
import { drum, gun, ring, sight } from './_mount.ts';

/** Half of the gun shield seen from the front, with a slot for the barrel along its inner edge. */
const CHEEK: V2[] = [[0.115, 0.1], [0.3, 0.1], [0.34, 0.2], [0.29, 0.42], [0.17, 0.5], [0.115, 0.46]];

export const twin = definePart({
  id: 'flak.twin',
  kind: 'flak',
  name: 'TWIN AUTOCANNON',
  blurb: 'Point-defence cupola. Cheap, small, everywhere.',
  tags: ['leviathan', 'naval'],
  stats: { mass: 2, firepower: 5, defense: 8 },
  params: { length: range('Barrel length', 0.3, 1.4, 0.7), shield: range('Shield height', 0.7, 1.3, 1, 0.05) },
  build(b, p) {
    const L = p.length + 0.06;
    ring(b);
    b.joint('traverse', { axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Traverse' }, () => {
      b.cyl(0.25, 0.06, { at: [0, 0.12, 0], seg: 12, mat: 'joint', panel: 0 });
      // Open tub: splinter wall round the back, ready shells inside it.
      b.torus(0.265, 0, { at: [0, 0.2, 0], seg: 12, arc: 220, start: 160, band: [0.03, 0.17], mat: 'primary', panel: 0 });
      b.torus(0.268, 0, { at: [0, 0.285, 0], seg: 12, arc: 220, start: 160, band: [0.05, 0.025], mat: 'steel', panel: 0 });
      b.row(4, [0.075, 0, 0], () => b.cyl(0.024, 0.13, { r2: 0.008, at: [0, 0.2, -0.2], seg: 4, mat: 'gold', panel: 0 }));
      // Raked shield in two cheeks, folded back at the edges.
      b.mirror(() => {
        b.prism(CHEEK, 0.035, { at: [0, 0.02, 0.2], rot: [-16, 14, 0], scale: [1, p.shield, 1], mat: 'primary', bias: 0.5, bevel: 0.012, panel: 0 });
        b.box([0.07, 0.03, 0.02], { at: [0.215, 0.06 + 0.33 * p.shield, 0.095], rot: [-16, 14, 0], mat: 'light', bevel: 0, panel: 0 });
        b.box([0.05, 0.2, 0.16], { at: [0.115, 0.22, 0.02], mat: 'frame', bevel: 0, panel: 0 });
      });
      b.joint('elevation', { at: [0, 0.29, 0.03], axis: 'x', min: -80, max: 5, rest: -14, deploy: -26, aim: 'pitch', label: 'Elevation' }, () => {
        b.box([0.19, 0.13, 0.26], { at: [0, 0, 0], mat: 'joint', bevel: 0.02, panel: 0 });
        b.box([0.13, 0.05, 0.16], { at: [0, 0.08, -0.03], mat: 'hazard', bevel: 0, panel: 0 });
        sight(b, [0, 0.1, 0.05]);
        b.mirror((s) => {
          drum(b, 0.085, 0.07, [0.15, 0.04, -0.06]);
          b.joint(`recoil${s}`, { at: [0.068, 0, 0.1], slide: 'z', min: -0.12, max: 0, recoil: -0.07, hidden: true }, () => {
            gun(b, 0.026, L);
            b.muzzle({ at: [0, 0, L + 0.03], shot: 'shell', rate: 7, delay: s === 'L' ? 0 : 0.07, size: 0.4, color: 'light' });
          });
        });
      });
    });
  },
});

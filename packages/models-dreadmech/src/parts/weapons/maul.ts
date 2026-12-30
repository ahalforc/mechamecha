import { PROFILE, bolts, choice, definePart, nozzle, range, toggle } from '#engine';
import { haft, ladder, slab, slash } from '../_shapes.ts';

export const maul = definePart({
  id: 'weapon.maul',
  kind: 'weapon',
  name: 'GROUNDBREAKER',
  blurb: 'A building site hammer for sites that still have a building on them.',
  tags: ['titan', 'citadel', 'blunt'],
  stats: { mass: 24, firepower: 74, mobility: -5 },
  params: { length: range('Haft', 3.4, 5.6, 4.4), head: range('Head', 0.75, 1.4, 1), face: choice('Face', ['flat', 'spiked'], 'flat'), rocket: toggle('Rocket', true), marks: toggle('Hazard marks', true) },
  build(b, p) {
    const L = p.length, k = p.head, tip = L - 0.2;
    haft(b, -1.3, L, 0.12, { mat: 'steel', band: 'joint' });
    b.cyl(0.2, 0.3, { axis: 'z', at: [0, 0, -1.34], mat: 'secondary', seg: 10, bevel: 0.05, panel: 0 });
    b.group({ at: [0, 0, tip], scale: k }, () => {
      b.box([0.72, 0.9, 0.86], { mat: 'frame', bevel: 0.08 });
      // Striking face below, counterweight above.
      b.loft(PROFILE.plate, [[-1.42, 1.0, 1.08], [-1.3, 1.2, 1.3], [-0.7, 1.16, 1.24], [-0.4, 0.86, 0.94]], { mat: 'primary' });
      b.box([1.06, 0.14, 1.14], { at: [0, -1.44, 0], mat: 'steel', bevel: 0.05 });
      if (p.face === 'spiked') for (const x of [-0.3, 0.3]) for (const z of [-0.32, 0.32]) b.cyl(0.18, 0.34, { r2: 0.02, at: [x, -1.64, z], rot: [180, 0, 0], mat: 'steel', seg: 6, panel: 0 });
      slab(b, [0.94, 0.7, 1.0], { at: [0, 0.74, 0], mat: 'secondary', cut: 0.14 });
      b.mirror(() => { bolts(b, [[-0.36, -0.86], [0.36, -0.86], [-0.36, -1.14], [0.36, -1.14]], 0.05, { at: [0.6, 0, 0], rot: [0, 90, 0] }); if (p.marks) b.decal('stripes', [1.0, 0.18], { at: [0.605, -0.62, 0], rot: [0, 90, 0], mat: 'hazard' }); });
      ladder(b, 1.0, { at: [0, -1.0, -0.62], rot: [0, 180, 0] });
      if (p.rocket) nozzle(b, 0.36, 0.5, { at: [0, 1.06, 0], rot: [90, 0, 0], flame: 1.3 });
    });
    slash(b, L + 0.4 * k, 'maul');
  },
});

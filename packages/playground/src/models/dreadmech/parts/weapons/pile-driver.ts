import { bolts, definePart, piston, range, toggle, vent } from '#engine';
import { cradle, ladder, slab, slash } from '../_shapes.ts';

export const pileDriver = definePart({
  id: 'weapon.pile-driver',
  kind: 'weapon',
  name: 'BEDROCK',
  blurb: 'Drives a steel pile forty metres into the ground. It does not have to be ground.',
  tags: ['titan', 'citadel', 'blunt'],
  stats: { mass: 26, firepower: 78, mobility: -6 },
  params: { length: range('Pile', 1.6, 3.4, 2.4), bore: range('Bore', 0.8, 1.4, 1), marks: toggle('Hazard marks', true) },
  build(b, p) {
    const r = 0.24 * p.bore, z = 1.3;
    cradle(b, 0.56);
    b.group({ at: [0, -0.92 * (0.6 + 0.4 * p.bore), 0] }, () => {
      slab(b, [0.96 * p.bore, 0.9 * p.bore, 2.5], { at: [0, 0, 0.1], mat: 'primary', cut: 0.16, top: 0.8, low: 0.8 });
      b.box([1.06 * p.bore, 0.5 * p.bore, 0.7], { at: [0, 0, -0.5], mat: 'secondary', bevel: 0.08 });
      b.pipe(r * 1.8, r * 1.1, 0.5, { axis: 'z', at: [0, 0, z + 0.1], mat: 'joint', seg: 14, panel: 0 });
      b.mirror(() => {
        piston(b, [0.56 * p.bore, 0, -0.9], [0.5 * p.bore, 0, z + 0.2], 0.1);
        vent(b, [0.7, 0.3], { at: [0.485 * p.bore, 0.14, 0.6], rot: [0, 90, 0], slats: 4, glow: 'heat' });
        bolts(b, [[0.2, 0.14], [0.8, 0.14], [0.2, -0.14], [0.8, -0.14]], 0.05, { at: [0.535 * p.bore, 0, 0], rot: [0, 90, 0] });
        if (p.marks) b.decal('stripes', [0.9, 0.18], { at: [0.485 * p.bore, -0.2, 0.62], rot: [0, 90, 0], mat: 'hazard' });
      });
      ladder(b, 0.8, { at: [0, -0.4, -1.16], rot: [0, 180, 0] });
      b.joint('pile', { slide: 'z', min: -1.2, max: 1.4, rest: 0, recoil: 1.1, hidden: true }, () => {
        b.cyl(r, p.length, { axis: 'z', at: [0, 0, z + p.length / 2], mat: 'steel', seg: 12, panel: 0 });
        b.row(3, [0, 0, p.length * 0.24], () => b.cyl(r * 1.14, 0.08, { axis: 'z', at: [0, 0, z + p.length * 0.46], mat: 'joint', seg: 12, panel: 0 }));
        b.cyl(r * 1.06, 0.7, { r2: 0.03, axis: 'z', at: [0, 0, z + p.length + 0.34], mat: 'white', seg: 8, panel: 0 });
      });
    });
    slash(b, z + p.length + 0.7, 'ram');
  },
});

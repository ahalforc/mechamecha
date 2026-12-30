import { bolts, definePart, range, toggle, vent } from '#engine';
import { gun } from '../_rig.ts';
import { cradle, ladder, ports, slab } from '../_shapes.ts';

export const howitzer = definePart({
  id: 'weapon.howitzer',
  kind: 'weapon',
  name: 'DOORSTEP',
  blurb: 'Sixteen inches across. The shell is loaded by a crane that rides along.',
  tags: ['bulwark', 'citadel', 'gun'],
  stats: { mass: 24, firepower: 72, mobility: -5 },
  params: { length: range('Barrel length', 1.8, 4, 2.8), bore: range('Bore', 0.75, 1.4, 1), stock: toggle('Magazine', true), crane: toggle('Shell crane', true) },
  build(b, p) {
    const r = 0.26 * p.bore, y = -1.0;
    cradle(b, 0.56);
    slab(b, [0.86, 0.9, 1.9], { at: [0, y, 0.1], mat: 'primary', cut: 0.14 });
    slab(b, [0.96, 0.44, 0.9], { at: [0, y + 0.1, -0.3], mat: 'secondary', cut: 0.1 });
    gun(b, 'recoil', [0, y, 0.8], r, p.length, { shot: 'shell', rate: 0.4, size: 4.2, kick: 0.9 });
    b.mirror(() => { vent(b, [0.5, 0.3], { at: [0.44, y, 0.66], rot: [0, 90, 0], slats: 4 }); bolts(b, [[0.7, -0.1], [-0.1, -0.1], [0.7, 0.3], [-0.1, 0.3]], 0.045, { at: [0.485, y, 0], rot: [0, 90, 0] }); ports(b, 0.4, 4, { at: [0.485, y + 0.12, -0.3], rot: [0, 90, 0] }); });
    if (p.stock) { b.cyl(0.42, 0.7, { axis: 'x', at: [0, y - 0.3, -0.5], mat: 'secondary', seg: 16, bevel: 0.06 }); b.cyl(0.18, 0.8, { axis: 'x', at: [0, y - 0.3, -0.5], mat: 'gold', seg: 12, bevel: 0.03, panel: 0 }); }
    if (p.crane) { b.cyl(0.05, 0.5, { at: [0.3, y + 0.66, -0.6], mat: 'joint', seg: 6, panel: 0 }); b.box([0.06, 0.06, 0.7], { at: [0.3, y + 0.9, -0.4], mat: 'hazard', bevel: 0.01, panel: 0 }); b.tube([[0.3, y + 0.88, -0.1], [0.3, y + 0.6, -0.1]], 0.014, { mat: 'dark', smooth: false, panel: 0 }); }
    ladder(b, 0.7, { at: [0, y - 0.35, -0.86], rot: [0, 180, 0] });
  },
});

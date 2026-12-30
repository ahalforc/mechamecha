import { definePart, range, toggle } from '#engine';
import { gun } from '../_rig.ts';
import { ladder, ports, rail, slab } from '../_shapes.ts';

export const keepSkirt = definePart({
  id: 'skirt.keep', kind: 'skirt', name: 'CASEMATE', blurb: 'A gun, six gunners, and a stove. They say the view is good.',
  tags: ['citadel', 'gun'], stats: { mass: 11, armor: 14, firepower: 26 },
  params: { length: range('Barrel length', 0.8, 2, 1.3), turn: range('Turn', 0, 50, 18, 1), crew: toggle('Gangways', true) },
  build(b, p) {
    slab(b, [0.6, 0.9, 1.1], { at: [0.3, -0.36, 0], mat: 'primary', cut: 0.12 });
    b.box([0.72, 0.09, 1.2], { at: [0.3, 0.12, 0], mat: 'white', bevel: 0.02 });
    ports(b, 0.8, 6, { at: [0.605, -0.2, 0], rot: [0, 90, 0] });
    ladder(b, 0.7, { at: [0.3, -0.78, -0.56], rot: [0, 180, 0] });
    if (p.crew) rail(b, [[0.62, 0.17, -0.56], [0.62, 0.17, 0.56]], {});
    b.group({ at: [0.4, -0.44, 0.4], rot: [0, p.turn, 0] }, () => { b.sphere(0.24, { mat: 'joint', seg: 12, rows: 8, panel: 0 }); gun(b, 'recoil', [0, 0, 0.1], 0.1, p.length, { shot: 'shell', rate: 0.7, size: 2.2 }); });
  },
});

import { definePart, range, toggle } from '#engine';
import { ladder, ports, rail, slab } from '../_shapes.ts';

export const siloTurret = definePart({
  id: 'turret.silo',
  kind: 'turret',
  name: 'LAUNCH DECK',
  blurb: 'Vertical tubes under steel lids. Everything they send up comes down again somewhere else.',
  tags: ['paladin', 'citadel', 'gun'],
  stats: { mass: 16, firepower: 58, mobility: -3 },
  params: { cols: range('Columns', 2, 4, 2, 1), rows: range('Rows', 2, 5, 3, 1), tilt: range('Tilt', 0, 40, 12, 1), crew: toggle('Gangways', true) },
  build(b, p) {
    const c = p.cols, r = p.rows, s = 0.38, w = c * s + 0.16, d = r * s + 0.16;
    b.box([w + 0.1, 0.16, d + 0.1], { at: [0, 0.06, -0.1], mat: 'secondary', bevel: 0.04 });
    b.group({ at: [0, 0.1, -0.1], rot: [p.tilt, 0, 0] }, () => {
      slab(b, [w, 0.86, d], { at: [0, 0.4, 0], mat: 'primary', cut: 0.09, top: 0.96, low: 0.94 });
      ports(b, w * 0.7, 5, { at: [0, 0.5, d / 2 + 0.005] });
      for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) {
        const x = (i - (c - 1) / 2) * s, z = (j - (r - 1) / 2) * s;
        b.cyl(0.135, 0.06, { at: [x, 0.83, z], mat: 'dark', seg: 10, panel: 0 });
        b.cyl(0.1, 0.16, { r2: 0.02, at: [x, 0.84, z], mat: 'hazard', seg: 8, panel: 0 });
        b.joint(`lid${i}${j}`, { at: [x - 0.15, 0.85, z], axis: 'z', min: 0, max: 110, rest: 0, deploy: 100, hidden: true }, () => b.box([0.31, 0.045, 0.31], { at: [0.15, 0.015, 0], mat: (i + j) % 2 ? 'white' : 'secondary', bevel: 0.015, panel: 0 }));
        b.muzzle({ at: [x, 0.96, z], rot: [-90, 0, 0], shot: 'missile', rate: 0.4, delay: (i + j * c) * 0.14, size: 1.9, color: 'heat' });
      }
      if (p.crew) rail(b, [[-w / 2, 0.84, d / 2], [-w / 2, 0.84, -d / 2], [w / 2, 0.84, -d / 2], [w / 2, 0.84, d / 2]], { h: 0.12 });
      ladder(b, 0.8, { at: [w / 2, 0.02, 0], rot: [0, 90, 0] });
    });
  },
});

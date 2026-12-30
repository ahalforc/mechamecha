import { definePart, greeble, range, toggle } from '#engine';
import { ladder, ports, rail, slab } from '../_shapes.ts';

export const citadelShoulder = definePart({
  id: 'shoulder.citadel',
  kind: 'shoulder',
  name: 'GUN DECK',
  blurb: 'Room for a turret, its crew, and their bunks underneath.',
  tags: ['citadel'],
  stats: { mass: 14, armor: 28, mobility: -3 },
  params: { size: range('Size', 0.75, 1.3, 1), rows: range('Rows of plates', 2, 4, 3, 1), crew: toggle('Gangways', true) },
  build(b, p) {
    const n = p.rows;
    b.group({ scale: p.size }, () => {
      b.box([1.1, 0.9, 1.2], { at: [0.36, 0.1, 0], mat: 'frame', bevel: 0.08 });
      slab(b, [1.34, 0.36, 1.5], { at: [0.4, 0.58, 0], mat: 'primary', cut: 0.09, top: 0.92 });
      // Courses of plates on the outside, overlapping downward.
      for (let r = 0; r < n; r++) for (let i = 0; i < 3; i++) slab(b, [0.16, 0.9 / n + 0.06, 0.46], { at: [0.98 + (n - r) * 0.045, -0.4 + ((r + 0.5) * 0.9) / n, (i - 1) * 0.48], rot: [0, (1 - i) * 10, 8], mat: (r + i) % 3 ? 'primary' : 'white', cut: 0.04, bias: b.rand(-0.4, 0.4) });
      greeble(b, [0.8, 0.6], { at: [0.4, 0.1, 0.6], unit: 0.2, height: 0.1, lights: 0.2 });
      ports(b, 0.7, 6, { at: [0.4, 0.55, 0.755] });
      ladder(b, 0.9, { at: [0.4, -0.34, -0.61], rot: [0, 180, 0] });
      if (p.crew) rail(b, [[-0.14, 0.76, 0.66], [0.96, 0.76, 0.66], [0.96, 0.76, -0.66], [-0.14, 0.76, -0.66]], {});
      b.socket('gun', { at: [0.4, 0.76, 0], accepts: 'turret', label: 'Gun deck', room: [2.6, 4, 5] });
    });
  },
});

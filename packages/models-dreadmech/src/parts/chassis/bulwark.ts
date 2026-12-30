import { PROFILE, bolts, definePart, greeble, hatch, piston, range, toggle, vent } from '#engine';
import { ladder, line, ports, slab } from '../_shapes.ts';

export const bulwarkChassis = definePart({
  id: 'chassis.bulwark',
  kind: 'chassis',
  name: 'BULWARK',
  blurb: 'Flat plates and square corners. Nothing on it is there to be looked at.',
  tags: ['bulwark'],
  stats: { mass: 52, armor: 82, mobility: 2 },
  params: {
    chest: range('Hull width', 0.85, 1.25, 1),
    prow: range('Chest prow', 0.5, 1.6, 1),
    boxes: range('Collar boxes', 0.6, 1.5, 1),
    lines: toggle('Edge lines', true),
  },
  build(b, p) {
    const w = p.chest, f = p.prow, h = p.boxes;
    b.loft(PROFILE.block, [[-1.96, 0.9, 0.8], [-1.3, 1.0, 0.86], [-0.76, 1.3 * w, 1.1], [-0.3, 2.3 * w, 1.4], [0.6, 2.8 * w, 1.5], [0.92, 2.5 * w, 1.3]], { mat: 'frame' });
    // Waist: three shutters.
    for (let i = 0; i < 3; i++) slab(b, [0.94 + i * 0.14, 0.32, 0.9 + i * 0.1], { at: [0, -1.7 + i * 0.34, 0.06], mat: i === 1 ? 'secondary' : 'primary', cut: 0.07 });

    // The breastplate is folded once down the middle.
    b.mirror((s) => {
      b.prism([[0.02, -0.72], [0.62 * w, -0.52], [1.3 * w, 0.06], [1.36 * w, 0.68], [0.5 * w, 0.8], [0.02, 0.5]], 0.34, { at: [0, 0, 0.78 + 0.16 * f], rot: [4, 13 * f, 0], mat: 'primary', bevel: 0.07 });
      b.prism([[0.1, -0.3], [0.5 * w, -0.2], [0.94 * w, 0.18], [0.96 * w, 0.5], [0.46 * w, 0.58], [0.1, 0.34]], 0.1, { at: [0, 0, 0.97 + 0.16 * f], rot: [4, 13 * f, 0], mat: 'secondary', bevel: 0.03 });
      if (p.lines) b.group({ at: [0, 0, 0.94 + 0.16 * f], rot: [4, 13 * f, 0] }, () => { line(b, [0.08, -0.62], [0.6 * w, -0.45], 0.02); line(b, [0.6 * w, -0.45], [1.24 * w, 0.1], 0.02); line(b, [1.24 * w, 0.1], [1.28 * w, 0.62], 0.02); });
      hatch(b, [0.36, 0.26], { at: [0.7 * w, 0.24, 1.0 - 0.0 * f], rot: [4, 13 * f, 0], mat: 'secondary' });
      if (s === 'L') b.decal('number', [0.32, 0.32], { at: [0.32 * w, 0.14, 1.03 + 0.09 * f], rot: [4, 13 * f, 0], mat: 'white' });
      else b.decal('emblem', [0.32, 0.32], { at: [0.32 * w, 0.14, 1.03 + 0.09 * f], rot: [4, 13 * f, 0], mat: 'white' });
      // Collar boxes stand as high as the bridge.
      slab(b, [0.52, 0.62 * h, 1.2], { at: [0.88 * w, 0.92 + 0.28 * h, -0.04], mat: 'primary', cut: 0.09 });
      vent(b, [0.36, 0.34 * h], { at: [0.88 * w, 0.92 + 0.28 * h, 0.57], slats: 4 });
      if (p.lines) line(b, [0.66 * w, 0.93 + 0.6 * h], [1.1 * w, 0.93 + 0.6 * h], 0.52, { w: 0.05 });
      b.cyl(0.52, 0.46, { axis: 'x', at: [1.52 * w, 0.52, 0], mat: 'joint', seg: 18, bevel: 0.06, panel: 0 });
      b.box([0.5, 0.74, 0.9], { at: [1.42 * w, 0.5, 0], mat: 'secondary', bevel: 0.08 });
      piston(b, [0.4, -1.76, -0.28], [0.8 * w, -0.4, -0.36], 0.09);
      piston(b, [0.46, -1.76, 0.3], [0.86 * w, -0.46, 0.46], 0.08);
      bolts(b, [[-0.16, 0], [0.16, 0]], 0.03, { at: [1.42 * w, 0.76, 0.46] });
      ladder(b, 1.3, { at: [0.3, -0.5, -0.74], rot: [0, 180, 0] });
      ports(b, 0.4, 4, { at: [0.98 * w, -0.5, 0.74], rot: [0, 24, 38] });
    });
    greeble(b, [1.9 * w, 0.9], { at: [0, 0.2, -0.72], rot: [0, 180, 0], unit: 0.22, height: 0.14, lights: 0.1 });
    b.box([1.24 * w, 0.14, 1.1], { at: [0, 0.93, 0], mat: 'secondary', bevel: 0.03 });

    b.socket('bridge', { at: [0, 0.98, 0.1], accepts: 'bridge', label: 'Bridge', default: 'bridge.bulwark' });
    b.socket('reactor', { at: [0, -0.18, 1.0 + 0.16 * f], accepts: 'reactor', label: 'Reactor', default: 'reactor.grid' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.92 * w, 0.52, 0], accepts: 'arm', label: `Arm ${s}`, default: 'arm.bulwark' }));
    b.mirror((s) => b.socket(`turret.${s}`, { at: [0.9 * w, 0.92 + 0.58 * h, -0.2], accepts: 'turret', label: `Deck turret ${s}`, room: [2.6, 5, 5] }));
    b.socket('back', { at: [0, 0.3, -0.82], accepts: 'back', label: 'Back', default: 'back.boosters' });
    b.socket('waist', { at: [0, -1.9, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.bulwark', optional: false });
  },
});

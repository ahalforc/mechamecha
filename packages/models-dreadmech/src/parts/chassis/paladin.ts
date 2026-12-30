import { definePart, hub, lens, piston, range, squircle, toggle, vent } from '#engine';
import { ladder, line, ports, slab } from '../_shapes.ts';

export const paladinChassis = definePart({
  id: 'chassis.paladin',
  kind: 'chassis',
  name: 'PALADIN',
  blurb: 'A barrel of a chest with the bridge sunk deep into it. The pilots stand up in there, all nine of them.',
  tags: ['paladin'],
  stats: { mass: 48, armor: 70, mobility: 7 },
  params: {
    chest: range('Hull width', 0.85, 1.25, 1),
    keel: range('Keel', 0.6, 1.5, 1),
    collar: range('Collar', 0.6, 1.5, 1),
    lamps: toggle('Chest lamps', true),
    trim: toggle('Painted edges', true),
  },
  build(b, p) {
    const w = p.chest, k = p.keel, c = p.collar, round = squircle(3, 20);
    // Slim waist, all sinew.
    b.loft(squircle(2.4, 16), [[-1.96, 0.74, 0.7], [-1.5, 0.64, 0.6], [-1.1, 0.86, 0.74], [-0.7, 1.4 * w, 1.0]], { mat: 'frame' });
    b.row(4, [0, 0.17, 0], () => b.torus(0.36, 0.055, { at: [0, -1.52, 0], mat: 'joint', seg: 18, tube: 6, panel: 0 }));
    // One cast barrel, wide at the top, that ends in a keel.
    b.loft(round, [[-0.98, 1.0 * w, 0.8, 0, 0.08], [-0.72, 1.7 * w, 1.24, 0, 0.1], [-0.1, 2.4 * w, 1.66, 0, 0.08], [0.5, 2.66 * w, 1.74, 0, 0.02], [0.86, 2.3 * w, 1.5, 0, -0.04], [1.02, 1.7 * w, 1.1, 0, -0.08]], { mat: 'primary', crease: 40 });
    b.loft(round, [[-1.1 - 0.16 * k, 0.66 * w, 0.6, 0, 0.16], [-0.86, 1.5 * w, 1.2, 0, 0.13], [-0.68, 1.86 * w, 1.42, 0, 0.12]], { mat: 'white', crease: 40 });
    if (p.trim) b.loft(round, [[-0.5, 2.1 * w, 1.52, 0, 0.1], [-0.4, 2.2 * w, 1.58, 0, 0.1]], { mat: 'tertiary', crease: 40, panel: 0 });

    // The collar: a V of thick plate around the bridge.
    b.mirror(() => {
      b.tube([[0.02, 0.06, 1.0], [0.42, 0.62, 0.86], [0.62, 1.04 + 0.1 * c, 0.4], [0.58, 1.12 + 0.3 * c, -0.3]], 0.13, { mat: 'secondary', seg: 8, steps: 5, panel: 0 });
      b.prism([[0.0, -0.06], [0.2, 0.06], [0.64, 0.66], [0.52, 0.72], [0.0, 0.16]], 0.1, { at: [0, -0.04, 0.95], rot: [-10, 6, 0], mat: 'tertiary', bevel: 0.03 });
      slab(b, [0.3, 0.5 * c + 0.1, 0.86], { at: [0.88 * w, 1.06 + 0.16 * c, -0.1], rot: [0, 0, 10], mat: 'white', cut: 0.1 });
      if (p.lamps) { b.cyl(0.17, 0.1, { axis: 'z', at: [0.94 * w, 0.42, 0.74], rot: [0, 26, 0], mat: 'dark', seg: 16, bevel: 0.03, panel: 0 }); lens(b, 0.12, { at: [0.965 * w, 0.42, 0.79], rot: [0, 26, 0], color: 'light' }); }
      if (p.trim) line(b, [0.78 * w, -0.24], [1.16 * w, -0.06], 0.72, { mat: 'tertiary', w: 0.07 });
      b.decal('code', [0.36, 0.12], { at: [1.02 * w, 0.08, 0.735], rot: [0, 32, 0], mat: 'tertiary' });
      ports(b, 0.36, 4, { at: [0.66 * w, -0.72, 0.68], rot: [18, 22, 0] });
      vent(b, [0.42, 0.24], { at: [1.0 * w, -0.52, 0.52], rot: [0, 40, 0], slats: 3 });
      hub(b, 0.44, 0.5, { at: [1.42 * w, 0.52, 0], cap: 'secondary' });
      piston(b, [0.3, -1.7, 0.26], [0.62 * w, -0.8, 0.42], 0.07);
      piston(b, [0.3, -1.7, -0.26], [0.62 * w, -0.8, -0.36], 0.07);
      ladder(b, 1.5, { at: [0.34, -0.6, -0.84], rot: [4, 180, 0] });
    });
    b.box([0.9 * w, 1.2, 0.2], { at: [0, 0.24, -0.82], mat: 'secondary', bevel: 0.06 });
    b.decal('emblem', [0.3, 0.3], { at: [0, -0.46, 0.96], mat: 'tertiary' });

    b.socket('bridge', { at: [0, 0.78, 0.3], accepts: 'bridge', label: 'Bridge', default: 'bridge.paladin' });
    b.socket('reactor', { at: [0, -0.8, 0.74], accepts: 'reactor', label: 'Reactor', default: 'reactor.ring' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.84 * w, 0.52, 0], accepts: 'arm', label: `Arm ${s}`, default: 'arm.paladin' }));
    b.mirror((s) => b.socket(`turret.${s}`, { at: [1.0 * w, 1.06, -0.34], accepts: 'turret', label: `Deck turret ${s}`, room: [2.6, 5, 5] }));
    b.socket('back', { at: [0, 0.3, -0.92], accepts: 'back', label: 'Back', default: 'back.fin' });
    b.socket('waist', { at: [0, -1.9, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.paladin', optional: false });
  },
});

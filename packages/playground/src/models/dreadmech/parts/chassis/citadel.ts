import { PROFILE, antenna, definePart, greeble, piston, range, toggle, vent } from '#engine';
import { ladder, ports, rail, slab } from '../_shapes.ts';

export const citadelChassis = definePart({
  id: 'chassis.citadel',
  kind: 'chassis',
  name: 'CITADEL',
  blurb: 'A fort that was given legs. Four decks, two mess halls, and somebody on every wall.',
  tags: ['citadel'],
  stats: { mass: 70, armor: 110, mobility: -8 },
  params: {
    chest: range('Hull width', 0.85, 1.25, 1),
    dome: range('Dome', 0.6, 1.5, 1),
    walls: range('Battlements', 0, 1.6, 1),
    bricks: range('Rows of plates', 2, 5, 3, 1),
    crew: toggle('Gangways', true),
  },
  build(b, p) {
    const w = p.chest, h = p.dome, n = p.bricks;
    b.loft(PROFILE.block, [[-1.96, 1.2, 1.1], [-1.3, 1.6, 1.3], [-0.8, 2.1 * w, 1.6], [0, 2.9 * w, 1.9], [0.62, 3.0 * w, 1.8], [0.9, 2.4 * w, 1.5]], { mat: 'frame' });
    // Belly: courses of plates like a wall, each row wider than the one below.
    for (let r = 0; r < n; r++) {
      const y = -1.72 + (r * 1.16) / n, wide = 1.3 + (r / n) * 0.9 * w, count = 3 + (r % 2);
      for (let i = 0; i < count; i++) {
        const x = ((i - (count - 1) / 2) / count) * wide;
        slab(b, [(wide / count) * 0.93, (1.16 / n) * 0.9, 0.26], { at: [x, y, 0.62 + r * (0.36 / n) - Math.abs(x) * 0.16], rot: [-8, x * 26, 0], mat: (i + r) % 3 ? 'primary' : 'white', cut: 0.05, bias: b.rand(-0.4, 0.4) });
      }
    }
    // Dome over the bridge deck, split into three shells.
    b.loft(PROFILE.oct, [[-0.42, 2.0 * w, 1.7, 0, 0.16], [-0.1, 2.36 * w, 2.05, 0, 0.16], [0.44, 2.2 * w, 1.96, 0, 0.1], [0.72 + 0.22 * h, 1.5 * w, 1.4, 0, 0], [0.9 + 0.3 * h, 0.9 * w, 0.9, 0, -0.08]], { mat: 'primary' });
    slab(b, [0.7 * w, 0.8, 0.3], { at: [0, 0.34, 1.03], rot: [-14, 0, 0], mat: 'white', cut: 0.14 });
    b.decal('emblem', [0.36, 0.36], { at: [0, 0.38, 1.2], rot: [-14, 0, 0], mat: 'secondary' });
    b.mirror((s) => {
      slab(b, [0.62 * w, 0.7, 0.28], { at: [0.74 * w, 0.3, 0.9], rot: [-12, 26, -4], mat: 'primary', cut: 0.12 });
      slab(b, [0.56 * w, 0.4, 0.26], { at: [0.7 * w, -0.26, 0.98], rot: [10, 22, 6], mat: 'secondary', cut: 0.08 });
      // The slit that the lookouts see through.
      b.box([0.36, 0.09, 0.08], { at: [0.4 * w, -0.1, 1.13], rot: [0, 12, 10], mat: 'glow', bevel: 0.02, panel: 0 });
      ports(b, 0.46, 5, { at: [0.74 * w, 0.4, 1.05], rot: [-12, 26, -4] });
      // Flank towers.
      slab(b, [0.7, 1.4, 1.3], { at: [1.3 * w, 0.06, 0], mat: 'primary', cut: 0.14 });
      slab(b, [0.5, 0.66, 0.9], { at: [1.16 * w, -0.9, 0.06], rot: [0, 0, -16], mat: 'secondary' });
      for (const y of [0.34, 0.08, -0.18]) ports(b, 0.4, 4, { at: [1.3 * w, y, 0.665] });
      b.cyl(0.66, 0.5, { axis: 'x', at: [1.72 * w, 0.52, 0], mat: 'joint', seg: 20, bevel: 0.08, panel: 0 });
      b.radial(8, () => b.box([0.54, 0.12, 0.1], { at: [0, 0.6, 0], mat: 'secondary', bevel: 0.02, panel: 0 }), { axis: 'x' });
      if (p.walls > 0.05) for (let i = 0; i < 5; i++) b.box([0.12, 0.2 * p.walls, 0.17], { at: [1.6 * w, 0.76 + 0.1 * p.walls, -0.5 + i * 0.25], mat: 'white', bevel: 0.02, panel: 0 });
      piston(b, [0.62, -1.76, 0.2], [1.1 * w, -0.8, 0.3], 0.11);
      vent(b, [0.64, 0.7], { at: [0.76 * w, 0.1, -0.96], rot: [0, 180, 0], slats: 8, glow: 'heat' });
      if (p.crew) {
        rail(b, [[1.02 * w, 0.78, 0.6], [1.58 * w, 0.78, 0.6], [1.58 * w, 0.78, 0.2]], {});
        ladder(b, 1.36, { at: [1.3 * w, -0.62, -0.67], rot: [0, 180, 0] });
      }
      antenna(b, s === 'L' ? 0.9 : 0.6, 0.022, { at: [0.52 * w, 0.9 + 0.2 * h, -0.5], rot: [-8, 0, s === 'L' ? -6 : 8], tip: s === 'L' });
    });
    greeble(b, [1.5 * w, 1.1], { at: [0, 0.0, -0.94], rot: [0, 180, 0], unit: 0.22, height: 0.18, lights: 0.14 });

    b.socket('bridge', { at: [0, 0.88 + 0.3 * h, -0.06], accepts: 'bridge', label: 'Bridge', default: 'bridge.citadel' });
    b.socket('reactor', { at: [0, -0.5, 1.06], accepts: 'reactor', label: 'Reactor', default: 'reactor.furnace' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [2.16 * w, 0.52, 0], accepts: 'arm', label: `Arm ${s}`, default: 'arm.citadel' }));
    b.mirror((s) => b.socket(`turret.${s}`, { at: [1.28 * w, 0.76, -0.16], accepts: 'turret', label: `Deck turret ${s}`, room: [2.6, 5, 5], ...(s === 'L' ? { default: 'turret.flak' } : {}) }));
    b.socket('back', { at: [0, 0.3, -1.0], accepts: 'back', label: 'Back', default: 'back.drydock' });
    b.socket('waist', { at: [0, -1.9, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.citadel', optional: false });
  },
});

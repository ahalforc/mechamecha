import { PROFILE, bolts, definePart, greeble, hatch, hose, piston, range, toggle, vent } from '#engine';
import { ladder, ports, rail, slab } from '../_shapes.ts';

export const titanChassis = definePart({
  id: 'chassis.titan',
  kind: 'chassis',
  name: 'TITAN',
  blurb: 'Built to move cargo ships. The armour came later, bolted over the machinery in blocks.',
  tags: ['titan'],
  stats: { mass: 60, armor: 95, mobility: -4 },
  params: {
    chest: range('Hull width', 0.85, 1.25, 1),
    collar: range('Collar height', 0.6, 1.6, 1),
    pipes: range('Coolant lines', 0, 5, 4, 1),
    crew: toggle('Gangways', true),
    marks: toggle('Unit stripes', true),
  },
  build(b, p) {
    const w = p.chest, c = p.collar;
    // Machinery: what is left when the armour comes off.
    b.loft(PROFILE.block, [[-1.96, 1.0, 0.9], [-1.5, 1.24, 1.0], [-1.0, 1.5 * w, 1.2], [-0.5, 2.5 * w, 1.6], [0.6, 3.0 * w, 1.7], [0.98, 2.3 * w, 1.3]], { mat: 'frame' });
    for (const [y, s] of [[-1.66, 0.84], [-1.28, 1], [-0.88, 1.18]] as const) slab(b, [1.05 * s, 0.32, 0.36], { at: [0, y, 0.5 * s + 0.06], rot: [-6, 0, 0], mat: 'secondary' });
    greeble(b, [2.2 * w, 1.0], { at: [0, 0.1, 0.8], unit: 0.24, height: 0.16, density: 0.7, lights: 0.12 });

    b.mirror((s) => {
      // Breast plates, each a stack of blocks that do not quite line up.
      slab(b, [1.12 * w, 0.82, 0.62], { at: [0.94 * w, 0.42, 0.88], rot: [8, 9, -3], mat: 'primary', cut: 0.18 });
      slab(b, [0.72 * w, 0.42, 0.5], { at: [0.98 * w, -0.2, 0.86], rot: [-10, 10, 5], mat: 'primary', cut: 0.12 });
      slab(b, [0.36 * w, 0.7, 0.42], { at: [1.5 * w, 0.2, 0.66], rot: [0, 32, 0], mat: 'secondary' });
      hatch(b, [0.42 * w, 0.3], { at: [1.02 * w, 0.46, 1.205], rot: [8, 9, -3], mat: 'primary' });
      bolts(b, [[-0.4, 0.26], [0.4, 0.26], [-0.4, -0.24], [0.4, -0.24]], 0.03, { at: [0.95 * w, 0.42, 1.2], rot: [8, 9, -3] });
      ports(b, 0.42 * w, 4, { at: [1.02 * w, -0.2, 1.13], rot: [-10, 10, 5] });
      // Collar: horns of armour on both sides of the bridge.
      b.prism([[-0.7, 0.72], [0.72, 0.74], [0.86, 0.98], [0.6, 1.08 + 0.34 * c], [-0.1, 1.16 + 0.42 * c], [-0.74, 1.06 + 0.2 * c]], 0.46, { axis: 'x', at: [0.74 * w, 0, 0], rot: [0, 4, -7], mat: 'primary', bevel: 0.1 });
      b.prism([[-0.3, 0.98], [0.5, 1.0], [0.42, 1.2 + 0.36 * c], [-0.1, 1.28 + 0.42 * c]], 0.56, { axis: 'x', at: [0.76 * w, 0, 0], rot: [0, 4, -7], mat: 'secondary', bevel: 0.05 });
      // Shoulder bearing.
      b.cyl(0.62, 0.5, { axis: 'x', at: [1.62 * w, 0.52, -0.02], mat: 'joint', seg: 20, bevel: 0.07, panel: 0 });
      b.cyl(0.42, 0.62, { axis: 'x', at: [1.62 * w, 0.52, -0.02], mat: 'gold', seg: 16, bevel: 0.04, panel: 0 });
      // Ribs and rams down to the hips.
      piston(b, [0.5, -1.72, 0.3], [0.98 * w, -0.5, 0.5], 0.1);
      piston(b, [0.5, -1.72, -0.3], [0.98 * w, -0.5, -0.4], 0.1);
      slab(b, [0.3, 0.9, 0.7], { at: [0.92 * w, -0.92, 0.1], rot: [0, 0, -20], mat: 'primary' });
      vent(b, [0.7 * w, 0.6], { at: [0.75 * w, 0.2, -0.87], rot: [0, 180, 0], slats: 7, glow: 'heat' });
      if (p.marks) b.decal('stripes', [0.62 * w, 0.13], { at: [0.98 * w, 0.72, 1.24], rot: [8, 9, -3], mat: 'hazard' });
      if (s === 'L') b.decal('number', [0.34, 0.34], { at: [0.72 * w, 0.42, 1.24], rot: [8, 9, -3], mat: 'dark' });
      for (let i = 0; i < p.pipes; i++) {
        const y = 0.72 - i * 0.12;
        b.tube([[0.3 + i * 0.05, y - 0.5, 1.12], [0.5 * w + i * 0.05, y - 0.1, 1.24 + i * 0.015], [0.96 * w, y - 0.02 - i * 0.14, 1.26], [1.46 * w, y - 0.1 - i * 0.1, 0.92]], 0.045, { mat: i % 3 === 1 ? 'dark' : 'primary', panel: 0, seg: 6 });
      }
      hose(b, [0.36, -0.5, 0.86], [0.5, -1.6, 0.5], [0.4, 0.05, 0.14], 0.045, 'dark');
      if (p.crew) {
        rail(b, [[0.52 * w, 0.99, 0.66], [0.52 * w, 0.99, -0.5]], {});
        ladder(b, 1.5, { at: [0.42 * w, -0.55, -0.86], rot: [0, 180, 0] });
      }
    });
    // The well that the reactor sits in.
    b.pipe(0.42, 0.32, 0.26, { axis: 'z', at: [0, -0.06, 1.04], mat: 'secondary', seg: 20, panel: 0 });
    slab(b, [0.66, 0.34, 0.4], { at: [0, 0.52, 0.96], mat: 'joint' });
    ports(b, 0.5, 5, { at: [0, 0.54, 1.18] });
    b.box([1.0 * w, 0.18, 1.2], { at: [0, 0.94, 0], mat: 'frame', bevel: 0.03 });

    b.socket('bridge', { at: [0, 1.0, 0.22], accepts: 'bridge', label: 'Bridge', default: 'bridge.titan' });
    b.socket('reactor', { at: [0, -0.06, 1.08], accepts: 'reactor', label: 'Reactor', default: 'reactor.furnace' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [2.06 * w, 0.52, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.titan' }));
    b.mirror((s) => b.socket(`turret.${s}`, { at: [1.28 * w, 0.98, -0.3], accepts: 'turret', label: `Deck turret ${s}`, room: [2.6, 5, 5] }));
    b.socket('back', { at: [0, 0.3, -0.9], accepts: 'back', label: 'Back', default: 'back.stacks' });
    b.socket('waist', { at: [0, -1.9, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.titan', optional: false });
  },
});

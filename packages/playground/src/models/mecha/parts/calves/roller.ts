import { definePart, hub, piston, range, toggle, vent } from '#engine';

export const rollerCalf = definePart({
  id: 'calf.roller',
  kind: 'calf',
  name: 'ROLLER DASH',
  blurb: 'Drops a driven wheel and stops pretending to walk.',
  tags: ['vulture', 'bastion'],
  stats: { mass: 2.4, mobility: 16 },
  params: {
    arm: range('Swing arm', 0.7, 1.7, 1.15),
    wheel: range('Wheel radius', 0.26, 0.62, 0.48),
    guard: toggle('Mudguard', true),
    spark: toggle('Sparks', true),
  },
  build(b, p) {
    const R = p.wheel, L = p.arm;
    b.box([0.44, 0.44, 0.24], { at: [0, 0.06, 0], mat: 'primary', bevel: 0.06 });
    vent(b, [0.28, 0.2], { at: [0, 0.12, -0.125], rot: [0, 180, 0], slats: 3 });
    // Stowed, the arm trails behind the calf. Combat mode swings it to the deck.
    b.joint('swingArm', { at: [0, -0.06, -0.2], axis: 'x', min: -30, max: 110, rest: 58, deploy: 14, label: 'Swing arm' }, () => {
      hub(b, 0.17, 0.52, { cap: 'gold' });
      b.mirror(() => b.prism([[-0.09, 0.02], [0.1, 0.02], [0.08, -L * 0.7], [0.09, -L - 0.06], [-0.09, -L - 0.06], [-0.13, -L * 0.6]], 0.08, { axis: 'x', at: [0.2, 0, 0], mat: 'tertiary', bevel: 0.025, panel: 0 }));
      piston(b, [0, 0.02, 0.18], [0, -L * 0.62, 0.05], 0.07, { mat: 'frame' });
      if (p.guard) b.prism([[0.14, -L + R * 0.86], [-0.1, -L + R * 1.32], [-R * 0.9, -L + R * 1.14], [-R * 1.4, -L + R * 0.3], [-R * 1.26, -L + R * 0.2], [-R * 0.8, -L + R * 0.92], [-0.02, -L + R * 1.12]], 0.36, { axis: 'x', mat: 'secondary', bevel: 0.03 });
      b.joint('wheel', { at: [0, -L, 0], axis: 'x', spin: 560, fireSpin: 500, hidden: true }, () => {
        b.lathe([[R * 0.62, -0.13], [R * 0.94, -0.13], [R, -0.08], [R, 0.08], [R * 0.94, 0.13], [R * 0.62, 0.13]], { axis: 'x', seg: 18, closed: true, mat: 'joint', bias: 0.6, panel: 0 });
        b.radial(9, () => b.box([0.3, R * 0.16, R * 0.17], { at: [0, R * 0.97, 0], mat: 'steel', bevel: 0.01, panel: 0 }), { axis: 'x' });
        b.cyl(R * 0.64, 0.17, { axis: 'x', seg: 14, mat: 'white', bevel: 0.03, panel: 0 });
        b.radial(5, () => b.box([0.22, R * 0.36, R * 0.2], { at: [0, R * 0.36, 0], mat: 'hazard', bevel: 0.01, panel: 0 }), { axis: 'x' });
        b.cyl(R * 0.2, 0.48, { axis: 'x', seg: 8, mat: 'gold', bevel: 0.02, panel: 0 });
      });
      if (p.spark) b.motes({ at: [0, -L - R * 0.9, -R * 0.4], r: 0.45, n: 10, color: 'heat', rise: 0.9 });
    });
  },
});

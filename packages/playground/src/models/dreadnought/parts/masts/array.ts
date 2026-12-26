import { antenna, definePart, range } from '#engine';

export const array = definePart({
  id: 'mast.array',
  kind: 'mast',
  name: 'LATTICE MAST',
  blurb: 'Tripod mast crowded with whip antennas and a tracking dish.',
  tags: ['leviathan', 'naval'],
  stats: { mass: 6, sensors: 40 },
  params: { height: range('Height', 1, 5, 2.4), whips: range('Whips', 0, 10, 5) },
  build(b, p) {
    const H = p.height;
    b.radial(3, () => b.tube([[0, 0, 0.42], [0, H, 0.06]], 0.05, { mat: 'joint', smooth: false, panel: 0 }));
    for (let i = 1; i <= 3; i++) b.torus(0.42 * (1 - i / 3.6) + 0.06, 0.03, { at: [0, (H * i) / 3.6, 0], seg: 6, tube: 4, mat: 'steel', panel: 0 });
    b.box([1.5, 0.08, 0.12], { at: [0, H * 0.8, 0], mat: 'frame', bevel: 0.02, panel: 0 });
    b.row(p.whips, [1.4 / Math.max(1, p.whips - 1), 0, 0], (i) => antenna(b, 0.5 + (i % 3) * 0.3, 0.018, { at: [0, H * 0.8, 0] }));
    b.joint('dish', { at: [0, H * 0.45, 0.3], axis: 'y', min: -180, max: 180, sway: [50, 0.05, 0], label: 'Tracking dish' }, () => {
      b.lathe([[0.02, 0], [0.3, 0.12], [0.42, 0.28], [0.38, 0.28], [0.04, 0.06]], { axis: 'z', seg: 14, mat: 'white', panel: 0 });
      b.cyl(0.02, 0.34, { axis: 'z', at: [0, 0, 0.2], mat: 'joint', seg: 5, panel: 0 });
      b.box([0.07, 0.07, 0.07], { at: [0, 0, 0.38], mat: 'glow', panel: 0, bevel: 0 });
    });
    b.flare({ at: [0, H + 0.1, 0], r: 0.4, color: 'hazard', blink: 0.8 });
  },
});

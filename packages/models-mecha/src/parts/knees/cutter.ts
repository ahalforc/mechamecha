import { definePart, range, toggle } from '#engine';
import { shell } from '../arms/_shapes.ts';

export const cutterKnee = definePart({
  id: 'knee.cutter',
  kind: 'knee',
  name: 'BUZZARD SAW',
  blurb: 'Hull cutter off a salvage tug. The guard is decorative.',
  tags: ['vulture', 'blade'],
  stats: { mass: 1.4, firepower: 12, power: -4 },
  params: {
    radius: range('Disc radius', 0.28, 0.8, 0.46),
    teeth: range('Teeth', 6, 20, 12),
    guard: toggle('Guard', true),
    hot: toggle('Hot edge', true),
  },
  build(b, p) {
    const R = p.radius, z = 0.12 + R * 0.62;
    for (const s of [1, -1]) b.prism([[-0.04, 0.16], [0.1, 0.18], [z + 0.08, 0.1], [z + 0.1, -0.08], [0.06, -0.2], [-0.04, -0.14]], 0.07, { axis: 'x', at: [0.13 * s, 0, 0], mat: 'joint', bevel: 0.02, panel: 0 });
    b.box([0.34, 0.36, 0.14], { mat: 'frame', bevel: 0.04 });
    b.joint('disc', { at: [0, 0, z], axis: 'x', spin: 420, fireSpin: 900, hidden: true }, () => {
      b.cyl(R * 0.86, 0.055, { axis: 'x', seg: 20, mat: 'steel', bevel: 0.015, panel: 0 });
      b.radial(p.teeth, () => {
        const w = 2.6 * R / p.teeth;
        b.prism([[-w * 0.5, R * 0.8], [w * 0.62, R * 0.8], [w * 0.78, R * 1.16]], 0.055, { axis: 'x', mat: 'steel', bevel: 0.01, panel: 0, bias: 0.6 });
      }, { axis: 'x' });
      b.radial(4, () => b.cyl(R * 0.14, 0.075, { axis: 'x', at: [0, R * 0.52, 0], seg: 8, mat: 'dark', panel: 0 }), { axis: 'x' });
      if (p.hot) b.torus(R * 0.8, 0.03, { axis: 'x', seg: 24, tube: 4, mat: 'heat', panel: 0 });
      b.cyl(R * 0.26, 0.2, { axis: 'x', seg: 8, mat: 'hazard', bevel: 0.03, panel: 0 });
    });
    if (p.guard) {
      for (const s of [1, -1]) b.prism([[0.0, 0.12], [0.08, 0.1], [0.3, R * 1.24], [0.2, R * 1.3]], 0.05, { axis: 'x', at: [0.14 * s, 0, 0], mat: 'joint', bevel: 0.015, panel: 0 });
      shell(b, (u, v) => { const a = 0.9 + u * 1.9, r = R * 1.3; return [(v - 0.5) * 0.3, Math.sin(a) * r, z + Math.cos(a) * r]; }, 0.06, { mat: 'primary', nu: 7, nv: 1, panel: 0 });
    }
  },
});

import { definePart, range } from '#engine';

export const magnet = definePart({
  id: 'tool.magnet',
  kind: 'tool',
  name: 'LIFTING MAGNET',
  blurb: 'Picks up wrecks, crates and any cutlery within a kilometre.',
  tags: ['industrial'],
  stats: { mass: 9, utility: 20, power: -10 },
  params: { radius: range('Radius', 0.35, 1.1, 0.6), chains: range('Chains', 3, 6, 3), drop: range('Drop', 0.2, 1, 0.45) },
  build(b, p) {
    const R = p.radius, D = p.drop;
    b.cyl(0.16, 0.2, { at: [0, -0.08, 0], mat: 'joint', seg: 10, panel: 0 });
    b.joint('swing', { at: [0, -0.16, 0], axis: 'x', min: -30, max: 30, sway: [5, 0.14, 0], label: 'Swing' }, () => {
      b.radial(p.chains, () => { b.tube([[0, 0, 0.05], [0, -D, R * 0.74]], 0.032, { mat: 'steel', smooth: false, seg: 5, panel: 0 }); b.box([0.1, 0.1, 0.1], { at: [0, -D, R * 0.74], mat: 'gold', bevel: 0.02, panel: 0 }); });
      b.lathe([[0.1, -D], [R * 0.9, -D - 0.02], [R, -D - 0.08], [R, -D - 0.26], [R * 0.9, -D - 0.3], [0.02, -D - 0.28]], { seg: 16, mat: 'hazard', panel: 0 });
      b.torus(R * 1.02, 0, { at: [0, -D - 0.17, 0], seg: 16, band: [0.04, 0.07], mat: 'dark', panel: 0 });
      b.cyl(R * 0.34, 0.16, { at: [0, -D + 0.04, 0], mat: 'frame', seg: 10, bevel: 0.03, panel: 0 });
      b.torus(R * 0.62, R * 0.1, { at: [0, -D - 0.3, 0], seg: 18, tube: 4, mat: 'gold', panel: 0 });
      b.halo({ at: [0, -D - 0.36, 0], rot: [90, 0, 0], r: R * 0.62, w: 0.05, dashes: 10, speed: 0.8, color: 'glow' });
      b.arc([R * 0.6, -D - 0.36, 0], [-R * 0.6, -D - 0.36, 0], { amp: 0.12, color: 'glow' });
    });
  },
});

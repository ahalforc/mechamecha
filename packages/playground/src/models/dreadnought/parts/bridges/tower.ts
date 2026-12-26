import { PROFILE, antenna, definePart, greeble, range, strip, windows, type V2 } from '#engine';

export const tower = definePart({
  id: 'bridge.tower',
  kind: 'bridge',
  name: 'RAKED SAIL',
  blurb: 'A conning tower leaning back as if the ship had already left.',
  tags: ['leviathan', 'industrial', 'naval'],
  stats: { mass: 28, sensors: 55, crew: 150, armor: 24 },
  params: { height: range('Height', 1.4, 5, 2.8), rake: range('Rake', -0.6, 1.4, 0.55), wings: range('Bridge wings', 0.4, 3, 1.5), thick: range('Beam', 0.6, 1.6, 1) },
  build(b, p) {
    const H = p.height, k = p.rake, w = 0.62 * p.thick, at = (t: number) => -k * H * t * 0.5;
    b.loft(PROFILE.plate, [[-0.1, 2.0 * p.thick, 2.9], [0.3, 1.7 * p.thick, 2.5, 0, -0.05], [0.42, 1.4 * p.thick, 2.1, 0, -0.08]], { mat: 'secondary', panel: 1 });
    // The sail: thin front to back wedge, sharp at the leading edge.
    const foil: V2[] = [[0, 0.62], [0.3, 0.24], [0.5, -0.12], [0.42, -0.5], [0.16, -0.62], [-0.16, -0.62], [-0.42, -0.5], [-0.5, -0.12], [-0.3, 0.24]];
    b.loft(foil, [[0.2, w * 2.1, 1.9, 0, 0], [H * 0.55, w * 1.7, 1.6, 0, at(0.55)], [H * 0.86, w * 1.6, 1.5, 0, at(0.86)]], { mat: 'primary', crease: 24, panel: 0.8 });
    b.loft(foil, [[H * 0.3, w * 2.06, 1.86, 0, at(0.3)], [H * 0.34, w * 2.04, 1.84, 0, at(0.34)]], { mat: 'trim', panel: 0 });
    // Command deck with wraparound glazing and overhanging wings.
    b.group({ at: [0, H * 0.86, at(0.86) + 0.05] }, () => {
      b.loft(foil, [[0, w * 1.9, 1.8], [0.14, w * 2.5, 2.2], [0.5, w * 2.6, 2.3], [0.66, w * 2.0, 1.9, 0, -0.08]], { mat: 'secondary', crease: 24, panel: 1 });
      b.loft(foil, [[0.24, w * 2.62, 2.33], [0.42, w * 2.64, 2.35]], { mat: 'dark', panel: 0 });
      b.mirror(() => {
        const a = Math.atan2(0.3 * w * 2.62, 0.38 * 2.33) * 57.3;
        for (let i = 0; i < 6; i++) { const t = 0.12 + i * 0.16; b.box([0.12, 0.1, 0.03], { at: [0.3 * w * 2.64 * t, 0.33, (0.62 - 0.38 * t) * 2.36], rot: [0, 90 - a, 0], mat: i === 4 ? 'dark' : 'light', bias: -0.2, bevel: 0, panel: 0 }); }
        // Wings.
        const x = w * 1.2, s = p.wings;
        b.prism([[x - 0.2, 0.5], [x + s, 0.02], [x + s + 0.08, -0.36], [x + s * 0.5, -0.62], [x - 0.2, -0.7]], 0.2, { axis: 'y', at: [0, 0.18, 0], mat: 'primary', bevel: 0.05, panel: 0.8 });
        windows(b, [s * 0.8, 0.09], Math.max(3, Math.round(s * 6)), 1, { at: [x + s * 0.44, 0.18, 0.31], rot: [0, 24, 0], lit: 0.85 });
        b.box([0.3, 0.42, 0.62], { at: [x + s, 0.12, -0.18], mat: 'secondary', bevel: 0.06, panel: 0 });
        strip(b, [0.36, 0.05], { at: [x + s + 0.16, 0.12, -0.18], rot: [0, 90, 0] });
        b.flare({ at: [x + s + 0.2, 0.12, -0.1], r: 0.25, color: 'glow', blink: 0.5 });
        b.tube([[x * 0.6, -0.5, -0.3], [x + s * 0.7, 0.08, -0.3]], 0.045, { mat: 'joint', smooth: false, seg: 4, panel: 0 });
        antenna(b, 1.2, 0.022, { at: [w * 0.7, 0.6, -0.7], rot: [-26, 0, -10], tip: true });
      });
      b.cyl(0.1, 0.5, { at: [0, 0.8, -0.2], seg: 6, mat: 'joint', panel: 0 });
      b.joint('radar', { at: [0, 1.08, -0.2], axis: 'y', spin: 38, hidden: true }, () => { b.box([1.5, 0.2, 0.08], { mat: 'white', bevel: 0.02, panel: 0 }); b.box([1.3, 0.05, 0.12], { at: [0, 0, 0.03], mat: 'joint', bevel: 0, panel: 0 }); });
    });
    b.mirror(() => {
      // Window rows sit on the flank of the sail, which narrows as it rises.
      const rows = Math.max(2, Math.round(H * 1.4));
      for (let r = 0; r < rows; r++) {
        const t = 0.41 + (0.37 * (r + 0.5)) / rows, q = (t * H - 0.2) / (0.55 * H - 0.2), up = Math.max(0, (t - 0.55) / 0.31);
        const su = w * (t < 0.55 ? 2.1 - 0.4 * q : 1.7 - 0.1 * up), sv = t < 0.55 ? 1.9 - 0.3 * q : 1.6 - 0.1 * up, off = at(0.55) * (t < 0.55 ? q : 1) + (at(0.86) - at(0.55)) * up;
        windows(b, [sv * 0.34, 0.13], 5, 1, { at: [su * 0.46 + 0.012, H * t, off - 0.31 * sv], rot: [0, 90 + Math.atan2(0.08 * su, 0.38 * sv) * 57.3, 0], lit: 0.55 });
      }
      b.prism([[-0.5, 0], [-1.7, 0], [-1.3 - k * 0.3, H * 0.5], [-0.8 - k * 0.3, H * 0.62]], 0.12, { axis: 'x', at: [w * 0.5, 0.2, 0], mat: 'secondary', bevel: 0.03, panel: 0 });
    });
    greeble(b, [1.0 * p.thick, 0.7], { at: [0, 0.42, -0.85], rot: [-90, 0, 0], unit: 0.2, height: 0.34, density: 0.75 });
  },
});

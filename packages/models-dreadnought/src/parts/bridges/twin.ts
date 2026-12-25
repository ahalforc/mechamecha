import { PROFILE, antenna, definePart, greeble, range, strip, windows } from '#engine';

export const twin = definePart({
  id: 'bridge.twin',
  kind: 'bridge',
  name: 'GEMINI TOWERS',
  blurb: 'Two captains, one skybridge, and a standing order never to cross it together.',
  tags: ['industrial', 'naval'],
  stats: { mass: 46, sensors: 50, crew: 380, armor: 16 },
  params: { height: range('Height', 1.6, 6, 3.6), gap: range('Gap', 0.5, 2.4, 1.1), bridges: range('Skybridges', 1, 4, 2), uneven: range('Offset', 0, 0.5, 0.18) },
  build(b, p) {
    const x = p.gap / 2 + 0.46, H = p.height;
    b.box([x * 2 + 1.5, 0.4, 2.3], { at: [0, 0.12, 0], mat: 'secondary', bevel: 0.1, taper: [0.94, 0.9] });
    greeble(b, [Math.max(0.4, p.gap * 0.9), 1.7], { at: [0, 0.32, 0], rot: [-90, 0, 0], unit: 0.2, height: 0.26, density: 0.75, lights: 0.12 });
    const tall = [H, H * (1 - p.uneven)] as const;
    ([1, -1] as const).forEach((s, i) => b.group({ at: [s * x, 0.25, 0] }, () => {
      const h = tall[i]!;
      // Shaft in three set-backs, core exposed at the inner face.
      b.loft(PROFILE.plate, [[0, 0.96, 1.36], [h * 0.42, 0.9, 1.28]], { mat: 'primary', panel: 1 });
      b.loft(PROFILE.plate, [[h * 0.42, 0.82, 1.14], [h * 0.76, 0.76, 1.06]], { mat: 'primary', panel: 1.2 });
      b.loft(PROFILE.plate, [[h * 0.76, 0.68, 0.94], [h, 0.62, 0.86]], { mat: 'tertiary', panel: 1.2 });
      for (const [t, w, d] of [[0.42, 1.06, 1.46], [0.76, 0.92, 1.22]] as const) b.box([w, 0.07, d], { at: [0, h * t, 0], mat: 'joint', bevel: 0, panel: 0 });
      const face = (t0: number, t1: number, w: number, d: number) => {
        const rows = Math.max(2, Math.round((h * (t1 - t0)) / 0.19));
        windows(b, [w * 0.74, h * (t1 - t0) * 0.86], 4, rows, { at: [0, h * (t0 + t1) / 2, d / 2 + 0.01], lit: 0.55 });
        windows(b, [d * 0.74, h * (t1 - t0) * 0.86], 5, rows, { at: [(s * w) / 2 + s * 0.01, h * (t0 + t1) / 2, 0], rot: [0, s * 90, 0], lit: 0.5 });
      };
      face(0.04, 0.4, 0.92, 1.3); face(0.45, 0.74, 0.78, 1.08);
      b.box([0.1, h * 0.94, 0.3], { at: [-s * 0.42, h * 0.48, -0.1], mat: 'dark', bevel: 0, panel: 0 });
      b.box([0.05, h * 0.9, 0.06], { at: [-s * 0.5, h * 0.48, -0.1], mat: 'glow', bias: -1, bevel: 0, panel: 0 });
      // Command cap.
      b.loft(PROFILE.plate, [[h, 0.7, 0.96], [h + 0.12, 0.98, 1.3], [h + 0.4, 0.98, 1.3], [h + 0.54, 0.7, 0.96]], { mat: 'secondary', panel: 1 });
      windows(b, [0.8, 0.13], 7, 1, { at: [0, h + 0.26, 0.655], lit: 0.95 });
      windows(b, [1.05, 0.13], 8, 1, { at: [s * 0.495, h + 0.26, 0], rot: [0, s * 90, 0], lit: 0.9 });
      if (i === 0) b.joint('dish', { at: [0, h + 0.62, -0.1], axis: 'y', min: -180, max: 180, aim: 'yaw', sway: [70, 0.03, 0], label: 'Tracking dish' }, () => {
        b.box([0.3, 0.16, 0.3], { mat: 'frame', bevel: 0.03, panel: 0 });
        b.lathe([[0.03, 0], [0.32, 0.1], [0.5, 0.3], [0.46, 0.32], [0.05, 0.08]], { axis: 'z', at: [0, 0.38, 0.05], seg: 14, mat: 'white', panel: 0 });
        b.box([0.05, 0.05, 0.4], { at: [0, 0.38, 0.25], mat: 'joint', bevel: 0, panel: 0 });
      });
      else { antenna(b, 1.9, 0.03, { at: [0, h + 0.5, 0], tip: true }); antenna(b, 1.0, 0.022, { at: [0.2, h + 0.5, -0.2] }); antenna(b, 1.2, 0.022, { at: [-0.2, h + 0.5, -0.24] }); }
      b.flare({ at: [s * 0.4, h + 0.66, 0.5], r: 0.24, color: 'hazard', blink: 0.6 + i * 0.1 });
    }));
    for (let i = 0; i < p.bridges; i++) {
      const y = 0.25 + tall[1] * (0.9 - i * (0.72 / p.bridges)), g = p.gap + 0.3;
      b.box([g, 0.24, 0.42], { at: [0, y, 0.1], mat: 'white', bevel: 0.04, panel: 0 });
      windows(b, [g * 0.8, 0.09], Math.max(3, Math.round(g * 6)), 1, { at: [0, y + 0.02, 0.32], lit: 0.9 });
      b.box([g, 0.05, 0.5], { at: [0, y - 0.15, 0.1], mat: 'joint', bevel: 0, panel: 0 });
      if (i === 0) strip(b, [g * 0.7, 0.04], { at: [0, y - 0.15, 0.36] });
    }
    b.tube([[-x, 0.3, -0.7], [0, 0.25 + tall[1] * 0.45, -0.62], [x, 0.25 + tall[1] * 0.8, -0.5]], 0.06, { mat: 'joint', panel: 0 });
  },
});

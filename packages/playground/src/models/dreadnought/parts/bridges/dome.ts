import { antenna, definePart, greeble, range, toggle, windows } from '#engine';

export const dome = definePart({
  id: 'bridge.dome',
  kind: 'bridge',
  name: 'OBSERVATORY',
  blurb: 'A forest under glass with the helm in the middle of it.',
  tags: ['industrial', 'cathedral'],
  stats: { mass: 26, sensors: 70, crew: 240, armor: -10 },
  params: { size: range('Dome', 0.7, 1.7, 1.05), collar: range('Collar height', 0.3, 2.4, 0.9), ribs: range('Ribs', 5, 14, 9), garden: toggle('Garden', true) },
  build(b, p) {
    const r = 1.15 * p.size, h = p.collar, y = h + 0.2;
    b.cyl(r * 1.3, 0.28, { at: [0, 0.08, 0], seg: 16, bevel: 0.06, mat: 'secondary', panel: 1 });
    b.cyl(r * 0.96, h, { r2: r * 1.02, at: [0, 0.1 + h / 2, 0], seg: 16, mat: 'primary', panel: 1 });
    b.radial(Math.round(10 * p.size), (i) => {
      windows(b, [r * 0.44, h * 0.62], 3, Math.max(1, Math.round(h * 3)), { at: [0, 0.1 + h * 0.52, r * 0.98], lit: 0.7 });
      if (i % 2) b.box([0.12, h, 0.14], { at: [r * 0.32, 0.1 + h / 2, r * 0.96], mat: 'joint', bevel: 0, panel: 0 });
    });
    b.lathe([[r * 0.98, y - 0.16], [r * 1.22, y - 0.06], [r * 1.22, y + 0.06], [r * 1.04, y + 0.12]], { seg: 24, mat: 'white', panel: 0 });
    b.radial(16, () => b.box([0.06, 0.05, 0.05], { at: [0, y, r * 1.23], mat: 'glow', bevel: 0, panel: 0 }), {});
    // Glass is drawn as open ribs over a lit interior, so the inside stays visible.
    b.cyl(r * 0.98, 0.06, { at: [0, y + 0.08, 0], seg: 20, mat: p.garden ? 'tertiary' : 'frame', panel: 0 });
    const arc = (a0: number, a1: number, k = 1) => Array.from({ length: 7 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / 6) * Math.PI) / 180; return [0, y + 0.08 + Math.sin(a) * r * k, Math.cos(a) * r * k] as const; });
    b.radial(p.ribs, () => b.tube(arc(0, 86), 0.035, { mat: 'white', seg: 4, smooth: false, panel: 0 }));
    for (const a of [26, 52]) b.torus(Math.cos((a * Math.PI) / 180) * r, 0.026, { at: [0, y + 0.08 + Math.sin((a * Math.PI) / 180) * r, 0], seg: 28, tube: 4, mat: 'white', panel: 0 });
    b.cyl(0.14, 0.12, { at: [0, y + r + 0.08, 0], seg: 8, mat: 'gold', panel: 0 });
    // Lit panes scattered between the ribs.
    b.radial(p.ribs, () => {
      for (const a of [13, 39, 66]) if (b.rng() < 0.42) b.box([(2 * Math.PI * r * Math.cos((a * Math.PI) / 180) * 0.7) / p.ribs, r * 0.36, 0.015], { at: [0, y + 0.08 + Math.sin((a * Math.PI) / 180) * r * 0.97, Math.cos((a * Math.PI) / 180) * r * 0.97], rot: [-a, 0, 0], mat: 'glass', bevel: 0, panel: 0 });
    }, { start: 180 / p.ribs });
    b.cyl(r * 0.3, 0.3, { at: [0, y + 0.24, 0], seg: 10, mat: 'secondary', panel: 0 });
    b.cyl(r * 0.24, 0.09, { at: [0, y + 0.42, 0], seg: 10, mat: 'light', bias: -0.6, panel: 0 });
    b.cyl(0.03, r * 0.5, { at: [0, y + 0.6, 0], seg: 5, mat: 'glow', panel: 0 });
    b.flare({ at: [0, y + r * 0.45, 0], r: r * 0.7, color: 'light' });
    if (p.garden) b.radial(9, (i) => { const k = i % 2 ? 0.55 : 0.76; b.cyl(0.03, 0.24, { at: [0, y + 0.2, r * k], seg: 4, mat: 'gold', panel: 0 }); b.sphere(0.13 + (i % 3) * 0.03, { at: [0, y + 0.38, r * k], squash: [1, 0.8, 1], mat: 'tertiary', bias: 1, seg: 7, rows: 4, panel: 0 }); });
    greeble(b, [r * 1.2, 0.5], { at: [0, 0.24, -r * 1.05], rot: [-90, 0, 0], unit: 0.2, height: 0.3, density: 0.8 });
    b.mirror(() => antenna(b, 1.5 * p.size, 0.024, { at: [r * 1.14, y, -0.3], rot: [-10, 0, -14], tip: true }));
  },
});

import { bolts, definePart, greeble, hose, range, vent } from '#engine';

export const furnace = definePart({
  id: 'reactor.furnace',
  kind: 'reactor',
  name: 'IRON MOTHER',
  blurb: 'Burns anything. The stokers feed her wreckage, cargo and complaints.',
  tags: ['industrial', 'naval'],
  stats: { mass: 55, output: 320, heat: 110, crew: 60 },
  params: {
    size: range('Boiler', 0.7, 1.6, 1),
    stacks: range('Chimneys', 1, 5, 3),
    height: range('Chimney height', 0.6, 3.4, 1.7),
    rake: range('Chimney rake', -4, 24, 8, 1),
    soot: range('Embers', 0, 1, 0.6),
  },
  build(b, p) {
    const k = p.size, r = 0.56 * k, L = 1.7 * k, y = r + 0.2;
    b.box([1.3 * k, 0.26, L + 0.3], { at: [0, 0.05, 0], mat: 'frame', bevel: 0.05, panel: 1.2 });
    // Riveted boiler lying along the keel, firebox at the front.
    b.lathe([[r * 0.7, -L / 2], [r * 0.98, -L / 2 + 0.1], [r, L / 2 - 0.12], [r * 0.9, L / 2]], { axis: 'z', at: [0, y, 0], seg: 16, mat: 'secondary', panel: 1.2 });
    for (const t of [-0.4, -0.14, 0.12, 0.38]) b.torus(r * 1.03, 0, { axis: 'z', at: [0, y, L * t], seg: 18, band: [0.06, 0.1], mat: 'joint', panel: 0 });
    b.group({ at: [0, y, L / 2] }, () => {
      b.radial(12, () => b.box([0.06, 0.06, 0.05], { at: [0, r * 0.84, 0.01], mat: 'gold', bevel: 0, panel: 0 }), { axis: 'z' });
      b.box([r * 1.24, r * 1.0, 0.16], { at: [0, -r * 0.08, 0.02], mat: 'frame', bevel: 0.05, panel: 0 });
      b.box([r * 1.0, r * 0.74, 0.06], { at: [0, -r * 0.08, 0.1], mat: 'heat', bevel: 0, panel: 0 });
      b.row(5, [r * 0.2, 0, 0], () => b.box([0.045, r * 0.78, 0.05], { at: [0, -r * 0.08, 0.15], mat: 'dark', bevel: 0, panel: 0 }));
      b.mirror((s) => b.joint(`door${s}`, { at: [r * 0.62, -r * 0.08, 0.14], axis: 'y', min: 0, max: 130, rest: 62, deploy: 116, hidden: true }, () => b.box([r * 0.6, r * 0.94, 0.06], { at: [-r * 0.3, 0, 0], mat: 'primary', bevel: 0.02, panel: 0 })));
      b.cyl(0.1, 0.05, { axis: 'z', at: [0, r * 0.62, 0.04], mat: 'white', seg: 10, panel: 0 });
      b.flare({ at: [0, -r * 0.1, 0.24], r: 0.2, color: 'heat' });
    });
    b.mirror(() => {
      hose(b, [r * 0.7, y + r * 0.6, L * 0.3], [r * 1.25, 0.2, L * 0.34], [0.4, 0.1, 0], 0.075, 'joint');
      hose(b, [r * 0.7, y + r * 0.6, -L * 0.05], [r * 1.25, 0.2, -L * 0.02], [0.4, 0.1, 0], 0.075, 'joint');
      b.cyl(0.17 * k, L * 0.8, { axis: 'z', at: [r * 1.12, 0.36, -L * 0.06], mat: 'primary', seg: 10, bevel: 0.04, panel: 0 });
      bolts(b, [[-0.3, 0], [0, 0], [0.3, 0]], 0.045, { at: [r * 1.12 + 0.17 * k, 0.36, -L * 0.06], rot: [0, 90, 0] });
    });
    greeble(b, [r * 1.0, L * 0.24], { at: [0, y + r * 0.96, L * 0.26], rot: [-90, 0, 0], unit: 0.15, height: 0.2, density: 0.85 });
    b.row(p.stacks, [0, 0, -0.42 * k], (i) => {
      const h = p.height * (1 - i * 0.06), w = 0.19 * k;
      b.group({ at: [0, y + r * 0.7, 0.05 - L * 0.06], rot: [-p.rake, 0, 0] }, () => {
        b.lathe([[w * 1.5, 0], [w * 1.36, 0.2], [w, 0.3], [w * 0.96, h * 0.82], [w * 1.3, h * 0.86], [w * 1.3, h], [w * 0.86, h], [w * 0.8, h * 0.8]], { seg: 12, mat: 'primary', panel: 0.8 });
        b.cyl(w * 0.84, 0.03, { at: [0, h * 0.92, 0], mat: 'heat', seg: 10, panel: 0 });
        b.torus(w * 1.02, 0, { at: [0, h * 0.62, 0], seg: 12, band: [0.02, h * 0.1], mat: 'hazard', panel: 0 });
        b.torus(w * 1.06, 0, { at: [0, h * 0.44, 0], seg: 12, band: [0.03, 0.05], mat: 'joint', panel: 0 });
        if (p.soot > 0.02) b.motes({ at: [0, h + 0.25, 0], r: 0.42 * k, n: Math.round(p.soot * 26), color: 'heat', rise: 3.4 });
      });
    });
    vent(b, [r * 1.0, 0.4], { at: [0, 0.42, -L / 2 - 0.04], rot: [0, 180, 0], glow: 'heat' });
  },
});

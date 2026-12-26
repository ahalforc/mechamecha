import { definePart, range, toggle, type V3 } from '#engine';

export const helix = definePart({
  id: 'reactor.helix',
  kind: 'reactor',
  name: 'DOUBLE HELIX',
  blurb: 'Two filaments braided around nothing. They would like to be untangled.',
  tags: ['alien', 'cathedral'],
  stats: { mass: 20, output: 350, heat: 24 },
  params: {
    height: range('Height', 1.2, 4, 2.5),
    radius: range('Radius', 0.35, 0.95, 0.58),
    turns: range('Turns', 0.5, 3, 1.4),
    rungs: range('Rungs', 4, 18, 11),
    speed: range('Spin', -90, 90, 34, 1),
    cage: toggle('Arch', true),
  },
  build(b, p) {
    const H = p.height, R = p.radius, y0 = 0.42;
    b.lathe([[R * 1.6, -0.05], [R * 1.66, 0.1], [R * 1.3, 0.2], [R * 1.12, 0.34], [R * 1.12, 0.42], [R * 0.6, 0.44]], { seg: 18, mat: 'primary', panel: 0.8 });
    b.torus(R * 1.18, 0.045, { at: [0, 0.36, 0], seg: 22, tube: 4, mat: 'gold', panel: 0 });
    if (p.cage) {
      b.mirror(() => {
        // Two ribs meet over the crown and hold the upper bearing.
        const x = R * 1.5;
        b.prism([[x * 0.72, 0.1], [x * 1.12, 0.1], [x * 1.12, H * 0.55], [x * 0.96, H * 0.95], [0.1, H + y0 + 0.42], [0, H + y0 + 0.2], [x * 0.72, H * 0.88], [x * 0.92, H * 0.54]], 0.2, { mat: 'primary', bevel: 0.05, panel: 0.8 });
        b.box([0.07, H * 0.42, 0.24], { at: [x * 1.1, H * 0.36, 0], mat: 'gold', bevel: 0.02, panel: 0 });
      });
      b.cyl(0.2, 0.26, { r2: 0.3, at: [0, H + y0 + 0.14, 0], rot: [180, 0, 0], mat: 'joint', seg: 12, panel: 0 });
      b.cyl(0.05, 0.6, { r2: 0.01, at: [0, H + y0 + 0.62, 0], mat: 'gold', seg: 6, panel: 0 });
    }
    b.joint('helix', { at: [0, y0, 0], axis: 'y', spin: p.speed, hidden: true }, () => {
      const n = Math.round(10 + p.turns * 9), at = (t: number, s: number): V3 => { const a = t * p.turns * Math.PI * 2 + s * Math.PI, r = R * (0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, Math.max(0, 0.12 + t * 0.76)))); return [Math.cos(a) * r, t * H, Math.sin(a) * r]; };
      for (const s of [0, 1]) b.tube(Array.from({ length: n + 1 }, (_, i) => at(i / n, s)), 0.085, { mat: s ? 'white' : 'steel', smooth: false, seg: 7, panel: 0 });
      for (let i = 0; i < p.rungs; i++) {
        const t = (i + 0.5) / p.rungs, a = at(t, 0), c = at(t, 1);
        const m = (k: number): V3 => [a[0] * k, a[1], a[2] * k];
        b.tube([a, m(0.2)], 0.034, { mat: 'glow', smooth: false, seg: 5, panel: 0 });
        b.tube([c, [-a[0] * 0.2, a[1], -a[2] * 0.2]], 0.034, { mat: 'heat', smooth: false, seg: 5, panel: 0 });
        for (const q of [a, c]) b.sphere(0.115, { at: q, mat: 'gold', seg: 7, rows: 5, panel: 0 });
      }
    });
    b.beam({ at: [0, y0 - 0.02, 0], rot: [-90, 0, 0], r: 0.05, len: H + 0.05 });
    b.motes({ at: [0, y0 + H * 0.4, 0], r: R * 1.4, n: 14, rise: 1.2, color: 'glow' });
  },
});

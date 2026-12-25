import { definePart, greeble, range, strip, type V2 } from '#engine';

export const slit = definePart({
  id: 'engine.slit',
  kind: 'engine',
  name: 'ION BLADE ARRAY',
  blurb: 'A wall of light three decks tall and a hand thick. Silent until it is not.',
  tags: ['leviathan', 'alien'],
  stats: { mass: 44, thrust: 230, power: -90 },
  params: { width: range('Width', 3, 9, 5.4), banks: range('Banks', 1, 5, 3), depth: range('Depth', 0.8, 3, 1.5), sweep: range('Sweep', -1, 1.6, 0.6), louvres: range('Louvres', 4, 24, 14) },
  build(b, p) {
    const W = p.width, h = 0.62, H = p.banks * h + 0.36, D = p.depth, z = (x: number) => -D - p.sweep * (Math.abs(x) / (W / 2)) ** 1.4 * -1;
    // Swept wing-like housing: thick lips above and below each bank.
    const plan = (k: number): V2[] => [[-W / 2 * k, z(W / 2) + 0.02], [-W * 0.25 * k, z(W * 0.25)], [0, z(0)], [W * 0.25 * k, z(W * 0.25)], [W / 2 * k, z(W / 2) + 0.02], [W / 2 * k, Math.max(-0.5, z(W / 2) + 0.7)], [1.7, 0.15], [-1.7, 0.15], [-W / 2 * k, Math.max(-0.5, z(W / 2) + 0.7)]];
    for (let i = 0; i <= p.banks; i++) {
      const y = -H / 2 + 0.18 + i * h, edge = i === 0 || i === p.banks;
      b.prism(plan(edge ? 1 : 0.97), edge ? 0.34 : 0.2, { axis: 'y', at: [0, y, 0], mat: edge ? 'primary' : 'secondary', bevel: 0.06, panel: 0.6 });
    }
    b.prism(plan(0.94).map(([x, zz]) => [x, zz + 0.34] as V2), H - 0.3, { axis: 'y', mat: 'dark', bevel: 0, panel: 0 });
    for (let i = 0; i < p.banks; i++) {
      const y = -H / 2 + 0.18 + (i + 0.5) * h, n = p.louvres;
      for (let k = 0; k < n; k++) {
        const x = (((k + 0.5) / n) - 0.5) * W * 0.9, zz = z(x) + 0.3;
        b.box([((W * 0.9) / n) * 0.78, h * 0.3, 0.05], { at: [x, y, zz], mat: 'glow', bias: -0.5, bevel: 0, panel: 0 });
        b.box([0.05, h * 0.6, 0.34], { at: [x + (W * 0.45) / n, y, zz - 0.1], mat: 'joint', bevel: 0, panel: 0 });
      }
      const f = Math.max(3, Math.round(W));
      for (let k = 0; k < f; k++) { const x = (((k + 0.5) / f) - 0.5) * W * 0.86; b.flame({ at: [x, y, z(x) + 0.15], r: 0.2, len: 2.2 + (1 - Math.abs(x) / W) * 1.6, color: 'glow' }); }
    }
    b.mirror(() => {
      const x = W / 2;
      b.box([0.26, H + 0.24, 0.9], { at: [x, 0, z(x) + 0.42], mat: 'white', bevel: 0.06, panel: 0 });
      strip(b, [0.6, 0.06], { at: [x + 0.14, 0, z(x) + 0.42], rot: [0, 90, 0] });
      for (const s of [1, -1]) b.prism([[z(x) + 0.8, 0], [z(x) + 0.1, 0], [z(x) - 0.5, s * 0.75], [z(x) - 0.2, s * 0.8]], 0.12, { axis: 'x', at: [x, s * H * 0.5, 0], mat: 'primary', bevel: 0.03, panel: 0 });
      b.flare({ at: [x + 0.2, 0, z(x) + 0.2], r: 0.3, color: 'glow', blink: 0.6 });
      // Capacitor humps feeding the array from above.
      for (let i = 0; i < 2; i++) { const cx = W * (0.14 + i * 0.17); b.cyl(0.24, D * 0.66, { axis: 'z', at: [cx, H / 2 + 0.16, z(cx) + D * 0.46], seg: 10, bevel: 0.07, mat: 'joint', panel: 0 }); b.torus(0.25, 0.04, { axis: 'z', at: [cx, H / 2 + 0.16, z(cx) + D * 0.4], seg: 12, tube: 4, mat: 'gold', panel: 0 }); }
    });
    greeble(b, [Math.min(2.6, W * 0.4), D * 0.6], { at: [0, -H / 2 - 0.0, -D * 0.45], rot: [90, 0, 0], unit: 0.24, height: 0.2, density: 0.7 });
  },
});

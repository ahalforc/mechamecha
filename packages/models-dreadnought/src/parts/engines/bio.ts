import { definePart, range, squircle } from '#engine';

export const bio = definePart({
  id: 'engine.bio',
  kind: 'engine',
  name: 'SIPHON HEART',
  blurb: 'It inhales between burns. The crew time their sleep to it.',
  tags: ['alien'],
  stats: { mass: 40, thrust: 215, output: 60 },
  params: { lobes: range('Lobes', 1, 5, 3), size: range('Size', 0.6, 1.5, 1), petals: range('Petals', 4, 10, 7), tendrils: range('Tendrils', 0, 6, 4), reach: range('Tendril length', 1, 5, 2.6) },
  build(b, p) {
    const n = p.lobes, round = squircle(2.3, 18), spread = n === 1 ? 0 : 1.0 + n * 0.12;
    b.loft(round, [[0.2, 3.3, 2.0], [-0.4, 3.6, 2.3], [-1.0, 2.9, 2.0], [-1.5, 1.6, 1.3]], { axis: 'z', mat: 'primary', crease: 70, panel: 0.35 });
    for (let i = 0; i < 3; i++) b.loft(round, [[-0.15 - i * 0.34, 3.62 - i * 0.28, 2.3 - i * 0.1], [-0.3 - i * 0.34, 3.66 - i * 0.3, 2.34 - i * 0.12]], { axis: 'z', mat: 'secondary', panel: 0 });
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * spread, mid = Math.abs(i - (n - 1) / 2) < 0.3 && n > 1, k = p.size * (mid ? 1.25 : 0.95);
      b.group({ at: [x, mid ? 0.05 : -0.05, -0.8], rot: [0, -x * 9, 0] }, () => {
        // Muscular bulb with bands, then a mouth of petals that breathes.
        b.lathe([[0.5 * k, 0.3], [0.86 * k, -0.2], [0.92 * k, -0.7], [0.7 * k, -1.2], [0.52 * k, -1.45]], { axis: 'z', seg: 18, mat: 'secondary', crease: 70, panel: 0.4 });
        b.radial(6, () => b.tube([[0, 0.52 * k, 0.1], [0, 0.94 * k, -0.5], [0, 0.6 * k, -1.35]], 0.08 * k, { mat: 'white', seg: 5, steps: 3, panel: 0 }), { axis: 'z', start: 30 });
        b.torus(0.6 * k, 0.11 * k, { axis: 'z', at: [0, 0, -1.4], seg: 18, tube: 6, mat: 'joint', panel: 0 });
        b.sphere(0.5 * k, { at: [0, 0, -1.42], squash: [1, 1, 0.4], mat: 'heat', bias: -0.4, seg: 14, rows: 6, panel: 0 });
        b.radial(p.petals, (j) => b.joint(`petal${i}_${j}`, { at: [0, 0.6 * k, -1.4], axis: 'x', min: -40, max: 60, rest: 8, deploy: -14, sway: [7, 0.32, i * 0.2], hidden: true }, () =>
          b.blade([[0, -0.24 * k, 0.24 * k, 0.14], [0.5 * k, -0.3 * k, 0.3 * k, 0.1], [1.15 * k, -0.03, 0.03, 0.02]], { rot: [-90, 0, 0], mat: j % 2 ? 'primary' : 'tertiary', panel: 0 })), { axis: 'z' });
        b.flame({ at: [0, 0, -1.6], r: 0.44 * k, len: 3.4 * k });
      });
    }
    b.mirror(() => { for (let i = 0; i < 4; i++) b.sphere(0.13 - i * 0.02, { at: [1.72 - i * 0.12, 0.42 - i * 0.24, -0.35 - i * 0.24], mat: 'glow', bias: -0.7, seg: 8, rows: 5, panel: 0 }); });
    // Trailing feelers, each a chain of three slow joints.
    for (let i = 0; i < p.tendrils; i++) {
      const a = ((i + 0.5) / p.tendrils) * Math.PI * 2, L = p.reach / 3;
      const seg = (k: number): void => {
        if (k >= 3) { b.sphere(0.07, { mat: 'glow', seg: 7, rows: 5, panel: 0 }); return; }
        const r = 0.12 - k * 0.032;
        b.joint(`feeler${i}_${k}`, { at: k ? [0, 0, -L] : [Math.cos(a) * 1.55, Math.sin(a) * 0.95, -0.85], axis: [Math.sin(a + 0.6), -Math.cos(a + 0.6), 0], min: -50, max: 50, rest: k ? 4 : -16, sway: [9 + k * 3, 0.12, i * 0.23 - k * 0.16], hidden: true }, () => {
          b.cyl(r, L, { r2: r * 0.7, axis: 'z', at: [0, 0, -L / 2], rot: [180, 0, 0], seg: 7, mat: k % 2 ? 'primary' : 'secondary', panel: 0 });
          b.sphere(r * 1.15, { mat: 'joint', seg: 7, rows: 5, panel: 0 });
          seg(k + 1);
        });
      };
      seg(0);
    }
  },
});

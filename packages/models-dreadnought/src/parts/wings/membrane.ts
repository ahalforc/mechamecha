import { definePart, range, type V3 } from '#engine';

export const membrane = definePart({
  id: 'wing.membrane',
  kind: 'wing',
  name: 'VEIL FIN',
  blurb: 'Skin over fingers. It ripples toward sources of warmth.',
  tags: ['alien'],
  stats: { mass: 7, mobility: 24, sensors: 16 },
  params: { span: range('Span', 1.6, 8, 4.2), fingers: range('Fingers', 3, 8, 5), fan: range('Fan', 30, 120, 78, 1), scallop: range('Scallop', 0.05, 0.6, 0.3), cant: range('Cant', -80, 80, 12, 1) },
  build(b, p) {
    const n = p.fingers, S = p.span;
    const tip = (i: number): V3 => { const t = i / (n - 1), a = ((14 - t * p.fan) * Math.PI) / 180, l = S * (1 - 0.42 * t); return [Math.cos(a) * l, 0, Math.sin(a) * l]; };
    b.sphere(0.36, { squash: [1.2, 0.9, 1.6], mat: 'secondary', seg: 12, rows: 8, panel: 0 });
    b.joint('fold', { axis: 'z', min: -90, max: 90, rest: p.cant, deploy: p.cant * 0.5, sway: [7, 0.13, 0], label: 'Fold' }, () => {
      // Bones droop toward the tip, so the skin between them is a curved sheet.
      const at = (i: number, f: number): V3 => { const [x, , z] = tip(i); return [x * f, S * 0.12 * Math.sin(f * Math.PI * 0.8) - S * 0.05 * f * f + (i % 2 ? 0.05 : 0) * f, z * f - S * 0.06 * Math.sin(f * Math.PI)]; };
      const steps = 6;
      for (let i = 0; i < n; i++) {
        b.tube(Array.from({ length: steps + 1 }, (_, k) => at(i, k / steps)), 0.085 * (1 - (i / n) * 0.4), { mat: i ? 'primary' : 'white', seg: 6, steps: 2, panel: 0 });
        b.sphere(0.11, { at: at(i, 0.46), mat: 'joint', seg: 7, rows: 5, panel: 0 });
        const e = at(i, 1), q = at(i, 0.93);
        b.tube([q, e, [e[0] * 1.08, e[1] - 0.14, e[2] * 1.08 - 0.05]], 0.04, { mat: 'white', seg: 5, steps: 2, panel: 0 });
        if (i % 2 === 0) b.sphere(0.075, { at: [e[0], e[1] + 0.05, e[2]], mat: 'glow', bias: -0.4, seg: 6, rows: 4, panel: 0 });
      }
      for (let i = 0; i < n - 1; i++) {
        // Skin panel: rows run from root to a scalloped trailing hem.
        const grid = 4, rows = 6, s = { p: [] as number[], uv: [] as number[] };
        const v = (u: number, f: number): V3 => { const hem = 1 - p.scallop * Math.sin(u * Math.PI) * 0.8, a = at(i, f * hem * 0.97), c = at(i + 1, f * hem * 0.97); return [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u - Math.sin(u * Math.PI) * 0.1 * f, a[2] + (c[2] - a[2]) * u]; };
        const tri = (a: V3, c: V3, e: V3) => { s.p.push(...a, ...c, ...e); s.uv.push(a[0], a[2], c[0], c[2], e[0], e[2]); };
        for (const d of [0.015, -0.015]) for (let r = 0; r < rows; r++) for (let g = 0; g < grid; g++) {
          const o = (q: V3): V3 => [q[0], q[1] + d, q[2]];
          const A = o(v(g / grid, r / rows)), B = o(v((g + 1) / grid, r / rows)), C = o(v((g + 1) / grid, (r + 1) / rows)), D = o(v(g / grid, (r + 1) / rows));
          if (d > 0) { tri(A, B, C); tri(A, C, D); } else { tri(A, C, B); tri(A, D, C); }
        }
        // First triangle at the root is degenerate by design, the mesh sink tolerates it only if dropped here.
        const clean = { p: [] as number[], uv: [] as number[] };
        for (let t = 0; t < s.p.length / 9; t++) {
          const q = s.p.slice(t * 9, t * 9 + 9), ax = q[3]! - q[0]!, ay = q[4]! - q[1]!, az = q[5]! - q[2]!, bx = q[6]! - q[0]!, by = q[7]! - q[1]!, bz = q[8]! - q[2]!;
          if (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) > 1e-6) { clean.p.push(...q); clean.uv.push(...s.uv.slice(t * 6, t * 6 + 6)); }
        }
        b.solid(clean, { mat: 'tertiary', bias: i % 2 ? 0.2 : 0.7, panel: 0.35, circuit: 0.8, crease: 60 });
        b.tube([0.25, 0.5, 0.75].map((f) => { const q = v(0.5, f); return [q[0], q[1] + 0.03, q[2]] as V3; }), 0.018, { mat: 'glow', bias: -1, seg: 4, steps: 2, panel: 0 });
      }
    });
  },
});

import { antenna, definePart, hub, range, type V3 } from '#engine';

export const sail = definePart({
  id: 'wing.sail',
  kind: 'wing',
  name: 'SOLAR GALLEON SAIL',
  blurb: 'Three hectares of gold leaf on a boom. The rigging sings near a star.',
  tags: ['cathedral', 'industrial'],
  stats: { mass: 8, output: 60, armor: -10 },
  params: { span: range('Boom', 2, 8, 4.6), height: range('Hoist', 1.5, 8, 4.4), cells: range('Battens', 3, 9, 5), belly: range('Belly', 0, 1.4, 0.55), rake: range('Rake', -40, 60, 18, 1), fan: range('Fan', 0, 70, 46, 1), scallop: range('Scallop', 0, 0.5, 0.2) },
  build(b, p) {
    const S = p.span, H = p.height * 0.62, n = p.cells, lean = Math.tan((p.rake * Math.PI) / 180) * 0.6;
    b.box([0.34, 0.9, 1.2], { at: [0.02, 0, -0.1], mat: 'frame', bevel: 0.1, panel: 1 });
    hub(b, 0.28, 0.6, { rot: [0, 90, 0], at: [0.16, 0, 0] });
    b.joint('trim', { axis: 'x', min: -80, max: 80, rest: 0, deploy: 60, sway: [4, 0.04, 0], label: 'Trim' }, () => {
      b.cyl(0.13, S, { axis: 'x', at: [S / 2, 0, 0], r2: 0.07, seg: 8, mat: 'steel', panel: 0 });
      for (const t of [0.24, 0.52, 0.8]) b.cyl(0.17 - t * 0.05, 0.12, { axis: 'x', at: [S * t, 0, 0], seg: 8, mat: 'gold', panel: 0 });
      // Battens spring from the boom and fan outward, like a junk sail mirrored in still water.
      const foot = (u: number) => 0.34 + (S - 0.5) * u, reach = (u: number) => H * (0.62 + 0.38 * Math.sin(Math.PI * (0.18 + u * 0.72)));
      /** Sail surface: `u` 0..1 across the battens, `v` 0..1 from the boom to the hem, `s` upper or lower half. */
      const at = (u: number, v: number, s: 1 | -1): V3 => {
        const bay = u * n, k = Math.sin((bay - Math.floor(bay)) * Math.PI), a = ((u * 1.12 - 0.12) * p.fan * Math.PI) / 180;
        const l = reach(u) * v * (1 - p.scallop * k), y = Math.cos(a) * l + 0.06;
        return [foot(u) + Math.sin(a) * l * 0.8, y * s, p.belly * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.12)) * (0.5 + 0.5 * Math.sin(u * Math.PI)) + (k * 0.12 * p.height * 0.3 + 0.02) * Math.sin(v * Math.PI * 0.8) - y * lean];
      };
      const cols = 4, rows = 7;
      for (const s of [1, -1] as const) {
        for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
          // One course of foil: a strip of quads, seen from both sides. Courses touch, so no light leaks through.
          const q = { p: [] as number[], uv: [] as number[] };
          for (let c = 0; c < cols; c++) {
            const [ua, ub] = [(i + c / cols) / n, (i + Math.min((c + 1) / cols, 0.9999)) / n], [va, vb] = [j / rows, (j + 1) / rows];
            const g: V3[] = [at(ua, va, s), at(ub, va, s), at(ub, vb, s), at(ua, vb, s)];
            for (const d of [0.012, -0.012]) for (const m of d * s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const w = g[m]!; q.p.push(w[0], w[1], w[2] + d); q.uv.push(w[0], w[1]); }
          }
          const hem = j === rows - 1;
          b.solid(q, { mat: hem ? 'trim' : 'gold', bias: (hem ? 0 : 0.5 - j * 0.22) + ((i + j) % 2 ? -0.28 : 0) + b.rand(-0.12, 0.12), panel: 0.9, circuit: hem ? 0 : 0.5, crease: 50 });
        }
        // Battens, hem rope and the reef lines between them.
        for (let i = 0; i <= n; i++) {
          const u = Math.min(i / n, 1), line = [0, 0.25, 0.5, 0.75, 1, 1.07].map((v) => { const [x, y, z] = at(u, v, s); return [x, y, z + 0.02] as V3; });
          b.tube(line, 0.05 - 0.004 * n * 0.3, { mat: i % n ? 'steel' : 'white', seg: 5, smooth: false, panel: 0 });
          const e = line[5]!;
          b.box([0.11, 0.11, 0.11], { at: e, rot: [45, 0, 45], mat: i % 2 ? 'hazard' : 'glow', bevel: 0, panel: 0 });
        }
        b.tube(Array.from({ length: n * 4 + 1 }, (_, i) => at(i % 4 ? i / (n * 4) : Math.min(i / (n * 4), 1), 1, s)), 0.026, { mat: 'steel', seg: 4, smooth: false, panel: 0 });
        for (const f of [0.34, 0.68]) for (const d of [0.03, -0.03]) b.tube(Array.from({ length: n + 1 }, (_, i) => { const [x, y, z] = at(i / n, f, s); return [x, y, z + d * 1.4] as V3; }), 0.014, { mat: 'white', seg: 3, smooth: false, panel: 0 });
        // Standing rigging down to the outrigger spars.
        for (const u of [0.34, 0.7, 1]) b.tube([[0.12, 0, -0.62], at(Math.round(u * n) / n, 0.96, s)], 0.014, { mat: 'joint', seg: 3, smooth: false, panel: 0 });
      }
      antenna(b, 0.8, 0.026, { at: [S - 0.05, 0, 0], rot: [0, 0, -90], tip: true });
      b.sphere(0.14, { at: [S, 0, 0], mat: 'gold', seg: 8, rows: 6, panel: 0 });
      b.flare({ at: [S + 0.1, 0, 0], r: 0.3, color: 'glow', blink: 0.3 });
    });
  },
});

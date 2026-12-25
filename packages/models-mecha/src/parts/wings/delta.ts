import { definePart, hub, nozzle, range, toggle, type V2 } from '#engine';

export const deltaWing = definePart({
  id: 'wing.delta',
  kind: 'wing',
  name: 'DELTA JET',
  blurb: 'Interceptor wing with working ailerons and a very illegal afterburner.',
  tags: ['seraph', 'bastion'],
  stats: { mass: 5, thrust: 34, mobility: 14, armor: 4 },
  params: {
    span: range('Span', 1.6, 4.2, 3),
    chord: range('Chord', 0.7, 1.7, 1.3),
    rake: range('Rake', -0.6, 1.6, 0.7),
    canard: toggle('Lower winglet', true),
    pods: range('Pylons', 0, 3, 2),
    engine: toggle('Root engine', true),
  },
  build(b, p) {
    const S = p.span, c = p.chord, tip = p.rake;
    b.joint('wingYaw', { axis: 'y', min: -30, max: 80, rest: 6, deploy: 2, label: 'Wing sweep', sway: [0.8, 0.17, 0] }, () => {
      hub(b, 0.2, 0.36, { cap: 'gold' });
      b.joint('wingRoll', { axis: 'z', min: -60, max: 70, rest: 12, deploy: 2, label: 'Dihedral', sway: [0.8, 0.21, 0.2] }, () => {
        // Seen from the front: high leading edge, long raked tip, broken trailing edge.
        const lead = (x: number) => 0.42 * c + (tip + 0.5 * c) * Math.max(0, (x - 0.2) / (S - 0.2)) ** 1.15;
        const trail = (x: number) => -0.85 * c + (tip + 0.78 * c + 0.42 * c) * ((x - 0.2) / (S - 0.2));
        const poly = (x0: number, x1: number, a: number, d: number, n = 4): V2[] => {
          const at = (x: number, k: number) => trail(x) + (lead(x) - trail(x)) * k;
          const top = Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [x, at(x, d)] as const; });
          return [...top, [x1, at(x1, a)], [x0, at(x0, a)]];
        };
        b.prism(poly(0.16, S * 0.34, 0.2, 1), 0.24, { mat: 'primary', bevel: 0.06 });
        b.prism(poly(S * 0.3, S * 0.72, 0.3, 0.98), 0.17, { mat: 'primary', bevel: 0.05 });
        b.prism(poly(S * 0.72, S, 0.08, 0.98, 2), 0.13, { mat: 'tertiary', bevel: 0.04 });
        b.prism(poly(0.3, S * 0.96, 0.86, 1.07, 6), 0.21, { at: [0, 0, 0.0], mat: 'white', bevel: 0.05, panel: 0 });
        b.prism(poly(S * 0.24, S * 0.6, 0.46, 0.76), 0.24, { mat: 'secondary', bevel: 0.03, circuit: 0.7 });
        b.decal('number', [0.5 * c, 0.4 * c], { at: [S * 0.42, (lead(S * 0.42) + trail(S * 0.42)) / 2 + 0.12, 0.128], rot: [0, 0, 12], mat: 'white' });
        b.decal('emblem', [0.44 * c, 0.44 * c], { at: [S * 0.42, (lead(S * 0.42) + trail(S * 0.42)) / 2 + 0.12, -0.128], rot: [0, 180, 0], mat: 'white' });
        // Three ailerons hinged on the trailing edge.
        for (let i = 0; i < 3; i++) {
          const x0 = S * (0.1 + i * 0.21), x1 = S * (0.29 + i * 0.21), k = i ? 0.3 : 0.2;
          const y = (x: number) => trail(x) + (lead(x) - trail(x)) * k;
          const ang = Math.atan2(y(x1) - y(x0), x1 - x0) * 57.3, L = Math.hypot(x1 - x0, y(x1) - y(x0));
          b.joint(`aileron${i}`, { at: [x0, y(x0), 0], rot: [0, 0, ang], axis: 'x', min: -50, max: 50, rest: 0, deploy: i % 2 ? 24 : -20, sway: [7, 0.4, i * 0.27], label: `Aileron ${i + 1}` }, () => {
            b.cyl(0.05, L * 0.94, { axis: 'x', at: [L / 2, 0, 0], mat: 'joint', seg: 6, panel: 0 });
            b.prism([[0.03, -0.03], [L - 0.04, -0.03], [L - 0.1, -0.42 * c + i * 0.05], [0.12, -0.5 * c + i * 0.05]], 0.09, { mat: i === 1 ? 'hazard' : 'secondary', bevel: 0.03 });
          });
        }
        // Wingtip: fin, running light.
        b.prism([[S - 0.06, lead(S) - 0.5 * c], [S + 0.14, lead(S) - 0.3 * c], [S + 0.3, lead(S) + 0.5], [S + 0.04, lead(S) + 0.12]], 0.1, { mat: 'white', bevel: 0.03, panel: 0 });
        b.box([0.1, 0.24, 0.16], { at: [S + 0.1, lead(S) - 0.06, 0], rot: [0, 0, -14], mat: 'glow', bevel: 0.02, panel: 0 });
        b.flare({ at: [S + 0.12, lead(S), 0.05], r: 0.42, blink: 0.9 });
        for (let i = 0; i < p.pods; i++) {
          const x = S * (0.4 + i * 0.2), y = trail(x) + (lead(x) - trail(x)) * 0.42;
          b.box([0.07, 0.24, 0.2], { at: [x, y, -0.13], mat: 'joint', bevel: 0.01, panel: 0 });
          b.lathe([[0.03, -0.5], [0.085, -0.42], [0.085, 0.3], [0.05, 0.46], [0.003, 0.56]], { at: [x, y + 0.05, -0.28], rot: [0, 0, -8], seg: 8, mat: 'white', panel: 0 });
          b.box([0.3, 0.12, 0.02], { at: [x + 0.06, y - 0.36, -0.28], mat: 'hazard', bevel: 0, panel: 0 });
        }
        if (p.canard) b.prism([[0.1, -0.5 * c], [0.42, -0.62 * c], [S * 0.42, -1.5 * c], [S * 0.36, -1.62 * c], [0.16, -1.1 * c]], 0.12, { at: [0, 0, -0.1], mat: 'primary', bevel: 0.04 });
      });
      if (p.engine) b.group({ at: [0.34, -0.1, -0.32] }, () => {
        b.lathe([[0.16, 0.44], [0.25, 0.36], [0.27, -0.24], [0.22, -0.36]], { axis: 'z', seg: 12, mat: 'secondary' });
        b.torus(0.21, 0.04, { axis: 'z', at: [0, 0, 0.42], mat: 'gold', seg: 14, tube: 4, panel: 0 });
        nozzle(b, 0.24, 0.42, { at: [0, 0, -0.3], flame: 2.8, petals: 8 });
      });
    });
  },
});

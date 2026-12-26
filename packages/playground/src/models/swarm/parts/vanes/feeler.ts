import { definePart, range } from '#engine';

export const feeler = definePart({
  id: 'vane.feeler', kind: 'vane', name: 'GOSSAMER', blurb: 'Beats four hundred times a second. The humming is the worst part.',
  tags: ['insect'], stats: { thrust: 26, guard: 4, mass: 2, power: -6 },
  params: { span: range('Span', 1.4, 4.6, 3, 0.1), wings: range('Wings', 1, 3, 2), beat: range('Beat', 0.5, 9, 5, 0.1) },
  build(b, p) {
    b.sphere(0.22, { seg: 9, rows: 6, mat: 'secondary', panel: 0 });
    for (let i = 0; i < p.wings; i++) b.group({ rot: [0, 24 - i * -26, 0] }, () => b.joint(`beat${i}`, { axis: 'z', min: -70, max: 80, rest: 18, sway: [26, p.beat, i * 0.5], hidden: true }, () => {
      const s = p.span * (1 - i * 0.2), out = [[0.1, 0.05], [s * 0.4, 0.4], [s * 0.86, 0.34], [s, 0], [s * 0.8, -0.34], [s * 0.36, -0.3]] as const;
      b.prism(out, 0.03, { axis: 'y', mat: 'glass', bevel: 0, panel: 0 });
      b.tube([[0.1, 0.03, 0.08], [s * 0.4, 0.03, 0.4], [s * 0.86, 0.03, 0.34], [s, 0.03, 0]], 0.035, { mat: 'white', seg: 4, panel: 0 });
      for (const [x, z] of [[0.62, 0.3], [0.7, 0], [0.6, -0.28]] as const) b.tube([[0.1, 0.03, 0], [s * x, 0.03, z]], 0.02, { mat: 'glow', seg: 3, smooth: false, panel: 0 });
    }));
  },
});

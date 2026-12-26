import { definePart, range } from '#engine';

export const bladeVane = definePart({
  id: 'vane.blade', kind: 'vane', name: 'KNIFE VANE', blurb: 'For turning, mostly.',
  tags: ['machine', 'relic'], stats: { thrust: 22, armor: 6, mass: 5 },
  params: { span: range('Span', 1, 4, 2.4, 0.1), sweep: range('Sweep', -20, 70, 34), count: range('Blades', 1, 3, 2) },
  build(b, p) {
    b.sphere(0.24, { seg: 10, rows: 6, mat: 'joint', panel: 0 });
    for (let i = 0; i < p.count; i++) b.joint(`vane${i}`, { axis: 'z', min: -40, max: 60, rest: 16 - i * 34, sway: [2.4, 0.2, i * 0.3], label: `Blade ${i + 1}` }, () => {
      const s = p.span * (1 - i * 0.22);
      b.blade([[0, 0.36, 0.3, 0.14], [s * 0.6, 0.26, 0.24, 0.1], [s, 0.02, 0.05, 0.02]], { rot: [0, 90, -90 + 0], mat: 'primary', scale: [1, 1, 1] });
      b.group({ rot: [0, p.sweep, 0] }, () => { b.prism([[0.1, 0.24], [s, -0.06], [s * 0.96, -0.2], [0.1, -0.44]], 0.09, { axis: 'y', mat: i ? 'tertiary' : 'primary', bevel: 0.03 }); b.box([s * 0.7, 0.03, 0.05], { at: [s * 0.44, 0.06, 0.06], rot: [0, 11, 0], mat: 'glow', bevel: 0, panel: 0 }); });
    });
  },
});

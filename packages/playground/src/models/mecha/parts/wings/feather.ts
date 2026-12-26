import { definePart, hub, range, toggle } from '#engine';

export const feather = definePart({
  id: 'wing.feather',
  kind: 'wing',
  name: 'FEATHER ARRAY',
  blurb: 'Free-floating vector blades that fan out as output climbs.',
  tags: ['seraph'],
  stats: { mass: 3, thrust: 26, mobility: 12 },
  params: {
    count: range('Feathers', 2, 7, 5),
    length: range('Length', 0.8, 4.2, 3.2),
    spread: range('Fan', 6, 30, 15, 1),
    float: range('Gap', 0, 0.8, 0.3),
    light: toggle('Edge light', true),
  },
  build(b, p) {
    // Broad side to the front at rest: swept back, the fan is edge-on from the corner cameras.
    b.joint('wingYaw', { axis: 'y', min: -40, max: 70, rest: 4, deploy: 0, label: 'Wing sweep', sway: [2.5, 0.17, 0] }, () => {
      hub(b, 0.17, 0.3);
      const n = p.count, top = 46, low = top - (n - 1) * p.spread;
      // Emitter rail: the feathers ride on its field and never touch it.
      b.box([0.34, 0.16, 0.14], { at: [0.2, 0, 0], rot: [0, 0, (top + low) / 2], mat: 'joint', bevel: 0.03, panel: 0 });
      b.torus(0.42, 0.05, { axis: 'z', start: low - 10, arc: top - low + 20, band: [0.1, 0.12], seg: 44, mat: 'secondary', panel: 0 });
      b.torus(0.47, 0.02, { axis: 'z', start: low - 7, arc: top - low + 14, band: [0.03, 0.035], seg: 44, mat: p.light ? 'glow' : 'gold', bias: p.light ? -0.8 : 0, panel: 0 });
      for (let i = 0; i < n; i++) {
        const t = n > 1 ? i / (n - 1) : 0.5;
        const L = p.length * (1 - Math.abs(t - 0.3) * 0.55);
        // Elevation above horizontal, highest feather first.
        const rest = top - i * p.spread;
        b.joint(`feather${i}`, { axis: 'z', min: -180, max: 180, rest, deploy: rest * 1.3 + 8, sway: [1.6, 0.31, i * 0.13], hidden: true }, () => {
          b.group({ rot: [0, 0, -90], at: [0, 0, -0.05 * i] }, () => {
            const y = 0.5 + p.float * (0.5 + t * 0.5);
            // Hooked root, then a long vane that comes to an offset point.
            b.blade([[y, -0.02, 0.05, 0.04], [y + 0.16, -0.17, 0.13, 0.11], [y + 0.34, -0.11, 0.15, 0.11], [y + L * 0.62, -0.085, 0.15, 0.08], [y + L * 0.88, -0.03, 0.12, 0.05], [y + L, 0.08, 0.09, 0.01]], { mat: i % 2 ? 'primary' : 'white', panel: 0, flat: 0.3, ridge: 0.4 });
            b.prism([[-0.08, 0.1], [0.05, 0.07], [0.1, 0.3], [0.04, 0.44], [-0.07, 0.36]], 0.15, { at: [0, y, 0], mat: 'secondary', bevel: 0.03, panel: 0 });
            if (p.light) b.blade([[y + 0.5, 0.0, 0.036, 0.13], [y + L * 0.62, 0.006, 0.034, 0.096], [y + L * 0.86, 0.04, 0.052, 0.066]], { mat: 'glow', bias: -0.8, panel: 0, flat: 0.96 });
          });
        });
      }
    });
  },
});

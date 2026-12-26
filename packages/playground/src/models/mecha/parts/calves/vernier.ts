import { definePart, hub, nozzle, range, toggle } from '#engine';

/** Bell layouts: [x, y, scale]. */
const LAYOUT: readonly (readonly (readonly [number, number, number])[])[] = [
  [[0, 0, 1.3]],
  [[-0.2, 0, 1], [0.2, 0, 1]],
  [[-0.23, -0.1, 1], [0.23, -0.1, 1], [0, 0.24, 0.92]],
  [[-0.2, -0.18, 0.9], [0.2, -0.18, 0.9], [-0.2, 0.2, 0.9], [0.2, 0.2, 0.9]],
  [[0, 0.02, 1.15], [-0.32, -0.16, 0.72], [0.32, -0.16, 0.72], [-0.26, 0.28, 0.72], [0.26, 0.28, 0.72]],
];

export const vernierCalf = definePart({
  id: 'calf.vernier',
  kind: 'calf',
  name: 'HOPLITE VERNIERS',
  blurb: 'Cluster of small bells for very large jumps.',
  tags: ['seraph', 'bastion'],
  stats: { mass: 2, thrust: 30, mobility: 6 },
  params: {
    bells: range('Bells', 1, 5, 3),
    size: range('Bell size', 0.7, 1.5, 1),
    pitch: range('Pitch', -80, 10, -38, 1),
    shroud: toggle('Shroud', true),
  },
  build(b, p) {
    const k = p.size;
    b.box([0.4, 0.8, 0.24], { at: [0, 0.02, 0], mat: 'frame', bevel: 0.06, taper: [0.8, 0.9] });
    b.joint('gimbal', { at: [0, 0.02, -0.16], axis: 'x', min: -90, max: 30, rest: p.pitch, deploy: p.pitch + 22, sway: [2, 0.3, 0], label: 'Bell pitch' }, () => {
      hub(b, 0.13, 0.6, { cap: 'gold' });
      b.box([0.62 * k, 0.6 * k, 0.14], { at: [0, 0.02, -0.06], mat: 'joint', bevel: 0.05, panel: 0 });
      for (const [x, y, s] of LAYOUT[p.bells - 1]!) nozzle(b, 0.19 * k * s, 0.38 * k * s, { at: [x * k, y * k, -0.12], flame: 1.9 * s, petals: 6 });
      if (p.shroud) b.mirror(() => b.prism([[0.14, 0.36 * k], [-0.12, 0.42 * k], [-0.46 * k, 0.2 * k], [-0.36 * k, -0.24 * k], [-0.04, -0.36 * k], [0.14, -0.26 * k]], 0.08, { axis: 'x', at: [0.4 * k + 0.02, 0, 0], rot: [0, 8, 0], mat: 'primary', bevel: 0.03 }));
    });
    b.prism([[-0.24, 0.36], [0.24, 0.36], [0.18, 0.62], [0, 0.74], [-0.18, 0.62]], 0.16, { at: [0, 0.02, -0.06], mat: 'secondary', bevel: 0.05 });
  },
});

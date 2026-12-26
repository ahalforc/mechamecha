import { definePart, nozzle, range } from '#engine';

export const fang = definePart({
  id: 'hip.fang',
  kind: 'hip',
  name: 'FANG BINDER',
  blurb: 'Swept side binder that opens in combat mode.',
  tags: ['seraph'],
  stats: { mass: 1.5, thrust: 10, armor: 3 },
  params: { length: range('Length', 0.6, 2, 1.1), angle: range('Angle', -30, 80, 34, 1) },
  build(b, p) {
    const L = p.length;
    b.joint('binder', { axis: 'z', min: 0, max: 100, rest: p.angle, deploy: Math.min(100, p.angle + 28), label: 'Side binder', sway: [2, 0.21, 0.4] }, () => {
      b.box([0.2, 0.26, 0.34], { at: [0.04, 0, 0], mat: 'joint', panel: 0 });
      b.group({ rot: [16, 0, 0] }, () => {
        b.prism([[0.24, 0.2], [0.34, -0.1], [0.24, -L * 0.62], [-0.22, -L * 0.62], [-0.36, -0.1], [-0.2, 0.22]], 0.3, { axis: 'x', at: [0.18, 0, 0], mat: 'secondary', bevel: 0.08, circuit: 0.6 });
        b.blade([[-L * 1.7, -0.02, 0.0, 0.01], [-L * 1.2, -0.13, 0.12, 0.08], [-L * 0.5, -0.2, 0.2, 0.12], [-L * 0.3, -0.18, 0.18, 0.12]], { at: [0.18, 0, 0], rot: [0, 90, 0], mat: 'white', panel: 0, flat: 0.3 });
        nozzle(b, 0.1, 0.18, { at: [0.18, -0.1, -0.34], rot: [-30, 0, 0], flame: 0.8 });
      });
    });
  },
});

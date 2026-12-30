import { definePart, greeble, nozzle, range, toggle, vent } from '#engine';
import { ladder, ports, rail, slab } from '../_shapes.ts';

export const drydockBack = definePart({
  id: 'back.drydock',
  kind: 'back',
  name: 'DRYDOCK',
  blurb: 'A crane, a landing deck and a hangar for one mech. The mech has to duck.',
  tags: ['citadel'],
  stats: { mass: 20, armor: 16, thrust: 50, sensors: 8, output: 30 },
  params: { deck: range('Deck length', 0.8, 2.2, 1.4), jib: range('Crane', 0, 1.8, 1.1), swing: range('Crane angle', -80, 80, 34, 1), lights: toggle('Deck lights', true) },
  build(b, p) {
    const d = p.deck;
    slab(b, [2.2, 1.6, 0.8], { at: [0, -0.1, -0.36], mat: 'primary', cut: 0.14 });
    greeble(b, [1.7, 0.7], { at: [0, -0.4, -0.78], rot: [0, 180, 0], unit: 0.2, height: 0.16, lights: 0.2 });
    ports(b, 1.6, 12, { at: [0, 0.3, -0.785], rot: [0, 180, 0] });
    // Landing deck, held up from below.
    b.box([2.0, 0.1, d], { at: [0, 0.74, -0.3 - d / 2], mat: 'secondary', bevel: 0.03 });
    b.box([0.09, 0.02, d * 0.7], { at: [0, 0.8, -0.3 - d / 2], mat: 'white', bevel: 0, panel: 0 });
    b.torus(0.34, 0.03, { at: [0, 0.8, -0.3 - d / 2], mat: 'white', seg: 20, tube: 4, panel: 0 });
    rail(b, [[-0.97, 0.79, -0.3], [-0.97, 0.79, -0.28 - d], [0.97, 0.79, -0.28 - d], [0.97, 0.79, -0.3]], {});
    b.mirror(() => {
      b.prism([[-0.4, 0.7], [-0.28 - d * 0.86, 0.7], [-0.7, 0.1]], 0.1, { axis: 'x', at: [0.8, 0, 0], mat: 'joint', bevel: 0.02 });
      if (p.lights) for (const z of [0.2, 0.8]) b.box([0.05, 0.05, 0.05], { at: [0.9, 0.82, -0.3 - d * z], mat: 'light', bevel: 0, panel: 0 });
      nozzle(b, 0.3, 0.5, { at: [0.7, -0.86, -0.4], rot: [-72, 0, 0], flame: 2 });
      vent(b, [0.5, 0.6], { at: [1.1, -0.1, -0.4], rot: [0, 90, 0], slats: 6 });
    });
    ladder(b, 1.2, { at: [0.7, -0.5, -0.8], rot: [0, 180, 0] });
    if (p.jib > 0.05) b.group({ at: [0.72, 0.8, -0.5] }, () => {
      const l = 1.7 * p.jib;
      b.box([0.16, 1.0, 0.16], { at: [0, 0.5, 0], mat: 'hazard', bevel: 0.02 });
      b.group({ at: [0, 1.0, 0], rot: [0, p.swing + 180, 0] }, () => {
        b.box([0.26, 0.22, 0.34], { mat: 'white', bevel: 0.03, panel: 0 });
        b.box([0.1, 0.1, l + 0.4], { at: [0, 0.1, l / 2 - 0.2], mat: 'hazard', bevel: 0.01, panel: 0 });
        b.tube([[0, 0.4, 0], [0, 0.16, l * 0.9]], 0.012, { mat: 'dark', smooth: false, panel: 0 });
        b.box([0.2, 0.2, 0.2], { at: [0, 0.02, -0.34], mat: 'joint', bevel: 0.02, panel: 0 });
        b.tube([[0, 0.06, l * 0.86], [0, -0.5, l * 0.86]], 0.012, { mat: 'dark', smooth: false, panel: 0 });
        b.box([0.07, 0.09, 0.07], { at: [0, -0.53, l * 0.86], mat: 'hazard', bevel: 0.01, panel: 0 });
      });
    });
  },
});

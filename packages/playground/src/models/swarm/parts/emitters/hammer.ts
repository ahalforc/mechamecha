import { definePart, range } from '#engine';
import { mount } from './_mount.ts';

export const hammer = definePart({
  id: 'emitter.hammer', kind: 'emitter', name: 'JUDGE', blurb: 'They climb, they close up into a fist, and then they remember gravity.',
  tags: ['relic', 'machine', 'hammer'], stats: { firepower: 66, mass: 11, power: -36 },
  params: { width: range('Width', 0.5, 1.4, 0.9), weights: range('Weights', 2, 6, 3) },
  build(b, p) {
    const w = p.width;
    mount(b, 0.5);
    b.group({ at: [0, -0.6, 0] }, () => {
      for (let i = 0; i < p.weights; i++) b.joint(`weight${i}`, { at: [0, -0.2 - i * 0.42, 0], slide: 'y', min: -0.6, max: 0.2, rest: 0, sway: [0.06, 0.5, i / p.weights], hidden: true }, () => {
        const k = w * (0.7 + i * 0.16);
        b.cyl(k, 0.28, { seg: 6, mat: i % 2 ? 'primary' : 'secondary', bevel: 0.05 });
        b.torus(k * 0.96, 0.05, { axis: 'y', seg: 6, tube: 4, mat: 'gold', panel: 0 });
      });
      b.cyl(0.1, p.weights * 0.44 + 0.4, { seg: 8, at: [0, -p.weights * 0.21, 0], mat: 'glow', panel: 0 });
      b.cyl(w * 0.5, 0.5, { r2: 0.03, seg: 6, at: [0, -p.weights * 0.42 - 0.4, 0], rot: [180, 0, 0], mat: 'white', panel: 0 });
    });
  },
});

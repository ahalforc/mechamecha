import { definePart, hose, range, toggle, vent } from '#engine';
import { ladder, ports, rail, slab } from '../_shapes.ts';

export const stacksBack = definePart({
  id: 'back.stacks',
  kind: 'back',
  name: 'POWER STATION',
  blurb: 'Four chimneys and a boiler house. On a cold morning you can see it from the next valley.',
  tags: ['titan'],
  stats: { mass: 18, armor: 12, thrust: 60, output: 60 },
  params: { stacks: range('Chimneys', 1, 3, 2, 1), height: range('Height', 0.7, 1.7, 1.1), lean: range('Lean', 0, 40, 16, 1), crew: toggle('Gangways', true) },
  build(b, p) {
    slab(b, [1.9, 1.7, 0.9], { at: [0, 0, -0.42], mat: 'primary', cut: 0.18 });
    slab(b, [1.3, 0.9, 0.5], { at: [0, -0.2, -0.86], mat: 'secondary', cut: 0.12 });
    vent(b, [0.9, 0.5], { at: [0, -0.2, -1.12], rot: [0, 180, 0], slats: 6, glow: 'heat' });
    ports(b, 1.0, 8, { at: [0, 0.52, -0.89], rot: [0, 180, 0] });
    b.mirror(() => {
      for (let i = 0; i < p.stacks; i++) {
        const h = 1.7 * p.height * (1 - i * 0.2);
        b.group({ at: [0.34 + i * 0.4, 0.7, -0.5 - i * 0.12], rot: [-p.lean, 0, -6 - i * 8] }, () => {
          b.cyl(0.2, h, { r2: 0.16, at: [0, h / 2, 0], mat: 'secondary', seg: 14, panel: 0.8 });
          b.pipe(0.21, 0.13, 0.16, { at: [0, h, 0], mat: 'joint', seg: 14, panel: 0 });
          b.cyl(0.19, 0.12, { at: [0, h * 0.72, 0], mat: 'hazard', seg: 14, panel: 0 });
          b.cyl(0.12, 0.03, { at: [0, h * 0.97, 0], mat: 'heat', seg: 12, panel: 0 });
          b.flame({ at: [0, h * 0.96, 0], rot: [90, 0, 0], r: 0.13, len: 0.9, always: true });
          ladder(b, h * 0.8, { at: [0, 0.05, -0.2], rot: [0, 180, 0], mat: 'white' });
        });
      }
      b.cyl(0.24, 1.3, { at: [0.96, -0.1, -0.62], mat: 'joint', seg: 14, bevel: 0.1 });
      hose(b, [0.96, 0.5, -0.6], [0.8, 0.7, -0.1], [0.14, 0.2, 0], 0.07, 'gold');
      // Not made to fly, only to land.
      b.group({ at: [0.6, -0.86, -0.6], rot: [-62, 0, 0] }, () => { b.lathe([[0.18, 0], [0.24, -0.16], [0.36, -0.5], [0.32, -0.5], [0.16, -0.1]], { axis: 'z', seg: 14, mat: 'joint', panel: 0 }); b.cyl(0.18, 0.02, { axis: 'z', at: [0, 0, -0.22], mat: 'heat', seg: 12, panel: 0 }); b.flame({ at: [0, 0, -0.3], r: 0.24, len: 2.2 }); });
    });
    if (p.crew) rail(b, [[-0.8, 0.86, -0.84], [0.8, 0.86, -0.84]], {});
  },
});

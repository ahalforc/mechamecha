import { definePart, range, strip } from '#engine';
import { hover } from './_hover.ts';

export const hailerGun = definePart({
  id: 'gun.hailer', kind: 'gun', name: 'HAILER', blurb: 'Six short barrels that go around. What it lacks in manners it makes up for in number.',
  tags: ['strix', 'templar', 'warden'], stats: { firepower: 36, power: -24, mass: 1 },
  params: { barrels: range('Barrels', 3, 8, 6, 1), length: range('Barrel', 0.6, 1.6, 0.95), drum: range('Drum', 0.7, 1.4, 1) },
  build(b, p) {
    hover(b, { back: 0.62, r: 0.18 }, () => {
      b.loft([[-0.5, -0.24], [-0.24, -0.5], [0.24, -0.5], [0.5, -0.24], [0.5, 0.24], [0.24, 0.5], [-0.24, 0.5], [-0.5, 0.24]], [[-0.56, 0.22, 0.24], [-0.3, 0.4, 0.42], [0.2, 0.42, 0.44], [0.36, 0.32, 0.34]], { axis: 'z', mat: 'primary', panel: 0.5 });
      b.prism([[-0.4, 0.2], [0.1, 0.24], [0.4, 0.34], [0.2, 0.42], [-0.4, 0.34]], 0.12, { axis: 'x', mat: 'secondary', bevel: 0.03 });
      b.cyl(0.19 * p.drum, 0.26, { axis: 'x', at: [0, -0.28, -0.1], mat: 'secondary', seg: 14, bevel: 0.03 });
      b.cyl(0.1 * p.drum, 0.29, { axis: 'x', at: [0, -0.28, -0.1], mat: 'gold', seg: 10, bevel: 0.02 });
      b.joint('spin', { at: [0, 0, 0.3], axis: 'z', fireSpin: 1500, hidden: true }, () => {
        b.radial(p.barrels, () => b.pipe(0.036, 0.02, p.length, { axis: 'z', at: [0, 0.105, p.length / 2], seg: 7, mat: 'steel' }), { axis: 'z' });
        for (const t of [0.3, 0.86]) b.cyl(0.15, 0.05, { axis: 'z', at: [0, 0, p.length * t], mat: 'joint', seg: 12, bevel: 0.01 });
      });
      b.mirror(() => strip(b, [0.3, 0.028], { at: [0.215, 0.02, -0.04], rot: [0, 90, 0] }));
      b.muzzle({ at: [0, 0.1, 0.32 + p.length], shot: 'bolt', rate: 11, size: 0.26, color: 'heat' });
    });
  },
});

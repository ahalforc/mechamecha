import { definePart, hose, range, toggle, vent } from '#engine';
import { cradle, slab } from '../_shapes.ts';

export const rotary = definePart({
  id: 'weapon.rotary',
  kind: 'weapon',
  name: 'HAILMAKER',
  blurb: 'Six tank guns in a ring. The belt is fed from a truck that somebody parked inside.',
  tags: ['titan', 'bulwark', 'gun'],
  stats: { mass: 22, firepower: 60, mobility: -5 },
  params: { length: range('Barrel length', 1.6, 3.2, 2.3), barrels: range('Barrels', 3, 8, 6, 1), drum: toggle('Shell drum', true) },
  build(b, p) {
    const y = -0.98, L = p.length;
    cradle(b, 0.56);
    slab(b, [0.94, 0.9, 1.4], { at: [0, y, -0.1], mat: 'primary', cut: 0.16 });
    b.cyl(0.5, 0.4, { axis: 'z', at: [0, y, 0.76], mat: 'secondary', seg: 18, bevel: 0.05, panel: 0 });
    b.joint('spin', { at: [0, y, 0.9], axis: 'z', fireSpin: 420, spin: 0, hidden: true }, () => {
      b.cyl(0.12, L, { axis: 'z', at: [0, 0, L / 2], mat: 'joint', seg: 8, panel: 0 });
      b.radial(p.barrels, () => { b.pipe(0.105, 0.06, L, { axis: 'z', at: [0, 0.3, L / 2], mat: 'steel', seg: 8, panel: 0 }); }, { axis: 'z' });
      for (const z of [0.4, 0.94]) b.cyl(0.43, 0.09, { axis: 'z', at: [0, 0, L * z], mat: 'frame', seg: 18, bevel: 0.02, panel: 0 });
    });
    b.muzzle({ at: [0, y + 0.3, 0.9 + L], shot: 'shell', rate: 4, size: 1.6, color: 'heat' });
    if (p.drum) { b.cyl(0.46, 0.62, { axis: 'z', at: [0.62, y - 0.2, -0.2], mat: 'secondary', seg: 16, bevel: 0.05 }); hose(b, [0.62, y + 0.24, -0.1], [0.2, y + 0.4, 0.3], [0.1, 0.3, 0], 0.09, 'gold'); }
    vent(b, [0.5, 0.4], { at: [0, y, -0.82], rot: [0, 180, 0], slats: 4, glow: 'heat' });
    b.decal('stripes', [0.8, 0.16], { at: [-0.475, y, 0.1], rot: [0, -90, 0], mat: 'hazard' });
  },
});

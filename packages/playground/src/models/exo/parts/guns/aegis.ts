import { definePart, range, toggle } from '#engine';
import { hover } from './_hover.ts';

export const aegisGun = definePart({
  id: 'gun.aegis', kind: 'gun', name: 'AEGIS', blurb: 'Not a gun. It drifts along beside you with one idea in its head, which is to be in the way.',
  tags: ['gryphon', 'templar', 'warden', 'guard'], stats: { armor: 24, firepower: 10, power: -24, mass: 2 },
  params: { size: range('Size', 0.7, 1.5, 1), petals: range('Petals', 3, 7, 5, 1), dome: toggle('Field', true) },
  build(b, p) {
    hover(b, { back: 0.3, r: 0.2, size: p.size }, () => {
      b.loft([[-0.5, 0.36], [-0.44, -0.1], [0, -0.5], [0.44, -0.1], [0.5, 0.36], [0, 0.5]], [[0.0, 0.62, 0.9], [0.1, 0.72, 1.04], [0.2, 0.42, 0.62], [0.24, 0.14, 0.2]], { axis: 'z', mat: 'primary', crease: 30 });
      b.radial(p.petals, (i) => b.joint(`petal${i}`, { at: [0, 0.3, 0.04], axis: 'x', min: -60, max: 60, rest: -8, deploy: 16, hidden: true }, () => b.prism([[-0.16, 0], [0.16, 0], [0.22, 0.32], [0, 0.6], [-0.22, 0.32]], 0.05, { mat: 'white', bevel: 0.02 })), { axis: 'z', start: 180 / p.petals });
      b.torus(0.3, 0.03, { axis: 'z', at: [0, 0, 0.13], mat: 'gold', seg: 24, tube: 4 });
      b.sphere(0.1, { at: [0, 0, 0.24], mat: 'energy', seg: 10, rows: 6 });
      if (p.dome) b.shield({ at: [0, 0, -0.3], r: 1.15, arc: 56 });
      b.muzzle({ at: [0, 0, 0.34], shot: 'bolt', rate: 1.4, size: 0.4 });
    });
  },
});

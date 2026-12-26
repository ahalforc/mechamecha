import { barrel, definePart, range, strip } from '#engine';
import { hover } from './_hover.ts';

export const needleGun = definePart({
  id: 'gun.needle', kind: 'gun', name: 'NEEDLE', blurb: 'The first gun everybody gets. It asks for very little and it never misses a day.',
  tags: ['templar', 'warden', 'strix', 'light'], stats: { firepower: 22, power: -14, mass: 1 },
  params: { length: range('Barrel', 0.7, 2, 1.25), size: range('Size', 0.8, 1.4, 1), fins: range('Fins', 0, 4, 3, 1) },
  build(b, p) {
    hover(b, { back: 0.56, r: 0.15, size: p.size }, () => {
      b.prism([[-0.5, 0.06], [-0.3, 0.16], [0.3, 0.14], [0.5, 0.04], [0.36, -0.13], [-0.34, -0.12]], 0.2, { axis: 'x', mat: 'primary', bevel: 0.05 });
      b.prism([[-0.2, 0.18], [0.24, 0.17], [0.34, 0.08], [-0.24, 0.08]], 0.1, { axis: 'x', mat: 'secondary', bevel: 0.02 });
      b.joint('kick', { slide: 'z', min: -0.4, max: 0.1, recoil: -0.16, hidden: true }, () => barrel(b, 0.045, p.length, { at: [0, 0, 0.3], rings: 1 }));
      b.radial(p.fins, () => b.prism([[-0.5, 0.1], [-0.2, 0.12], [-0.36, 0.34], [-0.62, 0.36]], 0.03, { axis: 'x', mat: 'white', bevel: 0.01 }), { axis: 'z', start: 60 });
      strip(b, [0.24, 0.025], { at: [0.102, 0.02, 0], rot: [0, 90, 0] });
      b.muzzle({ at: [0, 0, 0.34 + p.length], shot: 'bolt', rate: 5, size: 0.32 });
    });
  },
});

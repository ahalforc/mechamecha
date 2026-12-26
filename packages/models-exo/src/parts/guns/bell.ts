import { definePart, range, toggle } from '#engine';
import { hover } from './_hover.ts';

export const bellGun = definePart({
  id: 'gun.bell', kind: 'gun', name: 'PASSING BELL', blurb: 'It tolls, and what is in front of it falls over. For whom, is none of its concern.',
  tags: ['archon', 'moroi', 'templar'], stats: { firepower: 46, power: -32, mass: 2 },
  params: { size: range('Size', 0.7, 1.4, 1), flare: range('Flare', 0.7, 1.5, 1), chains: toggle('Yoke', true) },
  build(b, p) {
    hover(b, { back: 0.62, r: 0.2, size: p.size }, () => {
      const f = p.flare;
      // Lies on its side with the mouth ahead.
      b.lathe([[0.04, -0.5], [0.16, -0.46], [0.24, -0.3], [0.27, 0.0], [0.34 * f, 0.26], [0.47 * f, 0.42], [0.5 * f, 0.5], [0.43 * f, 0.5], [0.3 * f, 0.28], [0.21, 0.0], [0.18, -0.3], [0.04, -0.36]], { axis: 'z', seg: 22, mat: 'gold', crease: 40 });
      for (const [z, r] of [[-0.22, 0.262], [0.1, 0.3]] as const) b.torus(r, 0.022, { axis: 'z', at: [0, 0, z], mat: 'primary', seg: 22, tube: 4 });
      b.joint('clapper', { at: [0, 0, -0.3], axis: 'x', min: -30, max: 30, sway: [6, 0.8, 0], recoil: 16, hidden: true }, () => { b.cyl(0.025, 0.6, { axis: 'z', at: [0, 0, 0.3], mat: 'steel', seg: 6 }); b.sphere(0.09, { at: [0, 0, 0.62], mat: 'energy', seg: 10, rows: 6 }); b.flare({ at: [0, 0, 0.66], r: 0.26, color: 'energy' }); });
      if (p.chains) b.mirror(() => { b.prism([[-0.4, 0.0], [-0.1, 0.12], [0.12, 0.05], [0.12, -0.05], [-0.1, -0.12]], 0.06, { axis: 'x', at: [0.31, 0, 0], mat: 'secondary', bevel: 0.02 }); b.cyl(0.07, 0.12, { axis: 'x', at: [0.33, 0, 0], mat: 'steel', seg: 10, bevel: 0.02 }); });
      b.muzzle({ at: [0, 0, 0.6], shot: 'pulse', rate: 0.8, size: 0.6 });
    });
  },
});

import { definePart, range, toggle, vent } from '#engine';
import { sample } from '../weapons/_kit.ts';
import { saddle } from './_saddle.ts';

export const twinGatling = definePart({
  id: 'forearm.twin-gatling',
  kind: 'forearm',
  name: 'CHATTERBOX',
  blurb: 'Two short rotary guns with a shared drum and no indoor voice.',
  tags: ['bastion', 'gun'],
  stats: { mass: 5, firepower: 24, heat: 10 },
  params: {
    length: range('Barrel length', 0.5, 2.2, 1.05),
    bore: range('Bore', 0.7, 1.5, 1),
    split: range('Spacing', 0.7, 1.5, 1),
    drum: toggle('Belt drum', true),
  },
  build(b, p) {
    const L = p.length, s = 0.19 * p.split, R = 0.095 * p.bore;
    saddle(b, () => {
      b.prism([[-0.56, -0.2], [-0.4, 0.3], [0.34, 0.36], [0.5, 0.2], [0.5, -0.24], [0.2, -0.34], [-0.4, -0.3]], 0.34, { axis: 'x', at: [0.24, 0, 0], mat: 'primary', bevel: 0.07 });
      b.prism([[-0.3, -0.1], [-0.2, 0.18], [0.2, 0.2], [0.3, -0.12]], 0.1, { axis: 'x', at: [0.41, 0, 0], mat: 'secondary', bevel: 0.03 });
      vent(b, [0.36, 0.2], { at: [0.24, 0.02, -0.52], rot: [0, 180, 0], slats: 2 });
      if (p.drum) {
        b.cyl(0.3, 0.3, { axis: 'x', at: [0.32, 0.04, -0.6], mat: 'tertiary', seg: 12, bevel: 0.05 });
        b.cyl(0.15, 0.36, { axis: 'x', at: [0.32, 0.04, -0.6], mat: 'gold', seg: 8, bevel: 0.03, panel: 0 });
      }
      for (const k of [1, -1]) {
        b.joint(k > 0 ? 'recoilA' : 'recoilB', { at: [0.28, s * k, 0.48], slide: 'z', min: -0.2, max: 0.1, rest: 0, recoil: -0.08, hidden: true }, () => {
          b.cyl(R + 0.07, 0.24, { axis: 'z', at: [0, 0, 0.1], mat: 'hazard', seg: 10, bevel: 0.03, panel: 0 });
          b.joint(k > 0 ? 'barrelsA' : 'barrelsB', { at: [0, 0, 0.2], axis: 'z', fireSpin: 1600 * k, hidden: true }, () => {
            b.radial(4, () => b.cyl(0.05 * p.bore, L, { axis: 'z', at: [0, R, L / 2], mat: 'steel', seg: 5, panel: 0 }), { axis: 'z' });
            for (const t of sample(1, (i) => 0.5 + i * 0.44)) b.cyl(R + 0.06 * p.bore, 0.09, { axis: 'z', at: [0, 0, L * t], mat: 'joint', seg: 10, bevel: 0.02, panel: 0 });
          });
          b.muzzle({ at: [0, 0, L + 0.3], shot: 'shell', rate: 11, delay: k > 0 ? 0 : 0.045, size: 0.5, color: 'heat' });
        });
      }
    }, { len: 0.95 });
  },
});

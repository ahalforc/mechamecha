import { definePart, lens, range, strip } from '#engine';
import { hover } from './_hover.ts';

export const lanternGun = definePart({
  id: 'gun.lantern', kind: 'gun', name: 'LANCE LANTERN', blurb: 'Point it at a thing and there is a line between you and it, and then there is less of the thing.',
  tags: ['strix', 'archon', 'gryphon'], stats: { firepower: 52, power: -36, mass: 2 },
  params: { prongs: range('Prongs', 2, 6, 3, 1), length: range('Prong length', 0.8, 2.2, 1.45), open: range('Opening', 0, 24, 7, 1) },
  build(b, p) {
    const l = p.length;
    hover(b, { back: 0.66, r: 0.22 }, () => {
      b.loft([[-0.5, -0.24], [-0.24, -0.5], [0.24, -0.5], [0.5, -0.24], [0.5, 0.24], [0.24, 0.5], [-0.24, 0.5], [-0.5, 0.24]], [[-0.6, 0.18, 0.18], [-0.34, 0.42, 0.42], [0.06, 0.46, 0.46], [0.2, 0.36, 0.36]], { axis: 'z', mat: 'secondary' });
      b.radial(p.prongs, (i) => b.joint(`prong${i}`, { at: [0, 0.18, -0.1], axis: 'x', min: -40, max: 20, rest: 0, deploy: -p.open, hidden: true }, () => {
        b.prism([[-0.3, 0], [-0.1, 0.12], [l * 0.7, 0.05], [l, -0.12], [l * 0.7, -0.05], [0.1, -0.06]], 0.13, { axis: 'x', mat: 'primary', bevel: 0.035 });
        b.prism([[0, 0.1], [l * 0.5, 0.07], [l * 0.4, 0.13], [0.06, 0.16]], 0.05, { axis: 'x', mat: 'gold', bevel: 0.01 });
        b.box([0.05, 0.02, l * 0.55], { at: [0, -0.06, l * 0.42], mat: 'glow', bevel: 0 });
      }), { axis: 'z', start: 0 });
      lens(b, 0.13, { at: [0, 0, 0.24], mat: 'gold' });
      b.orb({ at: [0, 0, 0.5], r: 0.11 });
      strip(b, [0.2, 0.026], { at: [0.235, 0, -0.14], rot: [0, 90, 0] });
      b.muzzle({ at: [0, 0, 0.5], shot: 'beam', rate: 0.7, size: 0.26 });
    });
  },
});

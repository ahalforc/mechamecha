import { definePart, range, strip, toggle } from '#engine';
import { sweep } from '../_shapes.ts';
import { hover } from './_hover.ts';

export const arbalestGun = definePart({
  id: 'gun.arbalest', kind: 'gun', name: 'ARBALEST', blurb: 'A crossbow with the string taken out and a magnet put in. One bolt at a time, and one is plenty.',
  tags: ['gryphon', 'templar', 'moroi'], stats: { firepower: 46, power: -30, mass: 1 },
  params: { limbs: range('Limbs', 0.6, 1.6, 1), length: range('Rail', 1, 2.4, 1.7), curl: range('Curl', 0, 1.6, 0.8), bolt: toggle('Loaded', true) },
  build(b, p) {
    const l = p.length, w = p.limbs;
    hover(b, { back: 0.66, r: 0.16 }, () => {
      b.prism([[-0.6, 0.08], [-0.4, 0.14], [l - 0.4, 0.06], [l - 0.3, -0.02], [0.2, -0.12], [-0.5, -0.12]], 0.16, { axis: 'x', mat: 'primary', bevel: 0.04 });
      b.mirror(() => {
        b.box([0.03, 0.05, l * 0.9], { at: [0.05, 0.1, l * 0.36], mat: 'steel', bevel: 0.01 });
        sweep(b, [[0.05, 0.02, l * 0.56, 0.06, 0.05], [0.4 * w, 0.04, l * 0.6, 0.055, 0.045], [0.78 * w, 0.03, l * 0.44, 0.04, 0.035], [0.96 * w, 0.02, l * 0.44 - 0.3 + 0.3 * p.curl, 0.006]], { mat: 'white', seg: 7, steps: 4 });
        b.sphere(0.05, { at: [0.78 * w, 0.03, l * 0.44], mat: 'energy', seg: 7, rows: 5 });
        b.beam({ at: [0.78 * w, 0.03, l * 0.44], rot: [0, 180 + (Math.atan2(0.78 * w, l * 0.44 + 0.1) * 180) / Math.PI, 0], r: 0.014, len: Math.hypot(0.78 * w, l * 0.44 + 0.1), color: 'energy' });
      });
      b.box([0.24, 0.12, 0.2], { at: [0, 0.02, l * 0.54], mat: 'gold', bevel: 0.04 });
      if (p.bolt) { b.beam({ at: [0, 0.12, -0.06], r: 0.03, len: l * 0.86, color: 'glow' }); b.blade([[0, -0.05, 0.05, 0.03], [0.22, 0, 0, 0.004]], { at: [0, 0.12, l * 0.8], rot: [90, 0, 0], mat: 'steel' }); }
      strip(b, [0.36, 0.025], { at: [0.085, 0, 0.1], rot: [0, 90, 0] });
      b.muzzle({ at: [0, 0.12, l - 0.1], shot: 'bolt', rate: 1.1, size: 0.95 });
    });
  },
});

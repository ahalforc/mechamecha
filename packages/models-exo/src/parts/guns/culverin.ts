import { definePart, range, strip, toggle } from '#engine';
import { hover } from './_hover.ts';

export const culverinGun = definePart({
  id: 'gun.culverin', kind: 'gun', name: 'CULVERIN', blurb: 'A cannon off a wall, with a dragon’s mouth. It drinks most of a small core and says thank you once.',
  tags: ['warden', 'templar'], stats: { firepower: 68, power: -46, mass: 4, mobility: -2 },
  params: { length: range('Barrel', 1.2, 3, 2), bore: range('Bore', 0.7, 1.5, 1), maw: toggle('Dragon', true) },
  build(b, p) {
    const l = p.length, r = 0.15 * p.bore;
    hover(b, { back: 0.72, r: 0.24 }, () => {
      b.box([0.42, 0.4, 0.8], { at: [0, 0, -0.26], mat: 'primary', bevel: 0.08 });
      b.prism([[-0.62, 0.2], [0.1, 0.24], [0.3, 0.14], [0.2, 0.34], [-0.5, 0.36]], 0.22, { axis: 'x', mat: 'secondary', bevel: 0.04 });
      b.mirror(() => { b.cyl(0.15, 0.12, { axis: 'x', at: [0.25, -0.02, -0.12], mat: 'gold', seg: 14, bevel: 0.03 }); strip(b, [0.26, 0.028], { at: [0.215, 0.1, -0.36], rot: [0, 90, 0] }); });
      b.joint('kick', { slide: 'z', min: -0.8, max: 0.1, recoil: -0.5, hidden: true }, () => {
        b.lathe([[r * 1.3, 0], [r * 1.45, 0.14], [r * 1.2, 0.3], [r * 1.02, l * 0.7], [r * 1.12, l * 0.82], [r * 1.5, l * 0.94], [r * 1.5, l], [r * 0.9, l], [r * 0.8, l * 0.8], [r * 0.8, 0]], { axis: 'z', seg: 16, mat: 'steel', crease: 30 });
        for (const t of [0.24, 0.5, 0.74]) b.torus(r * 1.16, 0.03, { axis: 'z', at: [0, 0, l * t], mat: 'gold', seg: 16, tube: 4 });
        if (p.maw) {
          b.prism([[l * 0.8, r * 0.9], [l * 0.96, r * 1.9], [l * 1.16, r * 1.7], [l * 1.2, r * 1.2], [l * 1.0, r * 1.1]], r * 1.9, { axis: 'x', mat: 'gold', bevel: 0.03 });
          b.prism([[l * 0.82, -r * 0.9], [l * 0.98, -r * 1.6], [l * 1.12, -r * 1.4], [l * 1.0, -r * 1.05]], r * 1.7, { axis: 'x', mat: 'gold', bevel: 0.03 });
          b.mirror(() => { b.prism([[l * 0.9, r * 1.5], [l * 0.74, r * 2.6], [l * 0.98, r * 1.9]], 0.05, { axis: 'x', at: [r * 0.7, 0, 0], rot: [0, 0, -12], mat: 'gold', bevel: 0.015 }); b.sphere(0.035, { at: [r * 0.9, r * 1.55, l * 1.02], mat: 'heat', seg: 6, rows: 4 }); });
        }
        b.muzzle({ at: [0, 0, l * 1.1], shot: 'shell', rate: 0.55, size: 0.8, color: 'heat' });
      });
    });
  },
});

import { definePart, range, toggle } from '#engine';
import { hover } from './_hover.ts';

export const votiveGun = definePart({
  id: 'gun.votive', kind: 'gun', name: 'VOTIVE BLADES', blurb: 'Swords that were given to a shrine and did not want to stay. They spit light along their edges.',
  tags: ['moroi', 'archon', 'warden', 'light'], stats: { firepower: 30, power: -20, mass: 1, mobility: 2 },
  params: { count: range('Blades', 2, 5, 3, 1), length: range('Length', 0.8, 2.2, 1.5), spread: range('Spread', 0.5, 1.8, 1), lit: toggle('Lit fuller', true) },
  build(b, p) {
    const n = p.count, l = p.length;
    hover(b, { back: 0.44, r: 0.16 }, () => {
      b.sphere(0.12, { at: [0, 0, -0.2], mat: 'dark', seg: 10, rows: 6 });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.PI / 2, r = 0.26 * p.spread;
        b.joint(`blade${i}`, { at: [Math.cos(a) * r, Math.sin(a) * r, 0], slide: 'z', min: -0.6, max: 0.4, sway: [0.05, 0.4, i / n], recoil: -0.24, hidden: true }, () => b.group({ rot: [0, 0, (a * 180) / Math.PI - 90] }, () => b.group({ rot: [90, 0, 0] }, () => {
          b.blade([[0, -0.07, 0.07, 0.05], [l * 0.7, -0.055, 0.055, 0.04], [l, 0, 0, 0.004]], { mat: 'steel', flat: 0.3 });
          if (p.lit) b.box([0.025, l * 0.6, 0.055], { at: [0, l * 0.36, 0], taper: [0.4, 1], mat: 'glow', bevel: 0 });
          b.box([0.28, 0.05, 0.08], { mat: 'gold', bevel: 0.015 });
          b.cyl(0.028, 0.26, { at: [0, -0.15, 0], mat: 'dark', seg: 6 });
          b.sphere(0.045, { at: [0, -0.3, 0], mat: 'gold', seg: 6, rows: 4 });
          b.muzzle({ at: [0, l, 0], rot: [-90, 0, 0], shot: 'bolt', rate: 2.2, delay: (i / n) * 0.45, size: 0.4 });
        })));
      }
    });
  },
});

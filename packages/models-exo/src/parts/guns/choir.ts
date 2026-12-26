import { definePart, range, toggle } from '#engine';
import { hover } from './_hover.ts';

export const choirGun = definePart({
  id: 'gun.choir', kind: 'gun', name: 'CHOIR', blurb: 'Organ pipes. Every note is a thread of light that already knows where it is going.',
  tags: ['archon', 'gryphon'], stats: { firepower: 40, power: -28, mass: 1, sensors: 3 },
  params: { pipes: range('Pipes', 3, 9, 6, 1), length: range('Length', 0.8, 2, 1.35), arc: range('Arc', 60, 220, 150, 1), rose: toggle('Rose window', true) },
  build(b, p) {
    const n = p.pipes;
    hover(b, { back: 0.5, r: 0.19 }, () => {
      b.torus(0.34, 0.05, { axis: 'z', start: 90 - p.arc / 2 - 12, arc: p.arc + 24, at: [0, -0.12, 0.05], mat: 'white', seg: 28, tube: 5 });
      b.torus(0.34, 0.03, { axis: 'z', start: 90 - p.arc / 2 - 6, arc: p.arc + 12, at: [0, -0.12, 0.3], mat: 'gold', seg: 28, tube: 4 });
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1) - 0.5, a = ((90 + t * p.arc) * Math.PI) / 180, l = p.length * (1 - Math.abs(t) * 0.8);
        b.group({ at: [Math.cos(a) * 0.34, Math.sin(a) * 0.34 - 0.12, -0.2] }, () => {
          b.pipe(0.06, 0.04, l, { axis: 'z', at: [0, 0, l / 2], seg: 9, mat: 'gold' });
          b.cyl(0.02, 0.08, { r2: 0.06, axis: 'z', at: [0, 0, -0.03], mat: 'gold', seg: 9 });
          b.box([0.05, 0.03, 0.1], { at: [0, 0.055, l * 0.4], mat: 'dark', bevel: 0 });
          b.cyl(0.035, 0.02, { axis: 'z', at: [0, 0, l - 0.05], mat: 'glow', seg: 8 });
          b.muzzle({ at: [0, 0, l], shot: 'homing', rate: 0.75, delay: ((i * 5) % n) * 0.16, size: 0.34 });
        });
      }
      if (p.rose) { b.cyl(0.17, 0.05, { axis: 'z', at: [0, -0.12, 0.05], mat: 'energy', seg: 12 }); b.radial(6, () => b.box([0.02, 0.19, 0.07], { at: [0, 0.09, 0], mat: 'gold', bevel: 0 }), { axis: 'z' }); }
      b.mirror(() => b.blade([[0, -0.06, 0.06, 0.04], [0.3, -0.1, 0.08, 0.04], [0.72, 0.04, 0.06, 0.006]], { at: [0.28, -0.24, -0.1], rot: [0, 0, -108], mat: 'white' }));
    });
  },
});

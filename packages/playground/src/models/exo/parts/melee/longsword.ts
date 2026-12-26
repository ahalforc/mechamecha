import { choice, definePart, range, toggle } from '#engine';
import { grip, slash } from './_kit.ts';

export const longsword = definePart({
  id: 'melee.longsword', kind: 'melee', name: 'OATHKEEPER', blurb: 'A sword. Straight, honest, and hot enough down the middle to go through a tank.',
  tags: ['templar', 'warden', 'gryphon', 'moroi', 'blade'], stats: { mass: 1, firepower: 34 },
  params: { length: range('Blade length', 2.4, 5.6, 4.1), width: range('Blade width', 0.6, 1.8, 1), guard: choice('Guard', ['cross', 'wings', 'ring'], 'cross'), lit: toggle('Energised', true) },
  build(b, p) {
    const L = p.length, w = 0.17 * p.width;
    grip(b, -0.5, 0.42, { band: 'gold', n: 6 });
    b.sphere(0.12, { at: [0, 0, -0.58], squash: [0.7, 1, 1], mat: 'gold', seg: 10, rows: 6, panel: 0 });
    if (p.guard === 'cross') { b.box([0.13, 1.25, 0.12], { at: [0, 0, 0.48], mat: 'gold', bevel: 0.04, panel: 0 }); for (const s of [-1, 1]) b.sphere(0.085, { at: [0, 0.63 * s, 0.48], mat: 'gold', seg: 8, rows: 5, panel: 0 }); }
    if (p.guard === 'wings') for (const s of [1, -1]) b.group({ scale: [1, s, 1] }, () => b.prism([[0.38, 0], [0.42, 0.5], [0.72, 0.86], [0.62, 0.5], [0.72, 0.36], [0.62, 0.2], [0.66, 0]], 0.1, { axis: 'x', mat: 'gold', bevel: 0.03, panel: 0 }));
    if (p.guard === 'ring') { b.torus(0.26, 0.045, { axis: 'z', at: [0, 0, 0.48], mat: 'gold', seg: 20, tube: 5, panel: 0 }); b.box([0.1, 0.9, 0.1], { at: [0, 0, 0.48], mat: 'secondary', bevel: 0.03, panel: 0 }); }
    b.prism([[0.44, 0.2], [0.8, 0.12], [0.8, -0.12], [0.44, -0.2]], 0.15, { axis: 'x', mat: 'secondary', bevel: 0.03, panel: 0 });
    b.group({ rot: [90, 0, 0] }, () => b.group({ rot: [0, 90, 0] }, () => {
      b.blade([[0.56, -w, w, 0.1], [L * 0.8, -w * 0.82, w * 0.82, 0.075], [L * 0.94 + 0.3, -w * 0.62, w * 0.62, 0.05], [L + 0.56, 0, 0, 0.004]], { mat: 'steel', bias: 0.3, flat: 0.34, panel: 0 });
      b.box([w * 0.42, L * 0.7, 0.115], { at: [0, 0.76 + L * 0.35, 0], taper: [0.45, 0.7], mat: p.lit ? 'glow' : 'frame', bevel: 0, panel: 0 });
      if (p.lit) b.beam({ at: [0, 0.8, 0], rot: [-90, 0, 0], r: w * 0.5, len: L * 0.78, color: 'glow', deployed: true });
    }));
    slash(b, L + 0.56, 'glow', 'sword');
  },
});

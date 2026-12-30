import { bolts, definePart, range, toggle, vent } from '#engine';
import { haft, line, slash } from '../_shapes.ts';

export const cleaver = definePart({
  id: 'weapon.cleaver',
  kind: 'weapon',
  name: 'KEELCUTTER',
  blurb: 'Cut from the bow plate of a dreadnought, and sharpened on another one.',
  tags: ['bulwark', 'paladin', 'blade'],
  stats: { mass: 18, firepower: 68, mobility: -3 },
  params: { length: range('Blade', 4, 6.8, 5.4), width: range('Width', 0.75, 1.4, 1), notch: toggle('Notch', true), hot: toggle('Heated edge', true) },
  build(b, p) {
    const L = p.length, w = p.width;
    haft(b, -1.4, 0.7, 0.11);
    b.prism([[0.5, -0.3], [0.94, -0.52 * w], [1.02, 0.42], [0.5, 0.26]], 0.46, { axis: 'x', mat: 'secondary', bevel: 0.07 });
    // Slab of a blade: straight back, cutting side below, point cut off at an angle.
    const top = 0.34 * w, low = -0.62 * w;
    b.prism([[0.8, top * 0.8], [L - 0.9, top], [L, low * 0.3], [L - 0.24, low], [1.0, low * 0.92]], 0.2, { axis: 'x', mat: 'steel', bevel: 0.05, panel: 0.8 });
    b.prism([[1.1, low * 0.72], [L - 0.36, low * 0.76], [L - 0.28, low * 1.08], [1.02, low * 1.02]], 0.09, { axis: 'x', mat: p.hot ? 'heat' : 'white', bevel: 0.03, panel: 0 });
    b.prism([[0.9, top * 0.9], [L * 0.62, top * 1.02], [L * 0.56, top * 0.3], [1.0, top * 0.1]], 0.28, { axis: 'x', mat: 'primary', bevel: 0.05 });
    if (p.notch) b.box([0.24, 0.34 * w, 0.3], { at: [0, top * 0.94, L * 0.74], rot: [30, 0, 0], mat: 'dark', bevel: 0.03, panel: 0 });
    b.mirror(() => {
      bolts(b, [[-1.3, top * 0.6], [-1.9, top * 0.62], [-2.5, top * 0.64]], 0.05, { at: [0.145, 0, 0], rot: [0, 90, 0] });
      b.group({ at: [0.15, 0, 0], rot: [0, 90, 0] }, () => line(b, [-1.0, top * 0.22], [-L * 0.55, top * 0.38], 0, { w: 0.05 }));
      b.decal('code', [0.9, 0.24], { at: [0.106, low * 0.3, L * 0.7], rot: [0, 90, 0], mat: 'dark' });
    });
    vent(b, [0.3, 0.3], { at: [0, 0.5, 0.78], rot: [-90, 0, 0], slats: 3, glow: p.hot ? 'heat' : 'dark' });
    slash(b, L, 'cleave');
  },
});

import { definePart, range, strip, toggle } from '#engine';
import { grip, slash } from './_kit.ts';

export const katar = definePart({
  id: 'melee.katar', kind: 'melee', name: 'PUNCHLINE', blurb: 'A blade with a handle across it. You do not swing it. You arrive.',
  tags: ['strix', 'gryphon', 'blade'], stats: { mass: 1, firepower: 21, mobility: 6 },
  params: { length: range('Blade length', 1.2, 3.4, 2.2), width: range('Blade width', 0.7, 1.6, 1), split: toggle('Three blades', false), lit: toggle('Lit core', true) },
  build(b, p) {
    const L = p.length, w = 0.24 * p.width;
    grip(b, -0.28, 0.28, { band: 'gold', n: 4, r: 0.056 });
    // Two bars run back along the wrist.
    b.mirror(() => b.prism([[-0.5, 0.06], [0.5, 0.09], [0.5, -0.09], [-0.5, -0.06]], 0.05, { axis: 'x', at: [0.17, 0, 0], mat: 'steel', bevel: 0.015, panel: 0 }));
    b.box([0.42, 0.42 * p.width, 0.14], { at: [0, 0, 0.48], mat: 'gold', bevel: 0.05, panel: 0 });
    b.group({ rot: [90, 0, 0] }, () => b.group({ rot: [0, 90, 0] }, () => {
      b.blade([[0.52, -w, w, 0.13], [L * 0.5, -w * 0.76, w * 0.76, 0.1], [L * 0.86 + 0.4, -w * 0.42, w * 0.42, 0.07], [L + 0.52, 0, 0, 0.006]], { mat: 'steel', bias: 0.3, panel: 0 });
      if (p.split) for (const s of [1, -1]) b.blade([[0.5, -0.05, 0.05, 0.06], [L * 0.5, -0.05, 0.05, 0.05], [L * 0.7, 0, 0, 0.005]], { at: [s * w * 1.1, 0, 0], rot: [0, 0, -s * 12], mat: 'steel', panel: 0 });
      if (p.lit) for (const z of [0.066, -0.066]) strip(b, [w * 0.3, L * 0.5], { at: [0, 0.6 + L * 0.26, z] });
    }));
    slash(b, L + 0.52, p.lit ? 'glow' : 'energy', 'reaper');
  },
});

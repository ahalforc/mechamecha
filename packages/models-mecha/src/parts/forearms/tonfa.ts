import { definePart, hub, range, strip, toggle } from '#engine';
import { edge, sample, type Cut } from '../weapons/_kit.ts';
import { saddle } from './_saddle.ts';

export const tonfa = definePart({
  id: 'forearm.tonfa',
  kind: 'forearm',
  name: 'GRAM',
  blurb: 'Three slabs of blade in one sheath, hung from the elbow. The arm is the handle.',
  tags: ['fenrir', 'blade'],
  stats: { mass: 4, firepower: 30, armor: 5, mobility: 2 },
  params: {
    length: range('Blade length', 1.8, 5, 3.4),
    width: range('Blade width', 0.6, 1.6, 1),
    layers: range('Layers', 1, 3, 3, 1),
    back: range('Back blade', 0, 1.6, 0.8),
    lit: toggle('Lit seams', true),
  },
  build(b, p) {
    const L = p.length, w = p.width;
    saddle(b, () => {
      hub(b, 0.26, 0.3, { at: [0.2, 0, -0.5], cap: 'gold' });
      b.cyl(0.33, 0.12, { axis: 'x', at: [0.2, 0, -0.5], mat: 'tertiary', seg: 18, bevel: 0.03, panel: 0 });
      b.torus(0.24, 0.03, { axis: 'x', at: [0.275, 0, -0.5], mat: 'glow', seg: 18, tube: 4, panel: 0 });
      b.joint('tonfaTurn', { at: [0.32, 0, -0.5], axis: 'x', min: -200, max: 200, rest: 5, deploy: 0, label: 'Blade swing' }, () => {
        b.joint('tonfaSlide', { slide: 'z', min: -1.4, max: 0.6, rest: -0.5, deploy: 0.1, label: 'Blade slide' }, () => {
          b.muzzle({ at: [0, 0, 0.9], shot: 'slash', len: L - 0.5, rate: 2, color: 'glow', style: 'reaper' });
          // Each slab is longer and thinner than the one that lies over it.
          for (let i = p.layers - 1; i >= 0; i--) {
            const l = L * (1 - i * 0.17), x = i * 0.055, k = w * (1 - i * 0.12);
            for (const s of i ? [-1, 1] : [1]) edge(b, [[-0.2 - (1 - i * 0.3) * p.back, 0.06, 0.03, 0.05, 0.03], [0.1, 0.0, 0.2 * k, 0.24 * k, 0.09], [l * 0.3, -0.06, 0.34 * k, 0.24 * k, 0.1], [l * 0.7, -0.04, 0.27 * k, 0.17 * k, 0.08], [l + 0.2, 0.06, 0.012, 0.02, 0.015]], { at: [s * x, 0, 0], mat: i === 0 ? 'steel' : i === 1 ? 'primary' : 'tertiary', bias: i === 0 ? 0.5 : 0.1, ridge: 0.5, flat: 0.24, spine: 0.3 });
          }
          if (p.lit) edge(b, sample(5, (t): Cut => { const f = 0.2 + t * 0.6; return [L * f, -0.05, (0.35 - f * 0.1) * w, (-0.29 + f * 0.09) * w, 0.045]; }), { mat: 'glow', bias: -0.6, ridge: 0.9, spine: 1 });
          b.prism([[-0.24, -0.2 * w], [-0.3, 0.2 * w], [0.3, 0.28 * w], [L * 0.36, 0.16 * w], [L * 0.3, -0.1 * w], [0.3, -0.24 * w]], 0.24, { axis: 'x', at: [0.03, 0, 0], mat: 'secondary', bevel: 0.05, panel: 0.6 });
          strip(b, [0.6, 0.04], { at: [0.16, 0.02, L * 0.16], rot: [0, 90, 0] });
        });
      });
    }, { len: 0.8 });
  },
});

import { definePart, hub, range, toggle } from '#engine';
import { edge, sample, type Cut } from '../weapons/_kit.ts';
import { saddle } from './_saddle.ts';

export const foldingBlade = definePart({
  id: 'forearm.folding-blade',
  kind: 'forearm',
  name: 'MANTIS LEAF',
  blurb: 'Rides past the elbow in peace. Snaps over the knuckles in combat mode.',
  tags: ['oni', 'seraph', 'blade'],
  stats: { mass: 2, firepower: 18, mobility: 2 },
  params: {
    length: range('Blade length', 1.2, 4, 2.5),
    width: range('Blade width', 0.6, 1.8, 1),
    curve: range('Curve', -0.6, 1, 0.45),
    lit: toggle('Hot edge', true),
  },
  build(b, p) {
    const L = p.length, w = p.width;
    saddle(b, () => {
      b.prism([[-0.5, -0.16], [-0.36, 0.14], [0.3, 0.2], [0.72, 0.12], [0.8, -0.12], [0.3, -0.2]], 0.16, { axis: 'x', at: [0.13, 0, 0], mat: 'primary', bevel: 0.05 });
      b.box([0.1, 0.12, 0.5], { at: [0.22, 0.02, -0.14], mat: 'secondary', bevel: 0.03, panel: 0 });
      hub(b, 0.18, 0.34, { at: [0.26, 0, 0.6], cap: 'gold' });
      b.joint('bladeSwing', { at: [0.32, 0, 0.6], axis: 'x', min: -200, max: 200, rest: 176, deploy: 4, label: 'Blade swing' }, () => {
        b.box([0.14, 0.3 * w, 0.42], { at: [0, 0, 0.1], mat: 'secondary', bevel: 0.04, panel: 0 });
        b.muzzle({ shot: 'slash', len: L, rate: 0.95, color: p.lit ? 'glow' : 'energy', style: 'reaper' });
        const y = (t: number) => p.curve * t * t * L * 0.2;
        edge(b, [...sample(7, (t): Cut => [0.1 + L * t * 0.94, y(t), (0.3 - 0.06 * t + 0.05 * Math.sin(t * 3)) * w, 0.13 * w * (1 - t * 0.5), 0.12 - t * 0.04]), [0.12 + L, y(1) + 0.06 * w, 0.01, 0.02, 0.02]], { mat: 'steel', bias: 0.4, ridge: 0.7, flat: 0.1, spine: 0.4 });
        if (p.lit) edge(b, sample(7, (t): Cut => [0.3 + L * t * 0.82, y(0.08 + t * 0.84), (0.305 - 0.06 * t + 0.05 * Math.sin(t * 3)) * w, (-0.245 + 0.055 * t) * w, 0.05]), { mat: 'glow', bias: -0.7, ridge: 0.9, spine: 1 });
        b.prism([[0.0, 0.0], [0.1, 0.2 * w], [L * 0.44, 0.13 * w + y(0.44)], [L * 0.52, 0.02 + y(0.5)]], 0.17, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0 });
      });
    });
  },
});

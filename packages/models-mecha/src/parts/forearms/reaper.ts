import { definePart, hub, piston, range, toggle } from '#engine';
import { edge, sample, type Cut } from '../weapons/_kit.ts';
import { saddle } from './_saddle.ts';

export const reaperBlade = definePart({
  id: 'forearm.reaper',
  kind: 'forearm',
  name: 'RED HARVEST',
  blurb: 'As long as the machine that wears it is tall. Stands folded up behind the arm until somebody runs.',
  tags: ['ravager', 'blade'],
  stats: { mass: 6, firepower: 38, mobility: -1, power: -8 },
  params: {
    length: range('Blade length', 2.4, 6.4, 4.4),
    width: range('Blade width', 0.6, 1.7, 1),
    curve: range('Curve', -0.4, 1.4, 0.7),
    teeth: range('Back teeth', 0, 7, 4, 1),
    glass: toggle('Burning blade', true),
  },
  build(b, p) {
    const L = p.length, w = p.width;
    saddle(b, () => {
      b.prism([[-0.6, -0.2], [-0.5, 0.18], [0.2, 0.24], [0.66, 0.14], [0.74, -0.16], [0.1, -0.24]], 0.18, { axis: 'x', at: [0.14, 0, 0], mat: 'primary', bevel: 0.05, panel: 0 });
      hub(b, 0.22, 0.4, { at: [0.28, 0, 0.44], cap: 'tertiary' });
      piston(b, [0.3, 0.12, -0.5], [0.3, 0.2, 0.36], 0.06);
      // Rest: the blade stands up past the elbow. Combat: over the fist and forward.
      b.joint('reaperTurn', { at: [0.4, 0, 0.44], axis: 'x', min: -200, max: 200, rest: 168, deploy: 3, label: 'Blade swing' }, () => {
        b.muzzle({ at: [0, 0, 0.3], shot: 'slash', len: L - 0.3, rate: 1.8, color: 'glow', style: 'reaper' });
        b.prism([[-0.3, -0.18], [-0.36, 0.16], [0.2, 0.32 * w], [0.86, 0.2 * w], [0.7, -0.14], [0.1, -0.28 * w]], 0.22, { axis: 'x', mat: 'secondary', bevel: 0.05, panel: 0 });
        const y = (t: number) => p.curve * L * (0.2 * t * t - 0.09 * Math.sin(t * Math.PI));
        const cut = (t: number): Cut => [0.24 + (L - 0.24) * t, y(t), (0.34 + 0.12 * Math.sin(t * 2.7)) * (1 - t) ** 0.4 * w + 0.004, 0.17 * (1 - t) ** 0.5 * w + 0.004, 0.13 * (1 - t * 0.8) + 0.006];
        edge(b, sample(11, cut), { mat: p.glass ? 'energy' : 'steel', bias: p.glass ? -0.9 : 0.3, ridge: 0.62, flat: 0.12, spine: 0.4 });
        // Black back, broken into barbs.
        edge(b, sample(9, (t): Cut => { const f = t * 0.8, c = cut(f); return [c[0], c[1], -0.05 * w, c[3] + 0.05 * w * (1 - f), c[4] + 0.035]; }), { mat: 'primary', ridge: 0.5, flat: 0.4, spine: 0.6 });
        for (let i = 0; i < p.teeth; i++) {
          const f = 0.12 + (i / Math.max(1, p.teeth)) * 0.62, c = cut(f), s = (1 - f * 0.7) * w;
          b.prism([[c[0] - 0.05, c[1] + c[3] - 0.02], [c[0] + 0.24 * s, c[1] + c[3]], [c[0] - 0.24 * s, c[1] + c[3] + 0.3 * s]], 0.07, { axis: 'x', mat: 'primary', bevel: 0.015, panel: 0 });
        }
        edge(b, sample(11, (t): Cut => { const f = 0.04 + t * 0.92, c = cut(f); return [c[0], c[1], c[2] + 0.012, -c[2] + 0.06 * (1 - f * 0.6), 0.05 * (1 - f * 0.6)]; }), { mat: 'glow', bias: -0.4, ridge: 0.9, spine: 1 });
        if (p.glass) b.flare({ at: [0, y(0.5), L * 0.5], r: 0.5 });
      });
    }, { len: 0.9 });
  },
});

import { definePart, range, toggle } from '#engine';
import { type Cut, edge, grip, sample, slash } from './_kit.ts';

export const dagger = definePart({
  id: 'melee.dagger', kind: 'melee', name: 'WHISPER', blurb: 'Sold in pairs. It has to be close, and it would like that.',
  tags: ['strix', 'moroi', 'archon', 'blade'], stats: { mass: 1, firepower: 19, mobility: 7 },
  params: { length: range('Blade length', 0.9, 2.8, 1.7), hook: range('Belly', 0, 1.4, 0.7), lit: toggle('Lit edge', true) },
  build(b, p) {
    const L = p.length, z0 = 0.38;
    grip(b, -0.34, 0.32, { band: 'gold', n: 4, r: 0.056 });
    b.torus(0.1, 0.03, { axis: 'x', at: [0, 0, -0.46], mat: 'steel', seg: 14, tube: 4, panel: 0 });
    b.prism([[0.3, 0.16], [0.42, 0.24], [0.44, -0.2], [0.3, -0.3], [0.32, -0.1]], 0.13, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0 });
    const y = (t: number) => 0.16 * p.hook * Math.sin(t * 3.4);
    edge(b, [...sample(8, (t): Cut => [z0 + L * t * 0.94, y(t), (0.12 + 0.05 * Math.sin(t * 2.8) * p.hook) * (1 - t * 0.2), 0.08 * (1 - t * 0.5), 0.08 - t * 0.03]), [z0 + L, y(1) + 0.03, 0.006, 0.015, 0.01] as Cut], { mat: 'steel', bias: 0.4, ridge: 0.66, flat: 0.1, spine: 0.4 });
    if (p.lit) edge(b, sample(8, (t): Cut => { const f = 0.05 + t * 0.86, e = (0.12 + 0.05 * Math.sin(f * 2.8) * p.hook) * (1 - f * 0.2); return [z0 + L * f * 0.94, y(f), e + 0.007, -e + 0.035, 0.036]; }), { mat: 'glow', bias: -0.6, ridge: 0.9, spine: 1 });
    slash(b, z0 + L, p.lit ? 'glow' : 'energy', 'twin');
  },
});

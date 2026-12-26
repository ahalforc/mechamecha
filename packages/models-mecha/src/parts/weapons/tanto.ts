import { choice, definePart, range, toggle } from '#engine';
import { edge, grip, sample, slash, type Cut } from './_kit.ts';

export const tanto = definePart({
  id: 'weapon.tanto',
  kind: 'weapon',
  name: 'SECOND OPINION',
  blurb: 'Short, light and always sold in pairs. Fit one in each hand and they start to argue.',
  tags: ['wraith', 'oni', 'fenrir', 'blade'],
  stats: { mass: 1, firepower: 20, mobility: 11 },
  params: {
    length: range('Blade length', 1.2, 3.4, 2.2),
    width: range('Blade width', 0.6, 1.5, 1),
    shape: choice('Shape', ['tanto', 'kris', 'hook'], 'tanto'),
    ring: toggle('Ring pommel', true),
    lit: toggle('Lit edge', true),
  },
  build(b, p) {
    const L = p.length, w = p.width, z0 = 0.46, n = 14;
    grip(b, -0.44, 0.4, { mat: 'dark', band: 'secondary' });
    if (p.ring) b.torus(0.15, 0.035, { axis: 'x', at: [0, 0, -0.58], mat: 'steel', seg: 16, tube: 6, panel: 0 });
    b.prism([[0.36, -0.24 * w], [0.36, 0.2 * w], [0.5, 0.26 * w], [0.6, 0.12], [0.6, -0.14], [0.5, -0.32 * w]], 0.18, { axis: 'x', mat: 'primary', bevel: 0.04, panel: 0 });
    const y = (t: number) => (p.shape === 'kris' ? 0.1 * Math.sin(t * 13) * (1 - t * 0.5) : p.shape === 'hook' ? -0.5 * t * t * t * L * 0.4 : 0.05 * t * t * L);
    const cut = (t: number): Cut => [z0 + L * t, y(t), (0.21 - 0.03 * t) * w, 0.12 * w, 0.12 - 0.04 * t];
    // A chisel tip: the edge turns up sharply to the spine.
    edge(b, [...sample(n, (t) => cut(t * (p.shape === 'tanto' ? 0.86 : 0.8))), [z0 + L, y(1) + 0.09 * w, 0.008, 0.02, 0.015]], { mat: 'steel', bias: 0.4, ridge: 0.68, flat: 0.1, spine: 0.5 });
    if (p.lit) edge(b, sample(n, (t): Cut => { const [z, yy, e, , k] = cut(0.06 + t * 0.76); return [z, yy, e + 0.01, -e + 0.05 * w, k * 0.5]; }), { mat: 'glow', bias: -0.6, ridge: 0.9, spine: 1 });
    b.prism([[0.5, 0.02], [0.6, 0.15 * w], [0.5 + L * 0.44, 0.13 * w + y(0.44)], [0.5 + L * 0.5, 0.04 + y(0.5)]], 0.15, { axis: 'x', mat: 'secondary', bevel: 0.025, panel: 0 });
    slash(b, z0 + L, p.lit ? 'glow' : 'energy', 'twin');
  },
});

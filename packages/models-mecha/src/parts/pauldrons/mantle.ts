import { definePart, range, toggle, type PartBuilder } from '#engine';
import { lerp, shell } from '../arms/_shapes.ts';

export const mantle = definePart({
  id: 'pauldron.mantle',
  kind: 'pauldron',
  name: 'TATTERED MANTLE',
  blurb: 'Torn cape of ballistic cloth from a war nobody admits to. Wear it on one side.',
  tags: ['oni', 'vulture', 'relic'],
  stats: { mass: 2, armor: 6, mobility: 2 },
  params: {
    length: range('Length', 0.8, 3.8, 2.3),
    gores: range('Strips', 4, 10, 7),
    flare: range('Flare', 0, 30, 9, 1),
    wrap: range('Wrap', 120, 280, 205, 5),
    collar: toggle('Plated collar', true),
  },
  build(b, p) {
    const n = p.gores, segs = 4, h = p.length / segs;
    // Strips widen as fast as the circle they hang on, so a wide flare never opens gaps.
    const grow = (k: number) => Math.max(1 + (0.5 * k) / segs, 1 + (k * h * Math.sin(p.flare * 0.0175) * 0.8) / 0.6);
    // The strip that faces front and out carries the emblem, so it hangs flat.
    const mark = Math.min(n - 1, 2 * Math.round(((n - 1) * (0.5 - 32 / p.wrap)) / 2));
    const strip = (b: PartBuilder, i: number, k: number, wide: number, cut: readonly number[], len: number) => {
      if (k >= segs) return;
      const inner = i % 2 === 1;
      b.joint(`cloth${i}_${k}`, {
        at: k ? [0, -h * len + 0.05, 0] : [0, 0, 0], axis: 'z', min: -25, max: 80,
        rest: k ? (k === 1 ? -p.flare * 0.3 : 2) : p.flare, sway: [1.2 + k * 1.3, 0.24, i * 0.09 - k * 0.17], hidden: true,
      }, () => {
        const w0 = wide * grow(k), w1 = wide * grow(k + 1), end = k === segs - 1, wave = i === mark ? 0 : 0.05, size = Math.min(h * 0.92, w0 * 0.94);
        // Last piece ends in rags: every column of the sheet has its own length.
        shell(b, (u, v) => {
          const drop = end ? along(cut, u) : 1;
          return [wave * (k ? 1 : v) * (Math.sin(u * Math.PI * 2 + i) + 1 - (2 * u - 1) ** 2), -v * h * len * drop, (u - 0.5) * lerp(w0, w1, v)];
        }, 0.035, { mat: 'tertiary', bias: inner ? -1.1 : 0.1, panel: 0, nu: end ? 8 : 5, nv: 2, crease: 50 });
        if (i === mark && k === 1) b.decal('emblem', [size, size], { at: [0.024, -h * len * 0.5, 0], rot: [0, 90, 0], mat: 'secondary' });
        strip(b, i, k + 1, wide, cut, len);
      });
    };
    const along = (cut: readonly number[], u: number) => cut[Math.min(cut.length - 1, Math.round(u * (cut.length - 1)))]!;
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5, a = lerp(p.wrap / 2 + 6, -p.wrap / 2 + 6, t), r = a * Math.PI / 180, inner = i % 2 ? 0.93 : 1;
      const wide = (p.wrap * Math.PI / 180) * 0.66 / n * 1.55;
      const cut = Array.from({ length: 9 }, (_, j) => (j % 2 ? b.rand(0.25, 0.7) : b.rand(0.8, 1.25)));
      b.group({ at: [0.1 + Math.cos(r) * 0.6 * inner, 0.34, Math.sin(r) * 0.62 * inner], rot: [0, -a, 0] }, () => strip(b, i, 0, wide, cut, b.rand(0.8, 1.04)));
    }
    // Yoke closes the gap between neck and strips.
    const round = Math.max(1.95, (p.wrap / 2 + 14) * Math.PI / 180);
    shell(b, (u, v) => { const a = lerp(-round, round, u), e = lerp(0.1, 1.32, v); return [0.1 + Math.cos(a) * Math.sin(e) * 0.76, 0.12 + Math.cos(e) * 0.44, Math.sin(a) * Math.sin(e) * 0.78]; }, 0.06, { mat: 'tertiary', nu: 9, nv: 4, crease: 50, panel: 0, bias: 0.3 });
    if (p.collar) {
      // Standing collar guards the neck, then three plates lapping down the arm.
      shell(b, (u, v) => { const z = lerp(-0.62, 0.62, u), c = 1 - (2 * u - 1) ** 2; return [-0.3 + 0.16 * (1 - c) - v * 0.1, 0.3 + v * (0.28 + 0.26 * c), z * (1 + v * 0.12)]; }, 0.08, { mat: 'primary', nu: 8, nv: 3, panel: 0, crease: 50 });
      shell(b, (u, v) => { const z = lerp(-0.62, 0.62, u), c = 1 - (2 * u - 1) ** 2; return [-0.4 + 0.16 * (1 - c) - v * 0.01, 0.53 + 0.26 * c + v * 0.09, z * 1.12]; }, 0.13, { mat: 'gold', nu: 8, nv: 1, panel: 0 });
      for (let k = 0; k < 3; k++) {
        const w = 1.0 - k * 0.14;
        b.group({ at: [0.02 + k * 0.23, 0.64 - k * k * 0.015, 0], rot: [0, 0, -8 - k * 13] }, () => {
          b.prism([[-0.16, -0.36 * w], [0.2, -0.54 * w], [0.36, -0.3 * w], [0.44, 0], [0.36, 0.3 * w], [0.2, 0.54 * w], [-0.16, 0.36 * w]], 0.1, { axis: 'y', mat: k === 1 ? 'secondary' : 'primary', bevel: 0.03, panel: 0 });
        });
      }
      b.cyl(0.17, 0.12, { axis: 'z', at: [0.0, 0.42, 0.66], rot: [-24, 6, 0], mat: 'gold', seg: 8, bevel: 0.03, panel: 0 });
      b.cyl(0.08, 0.16, { axis: 'z', at: [0.0, 0.42, 0.67], rot: [-24, 6, 0], mat: 'glow', seg: 6, panel: 0 });
      b.tube([[0.0, 0.34, 0.68], [0.34, 0.1, 0.8], [0.6, 0.24, 0.52]], 0.035, { mat: 'gold', panel: 0, seg: 5 });
    }
  },
});

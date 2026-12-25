import { definePart, hub, range } from '#engine';

export const blades = definePart({
  id: 'wing.blades',
  kind: 'wing',
  name: 'SABRE FINS',
  blurb: 'Swords, honestly. The aerodynamics were added to the paperwork later.',
  tags: ['cathedral', 'leviathan', 'alien'],
  stats: { mass: 12, mobility: 18, firepower: 8 },
  params: { count: range('Blades', 1, 6, 3), length: range('Length', 1.4, 7, 3.8), width: range('Width', 0.4, 1.4, 0.8), spread: range('Spread', 0, 34, 17, 1), curve: range('Curve', 0, 2.6, 1.1), cant: range('Cant', -70, 70, -8, 1) },
  build(b, p) {
    const n = p.count;
    b.box([0.4, 0.6, 1.7], { at: [0.02, 0, 0], mat: 'secondary', bevel: 0.12, panel: 0.8 });
    b.joint('fold', { axis: 'z', min: -90, max: 90, rest: p.cant, deploy: p.cant * 0.3, label: 'Fold' }, () => {
      for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, L = p.length * (1 - Math.abs(u - 0.1) * 0.3), w = p.width * (1 - Math.abs(u) * 0.16);
        b.joint(`blade${i + 1}`, { at: [0.12, 0, -u * 0.55], rot: [0, 0, 0], axis: 'z', min: -50, max: 50, rest: -u * p.spread * 0.7, deploy: -u * (p.spread + 10), sway: [1.6, 0.09, i * 0.17], label: `Blade ${i + 1}`, hidden: i > 2 }, () => {
          hub(b, 0.17, 0.3, { rot: [0, 90, 0] });
          // blade() runs along +Y in XY. Stand it on its side so it reaches out +X with the edge toward the stern.
          b.group({ at: [0.1, 0, 0], rot: [90, 90, 0] }, () => {
            const c = p.curve, st = (t: number, k: number, th: number) => { const back = c * t * t * 1.0; return [L * t, -w * 0.5 * k + back, w * 0.5 * k + back, th] as const; };
            b.blade([st(0, 0.5, 0.18), st(0.1, 1, 0.24), st(0.4, 0.94, 0.2), st(0.72, 0.72, 0.14), [L, c + w * 0.22, c + w * 0.26, 0.02]], { ridge: 0.3, flat: 0.16, mat: 'steel' });
            b.blade([st(0, 0.6, 0.3), st(0.07, 1.1, 0.34), st(0.28, 0.62, 0.3), [L * 0.42, c * 0.18 - 0.02, c * 0.18 + 0.02, 0.05]], { ridge: 0.5, flat: 0.5, mat: 'primary' });
            b.box([w * 1.24, 0.1, 0.4], { at: [0, L * 0.045, 0], rot: [0, 0, 0], mat: 'gold', bevel: 0.02, panel: 0 });
            b.box([0.05, L * 0.26, 0.36], { at: [0.0, L * 0.2, 0], mat: 'glow', bias: -0.8, bevel: 0, panel: 0 });
            // Dark fuller down the flat with a thread of light in it, and saw notches near the guard.
            const mid = (t: number) => c * t * t - w * 0.12 * (1 - t);
            for (const [r, m, k] of [[0.055, 'dark', 0], [0.022, 'glow', -0.6]] as const) b.tube([0.44, 0.56, 0.7, 0.84].map((t) => [mid(t), L * t, 0] as const), r, { mat: m, bias: k, seg: 4, steps: 2, panel: 0, scale: [1, 1, m === 'glow' ? 5.4 * (1 - p.count * 0.01) : 1.9] });
            for (let k = 0; k < 4; k++) b.box([w * 0.16, 0.05, 0.1], { at: [w * 0.5 + c * (0.1 + k * 0.04) ** 2 - 0.02, L * (0.1 + k * 0.04), 0], rot: [0, 0, 24], mat: 'gold', bevel: 0, panel: 0 });
            b.sphere(0.11, { at: [0, L * 0.045, 0.2], mat: 'glow', bias: -0.5, seg: 7, rows: 5, panel: 0 });
          });
        });
      }
    });
  },
});

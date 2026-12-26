import { definePart, range, toggle } from '#engine';
import { type Cut, edge, grip, sample, slash } from './_kit.ts';

export const twinblade = definePart({
  id: 'melee.twinblade', kind: 'melee', name: 'REVOLVING DOOR', blurb: 'One end goes in as the other comes out.',
  tags: ['strix', 'gryphon', 'moroi', 'blade'], stats: { mass: 2, firepower: 36, mobility: 5 },
  params: { length: range('Blade length', 1.4, 3.6, 2.4), width: range('Blade width', 0.6, 1.6, 1), curve: range('Curve', -0.8, 1.2, 0.6), lit: toggle('Lit edges', true) },
  build(b, p) {
    const L = p.length, w = p.width, h = 0.72;
    grip(b, -h + 0.1, h - 0.1, { band: 'gold', n: 7, r: 0.062 });
    for (const turn of [0, 180]) b.group({ rot: [turn, 0, 0] }, () => {
      b.box([0.17, 0.4, 0.14], { at: [0, 0, h], mat: 'gold', bevel: 0.05, panel: 0 });
      b.box([0.13, 0.24, 0.3], { at: [0, 0, h + 0.16], mat: 'primary', bevel: 0.04, panel: 0 });
      const y = (t: number) => p.curve * 0.24 * L * t * t;
      edge(b, [...sample(9, (t): Cut => [h + 0.2 + L * t * 0.94, y(t), (0.2 + 0.04 * Math.sin(t * 3)) * w * (1 - t * 0.25), 0.1 * w * (1 - t * 0.4), 0.1 - t * 0.04]), [h + 0.2 + L, y(1) + 0.04, 0.008, 0.02, 0.012] as Cut], { mat: 'steel', bias: 0.4, ridge: 0.68, flat: 0.1, spine: 0.4 });
      if (p.lit) edge(b, sample(9, (t): Cut => { const f = 0.06 + t * 0.84, e = (0.2 + 0.04 * Math.sin(f * 3)) * w * (1 - f * 0.25); return [h + 0.2 + L * f * 0.94, y(f), e + 0.008, -e + 0.045, 0.045]; }), { mat: 'glow', bias: -0.6, ridge: 0.9, spine: 1 });
    });
    slash(b, h + 0.2 + L, p.lit ? 'glow' : 'energy', 'staff');
  },
});

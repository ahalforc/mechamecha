import { definePart, hub, range, strip, toggle } from '#engine';
import { edge, grip, sample, slash, type Cut } from './_kit.ts';

export const twinblade = definePart({
  id: 'weapon.twinblade',
  kind: 'weapon',
  name: 'EQUINOX',
  blurb: 'Two swords that share a handle. The trick is to keep it moving and to stay out of the way yourself.',
  tags: ['seraph', 'oni', 'ravager', 'blade'],
  stats: { mass: 5, firepower: 36, mobility: 6 },
  params: {
    length: range('Blade length', 1.6, 4.4, 2.9),
    width: range('Blade width', 0.6, 1.6, 1),
    curve: range('Curve', -0.8, 1.2, 0.5),
    haft: range('Haft', 0.7, 1.6, 1),
    lit: toggle('Lit edges', true),
  },
  build(b, p) {
    const L = p.length, w = p.width, h = 0.86 * p.haft;
    grip(b, -h + 0.1, h - 0.1, { mat: 'dark', band: 'gold', n: Math.round(h * 9), r: 0.072 });
    // The same blade twice, turned about the grip so that both edges lead in a spin.
    for (const turn of [0, 180]) b.group({ rot: [turn, 0, 0] }, () => {
      b.loft([[-0.5, -0.3], [0, -0.5], [0.5, -0.3], [0.5, 0.3], [0, 0.5], [-0.5, 0.3]], [[h - 0.14, 0.16, 0.18], [h, 0.27, 0.34], [h + 0.28, 0.23, 0.36], [h + 0.42, 0.12, 0.2]], { axis: 'z', mat: 'primary', panel: 0 });
      hub(b, 0.085, 0.3, { at: [0, 0, h + 0.1], cap: 'gold' });
      const y = (t: number) => p.curve * 0.24 * L * t * t;
      edge(b, [...sample(9, (t): Cut => [h + 0.24 + L * t * 0.94, y(t), (0.27 + 0.05 * Math.sin(t * 3)) * w * (1 - t * 0.25), 0.13 * w * (1 - t * 0.4), 0.13 - t * 0.05]), [h + 0.24 + L, y(1) + 0.05, 0.01, 0.02, 0.015]], { mat: 'steel', bias: 0.4, ridge: 0.68, flat: 0.1, spine: 0.4 });
      if (p.lit) edge(b, sample(9, (t): Cut => { const f = 0.06 + t * 0.84, e = (0.27 + 0.05 * Math.sin(f * 3)) * w * (1 - f * 0.25); return [h + 0.24 + L * f * 0.94, y(f), e + 0.01, -e + 0.055, 0.05]; }), { mat: 'glow', bias: -0.6, ridge: 0.9, spine: 1 });
      b.mirror(() => strip(b, [0.3, 0.03], { at: [0.075, 0.0, h + 0.62], rot: [0, 90, 0] }));
    });
    slash(b, h + 0.24 + L, p.lit ? 'glow' : 'energy', 'staff');
  },
});

import { definePart, range } from '#engine';
import { lame } from '../_armour.ts';

export const lamesTasset = definePart({
  id: 'tasset.lames', kind: 'tasset', name: 'HANGING LAMES', blurb: 'A curtain of black steel to the knee. In a charge it sounds like applause.',
  tags: ['warden', 'templar'], stats: { mass: 2, armor: 8 },
  params: { count: range('Lames', 2, 7, 5, 1), length: range('Length', 0.6, 1.8, 1.1), flare: range('Flare', 0, 30, 8, 1), wide: range('Width', 0.7, 1.4, 1) },
  build(b, p) {
    const n = p.count, h = (1.15 * p.length) / n;
    const piece = (i: number) => {
      const o = i ? { at: [0, -h, 0] as const, axis: 'z' as const, min: -20, max: 40, follow: ['tasset', 0.12] as [string, number], sway: [0.8, 0.29, -i * 0.12] as const, hidden: true } : { axis: 'z' as const, min: -5, max: 70, rest: p.flare, deploy: p.flare + 8, sway: [1.1, 0.29, 0] as const, label: 'Plate lift' };
      b.joint(i ? `tasset${i}` : 'tasset', o as Parameters<typeof b.joint>[1], () => {
        const s = p.wide * (1 - i * 0.035);
        lame(b, 0.42 * s, 0.45 * s, 0.05, -h * 1.12, { arc: 104, turn: 90, dip: 0.09, t: 0.05, rim: 0.045, at: [-0.36 * s, 0, 0], mat: i % 2 ? 'secondary' : 'primary', panel: 0 });
        if (i < n - 1) piece(i + 1);
      });
    };
    piece(0);
  },
});

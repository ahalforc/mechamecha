import { definePart, range } from '#engine';
import { tuft } from '../_armour.ts';

export const knightPlume = definePart({
  id: 'plume.knight', kind: 'plume', name: 'TOURNAMENT PLUME', blurb: 'Dyed the same red since the first one. Nobody will say what with.',
  tags: ['templar', 'gryphon'], stats: { sensors: 1, mobility: 1 },
  params: { length: range('Length', 0.5, 2.2, 1.25), full: range('Fullness', 6, 22, 14, 1), rise: range('Rise', 0, 1.2, 0.5) },
  build(b, p) {
    b.cyl(0.09, 0.14, { at: [0, 0.03, 0], mat: 'gold', seg: 10, bevel: 0.03, panel: 0 });
    b.joint('plume', { at: [0, 0.08, 0], axis: 'x', min: -50, max: 60, sway: [4, 0.33, 0], label: 'Plume' }, () => {
      for (const [k, s] of [[0, 1], [1, 0.72]] as const) tuft(b, Array.from({ length: p.full }, (_, i) => [((i % 5) - 2) * 0.035, 0, -0.01 * i] as const), (t, i) => {
        const l = p.length * s * (0.7 + 0.4 * b.rng());
        // Up first, then over and down the back.
        return [((i % 5) - 2) * 0.1 * p.length, p.rise * s * (0.9 - t * 0.5) - l * (0.15 + 0.45 * t), -l * (0.75 + 0.25 * t)];
      }, { r: 0.06, mat: 'tertiary', alt: k ? 'white' : 'hazard', every: 5 });
    });
  },
});

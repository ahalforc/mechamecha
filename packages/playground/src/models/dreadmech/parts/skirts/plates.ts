import { definePart, range, toggle } from '#engine';
import { line, slab } from '../_shapes.ts';

export const platesSkirt = definePart({
  id: 'skirt.plates', kind: 'skirt', name: 'HANGING PLATES', blurb: 'Hung on chains so that they swing out of the way of the leg.',
  tags: ['titan', 'bulwark', 'paladin'], stats: { mass: 7, armor: 16 },
  params: { count: range('Plates', 1, 4, 3, 1), length: range('Length', 0.7, 1.5, 1), lines: toggle('Edge lines', true) },
  build(b, p) {
    const l = p.length;
    b.joint('skirt', { axis: 'z', min: -5, max: 60, rest: 10, sway: [1.2, 0.3, 0], label: 'Skirt' }, () => {
      b.cyl(0.13, 1.2, { axis: 'z', mat: 'joint', seg: 10, bevel: 0.02, panel: 0 });
      for (let i = 0; i < p.count; i++) slab(b, [0.2, 0.56 * l, 1.16 - i * 0.1], { at: [0.12 + i * 0.07, -0.26 * l - i * 0.36 * l, 0], mat: i % 2 ? 'secondary' : 'primary', cut: 0.09 });
      if (p.lines) b.group({ at: [0.225, 0, 0], rot: [0, 90, 0] }, () => line(b, [-0.46, -0.1], [0.46, -0.1], 0, { w: 0.05 }));
      b.decal('number', [0.36, 0.36], { at: [0.235, -0.28 * l, 0], rot: [0, 90, 0], mat: 'white' });
    });
  },
});

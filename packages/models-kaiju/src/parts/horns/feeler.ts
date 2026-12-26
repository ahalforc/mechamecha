import { definePart, range, toggle } from '#engine';
import { lerp, horn, flesh, type Knot } from '../_shape.ts';

export const feelerHorn = definePart({
  id: 'horn.feeler', kind: 'horn', name: 'DOWSER', blurb: 'Tastes diesel at eleven kilometres.', tags: ['carapace', 'abyssal'],
  stats: { mass: 1, senses: 16 },
  params: { length: range('Length', 0.6, 1.8, 1.1), plume: toggle('Plume', true), droop: range('Droop', -0.5, 1.2, 0.4) },
  build(b, p) {
    const l = p.length;
    b.joint('feeler', { axis: 'x', min: -30, max: 30, sway: [6, 0.35, 0.1], hidden: true }, () => flesh(b, () => {
      const at = (t: number): [number, number, number] => [t * 2.4 * l, Math.sin(t * 2.4) * 2.6 * l - t * t * 2.4 * p.droop * l, t * 3.6 * l];
      horn(b, [0, 0.33, 0.66, 1].map((t): Knot => [...at(t), lerp(0.24, 0.03, t)]), { mat: 'trim', steps: 3, seg: 6 });
      b.sphere(0.36, { mat: 'tertiary', seg: 8, rows: 6 });
      if (p.plume) for (let i = 1; i < 9; i++) { const [x, y, z] = at(i / 9); horn(b, [[x, y, z, 0.09], [x - 0.5, y - 0.8 + i * 0.03, z + 0.2, 0.015]], { mat: 'primary', seg: 4 }); horn(b, [[x, y, z, 0.09], [x + 0.6, y + 0.4, z - 0.4, 0.015]], { mat: 'primary', seg: 4 }); }
      b.flare({ at: at(1), r: 0.6 });
    }));
  },
});

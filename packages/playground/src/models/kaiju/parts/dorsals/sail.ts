import { definePart, range, toggle } from '#engine';
import { horn, flesh } from '../_shape.ts';

export const sailDorsal = definePart({
  id: 'dorsal.sail', kind: 'dorsal', name: 'STORM JIB',
  blurb: 'Raised, it steers. Lowered, it sulks.',
  tags: ['abyssal', 'saurian', 'nova'],
  stats: { mass: 3, speed: 8, senses: 4 },
  params: { height: range('Height', 0.5, 1.8, 1.1), rays: range('Rays', 3, 7, 5), torn: range('Torn', 0, 0.6, 0.24), lit: toggle('Lit tips', true) },
  build(b, p) {
    const n = p.rays, at = (i: number): readonly [number, number, number] => { const t = i / (n - 1); return [2.3 - t * 4.8, p.height * (2.6 + Math.sin(t * Math.PI * 0.8 + 0.5) * 2.2), 1.6 + t * 0.6]; };
    b.joint('sail', { axis: 'x', min: -20, max: 40, rest: 14, deploy: -4, sway: [2, 0.13, 0.2], label: 'Sail' }, () => flesh(b, () => {
      for (let i = 0; i < n; i++) {
        const [z, h, back] = at(i);
        horn(b, [[0, -0.6, z, 0.36], [0, h * 0.55, z - back * 0.35, 0.22], [0, h, z - back, 0.03]], { mat: 'primary', seg: 6, steps: 2 });
        if (p.lit) b.flare({ at: [0, h, z - back], r: 0.7 });
        if (i === n - 1) break;
        const [z1, h1, b1] = at(i + 1), dip = 1 - p.torn;
        b.prism([[z, -0.5], [z - back * 0.35, h * 0.55], [z - back * 0.8, h * 0.88], [(z - back * 0.8 + z1 - b1 * 0.8) / 2, ((h + h1) / 2) * 0.84 * dip], [z1 - b1 * 0.8, h1 * 0.86], [z1 - b1 * 0.35, h1 * 0.55], [z1, -0.5]], 0.14, { axis: 'x', mat: i % 2 ? 'hazard' : 'tertiary', bevel: 0.03 });
      }
    }));
  },
});

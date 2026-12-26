import { definePart, range, toggle } from '#engine';
import { FLESH, PLATE, horn, talons } from '../_shape.ts';
import { legRig } from './_rig.ts';

export const pillarLeg = definePart({
  id: 'leg.pillar', kind: 'leg', name: 'MAUSOLEUM',
  blurb: 'Each step is entered in the seismic record, with a name and a date.',
  tags: ['saurian', 'primal', 'stomp'],
  stats: { mass: 18, hide: 26, speed: 8 },
  params: { length: range('Length', 0.7, 1.3, 1), girth: range('Girth', 0.8, 1.35, 1), claws: range('Toes', 2, 5, 3), plates: toggle('Thigh plate', true) },
  build(b, p) {
    const l = p.length, g = p.girth;
    legRig(b, {
      hip: -24, spread: 5, knee: 48, ankle: -24, thigh: 4.9 * l, shin: 4.1 * l,
      upper: () => {
        b.loft(FLESH, [[1.2, 2.6 * g, 3.4 * g], [-1.2 * l, 3.8 * g, 4.6 * g, 0.2, 0.1], [-4.9 * l, 2.2 * g, 2.6 * g]], { mat: 'secondary' });
        if (p.plates) b.prism([[-1.6, -2.4], [1.1, -2.8], [1.9, 0.6], [0.2, 1.8], [-1.7, 1.0]], 1.1, { axis: 'x', at: [1.75 * g, -0.9 * l, 0.1], mat: 'primary', bevel: 0.3 });
      },
      lower: () => {
        b.prism([[-1.0, -1.0], [1.0, -1.0], [1.2, 0.5], [0, 1.8], [-1.2, 0.5]], 1.1, { at: [0, 0.1, 1.2 * g], mat: 'primary', bevel: 0.26 });
        b.loft(FLESH, [[0.4, 2.1 * g, 2.6 * g], [-1.7 * l, 2.3 * g, 2.6 * g, 0, -0.2], [-4.1 * l, 1.5 * g, 1.7 * g]], { mat: 'secondary' });
        for (let i = 0; i < 2; i++) b.box([1.7 * g, 1.1 * l, 0.6], { at: [0, (-1.5 - i * 1.2) * l, 1.12 * g - i * 0.16], rot: [5, 0, 0], mat: 'tertiary', bevel: 0.2 });
      },
      foot: () => {
        b.sphere(1.0 * g, { mat: 'tertiary' });
        b.loft(PLATE, [[0.3, 1.7 * g, 1.9 * g], [-1.0, 2.6 * g, 3.0 * g, 0, 0.4], [-2.1, 3.3 * g, 4.0 * g, 0, 0.7]], { mat: 'primary' });
        talons(b, p.claws, { at: [0, -1.65, 1.7 * g], spread: 15, width: 1.15 * g, r: 0.62, len: 2.9, hook: 0.45, toe: 'tertiary' });
        horn(b, [[0, -1.5, -0.8, 0.55], [0, -1.6, -1.9, 0.36], [0, -2.1, -2.7, 0.03]], { mat: 'white', steps: 2 });
      },
    });
  },
});

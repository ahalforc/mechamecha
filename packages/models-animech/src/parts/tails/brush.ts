import { definePart, range } from '#engine';
import { chain, link, slab } from '../_shape.ts';

export const brushTail = definePart({
  id: 'tail.brush', kind: 'tail', name: 'BACKDRAFT',
  blurb: 'A brush of heat fins. The pack follows its glow when the radios are off.',
  tags: ['canine', 'feline'],
  stats: { mass: 2, armor: 4, firepower: 4, mobility: 8 },
  params: { length: range('Length', 4, 8, 5.8, 0.2), bush: range('Fins', 0.5, 1.6, 1), lift: range('Carriage', -35, 30, -8, 1) },
  build(b, p) {
    const f = p.bush;
    chain(b, {
      links: 6, length: p.length, r: [0.42, 0.44, 0.42, 0.3, 0.16], lift: [p.lift, p.lift - 14, p.lift + 4, p.lift + 22], sway: 7,
      draw: (i, t, r, l) => {
        link(b, r, l, { mat: 'joint', ridge: null });
        const w = Math.sin(0.5 + t * 2.4) * f;
        for (const roll of [0, 72, -72, 140, -140]) b.group({ rot: [0, 0, roll] }, () => slab(b, [[0, 0.3], [-l * 0.5, 0.35 + 0.5 * w], [-l * 1.9, 0.5 + 0.62 * w], [-l * 1.0, 0.25]], 0, 0.14, { mat: roll ? (i % 2 ? 'primary' : 'secondary') : 'white', panel: 0 }));
      },
      tip: () => { b.prism([[0.2, 0.2], [-1.2, 0.3], [-1.9, 0.02], [-1.2, -0.2], [0.2, -0.2]], 0.22, { axis: 'x', mat: 'glow', bevel: 0.05, panel: 0 }); b.flare({ at: [0, 0, -1.4], r: 0.8 }); },
    });
  },
});

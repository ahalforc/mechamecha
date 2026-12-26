import { definePart, range, toggle } from '#engine';
import { FLESH, horn, flesh, chain } from '../_shape.ts';

export const eelTail = definePart({
  id: 'tail.eel', kind: 'tail', name: 'COLD CURRENT',
  blurb: 'Finned top and bottom. Lights up in a pattern that navies have been told to stop answering.',
  tags: ['abyssal', 'sweep'],
  stats: { mass: 9, fury: 14, speed: 12 },
  params: { length: range('Length', 12, 26, 19, 0.5), fin: range('Fin', 0.4, 1.8, 1.1), lit: toggle('Lit line', true), fluke: range('Fluke', 0.4, 1.8, 1.1) },
  build(b, p) {
    flesh(b, () => chain(b, {
      links: 10, length: p.length, r: [1.8, 1.5, 1.15, 0.75, 0.35], lift: [-36, -16, 6, 20, 26], sway: 8,
      draw: (i, t, r, l) => {
        b.loft(FLESH, [[0.3 * l, r * 1.7, r * 2.0], [-l * 0.5, r * 1.7, r * 2.2], [-l * 1.08, r * 1.4, r * 1.9]], { axis: 'z', mat: 'secondary' });
        const f = p.fin * (1.5 - t * 0.5);
        b.prism([[0.1, r * 0.8], [-l * 0.35, r + f], [-l * 1.0, r * 0.9 + f * 0.8], [-l * 0.9, r * 0.6]], 0.2, { axis: 'x', mat: i % 2 ? 'hazard' : 'primary', bevel: 0.05 });
        if (i > 2) b.prism([[0.1, -r * 0.8], [-l * 0.4, -r - f * 0.6], [-l * 1.0, -r * 0.8 - f * 0.45], [-l * 0.9, -r * 0.6]], 0.2, { axis: 'x', mat: i % 2 ? 'primary' : 'hazard', bevel: 0.05 });
        if (p.lit) b.mirror(() => b.sphere(0.12 + r * 0.14, { at: [r * 0.8, 0.1, -l * 0.5], squash: [0.5, 1, 1.4], mat: 'glow', seg: 7, rows: 5 }));
      },
      tip: (r) => { b.mirror((s) => { if (s === 'L') { const k = p.fluke; b.prism([[0.4, -r], [0.4, r], [-1.2, 2.8 * k], [-3.4, 4.2 * k], [-2.2, 0.6], [-2.8, -2.6 * k], [-1.0, -1.6 * k]], 0.26, { axis: 'x', mat: 'hazard', bevel: 0.07 }); } }); horn(b, [[0, 0, 0.3, r * 1.1], [0, 1.4 * p.fluke, -1.6, 0.2], [0, 4.0 * p.fluke, -3.3, 0.03]], { mat: 'primary' }); },
    }));
  },
});

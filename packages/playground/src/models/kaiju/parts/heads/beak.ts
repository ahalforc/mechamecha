import { definePart, range, toggle } from '#engine';
import { FLESH, eye, flesh, horn } from '../_shape.ts';
import { jaw, maw, skull } from './_skull.ts';

export const beakHead = definePart({
  id: 'head.beak', kind: 'head', name: 'CARRION PROW',
  blurb: 'Folds behind the shoulders in flight. Unfolds through the roof of whatever it wants to look into.',
  tags: ['saurian', 'umbral', 'breath'],
  stats: { mass: 3, hide: 4, fury: 24, senses: 26, speed: 4 },
  params: { size: range('Size', 0.8, 1.4, 1.05), beak: range('Beak', 0.7, 1.7, 1.1), crest: range('Crest', 0, 1.8, 1), hook: toggle('Hooked tip', true) },
  build(b, p) {
    const l = 4.6 * p.beak, c = p.crest;
    skull(b, p.size, () => {
      b.loft(FLESH, [[-1.5, 1.5, 1.7, 0, 0], [-0.3, 2.3, 2.3, 0, 0.3], [0.9, 1.9, 1.7, 0, 0.3], [1.6, 1.4, 1.2, 0, 0.2]], { axis: 'z', mat: 'secondary' });
      b.prism([[0.4, 1.15], [1.6, 0.95], [l * 0.7, 0.45], [l, 0.1], [l * 1.04, p.hook ? -0.75 : -0.05], [l * 0.92, -0.2], [1.2, -0.3], [0.2, -0.2]], 1.15, { axis: 'x', mat: 'white', bevel: 0.4 });
      if (c > 0.05) {
        b.blade([[0, -0.9, 0.7, 0.5], [2.4 * c, -0.7, 0.35, 0.34], [4.6 * c, -0.2, 0.05, 0.05]], { at: [0, 0.9, -0.3], rot: [-68, 90, 0], mat: 'primary' });
        b.blade([[0.3, -0.45, 0.3, 0.56], [2.2 * c, -0.35, 0.12, 0.4], [3.7 * c, -0.06, 0.02, 0.06]], { at: [0, 0.92, -0.35], rot: [-68, 90, 0], mat: 'tertiary' });
      }
      b.mirror((side) => {
        eye(b, 0.32, [0.95, 0.6, 0.85], { turn: 62, tilt: -18, brow: 'primary' });
        b.prism([[-1.3, 0.5], [0.4, 1.0], [1.9, 0.5], [0.6, 0.1]], 0.4, { axis: 'x', at: [0.95, 0.3, 0], rot: [0, -10, 0], mat: 'primary', bevel: 0.12 });
        horn(b, [[0.9, -0.2, -0.4, 0.34], [1.3, -0.7, -1.2, 0.24], [1.3, -0.9, -2.2, 0.03]], { mat: 'tertiary', seg: 6 });
        b.socket(`horn.${side}`, { at: [0.8, 1.1, -0.5], accepts: 'horn', default: null, label: 'Horn' });
      });
      b.sphere(0.36, { at: [0, -0.35, 0.8], mat: 'energy' });
      maw(b, [0, -0.45, l * 0.55], { size: 2, rate: 0.7, shot: 'bolt', color: 'heat' });
      jaw(b, [0, -0.35, 0], () => flesh(b, () => {
        b.prism([[-0.4, 0.2], [1.2, 0.1], [l * 0.86, 0.05], [l * 0.9, -0.12], [l * 0.5, -0.6], [0.8, -0.95], [-0.4, -0.6]], 0.95, { axis: 'x', mat: 'white', bevel: 0.26, bias: -0.5 });
        b.loft(FLESH, [[-0.5, 1.5, 0.9, 0, -0.4], [1.0, 1.2, 0.8, 0, -0.7], [1.9, 0.4, 0.3, 0, -0.6]], { axis: 'z', mat: 'tertiary' });
      }), 32);
    });
  },
});

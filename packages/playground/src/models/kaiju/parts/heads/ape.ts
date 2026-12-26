import { definePart, range, toggle } from '#engine';
import { FLESH, PLATE, eye, flesh, horn, sideTeeth, teeth } from '../_shape.ts';
import { jaw, maw, skull } from './_skull.ts';

export const apeHead = definePart({
  id: 'head.ape', kind: 'head', name: 'OLD GRUDGE',
  blurb: 'Remembers every face that ever shot at it. There is a list.',
  tags: ['primal', 'breath'],
  stats: { mass: 7, hide: 14, fury: 20, senses: 8 },
  params: { size: range('Size', 0.8, 1.4, 1.1), crest: range('Skull crest', 0, 1.8, 1), tusks: range('Tusks', 0.3, 2, 1.1), whiskers: toggle('Beard', true) },
  build(b, p) {
    skull(b, p.size, () => {
      b.loft(FLESH, [[-1.6, 2.4, 2.4, 0, 0.3], [-0.5, 3.5, 3.4, 0, 0.6], [0.6, 3.3, 3.0, 0, 0.4], [1.5, 2.5, 2.0, 0, -0.1], [2.1, 1.9, 1.3, 0, -0.25]], { axis: 'z', mat: 'secondary' });
      // Heavy brow over a bare face.
      b.loft(PLATE, [[-1.7, 1.0, 1.0], [-0.9, 1.4, 1.1, 0.1, 0], [0, 1.6, 0.8, 0.4, 0.1], [0.9, 1.4, 1.1, 0.1, 0], [1.7, 1.0, 1.0]], { axis: 'x', at: [0, 1.25, 1.0], mat: 'primary' });
      b.prism([[-0.8, 0.5], [0.8, 0.5], [1.0, -0.6], [0, -1.0], [-1.0, -0.6]], 0.7, { at: [0, 0.35, 1.7], rot: [-10, 0, 0], mat: 'tertiary', bevel: 0.2 });
      b.loft(PLATE, [[-1.6, 0.8, 1.0, 0, 1.6], [-0.4, 1.5, 1.0 + p.crest * 0.9, 0, 1.9 + p.crest * 0.3], [0.8, 1.3, 0.8, 0, 1.75]], { axis: 'z', mat: 'primary' });
      b.mirror((side) => {
        eye(b, 0.32, [0.86, 0.72, 1.72], { turn: 20, tilt: -14, brow: 'primary' });
        b.sphere(0.2, { at: [0.34, 0.12, 2.12], mat: 'dark', seg: 7, rows: 5 });
        b.loft(PLATE, [[-1, 1.4, 0.8], [0.4, 1.8, 0.9], [1.4, 1.1, 0.6]], { at: [1.7, 0.1, 0.2], rot: [10, 0, 12], mat: 'primary' });
        horn(b, [[1.55, 0.9, -0.5, 0.5], [2.25, 1.1, -0.7, 0.55], [2.4, 1.6, -0.9, 0.1]], { mat: 'tertiary', flat: 0.5 });
        if (p.whiskers) for (let i = 0; i < 4; i++) horn(b, [[1.75, -0.4 - i * 0.1, 0.7 - i * 0.5, 0.42], [2.15, -1.3 - i * 0.1, 0.5 - i * 0.6, 0.34], [1.9, -2.3 + i * 0.15, 0.6 - i * 0.7, 0.03]], { mat: i % 2 ? 'trim' : 'white', seg: 5 });
        sideTeeth(b, 4, [0.55, -0.55, 1.95], [1.0, -0.6, 1.0], 0.46);
        b.socket(`horn.${side}`, { at: [1.35, 1.7, -0.3], accepts: 'horn', default: 'horn.ram', label: 'Horn' });
      });
      teeth(b, 4, 0.8, 0.42, [0, -0.6, 2.02]);
      b.sphere(0.7, { at: [0, -0.6, 0.9], squash: [1.1, 0.6, 1.2], mat: 'dark' });
      b.sphere(0.4, { at: [0, -0.65, 1.1], mat: 'energy' });
      maw(b, [0, -0.7, 1.8], { shot: 'shell', size: 3.4, rate: 0.6, color: 'heat' });
      jaw(b, [0, -0.5, -0.1], () => flesh(b, () => {
        b.loft(PLATE, [[-0.5, 2.9, 1.3, 0, -0.2], [1.1, 2.8, 1.3, 0, -0.5], [2.35, 1.9, 1.0, 0, -0.5]], { axis: 'z', mat: 'secondary' });
        b.box([2.2, 0.8, 0.7], { at: [0, -0.75, 2.2], rot: [-14, 0, 0], mat: 'primary', bevel: 0.24 });
        teeth(b, 5, 1.2, 0.4, [0, -0.1, 2.3], { flip: true });
        b.mirror(() => horn(b, [[1.0, -0.3, 1.9, 0.36], [1.5, 0.3 * p.tusks, 2.5, 0.32], [1.6, 1.5 * p.tusks, 2.6, 0.18], [1.35, 2.1 * p.tusks, 2.5, 0.03]], { mat: 'white', steps: 2 }));
      }), 26);
    });
  },
});

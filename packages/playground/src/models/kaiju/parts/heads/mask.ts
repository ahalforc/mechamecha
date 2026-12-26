import { definePart, range, toggle } from '#engine';
import { PLATE, flesh, horn, teeth } from '../_shape.ts';
import { jaw, maw, skull } from './_skull.ts';

export const maskHead = definePart({
  id: 'head.mask', kind: 'head', name: 'THE WITNESS',
  blurb: 'A long white face with one light in it. People who looked at it describe different faces.',
  tags: ['umbral', 'breath'],
  stats: { mass: 3, hide: 8, fury: 28, senses: 24, dread: 22 },
  params: { size: range('Size', 0.8, 1.4, 1.1), length: range('Face length', 0.8, 1.6, 1.15), crown: range('Crown spines', 0, 9, 7), eyes: range('Eyes', 1, 3, 1), halo: toggle('Halo', true) },
  build(b, p) {
    const l = p.length;
    skull(b, p.size, () => {
      b.loft(PLATE, [[-1.6, 1.4, 1.6, 0, 0.6], [-0.6, 2.4, 2.6, 0, 0.8], [0.5, 2.2, 2.2, 0, 0.7]], { axis: 'z', mat: 'secondary' });
      // Mask: a kite of bone, cut in two by a lit seam.
      b.mirror((side) => {
        b.prism([[0.09, 2.6], [0.9, 2.9], [1.7, 1.7], [1.4, 0.3], [0.6, -1.9 * l], [0.09, -2.3 * l], [0.09, -0.4], [0.5, 0.1], [0.62, 0.8], [0.09, 1.1]], 0.7, { at: [0, 0.4, 1.2], rot: [-4, 14, 0], mat: 'white', bevel: 0.2 });
        horn(b, [[1.2, 1.9, 0.9, 0.36], [1.9, 1.1, 0.8, 0.3], [1.7, -0.3, 1.1, 0.2], [0.9, -1.5 * l, 1.4, 0.05]], { mat: 'trim', steps: 2, seg: 6 });
        b.socket(`horn.${side}`, { at: [1.0, 2.6, 0.2], accepts: 'horn', default: 'horn.antler', label: 'Horn' });
      });
      b.sphere(1.0, { at: [0, 0.9, 0.7], squash: [0.9, 1.4, 0.7], mat: 'dark' });
      for (let i = 0; i < p.eyes; i++) {
        const y = 1.15 + i * 1.0, r = 0.52 - i * 0.14;
        b.sphere(r, { at: [0, y, 1.32], squash: [1, 1.15, 0.6], mat: 'energy' });
        b.orb({ at: [0, y, 1.5], r: r * 1.3 });
        b.flare({ at: [0, y, 1.8], r: r * 3.6, color: 'energy' });
      }
      for (let i = 0; i < p.crown; i++) {
        const t = p.crown > 1 ? (i / (p.crown - 1)) * 2 - 1 : 0, a = t * 1.25, r = 2.6 + (1 - t * t) * 1.9;
        horn(b, [[Math.sin(a) * 1.0, 1.4 + Math.cos(a) * 1.0, -0.5, 0.3], [Math.sin(a) * r * 0.7, 1.4 + Math.cos(a) * r * 0.7, -0.9, 0.2], [Math.sin(a) * r, 1.4 + Math.cos(a) * r, -1.5, 0.02]], { mat: i % 2 ? 'trim' : 'white', seg: 5 });
      }
      if (p.halo) b.joint('halo', { at: [0, 1.6, -1.4], axis: 'z', spin: 9, hidden: true }, () => { b.halo({ r: 3.5, w: 0.2, dashes: 12, speed: 0.1 }); b.radial(6, () => b.blade([[0, -0.12, 0.12, 0.1], [0.7, -0.01, 0.01, 0.02]], { at: [0, 3.6, 0], mat: 'glow' }), { axis: 'z' }); });
      maw(b, [0, 1.1, 2.0], { size: 2.6 });
      jaw(b, [0, -0.2, 0.2], () => flesh(b, () => {
        b.loft(PLATE, [[0, 1.5, 0.8], [0.9, 1.4, 0.7, 0, -0.9 * l], [1.5, 0.7, 0.5, 0, -1.6 * l]], { axis: 'z', mat: 'white', bias: -0.6 });
        teeth(b, 5, 0.9, 0.5, [0, -0.5 * l, 1.2], { flip: true, mat: 'trim' });
      }), 20);
    });
  },
});

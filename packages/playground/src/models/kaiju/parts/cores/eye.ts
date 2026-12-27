import { definePart, range, toggle } from '#engine';
import { FLESH, flesh } from '../_shape.ts';

export const eyeCore = definePart({
  id: 'core.eye', kind: 'core', name: 'THE CONGREGATION',
  blurb: 'One large eye that blinks. The small ones do not.',
  tags: ['abyssal', 'umbral', 'rain'],
  stats: { vigor: 24, senses: 30, dread: 20, mass: 2 },
  params: { size: range('Size', 0.7, 1.4, 1), small: range('Small eyes', 0, 8, 5), slit: toggle('Slit pupil', true) },
  build(b, p) {
    flesh(b, () => {
      b.sphere(1.5, { squash: [1.15, 1, 0.55], mat: 'dark' });
      b.sphere(1.25, { at: [0, 0, 0.2], squash: [1.1, 0.95, 0.65], mat: 'white' });
      b.joint('gaze', { at: [0, 0, 0.2], axis: 'y', min: -26, max: 26, sway: [15, 0.11, 0], hidden: true }, () => {
        b.sphere(0.7, { at: [0, 0, 0.42], squash: [1, 1, 0.6], mat: 'glow' });
        b.sphere(0.4, { at: [0, 0, 0.7], squash: p.slit ? [0.34, 1.4, 0.5] : [1, 1, 0.5], mat: 'dark' });
        b.flare({ at: [0, 0, 1.1], r: 1.8 });
      });
      for (const [id, y, turn] of [['lidTop', 1, 0], ['lidLow', -1, 180]] as const) b.joint(id, { at: [0, 0, 0.15], axis: 'x', min: -60, max: 60, sway: [5, 0.23, 0], hidden: true }, () => b.group({ rot: [0, 0, turn] }, () => b.loft(FLESH, [[-1.7, 0.5, 0.5, 0, 0.1], [-0.8, 0.8, 0.9, 0.55, 0.45], [0.8, 0.8, 0.9, 0.55, 0.45], [1.7, 0.5, 0.5, 0, 0.1]], { axis: 'x', at: [0, 0.75 + y * 0.02, 0.15], mat: 'primary' })));
      for (let i = 0; i < p.small; i++) { const a = (i / p.small) * Math.PI * 2 + 0.5, r = 0.26 + (i % 3) * 0.08; b.sphere(r, { at: [Math.cos(a) * 2.2, Math.sin(a) * 1.8, -0.1], mat: 'glow', seg: 8, rows: 6 }); b.sphere(r * 0.5, { at: [Math.cos(a) * 2.2, Math.sin(a) * 1.8, r * 0.7], mat: 'dark', seg: 6, rows: 5 }); }
    }, p.size);
  },
});

import { definePart } from '#engine';
import { FLESH, PLATE, body, horn, scute, teeth } from './_kit.ts';

export const brute = definePart({
  id: 'monster.brute', kind: 'monster', name: 'BRUTE', blurb: 'Walks on its fists. Talks with them too.', tags: ['brood'],
  build(b) {
    body(b, 3.7, () => {
      // Hunched trunk, widest at the shoulders.
      b.loft(FLESH, [[-0.7, 1.7, 1.6, 0, -0.2], [0.3, 2.1, 1.9, 0, 0], [1.6, 3.2, 2.5, 0, 0.5], [2.6, 3.5, 2.5, 0, 0.85], [3.4, 2.0, 1.7, 0, 1.0]], { mat: 'secondary' });
      b.mirror(() => b.prism([[0.08, -0.7], [1.25, -0.35], [1.4, 0.55], [0.1, 0.4]], 0.5, { at: [0, 2.3, 2.0], rot: [14, 12, 0], mat: 'primary', bevel: 0.14 }));
      for (let i = 0; i < 3; i++) b.box([1.5 - i * 0.2, 0.42, 0.4], { at: [0, 1.35 - i * 0.52, 1.35 - i * 0.24], rot: [18, 0, 0], mat: 'tertiary', bevel: 0.1 });
      // Furnace cracks between the plates of the back.
      b.sphere(1.25, { at: [0, 2.2, -0.35], squash: [1.1, 1.2, 0.72], mat: 'glow', bias: -1.1 });
      for (let i = 0; i < 5; i++) {
        scute(b, 3.1 - Math.abs(i - 1) * 0.42, 0.85, 0.52, { at: [0, 3.55 - i * 0.78, 0.5 - i * 0.42 + (i > 2 ? 0.25 : 0)], rot: -46 - i * 9, mat: i % 2 ? 'tertiary' : 'primary' });
        horn(b, [[0, 3.9 - i * 0.78, 0.2 - i * 0.42, 0.26], [0, 4.45 - i * 0.74, -0.55 - i * 0.42, 0.15], [0, 4.6 - i * 0.7, -1.35 - i * 0.36, 0.015]], { mat: 'white' });
      }
      b.flare({ at: [0, 2.4, -1.2], r: 1.8 });
      b.motes({ at: [0, 3, -1], r: 3, n: 16, color: 'heat', rise: 0.8 });

      b.joint('head', { at: [0, 3.05, 2.0], axis: 'x', min: -60, max: 50 }, () => {
        b.loft(PLATE, [[-0.5, 1.1, 1.0], [0.2, 1.35, 1.05, 0, 0.05], [0.95, 0.95, 0.62, 0, -0.1]], { axis: 'z', mat: 'primary' });
        b.prism([[-0.72, 0], [0.72, 0], [0.5, 0.34], [-0.5, 0.34]], 0.62, { at: [0, 0.34, 0.45], rot: [16, 0, 0], mat: 'tertiary', bevel: 0.08 });
        teeth(b, 6, 0.8, 0.34, [0, -0.3, 0.92]);
        b.mirror(() => {
          b.box([0.34, 0.12, 0.1], { at: [0.38, 0.2, 0.86], rot: [0, 18, -14], mat: 'glow', bevel: 0.02 });
          b.flare({ at: [0.38, 0.2, 0.95], r: 0.5 });
          horn(b, [[0.6, 0.35, 0.1, 0.27], [1.35, 0.6, 0.35, 0.2], [1.6, 0.95, 1.25, 0.02]], { mat: 'white' });
        });
        b.joint('jaw', { at: [0, -0.3, 0.05], axis: 'x', min: -5, max: 50, rest: 8, sway: [4, 0.5] }, () => {
          b.loft(PLATE, [[-0.2, 1.0, 0.36], [0.5, 1.02, 0.36], [1.0, 0.7, 0.24, 0, 0.04]], { axis: 'z', mat: 'secondary' });
          teeth(b, 5, 0.66, 0.4, [0, 0.08, 0.94], true);
        });
      });

      b.mirror((s) => {
        b.joint(`arm${s}`, { at: [1.75, 2.7, 0.9], axis: 'x', min: -190, max: 70 }, () => b.joint(`out${s}`, { axis: 'z', min: -20, max: 90, rest: 14 }, () => {
          b.sphere(1.0, { squash: [1, 1.05, 1.1], mat: 'primary' });
          scute(b, 2.0, 0.8, 1.3, { at: [0.28, 0.55, 0], rot: 0, mat: 'tertiary' });
          horn(b, [[0.5, 0.8, 0, 0.3], [1.05, 1.4, -0.1, 0.18], [1.15, 2.1, -0.5, 0.015]], { mat: 'white' });
          b.loft(FLESH, [[-0.3, 1.3, 1.3], [-1.6, 1.05, 1.1], [-2.7, 1.0, 1.0]], { mat: 'secondary' });
          b.joint(`elbow${s}`, { at: [0, -2.7, 0], axis: 'x', min: -130, max: 10, rest: -16 }, () => {
            b.sphere(0.62, { mat: 'tertiary' });
            // Forearms like clubs.
            b.loft(PLATE, [[-0.1, 1.0, 1.0], [-1.2, 1.75, 1.7, 0.1, 0.05], [-2.4, 2.0, 1.95, 0.1, 0.1], [-3.2, 1.7, 1.75, 0, 0.1]], { mat: 'primary' });
            b.torus(1.0, 0.14, { at: [0.1, -1.7, 0.1], seg: 14, tube: 5, mat: 'glow', bias: -0.6 });
            b.radial(3, () => horn(b, [[0.85, -1.2, 0, 0.26], [1.35, -0.7, 0, 0.15], [1.5, 0.05, 0, 0.012]], { mat: 'white' }), { start: -60, arc: 120 });
            b.row(4, [0.42, 0, 0], () => b.box([0.38, 0.6, 0.6], { at: [0.05, -3.35, 0.62], rot: [-10, 0, 0], mat: 'tertiary', bevel: 0.12 }));
          });
        }));
        b.joint(`hip${s}`, { at: [0.85, -0.4, -0.2], axis: 'x', min: -90, max: 60 }, () => {
          b.loft(FLESH, [[0.3, 1.0, 1.1], [-0.6, 1.25, 1.35, 0.06, 0.05], [-1.6, 0.85, 0.95, 0.1, 0.1]], { mat: 'secondary' });
          b.joint(`knee${s}`, { at: [0.1, -1.6, 0.1], axis: 'x', min: -10, max: 110, rest: 0 }, () => {
            b.prism([[-0.4, -0.35], [0.4, -0.35], [0.46, 0.2], [0, 0.55], [-0.46, 0.2]], 0.4, { at: [0, 0.05, 0.42], mat: 'primary', bevel: 0.1 });
            b.loft(FLESH, [[0.1, 0.9, 1.0], [-0.8, 0.95, 1.0], [-1.45, 0.85, 1.0, 0, 0.1]], { mat: 'secondary' });
            for (const x of [-0.34, 0, 0.34]) horn(b, [[x, -1.42, 0.3, 0.24], [x * 1.3, -1.45, 0.85, 0.18], [x * 1.4, -1.6, 1.25, 0.02]], { mat: 'white' });
          });
        });
      });
    });
  },
});

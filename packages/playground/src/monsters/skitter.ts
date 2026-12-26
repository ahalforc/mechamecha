import { definePart } from '#engine';
import { FLESH, body, horn, scute, teeth } from './_kit.ts';

export const skitter = definePart({
  id: 'monster.skitter', kind: 'monster', name: 'SKITTER', blurb: 'Six legs, one idea.', tags: ['brood'],
  build(b) {
    body(b, 1.5, () => {
      b.loft(FLESH, [[-0.8, 0.5, 0.42], [-0.3, 1.2, 0.8, 0, 0.04], [0.5, 1.35, 0.86, 0, 0.08], [1.15, 0.8, 0.56, 0, 0.02]], { axis: 'z', mat: 'secondary' });
      scute(b, 1.15, 0.42, 0.62, { at: [0, 0.42, 0.95], rot: 12 });
      scute(b, 1.65, 0.5, 0.66, { at: [0, 0.46, 0.4], rot: -4 });
      scute(b, 1.5, 0.48, 0.62, { at: [0, 0.4, -0.16], rot: -14, mat: 'tertiary' });
      b.mirror(() => horn(b, [[0.5, 0.6, 0.5, 0.13], [0.8, 1.05, 0.2, 0.09], [0.9, 1.5, -0.35, 0.02]], { mat: 'white' }));

      b.joint('tail', { at: [0, 0.1, -0.7], axis: 'x', min: -60, max: 60, sway: [5, 0.9] }, () => {
        b.sphere(0.72, { at: [0, 0.22, -0.72], squash: [0.92, 0.86, 1.25], mat: 'glow', bias: -1.2 });
        for (let i = 0; i < 4; i++) scute(b, 1.6 - i * 0.24, 0.5, 0.34, { at: [0, 0.78 - i * i * 0.05, -0.2 - i * 0.4], rot: -10 - i * 16, mat: i % 2 ? 'tertiary' : 'primary' });
        horn(b, [[0, 0.25, -1.5, 0.16], [0, 0.6, -2.0, 0.1], [0, 1.25, -2.1, 0.015]], { mat: 'white' });
        b.flare({ at: [0, 0.2, -0.9], r: 0.9 });
      });

      b.joint('head', { at: [0, 0.02, 1.1], axis: 'x', min: -50, max: 50 }, () => {
        b.loft(FLESH, [[-0.2, 0.62, 0.5], [0.25, 0.86, 0.6, 0, 0.02], [0.72, 0.42, 0.3, 0, -0.08]], { axis: 'z', mat: 'primary' });
        scute(b, 0.95, 0.34, 0.5, { at: [0, 0.26, 0.2], rot: 16, mat: 'tertiary' });
        teeth(b, 5, 0.44, 0.24, [0, -0.14, 0.66]);
        b.mirror((s) => {
          b.sphere(0.12, { at: [0.3, 0.12, 0.5], mat: 'glow', seg: 8, rows: 5 });
          b.sphere(0.07, { at: [0.2, 0.2, 0.64], mat: 'glow', seg: 6, rows: 4 });
          b.joint(`jaw${s}`, { at: [0.3, -0.12, 0.42], axis: 'y', min: -50, max: 60, rest: 10, sway: [7, 1.7] }, () => horn(b, [[0, 0, 0, 0.13], [0.3, -0.04, 0.4, 0.11], [0.12, -0.08, 0.95, 0.015]], { mat: 'white' }));
        });
        b.flare({ at: [0, 0.12, 0.72], r: 0.5 });
      });

      b.mirror((s) => {
        for (let i = 0; i < 3; i++) b.group({ at: [0.5, -0.05, 0.8 - i * 0.66], rot: [0, -34 + i * 36, 0] }, () => {
          b.joint(`step${i}${s}`, { axis: 'y', min: -50, max: 50 }, () => b.joint(`lift${i}${s}`, { axis: 'z', min: -40, max: 60 }, () => {
            horn(b, [[0, 0, 0, 0.17], [0.62, 0.5, 0, 0.15], [1.05, 0.72, 0, 0.13]], { mat: 'secondary' });
            b.sphere(0.19, { at: [1.05, 0.72, 0], mat: 'tertiary', seg: 7, rows: 5 });
            horn(b, [[1.05, 0.72, 0, 0.17], [1.5, 0.1, 0, 0.14], [1.95, -1.45, 0, 0.015]], { mat: 'primary' });
            b.blade([[0, -0.03, 0.12, 0.05], [0.5, 0, 0.02, 0.01]], { at: [1.06, 0.8, 0], rot: [0, 0, -20], mat: 'white' });
          }));
        });
      });
    });
  },
});

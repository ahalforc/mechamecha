import { definePart } from '#engine';
import { FLESH, PLATE, body, horn, scute, teeth } from './_kit.ts';

/** For animechs: all legs and ribs, and never alone. */
export const jackal = definePart({
  id: 'monster.jackal', kind: 'monster', name: 'JACKAL', blurb: 'Never comes from the front.', tags: ['brood'],
  build(b) {
    body(b, 2.15, () => {
      // A deep chest, and hardly anything behind it.
      b.loft(FLESH, [[-1.75, 0.62, 0.7, 0, 0.12], [-1.05, 0.95, 0.95, 0, 0.1], [-0.1, 0.72, 0.78, 0, 0.2], [0.9, 1.25, 1.5, 0, 0], [1.6, 0.9, 1.05, 0, 0.16]], { axis: 'z', mat: 'secondary' });
      b.mirror(() => {
        for (let i = 0; i < 4; i++) b.box([0.14, 0.9 - i * 0.12, 0.16], { at: [0.6 - i * 0.06, 0.06 + i * 0.05, 1.15 - i * 0.34], rot: [16, 0, -10], mat: 'white', bevel: 0.05 });
        b.box([0.1, 0.5, 1.0], { at: [0.44, 0.1, 0.55], mat: 'glow', bias: -0.8, bevel: 0.03 });
      });
      for (let i = 0; i < 5; i++) {
        scute(b, 1.15 - Math.abs(i - 1) * 0.14, 0.42, 0.34, { at: [0, 0.72 - i * 0.09, 1.15 - i * 0.62], rot: -34, mat: i % 2 ? 'tertiary' : 'primary' });
        horn(b, [[0, 0.8 - i * 0.08, 1.0 - i * 0.62, 0.13], [0, 1.25 - i * 0.1, 0.62 - i * 0.62, 0.08], [0, 1.42 - i * 0.12, 0.1 - i * 0.6, 0.01]], { mat: 'white' });
      }
      b.flare({ at: [0, 0.5, 0.5], r: 0.9 });

      b.joint('head', { at: [0, 0.5, 1.55], axis: 'x', min: -60, max: 60 }, () => {
        b.loft(FLESH, [[-0.35, 0.7, 0.8], [0.3, 0.62, 0.66, 0, 0.05]], { axis: 'z', mat: 'secondary' });
        b.loft(PLATE, [[0.15, 0.78, 0.66, 0, 0.12], [0.75, 0.66, 0.5, 0, 0.1], [1.75, 0.34, 0.24, 0, -0.02]], { axis: 'z', mat: 'primary' });
        teeth(b, 5, 0.34, 0.26, [0, -0.02, 1.68]);
        b.mirror(() => {
          b.box([0.24, 0.09, 0.08], { at: [0.3, 0.26, 0.92], rot: [0, 34, -20], mat: 'glow', bevel: 0.02 });
          b.flare({ at: [0.32, 0.27, 0.98], r: 0.34 });
          horn(b, [[0.26, 0.4, 0.25, 0.16], [0.46, 0.95, -0.15, 0.1], [0.5, 1.25, -0.85, 0.01]], { mat: 'tertiary' });
        });
        b.joint('jaw', { at: [0, -0.1, 0.3], axis: 'x', min: -5, max: 55, rest: 8 }, () => {
          b.loft(PLATE, [[-0.1, 0.56, 0.24], [0.6, 0.44, 0.2], [1.35, 0.24, 0.13, 0, 0.02]], { axis: 'z', mat: 'secondary' });
          teeth(b, 5, 0.28, 0.24, [0, 0.02, 1.3], true);
        });
      });
      b.joint('tail', { at: [0, 0.25, -1.65], axis: 'x', min: -60, max: 60 }, () => {
        horn(b, [[0, 0, 0, 0.24], [0, 0.35, -0.9, 0.17], [0, 0.2, -1.8, 0.11], [0, 0.6, -2.7, 0.015]], { mat: 'secondary' });
        for (let i = 0; i < 3; i++) horn(b, [[0, 0.36 - i * 0.05, -0.8 - i * 0.5, 0.09], [0, 0.85 - i * 0.05, -1.15 - i * 0.5, 0.01]], { mat: 'white' });
      });

      b.mirror((s) => {
        b.joint(`fore${s}`, { at: [0.56, -0.05, 1.05], axis: 'x', min: -120, max: 90 }, () => {
          b.loft(FLESH, [[0.35, 0.5, 0.8], [-0.35, 0.46, 0.62], [-1.0, 0.3, 0.36]], { mat: 'secondary' });
          scute(b, 0.62, 0.5, 0.2, { at: [0.12, -0.2, 0.3], rot: 6, mat: 'primary' });
          b.joint(`paw${s}`, { at: [0, -1.0, 0], axis: 'x', min: -120, max: 60 }, () => {
            b.loft(FLESH, [[0.08, 0.3, 0.36], [-0.7, 0.22, 0.26], [-1.02, 0.36, 0.5, 0, 0.1]], { mat: 'primary' });
            for (const x of [-0.13, 0, 0.13]) horn(b, [[x, -0.98, 0.26, 0.08], [x * 1.3, -0.95, 0.5, 0.06], [x * 1.3, -1.08, 0.7, 0.01]], { mat: 'white' });
          });
        });
        b.joint(`hind${s}`, { at: [0.46, 0.05, -1.2], axis: 'x', min: -100, max: 100 }, () => {
          b.loft(FLESH, [[0.35, 0.5, 0.95], [-0.45, 0.46, 0.78], [-1.05, 0.28, 0.36]], { mat: 'secondary' });
          scute(b, 0.6, 0.6, 0.2, { at: [0.12, -0.15, 0.34], rot: 10, mat: 'tertiary' });
          b.joint(`hock${s}`, { at: [0, -1.05, 0], axis: 'x', min: -40, max: 130 }, () => {
            b.loft(FLESH, [[0.08, 0.28, 0.36], [-0.8, 0.2, 0.26], [-1.12, 0.34, 0.48, 0, 0.1]], { mat: 'primary' });
            horn(b, [[0, -0.1, -0.12, 0.1], [0, 0.12, -0.5, 0.01]], { mat: 'white' });
          });
        });
      });
    });
  },
});

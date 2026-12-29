import { definePart } from '#engine';
import { FLESH, PLATE, body, horn, scute, teeth } from './_kit.ts';

/** For animechs: three charges, one after the other, and the soft spot is at the end that has just gone by. */
export const razorback = definePart({
  id: 'monster.razorback', kind: 'monster', name: 'RAZORBACK', blurb: 'Turns around faster than you do.', tags: ['brood'],
  build(b) {
    body(b, 3.7, () => {
      // Most of it is shoulder.
      b.loft(FLESH, [[-3.4, 1.7, 1.7, 0, -0.1], [-2.2, 2.7, 2.6, 0, 0], [-0.4, 2.8, 2.9, 0, 0.2], [1.2, 3.6, 3.9, 0, 0.5], [2.4, 2.9, 3.0, 0, 0.4], [3.0, 1.9, 2.0, 0, 0.1]], { axis: 'z', mat: 'secondary' });
      b.mirror(() => {
        b.prism([[-0.9, -1.2], [1.0, -0.9], [1.25, 0.5], [0.2, 1.5], [-1.0, 0.8]], 0.4, { at: [1.62, 0.7, 1.25], rot: [0, 82, 0], mat: 'primary', bevel: 0.14 });
        for (let i = 0; i < 3; i++) b.box([0.3, 1.7 - i * 0.2, 0.42], { at: [1.34 - i * 0.05, 0.15, -0.5 - i * 0.75], rot: [10, 0, -8], mat: i % 2 ? 'tertiary' : 'primary', bevel: 0.1 });
        b.box([0.2, 0.5, 2.6], { at: [1.18, 0.1, -1.1], mat: 'glow', bias: -0.9, bevel: 0.05 });
      });
      // The ridge it is named for.
      for (let i = 0; i < 8; i++) {
        const z = 2.5 - i * 0.78, y = 2.3 - Math.max(0, i - 1) * 0.2, l = 1.9 - Math.abs(i - 2) * 0.2;
        scute(b, 2.0 - Math.abs(i - 2) * 0.18, 0.6, 0.5, { at: [0, y - 0.35, z], rot: -28, mat: i % 2 ? 'tertiary' : 'primary' });
        horn(b, [[0, y - 0.2, z - 0.1, 0.3], [0, y + l * 0.6, z - 0.5, 0.2], [0, y + l, z - 1.3, 0.015]], { mat: 'white' });
      }
      // And the furnace at the other end.
      b.sphere(0.95, { at: [0, 0.35, -3.25], squash: [1.1, 1, 0.7], mat: 'glow' });
      b.group({ at: [0, 0.35, -3.2] }, () => b.radial(5, () => horn(b, [[0.95, 0, 0, 0.2], [1.25, 0, -0.6, 0.12], [0.95, 0, -1.1, 0.01]], { mat: 'tertiary' }), { axis: 'z' }));
      b.flare({ at: [0, 0.35, -3.9], r: 1.7 });
      b.motes({ at: [0, 0.8, -3.6], r: 1.8, n: 12, color: 'heat', rise: 0.9 });

      b.joint('head', { at: [0, -0.1, 2.75], axis: 'x', min: -60, max: 60 }, () => {
        b.loft(PLATE, [[-0.5, 1.8, 1.9], [0.6, 1.75, 1.6, 0, 0.05], [1.8, 1.05, 0.95, 0, -0.2], [2.5, 0.95, 0.8, 0, -0.3]], { axis: 'z', mat: 'secondary' });
        b.prism([[-0.85, -0.5], [0.85, -0.5], [1.0, 0.4], [0.4, 1.3], [-0.4, 1.3], [-1.0, 0.4]], 0.42, { at: [0, 0.72, 0.95], rot: [-56, 0, 0], mat: 'primary', bevel: 0.14 });
        b.prism([[-0.5, -0.4], [0.5, -0.4], [0.38, 0.5], [-0.38, 0.5]], 0.3, { at: [0, 0.32, 2.0], rot: [-66, 0, 0], mat: 'tertiary', bevel: 0.08 });
        b.cyl(0.46, 0.22, { at: [0, -0.3, 2.55], rot: [90, 0, 0], seg: 12, mat: 'tertiary' });
        horn(b, [[0, 0.5, 1.7, 0.3], [0, 1.3, 2.15, 0.2], [0, 2.1, 2.2, 0.015]], { mat: 'white' });
        b.mirror(() => {
          b.box([0.36, 0.14, 0.12], { at: [0.7, 0.52, 1.25], rot: [0, 40, -18], mat: 'glow', bevel: 0.03 });
          b.flare({ at: [0.74, 0.54, 1.35], r: 0.55 });
          // Tusks, out and up.
          horn(b, [[0.5, -0.5, 1.7, 0.3], [1.35, -0.75, 2.3, 0.26], [1.6, -0.1, 3.2, 0.17], [1.25, 0.9, 3.7, 0.015]], { mat: 'white' });
          horn(b, [[0.6, -0.55, 1.1, 0.22], [1.3, -0.9, 1.5, 0.16], [1.6, -0.5, 2.2, 0.012]], { mat: 'white' });
          horn(b, [[0.7, 0.9, 0.1, 0.24], [1.25, 1.35, -0.2, 0.16], [1.4, 1.5, -0.9, 0.012]], { mat: 'tertiary' });
        });
        b.joint('jaw', { at: [0, -0.6, 0.4], axis: 'x', min: -5, max: 45, rest: 4 }, () => {
          b.loft(PLATE, [[-0.2, 1.2, 0.5], [1.0, 0.9, 0.44], [1.8, 0.7, 0.3, 0, 0.05]], { axis: 'z', mat: 'secondary' });
          teeth(b, 5, 0.5, 0.26, [0, 0.12, 1.75], true);
        });
      });
      b.joint('tail', { at: [0, 1.0, -3.3], axis: 'x', min: -70, max: 60 }, () => horn(b, [[0, 0, 0, 0.2], [0, 0.5, -0.8, 0.14], [0, 0.2, -1.6, 0.1], [0, 0.7, -2.0, 0.02]], { mat: 'tertiary' }));

      b.mirror((s) => {
        b.joint(`fore${s}`, { at: [1.25, -0.4, 1.5], axis: 'x', min: -110, max: 90 }, () => {
          b.loft(FLESH, [[0.8, 1.2, 1.9], [-0.5, 1.15, 1.5], [-1.6, 0.8, 0.95]], { mat: 'secondary' });
          scute(b, 1.4, 0.9, 0.36, { at: [0.3, -0.3, 0.72], rot: 4, mat: 'primary' });
          b.joint(`paw${s}`, { at: [0, -1.6, 0], axis: 'x', min: -120, max: 40 }, () => {
            b.sphere(0.5, { mat: 'tertiary', seg: 10, rows: 7 });
            b.loft(PLATE, [[0, 0.8, 0.9], [-0.9, 0.72, 0.8], [-1.7, 1.05, 1.15, 0, 0.1]], { mat: 'primary' });
            for (const x of [-0.3, 0.3]) horn(b, [[x, -1.45, 0.45, 0.24], [x * 1.1, -1.5, 0.85, 0.18], [x * 1.1, -1.68, 1.15, 0.03]], { mat: 'white' });
          });
        });
        b.joint(`hind${s}`, { at: [1.0, -0.4, -2.0], axis: 'x', min: -100, max: 100 }, () => {
          b.loft(FLESH, [[0.7, 1.0, 1.7], [-0.6, 1.0, 1.5], [-1.6, 0.66, 0.8]], { mat: 'secondary' });
          scute(b, 1.2, 0.8, 0.32, { at: [0.26, -0.4, 0.6], rot: 6, mat: 'tertiary' });
          b.joint(`hock${s}`, { at: [0, -1.6, 0], axis: 'x', min: -40, max: 130 }, () => {
            b.sphere(0.42, { mat: 'tertiary', seg: 10, rows: 7 });
            b.loft(PLATE, [[0, 0.66, 0.76], [-0.9, 0.58, 0.66], [-1.7, 0.86, 1.0, 0, 0.1]], { mat: 'primary' });
          });
        });
      });
    });
  },
});

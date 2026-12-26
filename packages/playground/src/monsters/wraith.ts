import { definePart } from '#engine';
import { FLESH, body, horn, scute, teeth } from './_kit.ts';

export const wraith = definePart({
  id: 'monster.wraith', kind: 'monster', name: 'WRAITH', blurb: 'A ray that swam up out of the dark and kept going.', tags: ['brood'],
  build(b) {
    body(b, 0, () => {
      b.loft(FLESH, [[-1.7, 0.34, 0.3], [-0.9, 1.0, 0.6, 0, 0.05], [0.2, 1.5, 0.82, 0, 0.08], [1.1, 1.1, 0.6], [1.7, 0.6, 0.34, 0, -0.06]], { axis: 'z', mat: 'secondary' });
      for (let i = 0; i < 5; i++) scute(b, 1.5 - Math.abs(i - 1.6) * 0.22, 0.46, 0.5, { at: [0, 0.36 - Math.abs(i - 1.4) * 0.05, 0.95 - i * 0.52], rot: 4 - i * 7, mat: i % 2 ? 'tertiary' : 'primary' });
      b.box([0.36, 0.06, 1.7], { at: [0, -0.36, 0.1], mat: 'glow', bias: -0.8, bevel: 0.02 });
      b.flare({ at: [0, -0.5, 0.3], r: 1.1 });
      teeth(b, 6, 0.62, 0.26, [0, -0.12, 1.62]);
      b.mirror((s) => {
        b.sphere(0.13, { at: [0.42, 0.1, 1.24], mat: 'glow', seg: 8, rows: 5 });
        horn(b, [[0.42, 0.02, 1.3, 0.15], [0.72, 0.06, 1.95, 0.1], [0.5, -0.05, 2.6, 0.012]], { mat: 'white' });
        b.flare({ at: [0.44, 0.12, 1.32], r: 0.42 });
        b.joint(`flap${s}`, { at: [0.5, 0.06, 0.1], axis: 'z', min: -70, max: 80 }, () => {
          b.prism([[0, 1.1], [1.5, 0.75], [1.62, -0.55], [0.8, -0.95], [0, -0.85]], 0.13, { axis: 'y', mat: 'primary', bevel: 0.05 });
          b.prism([[0.1, 0.8], [1.45, 0.5], [1.5, -0.3], [0.3, -0.5]], 0.19, { axis: 'y', mat: 'secondary', bevel: 0.05 });
          horn(b, [[0, 0.05, 1.05, 0.15], [1.0, 0.1, 0.95, 0.13], [1.62, 0.05, 0.62, 0.1]], { mat: 'tertiary' });
          b.box([1.0, 0.05, 0.07], { at: [0.85, 0.11, 0.1], rot: [0, 10, 0], mat: 'glow', bevel: 0 });
          b.joint(`tip${s}`, { at: [1.55, 0, 0.1], axis: 'z', min: -70, max: 80 }, () => {
            b.prism([[0, 0.62], [1.2, 0.1], [2.5, -1.55], [1.1, -0.72], [0.5, -1.2], [0, -0.6]], 0.1, { axis: 'y', mat: 'primary', bevel: 0.04 });
            horn(b, [[0, 0.02, 0.55, 0.11], [1.2, 0.05, 0.08, 0.08], [2.55, 0, -1.6, 0.012]], { mat: 'tertiary' });
          });
        });
      });
      // A whip of a tail, each link swinging a little later than the last.
      const link = (i: number) => {
        if (i > 5) return;
        b.joint(`t${i}`, { at: [0, 0, i ? -0.62 : -1.6], axis: i % 2 ? 'y' : 'x', min: -40, max: 40, sway: [11, 0.55, -i * 0.13] }, () => {
          horn(b, [[0, 0, 0.05, 0.17 - i * 0.022], [0, 0, -0.66, 0.15 - i * 0.022]], { mat: i % 2 ? 'secondary' : 'tertiary' });
          if (i === 5) b.blade([[0, -0.05, 0.05, 0.05], [0.4, -0.3, 0.3, 0.05], [1.15, -0.01, 0.01, 0.01]], { at: [0, 0, -0.6], rot: [-90, 0, 0], mat: 'white' });
          link(i + 1);
        });
      };
      link(0);
    });
  },
});

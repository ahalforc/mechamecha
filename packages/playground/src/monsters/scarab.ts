import { definePart } from '#engine';
import { FLESH, PLATE, body, horn, scute } from './_kit.ts';

/** For mechs: a beetle behind a ram as thick as a bank door. */
export const scarab = definePart({
  id: 'monster.scarab', kind: 'monster', name: 'SCARAB', blurb: 'Puts its head down and walks.', tags: ['brood'],
  build(b) {
    body(b, 2.1, () => {
      b.loft(FLESH, [[-2.0, 1.4, 1.0, 0, 0.1], [-0.8, 3.0, 1.9, 0, 0.1], [0.7, 3.2, 2.0, 0, 0.1], [1.6, 2.2, 1.4]], { axis: 'z', mat: 'secondary' });
      // Two shells over the back, with light in the seam between them.
      b.box([0.2, 0.3, 3.0], { at: [0, 1.12, -0.4], mat: 'glow', bias: -0.6, bevel: 0.04 });
      b.mirror(() => {
        b.sphere(1.75, { at: [0.52, 0.18, -0.5], squash: [0.72, 0.74, 1.12], mat: 'primary', seg: 14, rows: 9 });
        for (let i = 0; i < 3; i++) b.box([0.9, 0.16, 0.2], { at: [1.0, 1.02 - i * 0.12, 0.5 - i * 0.75], rot: [-6 - i * 8, 0, -28], mat: 'tertiary', bevel: 0.05 });
      });
      for (let i = 0; i < 2; i++) scute(b, 2.6 - i * 0.3, 0.9, 0.5, { at: [0, 0.8, 1.25 - i * 0.5], rot: 16 - i * 12, mat: i ? 'primary' : 'tertiary' });
      b.flare({ at: [0, 1.3, -0.6], r: 1.3 });

      b.joint('head', { at: [0, -0.1, 1.5], axis: 'x', min: -50, max: 40 }, () => {
        b.loft(PLATE, [[-0.2, 1.5, 1.2], [0.5, 1.7, 1.2, 0, 0.05], [1.0, 1.1, 0.7, 0, -0.05]], { axis: 'z', mat: 'secondary' });
        // The ram.
        b.prism([[-1.75, -0.95], [1.75, -0.95], [2.05, 0.3], [1.1, 1.25], [-1.1, 1.25], [-2.05, 0.3]], 0.55, { at: [0, 0.1, 1.15], rot: [-10, 0, 0], mat: 'primary', bevel: 0.16 });
        b.prism([[-1.0, -0.6], [1.0, -0.6], [1.2, 0.25], [0.6, 0.85], [-0.6, 0.85], [-1.2, 0.25]], 0.3, { at: [0, 0.12, 1.5], rot: [-10, 0, 0], mat: 'tertiary', bevel: 0.1 });
        horn(b, [[0, 0.75, 1.3, 0.42], [0, 1.6, 2.1, 0.3], [0, 2.7, 2.3, 0.02]], { mat: 'white' });
        b.mirror(() => {
          b.box([0.42, 0.14, 0.12], { at: [0.62, 0.42, 1.72], rot: [-10, 8, -16], mat: 'glow', bevel: 0.03 });
          b.flare({ at: [0.62, 0.42, 1.85], r: 0.5 });
          horn(b, [[1.3, -0.4, 1.1, 0.3], [1.9, -0.6, 1.9, 0.2], [1.5, -0.4, 2.8, 0.02]], { mat: 'white' });
        });
      });

      b.mirror((s) => {
        for (let i = 0; i < 3; i++) b.group({ at: [1.2, -0.35, 1.0 - i * 1.05], rot: [0, -26 + i * 28, 0] }, () => {
          b.joint(`step${i}${s}`, { axis: 'y', min: -40, max: 40 }, () => b.joint(`lift${i}${s}`, { axis: 'z', min: -30, max: 45 }, () => {
            horn(b, [[0, 0, 0, 0.42], [0.9, 0.5, 0, 0.38], [1.35, 0.35, 0, 0.32]], { mat: 'secondary' });
            b.sphere(0.42, { at: [1.35, 0.36, 0], mat: 'tertiary', seg: 8, rows: 6 });
            horn(b, [[1.35, 0.36, 0, 0.36], [1.75, -0.6, 0, 0.28], [1.9, -1.72, 0, 0.06]], { mat: 'primary' });
          }));
        });
      });
    });
  },
});

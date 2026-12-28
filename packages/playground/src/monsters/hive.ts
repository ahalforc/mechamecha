import { definePart } from '#engine';
import { FLESH, body, horn, scute } from './_kit.ts';

/** For swarms: a drifting bunch of egg sacs. Shoot one, and the others do not care. */
export const hive = definePart({
  id: 'monster.hive', kind: 'monster', name: 'HIVE', blurb: 'Seven sacs on one stalk.', tags: ['brood'],
  build(b) {
    body(b, 0, () => {
      // A cap to hang from.
      b.loft(FLESH, [[0.7, 1.6, 1.6], [1.2, 3.4, 3.4], [1.9, 2.6, 2.6], [2.3, 0.8, 0.8]], { mat: 'secondary' });
      b.radial(7, (i) => scute(b, 1.3, 0.8, 0.34, { at: [0, 1.15, 1.5], rot: 34, mat: i % 2 ? 'tertiary' : 'primary' }));
      b.cyl(0.42, 2.6, { r2: 0.6, seg: 8, at: [0, -0.3, 0], mat: 'secondary' });
      b.sphere(0.95, { at: [0, -0.3, 0], mat: 'glow', bias: -0.8, seg: 12, rows: 8 });
      b.flare({ at: [0, -0.3, 0], r: 1.8 });
      b.motes({ at: [0, -0.4, 0], r: 2.6, n: 16 });
      for (let i = 0; i < 6; i++) b.group({ rot: [0, i * 60, 0] }, () => {
        b.joint(`pod${i}`, { at: [0, 0.7, 1.0], axis: 'x', min: -70, max: 40, rest: 0, sway: [7, 0.4, i * 0.17] }, () => {
          horn(b, [[0, 0, 0, 0.2], [0, -0.5, 0.6, 0.16], [0, -1.0, 0.85, 0.14]], { mat: 'secondary' });
          b.sphere(0.78, { at: [0, -1.7, 1.0], squash: [0.9, 1.15, 0.9], mat: 'glow', bias: -1.3, seg: 10, rows: 8 });
          b.group({ at: [0, 0, 1.0] }, () => b.radial(4, () => horn(b, [[0, -0.95, 0.32, 0.12], [0, -1.7, 0.78, 0.1], [0, -2.5, 0.34, 0.02]], { mat: i % 2 ? 'primary' : 'tertiary' }), { start: 45 }));
          horn(b, [[0, -2.4, 1.0, 0.1], [0, -3.1, 1.05, 0.06], [0, -3.7, 0.8, 0.01]], { mat: 'white' });
        });
      });
    });
  },
});

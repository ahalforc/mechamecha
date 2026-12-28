import { definePart } from '#engine';
import { FLESH, body, horn, scute } from './_kit.ts';

/** For exos: hangs in the air like a dragonfly, and is somewhere else a moment later. */
export const flicker = definePart({
  id: 'monster.flicker', kind: 'monster', name: 'FLICKER', blurb: 'Hovers, darts, stings.', tags: ['brood'],
  build(b) {
    body(b, 0, () => {
      b.loft(FLESH, [[-0.55, 0.3, 0.3], [-0.1, 0.72, 0.66, 0, 0.04], [0.45, 0.8, 0.7, 0, 0.06], [0.85, 0.5, 0.44, 0, 0.02]], { axis: 'z', mat: 'secondary' });
      for (let i = 0; i < 3; i++) scute(b, 0.86 - i * 0.14, 0.34, 0.36, { at: [0, 0.32, 0.5 - i * 0.36], rot: 6 - i * 12, mat: i % 2 ? 'tertiary' : 'primary' });
      b.mirror((s) => {
        // Eyes as big as its head.
        b.sphere(0.3, { at: [0.3, 0.16, 0.92], squash: [0.8, 1, 1], mat: 'glow', seg: 10, rows: 7 });
        b.flare({ at: [0.32, 0.18, 1.1], r: 0.5 });
        horn(b, [[0.12, -0.16, 0.9, 0.07], [0.2, -0.32, 1.25, 0.05], [0.06, -0.36, 1.5, 0.01]], { mat: 'white' });
        for (const [i, z, turn] of [[0, 0.42, 14], [1, -0.02, -20]] as const) b.group({ at: [0.24, 0.34, z], rot: [0, turn, 0] }, () => {
          b.joint(`wing${i}${s}`, { axis: 'z', min: -60, max: 70, rest: 12 }, () => {
            b.prism([[0, 0.12], [1.1, 0.3], [2.1, 0.12], [2.2, -0.08], [1.1, -0.22], [0, -0.1]], 0.04, { axis: 'y', mat: 'glow', bias: -0.9, bevel: 0 });
            horn(b, [[0, 0, 0.1, 0.06], [1.1, 0.02, 0.28, 0.045], [2.15, 0, 0.08, 0.01]], { mat: 'primary' });
          });
        });
        horn(b, [[0.3, -0.24, 0.3, 0.06], [0.52, -0.62, 0.36, 0.045], [0.36, -0.95, 0.6, 0.01]], { mat: 'tertiary' });
      });
      const link = (i: number) => {
        if (i > 3) return;
        b.joint(`t${i}`, { at: [0, 0, i ? -0.5 : -0.5], axis: 'x', min: -60, max: 60, sway: [6, 0.9, -i * 0.12] }, () => {
          const r = 0.24 - i * 0.045;
          b.loft(FLESH, [[0.05, r * 2, r * 2], [-0.5, r * 1.7, r * 1.7]], { axis: 'z', mat: i % 2 ? 'secondary' : 'primary' });
          b.torus(r * 1.02, 0.035, { axis: 'z', at: [0, 0, -0.08], seg: 10, tube: 4, mat: 'glow', bias: -0.4 });
          if (i === 3) horn(b, [[0, 0, -0.45, 0.1], [0, -0.1, -0.8, 0.06], [0, -0.42, -1.2, 0.01]], { mat: 'white' });
          link(i + 1);
        });
      };
      link(0);
    });
  },
});

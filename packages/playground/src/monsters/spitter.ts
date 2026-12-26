import { definePart } from '#engine';
import { FLESH, body, horn, scute } from './_kit.ts';

export const spitter = definePart({
  id: 'monster.spitter', kind: 'monster', name: 'SPITTER', blurb: 'A stomach that learned to aim.', tags: ['brood'],
  build(b) {
    body(b, 2.3, () => {
      // The sac hangs in a cage of ribs.
      b.sphere(1.25, { at: [0, 0.1, -0.35], squash: [1, 0.92, 1.12], mat: 'glow', bias: -1.4, seg: 16, rows: 10 });
      b.loft(FLESH, [[-1.0, 1.3, 1.5], [-0.72, 2.2, 2.2, 0, -0.1], [-0.4, 1.5, 1.6, 0, -0.1]], { mat: 'secondary' });
      for (let i = 0; i < 5; i++) b.torus(1.32 - Math.abs(i - 1.8) * 0.09, 0.12, { axis: 'z', at: [0, 0.1, 0.55 - i * 0.44], arc: 220, start: -20, seg: 16, tube: 5, mat: i % 2 ? 'white' : 'primary' });
      for (let i = 0; i < 4; i++) scute(b, 1.7 - i * 0.2, 0.62, 0.42, { at: [0, 1.28 - i * i * 0.09, 0.3 - i * 0.55], rot: -6 - i * 15, mat: i % 2 ? 'tertiary' : 'primary' });
      b.flare({ at: [0, 0.2, -0.3], r: 1.6 });
      b.motes({ at: [0, 0.4, -0.2], r: 2, n: 14 });

      b.joint('aim', { at: [0, 0.5, 0.75], axis: 'x', min: -80, max: 40, rest: -28 }, () => {
        b.joint('recoil', { slide: 'z', min: -1, max: 0.4 }, () => {
          b.loft(FLESH, [[-0.3, 1.1, 1.1], [0.35, 0.86, 0.9], [1.0, 0.72, 0.74], [1.5, 0.98, 1.0]], { axis: 'z', mat: 'secondary' });
          for (const z of [0.15, 0.55, 0.95]) b.torus(0.47, 0.1, { axis: 'z', at: [0, 0, z], seg: 12, tube: 5, mat: 'tertiary' });
          b.sphere(0.36, { at: [0, 0, 1.44], mat: 'glow', seg: 10, rows: 6 });
          b.radial(5, (i) => b.joint(`lip${i}`, { at: [0, 0.4, 1.4], axis: 'x', min: -70, max: 40, rest: 6, sway: [8, 0.7, i * 0.2] }, () => {
            b.blade([[0, -0.26, 0.26, 0.1], [0.5, -0.2, 0.2, 0.09], [0.95, -0.02, 0.02, 0.02]], { rot: [62, 0, 0], mat: 'primary' });
            b.cyl(0.06, 0.34, { r2: 0.005, seg: 5, at: [0, 0.12, 0.72], rot: [150, 0, 0], mat: 'white' });
          }), { axis: 'z' });
        });
      });

      b.mirror((s) => {
        b.sphere(0.16, { at: [0.62, 0.92, 0.72], mat: 'glow', seg: 8, rows: 5 });
        for (const [i, z, turn] of [[0, 0.55, -38], [1, -0.85, 40]] as const) b.group({ at: [0.75, -0.55, z], rot: [0, turn, 0] }, () => {
          b.joint(`step${i}${s}`, { axis: 'y', min: -40, max: 40 }, () => b.joint(`lift${i}${s}`, { axis: 'z', min: -30, max: 40 }, () => {
            horn(b, [[0, 0, 0, 0.42], [0.75, 0.42, 0, 0.36], [1.15, 0.3, 0, 0.3]], { mat: 'secondary' });
            horn(b, [[1.1, 0.42, 0, 0.36], [1.4, -0.5, 0, 0.3], [1.5, -1.75, 0, 0.24]], { mat: 'primary' });
            for (const a of [-36, 0, 36]) b.group({ at: [1.5, -1.6, 0], rot: [0, a, 0] }, () => horn(b, [[0, 0, 0, 0.17], [0.4, 0.02, 0, 0.12], [0.68, -0.14, 0, 0.02]], { mat: 'white' }));
          }));
        });
      });
    });
  },
});

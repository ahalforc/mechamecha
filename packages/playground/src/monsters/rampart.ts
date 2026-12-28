import { definePart } from '#engine';
import { FLESH, PLATE, body, horn, scute, teeth } from './_kit.ts';

/** For dreadnoughts: a tortoise the size of a block of flats, with a mortar grown into its back. */
export const rampart = definePart({
  id: 'monster.rampart', kind: 'monster', name: 'RAMPART', blurb: 'Sits down, and shells whatever flies.', tags: ['brood'],
  build(b) {
    body(b, 4.6, () => {
      b.loft(FLESH, [[-4.6, 3.4, 2.2, 0, 0], [-2.4, 7.4, 4.0, 0, 0.2], [1.8, 7.8, 4.2, 0, 0.2], [4.4, 4.0, 2.4, 0, 0]], { axis: 'z', mat: 'secondary' });
      // The shell, in rings of slabs.
      b.sphere(4.7, { at: [0, 0.5, -0.2], squash: [0.98, 0.72, 1.1], mat: 'primary', seg: 14, rows: 8 });
      for (const [n, r, y, tilt, size] of [[10, 4.5, 1.1, 24, 2.1], [7, 3.0, 3.0, 52, 1.7]] as const) b.radial(n, (i) => {
        b.group({ at: [0, y, r], rot: [-tilt, 0, 0] }, () => {
          b.box([size, size * 0.95, 0.6], { mat: i % 2 ? 'tertiary' : 'primary', bevel: 0.18 });
          b.box([size * 0.5, 0.14, 0.12], { at: [0, -size * 0.2, 0.34], mat: 'glow', bias: -0.7, bevel: 0.02 });
        });
      });
      b.mirror(() => { for (let i = 0; i < 3; i++) horn(b, [[3.9, 1.4, 2.0 - i * 2.2, 0.6], [5.2, 2.2, 1.8 - i * 2.4, 0.36], [5.9, 3.4, 1.4 - i * 2.6, 0.03]], { mat: 'white' }); });
      b.motes({ at: [0, 5, 0], r: 4, n: 14, color: 'heat', rise: 0.7 });

      b.joint('turn', { at: [0, 3.6, -0.3], axis: 'y', min: -180, max: 180 }, () => {
        b.cyl(1.9, 1.0, { seg: 12, at: [0, 0.2, 0], mat: 'secondary', bevel: 0.2 });
        b.joint('barrel', { at: [0, 0.7, 0], axis: 'x', min: -85, max: 10, rest: -40 }, () => b.joint('recoil', { slide: 'z', min: -1.6, max: 0.4 }, () => {
          b.loft(PLATE, [[-1.6, 2.0, 1.9], [0, 2.5, 2.3], [2.2, 1.9, 1.9], [4.4, 1.7, 1.7], [5.0, 2.3, 2.3]], { axis: 'z', mat: 'primary' });
          for (const z of [0.8, 2.2, 3.6]) b.torus(1.12, 0.2, { axis: 'z', at: [0, 0, z], seg: 14, tube: 5, mat: 'tertiary' });
          b.sphere(0.85, { at: [0, 0, 4.75], mat: 'glow', seg: 12, rows: 7 });
          b.radial(4, () => horn(b, [[0, 1.0, 4.6, 0.3], [0, 1.5, 5.4, 0.2], [0, 1.2, 6.2, 0.02]], { mat: 'white' }), { axis: 'z' });
          b.flare({ at: [0, 0, 5.2], r: 1.8 });
        }));
      });

      b.joint('head', { at: [0, -0.7, 4.2], axis: 'x', min: -40, max: 40 }, () => {
        b.loft(PLATE, [[-0.6, 1.9, 1.7], [1.0, 2.3, 1.9, 0, 0.1], [2.4, 1.4, 1.1, 0, -0.2]], { axis: 'z', mat: 'primary' });
        scute(b, 2.4, 1.0, 0.9, { at: [0, 0.8, 0.7], rot: 14, mat: 'tertiary' });
        teeth(b, 7, 1.3, 0.5, [0, -0.5, 2.3]);
        b.mirror(() => { b.box([0.5, 0.2, 0.2], { at: [0.75, 0.35, 1.9], rot: [0, 24, -14], mat: 'glow', bevel: 0.04 }); b.flare({ at: [0.75, 0.35, 2.05], r: 0.9 }); });
      });

      b.mirror((s) => {
        for (const [i, z] of [[0, 2.7], [1, -2.7]] as const) b.joint(`hip${i}${s}`, { at: [3.0, -0.7, z], axis: 'x', min: -50, max: 50 }, () => {
          b.loft(FLESH, [[0.8, 2.2, 2.3], [-1.4, 2.4, 2.5, 0.2, 0], [-3.7, 2.7, 2.8, 0.3, 0.1]], { mat: 'secondary' });
          b.box([2.7, 1.0, 0.5], { at: [0.3, -1.6, 1.25], rot: [-6, 0, 0], mat: 'primary', bevel: 0.16 });
          for (const x of [-0.8, 0, 0.8]) horn(b, [[0.3 + x, -3.6, 1.1, 0.42], [0.3 + x * 1.2, -3.7, 1.9, 0.3], [0.3 + x * 1.25, -3.85, 2.5, 0.03]], { mat: 'white' });
        });
      });
    });
  },
});

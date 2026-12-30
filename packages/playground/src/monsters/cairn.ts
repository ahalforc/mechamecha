import { definePart } from '#engine';
import { body, scute } from './_kit.ts';

const CUT = { seg: 7, rows: 5 };

/** For dreadmechs: a heap of boulders that hops, with three more going around it that it does not mind losing. */
export const cairn = definePart({
  id: 'monster.cairn', kind: 'monster', name: 'CAIRN', blurb: 'Somebody stacked it. Then it left.', tags: ['brood'],
  build(b) {
    body(b, 1.9, () => {
      // Stones that do not quite touch, and what holds them together shining through the gaps.
      b.cyl(0.95, 4.6, { r2: 0.5, at: [0, 0.75, 0], seg: 8, mat: 'glow', bias: -0.8 });
      b.sphere(1.95, { ...CUT, at: [0, -0.75, 0], squash: [1.12, 0.6, 1.04], rot: [4, 20, -3], mat: 'secondary' });
      b.sphere(1.75, { ...CUT, at: [0.1, 0.72, 0.05], squash: [1.08, 0.5, 1.0], rot: [-5, 62, 5], mat: 'primary' });
      b.sphere(1.4, { ...CUT, at: [-0.1, 1.95, 0], squash: [1.05, 0.52, 1.06], rot: [6, 100, -4], mat: 'secondary' });
      for (let i = 0; i < 3; i++) scute(b, 2.6 - i * 0.5, 0.7, 0.5, { at: [0, -0.5 + i * 1.3, -1.45 + i * 0.25], rot: 196, mat: i % 2 ? 'primary' : 'tertiary' });
      b.mirror(() => {
        for (const z of [0.75, -0.75]) b.prism([[-0.55, -0.9], [0.5, -0.9], [0.62, 0.2], [0.1, 0.62], [-0.5, 0.35]], 0.9, { at: [1.15, -1.0, z], rot: [0, 32, -8], mat: 'primary', bevel: 0.16 });
        b.sphere(0.85, { ...CUT, at: [1.5, 0.35, 0.3], squash: [0.8, 1, 0.9], rot: [0, 30, 20], mat: 'tertiary' });
      });
      b.flare({ at: [0, 0.6, 1.5], r: 1.7 });
      b.motes({ at: [0, 2, 0], r: 2.6, n: 10, color: 'glow', rise: 0.5 });

      // The one on top looks around.
      b.joint('head', { at: [0, 2.75, 0.1], axis: 'x', min: -50, max: 50 }, () => {
        b.sphere(1.05, { ...CUT, at: [0, 0.25, 0], squash: [1.1, 0.72, 1.05], rot: [0, 45, 6], mat: 'primary' });
        b.prism([[-0.95, 0], [0.95, 0], [0.7, 0.5], [-0.7, 0.5]], 0.5, { at: [0, 0.3, 0.7], rot: [18, 0, 0], mat: 'tertiary', bevel: 0.12 });
        b.box([1.1, 0.16, 0.14], { at: [0, 0.18, 1.05], mat: 'glow', bevel: 0.04 });
        b.flare({ at: [0, 0.18, 1.2], r: 0.9 });
      });

      b.joint('ring', { at: [0, 0.9, 0], axis: 'y', min: -180, max: 180 }, () => {
        for (let i = 0; i < 3; i++) b.group({ rot: [0, i * 120, 0] }, () => b.joint(`stone${i}`, { slide: 'y', min: -12, max: 12 }, () => {
          b.sphere(0.92, { ...CUT, at: [0, 0, 2.9], squash: [1.05, 0.85, 0.95], rot: [i * 40, i * 70, 12], mat: i === 1 ? 'tertiary' : 'secondary' });
          b.torus(0.8, 0.08, { at: [0, 0, 2.9], rot: [80, 0, i * 24], seg: 10, tube: 4, mat: 'glow' });
        }));
      });
    });
  },
});

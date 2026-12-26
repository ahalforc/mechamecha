import { definePart } from '#engine';
import { FLESH, PLATE, body, horn, teeth } from './_kit.ts';

export const colossus = definePart({
  id: 'monster.colossus', kind: 'monster', name: 'COLOSSUS', blurb: 'The basin has a tide, and this is what pulls it.', tags: ['brood', 'boss'],
  build(b) {
    body(b, 11, () => {
      b.loft(FLESH, [[-1.8, 4.6, 5.0, 0, -0.6], [0, 5.8, 6.0], [3, 6.6, 6.2, 0, 0.8], [6, 6.2, 5.2, 0, 1.9], [8.4, 3.6, 3.6, 0, 2.9]], { mat: 'secondary' });
      // Overlapping belly bands, chest plates over them.
      for (let i = 0; i < 6; i++) b.box([3.9 - Math.abs(i - 3) * 0.3, 1.15, 0.9], { at: [0, -1 + i * 1.12, 2.6 + i * 0.36], rot: [-12, 0, 0], mat: 'tertiary', bevel: 0.24 });
      b.mirror(() => b.prism([[0.2, -1.4], [2.7, -0.8], [3.1, 1.3], [0.3, 1.0]], 1.2, { at: [0, 6.1, 4.2], rot: [-12, 16, 0], mat: 'primary', bevel: 0.3 }));
      b.sphere(1.05, { at: [0, 5.1, 4.65], squash: [1, 1.25, 0.6], mat: 'glow' });
      b.orb({ at: [0, 5.1, 4.8], r: 1.5, color: 'glow' });

      // Dorsal blades. They light up before the breath.
      for (let i = 0; i < 6; i++) {
        const h = 4.6 - Math.abs(i - 1.8) * 0.85, y = 7.6 - i * 1.9, z = -0.4 - (i < 2 ? i * 1.0 : 2.0 + (i - 2) * 0.42);
        b.blade([[0, -1.0, 1.0, 0.42], [h * 0.5, -0.7, 0.75, 0.3], [h, -0.02, 0.02, 0.03]], { at: [0, y, z], rot: [-62 + i * 7, 90, 0], mat: 'primary' });
        b.blade([[0.2, -0.5, 0.5, 0.5], [h * 0.45, -0.32, 0.34, 0.38], [h * 0.8, -0.02, 0.02, 0.05]], { at: [0, y, z], rot: [-62 + i * 7, 90, 0], mat: 'glow', bias: -0.5 });
        b.mirror(() => horn(b, [[1.3, y, z + 0.7, 0.5], [1.9, y + 0.7, z - 0.5, 0.3], [2.1, y + 1.1, z - 1.8, 0.03]], { mat: 'white' }));
      }
      b.flare({ at: [0, 6, -2.6], r: 4 });

      b.joint('neckYaw', { at: [0, 7.8, 3.1], axis: 'y', min: -60, max: 60 }, () => b.joint('neck', { axis: 'x', min: -60, max: 60 }, () => {
        b.loft(FLESH, [[-1.0, 3.4, 3.4, 0, -0.4], [0.9, 2.8, 2.9, 0, 0.5], [2.3, 2.3, 2.5, 0, 1.2]], { mat: 'secondary' });
        for (let i = 0; i < 3; i++) b.box([2.2 - i * 0.2, 0.7, 0.6], { at: [0, i * 0.8, 1.7 + i * 0.4], rot: [-22, 0, 0], mat: 'tertiary', bevel: 0.16 });
        b.joint('head', { at: [0, 2.2, 1.4], axis: 'x', min: -60, max: 60 }, () => {
          b.loft(PLATE, [[-1.2, 2.2, 2.0], [0.3, 2.7, 2.2, 0, 0.15], [1.8, 2.0, 1.4, 0, 0], [3.3, 1.25, 0.8, 0, -0.12]], { axis: 'z', mat: 'primary' });
          b.prism([[-1.4, 0], [1.4, 0], [0.8, 0.85], [-0.8, 0.85]], 1.5, { at: [0, 0.85, 0.4], rot: [12, 0, 0], mat: 'tertiary', bevel: 0.2 });
          teeth(b, 9, 1.5, 0.75, [0, -0.35, 2.95]);
          b.sphere(0.5, { at: [0, -0.35, 1.6], mat: 'glow' });
          b.mirror(() => {
            b.box([0.62, 0.26, 0.2], { at: [0.95, 0.5, 1.55], rot: [0, 38, -18], mat: 'glow', bevel: 0.04 });
            b.flare({ at: [1.05, 0.5, 1.65], r: 1.1 });
            horn(b, [[1.0, 0.9, -0.3, 0.6], [2.4, 1.9, -0.9, 0.42], [3.0, 3.6, 0.2, 0.24], [2.6, 4.9, 1.5, 0.03]], { mat: 'white' });
            horn(b, [[1.2, 0.2, 0.2, 0.4], [2.1, 0.0, 0.2, 0.26], [2.8, -0.5, 1.0, 0.03]], { mat: 'white' });
          });
          b.joint('jaw', { at: [0, -0.55, 0.1], axis: 'x', min: -4, max: 46, rest: 6, sway: [3, 0.3] }, () => {
            b.loft(PLATE, [[-0.4, 2.0, 0.8], [1.4, 1.9, 0.7], [3.0, 1.15, 0.45, 0, 0.06]], { axis: 'z', mat: 'secondary' });
            teeth(b, 8, 1.35, 0.7, [0, 0.15, 2.7], true);
          });
        });
      }));

      b.mirror((s) => {
        b.joint(`arm${s}`, { at: [3.1, 5.9, 2.6], axis: 'x', min: -170, max: 70, rest: -20 }, () => b.joint(`out${s}`, { axis: 'z', min: -20, max: 90, rest: 16 }, () => {
          b.sphere(1.5, { mat: 'primary' });
          horn(b, [[0.8, 0.8, 0, 0.55], [1.9, 2.0, -0.2, 0.3], [2.1, 3.5, -1.0, 0.03]], { mat: 'white' });
          b.loft(FLESH, [[0, 1.9, 2.0], [-1.8, 1.5, 1.6], [-3.4, 1.3, 1.4]], { mat: 'secondary' });
          b.joint(`elbow${s}`, { at: [0, -3.4, 0], axis: 'x', min: -130, max: 10, rest: -48 }, () => {
            b.sphere(0.85, { mat: 'tertiary' });
            b.loft(PLATE, [[0, 1.3, 1.4], [-1.4, 1.75, 1.8], [-3.0, 1.2, 1.3]], { mat: 'primary' });
            for (let k = -1; k < 3; k++) horn(b, [[k * 0.4 - 0.2, -2.9, 0.1, 0.34], [k * 0.62 - 0.3, -4.0, 0.35, 0.26], [k * 0.6 - 0.25, -5.0, 1.2, 0.03]], { mat: 'white' });
          });
        }));
        b.joint(`hip${s}`, { at: [2.4, -0.8, 0], axis: 'x', min: -90, max: 60, rest: -24 }, () => {
          b.loft(FLESH, [[1.0, 2.6, 3.2], [-1.0, 3.5, 4.2, 0.2, 0.2], [-4.6, 2.0, 2.4, 0.3, 0.3]], { mat: 'secondary' });
          b.prism([[-1.4, -2.0], [1.0, -2.4], [1.7, 0.6], [0.2, 1.6], [-1.5, 0.9]], 1.0, { axis: 'x', at: [1.75, -0.9, 0.2], mat: 'primary', bevel: 0.3 });
          b.joint(`knee${s}`, { at: [0.3, -4.6, 0.3], axis: 'x', min: -10, max: 110, rest: 52 }, () => {
            b.prism([[-0.9, -0.9], [0.9, -0.9], [1.05, 0.5], [0, 1.6], [-1.05, 0.5]], 1.0, { at: [0, 0.1, 1.05], mat: 'primary', bevel: 0.25 });
            b.loft(FLESH, [[0.4, 1.9, 2.3], [-1.6, 2.0, 2.3, 0, -0.15], [-3.6, 1.2, 1.4]], { mat: 'secondary' });
            b.joint(`ankle${s}`, { at: [0, -3.6, 0], axis: 'x', min: -80, max: 60, rest: -28 }, () => {
              b.sphere(0.9, { mat: 'tertiary' });
              b.loft(PLATE, [[0.2, 1.5, 1.7], [-1.2, 2.2, 2.6, 0, 0.4], [-2.1, 2.7, 3.4, 0, 0.7]], { mat: 'primary' });
              for (const x of [-0.9, 0, 0.9]) horn(b, [[x, -1.6, 1.9, 0.6], [x * 1.2, -1.6, 3.1, 0.42], [x * 1.25, -2.05, 4.0, 0.04]], { mat: 'white' });
              horn(b, [[0, -1.5, -0.6, 0.45], [0, -1.7, -1.5, 0.3], [0, -2.0, -2.2, 0.03]], { mat: 'white' });
            });
          });
        });
      });

      const link = (i: number) => {
        if (i > 8) return;
        const r = 2.1 * (1 - i / 10.5);
        b.joint(`t${i}`, { at: [0, i ? 0 : -0.4, i ? -2.1 : -1.8], axis: 'y', min: -40, max: 40, sway: [6.5, 0.16, -i * 0.1] }, () => b.joint(`d${i}`, { axis: 'x', min: -30, max: 30, rest: i < 3 ? -9 : i < 5 ? 2 : 7 }, () => {
          horn(b, [[0, 0, 0.3, r], [0, 0, -2.2, r * 0.9]], { mat: 'secondary', seg: 10 });
          b.blade([[0, -0.8, 0.8, 0.3], [r * 1.0 + 0.5, -0.02, 0.02, 0.03]], { at: [0, r * 0.75, -1.0], rot: [-24, 90, 0], mat: i % 2 ? 'glow' : 'primary', bias: i % 2 ? -0.8 : 0 });
          if (i === 8) for (const a of [-40, 0, 40]) b.group({ rot: [0, a, 0] }, () => horn(b, [[0, 0, -1.8, 0.4], [0, 0.2, -3.2, 0.24], [0, 0.7, -4.4, 0.02]], { mat: 'white' }));
          link(i + 1);
        }));
      };
      link(0);
    });
  },
});

import { definePart } from '#engine';
import { FLESH, PLATE, body, horn, teeth } from './_kit.ts';

const LINKS = 17, STEP = 2.3;

export const wyrm = definePart({
  id: 'monster.wyrm', kind: 'monster', name: 'WYRM', blurb: 'Swims in the air as if it had never heard of falling.', tags: ['brood', 'boss'],
  build(b) {
    body(b, 0, () => {
      b.joint('head', { axis: 'x', min: -50, max: 50 }, () => {
        b.loft(PLATE, [[-1.4, 2.5, 2.4], [0.4, 3.1, 2.5, 0, 0.15], [2.4, 2.2, 1.5, 0, 0], [4.3, 1.2, 0.8, 0, -0.15]], { axis: 'z', mat: 'primary' });
        b.prism([[-1.6, 0], [1.6, 0], [0.7, 1.0], [-0.7, 1.0]], 2.4, { at: [0, 0.95, 0.5], rot: [10, 0, 0], mat: 'tertiary', bevel: 0.22 });
        teeth(b, 9, 1.5, 0.9, [0, -0.35, 3.9]);
        b.sphere(0.62, { at: [0, -0.3, 2.2], mat: 'glow' });
        b.flare({ at: [0, -0.2, 3.4], r: 2.0 });
        b.mirror((s) => {
          b.box([0.8, 0.24, 0.24], { at: [1.15, 0.6, 2.0], rot: [0, 42, -14], mat: 'glow', bevel: 0.05 });
          b.flare({ at: [1.3, 0.6, 2.1], r: 1.2 });
          horn(b, [[1.0, 1.0, 0, 0.55], [1.9, 2.2, -1.6, 0.4], [2.1, 2.9, -4.0, 0.24], [1.5, 2.6, -6.0, 0.03]], { mat: 'white' });
          horn(b, [[1.3, 0, 0, 0.45], [2.7, -0.1, -0.9, 0.3], [3.4, 0.2, -2.8, 0.03]], { mat: 'white' });
          // Whiskers, for style.
          b.joint(`whisker${s}`, { at: [0.6, -0.1, 3.9], axis: 'y', min: -40, max: 60, rest: 14, sway: [12, 0.35] }, () => horn(b, [[0, 0, 0, 0.12], [2.0, 0.5, -0.6, 0.1], [3.4, 0.2, -3.0, 0.07], [3.2, 0.9, -5.6, 0.01]], { mat: 'glow', bias: -0.4 }));
        });
        b.joint('jaw', { at: [0, -0.6, 0], axis: 'x', min: -4, max: 50, rest: 10, sway: [5, 0.4] }, () => {
          b.loft(PLATE, [[-0.6, 2.1, 0.9], [1.6, 2.0, 0.8], [3.9, 1.1, 0.45, 0, 0.08]], { axis: 'z', mat: 'secondary' });
          teeth(b, 8, 1.4, 0.9, [0, 0.15, 3.5], true);
        });
      });

      const link = (i: number) => {
        if (i >= LINKS) return;
        const t = i / LINKS, r = 1.35 * (0.86 + 0.5 * Math.sin(Math.min(1, t * 2.4) * Math.PI * 0.5) - t * 1.12);
        b.joint(`t${i}`, { at: [0, 0, i ? -STEP : -1.2], axis: 'y', min: -36, max: 36, sway: [13, 0.32, -i * 0.085] }, () => b.joint(`d${i}`, { axis: 'x', min: -30, max: 30, sway: [6, 0.21, -i * 0.11] }, () => {
          b.loft(FLESH, [[0.3, r * 1.8, r * 1.7], [-STEP * 0.5, r * 2.1, r * 1.95], [-STEP - 0.15, r * 1.75, r * 1.65]], { axis: 'z', mat: 'secondary' });
          b.prism([[-r * 1.15, -0.1], [-r * 0.8, r * 0.75], [0, r * 1.25], [r * 0.8, r * 0.75], [r * 1.15, -0.1], [r * 0.7, r * 0.5], [-r * 0.7, r * 0.5]], STEP * 0.78, { at: [0, 0.1, -STEP * 0.42], rot: [6, 0, 0], mat: i % 3 === 2 ? 'tertiary' : 'primary', bevel: 0.12 });
          b.box([r * 1.1, 0.2, STEP * 0.6], { at: [0, -r * 0.92, -STEP * 0.5], mat: 'glow', bias: -0.8, bevel: 0.05 });
          b.blade([[0, -0.6, 0.7, 0.2], [r * 1.3 + 0.5, -0.62, -0.58, 0.02]], { at: [0, r * 1.05, -STEP * 0.5], rot: [0, 90, 0], mat: i % 2 ? 'white' : 'glow', bias: i % 2 ? 0 : -0.6 });
          if (i === 3 || i === 8 || i === 12) b.mirror((s) => b.joint(`fin${i}${s}`, { at: [r * 0.9, 0, -STEP * 0.4], axis: 'z', min: -60, max: 70, rest: 8, sway: [20, 0.45, -i * 0.06] }, () => {
            b.prism([[0, 0.9], [2.4, 0.2], [4.6, -2.6], [2.6, -1.7], [2.0, -3.0], [1.0, -1.7], [0, -1.6]], 0.14, { axis: 'y', mat: 'tertiary', bevel: 0.05 });
            horn(b, [[0, 0, 0.75, 0.26], [2.4, 0.05, 0.12, 0.18], [4.7, 0, -2.7, 0.02]], { mat: 'white' });
          }));
          if (i === LINKS - 1) for (const a of [-28, 28]) b.group({ rot: [0, a, 0] }, () => b.blade([[0, -0.2, 0.2, 0.1], [2.0, -0.9, 0.5, 0.1], [4.4, -0.02, 0.02, 0.01]], { at: [0, 0, -STEP], rot: [-90, 0, 0], mat: 'glow', bias: -0.3 }));
          link(i + 1);
        }));
      };
      link(0);
    });
  },
});

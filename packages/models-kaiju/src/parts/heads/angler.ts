import { definePart, range, toggle } from '#engine';
import { FLESH, eye, flesh, horn, sideTeeth, teeth } from '../_shape.ts';
import { jaw, maw, skull } from './_skull.ts';

export const anglerHead = definePart({
  id: 'head.angler', kind: 'head', name: 'HARBOUR LIGHT',
  blurb: 'Ships steer for the lamp. That is the entire hunting method.',
  tags: ['abyssal', 'breath'],
  stats: { mass: 6, hide: 6, fury: 30, senses: 20, dread: 12 },
  params: { size: range('Size', 0.8, 1.4, 1.05), gape: range('Gape', 0.8, 1.5, 1.1), teeth: range('Teeth', 5, 10, 8), lure: range('Lure', 0, 1.7, 1), fins: toggle('Cheek fins', true) },
  build(b, p) {
    const g = p.gape;
    skull(b, p.size, () => {
      b.loft(FLESH, [[-1.7, 2.2, 2.4, 0, 0], [-0.3, 4.1, 3.5, 0, 0.5], [1.2, 3.9, 2.6, 0, 0.9], [2.3, 2.7, 1.3, 0, 0.95], [2.8, 1.7, 0.6, 0, 0.85]], { axis: 'z', mat: 'secondary' });
      b.loft(FLESH, [[-1.2, 1.0, 0.8, 0, 2.0], [0.2, 2.2, 1.1, 0, 2.15], [1.5, 1.6, 0.8, 0, 1.85], [2.5, 0.8, 0.4, 0, 1.45]], { axis: 'z', mat: 'primary' });
      b.sphere(1.5, { at: [0, -0.2, 0.5], squash: [1.1, 0.8, 1], mat: 'dark' });
      b.sphere(0.55, { at: [0, -0.3, 1.1], mat: 'energy' });
      b.flare({ at: [0, -0.3, 1.8], r: 1.5, color: 'energy' });
      b.mirror((side) => {
        eye(b, 0.3, [1.5, 1.35, 1.5], { turn: 46, tilt: -10, brow: 'primary' });
        b.sphere(0.2, { at: [1.75, 0.8, 0.9], mat: 'glow', seg: 7, rows: 5 });
        sideTeeth(b, p.teeth, [0.75, 0.5, 2.55], [1.75, 0.1, 0.4], 1.25);
        if (p.fins) for (let i = 0; i < 4; i++) {
          const a = 50 - i * 34;
          b.group({ at: [1.7, 0.5, -0.6], rot: [0, -34, a] }, () => { horn(b, [[0, 0, 0, 0.3], [1.6, 0.1, 0, 0.2], [2.9 - Math.abs(i - 1.5) * 0.3, -0.1, 0, 0.03]], { mat: 'trim', seg: 5 }); if (i < 3) b.prism([[0.2, 0], [2.5, 0], [1.9, -1.15], [0.2, -0.3]], 0.12, { at: [0, 0, -0.03], mat: 'hazard', bevel: 0.02, bias: -0.4 }); });
        }
        b.socket(`horn.${side}`, { at: [1.3, 2.0, -0.6], accepts: 'horn', default: null, label: 'Horn' });
      });
      teeth(b, 4, 1.2, 1.0, [0, 0.6, 2.65]);
      if (p.lure > 0.05) {
        const l = p.lure;
        b.joint('lure', { at: [0, 2.4, 0.4], axis: 'x', min: -30, max: 30, sway: [6, 0.21, 0.4], hidden: true }, () => {
          horn(b, [[0, 0, 0, 0.32], [0, 2.2 * l, 0.6, 0.2], [0, 3.1 * l, 2.4 * l, 0.15], [0, 2.4 * l, 4.0 * l, 0.1]], { mat: 'primary', steps: 4, seg: 6 });
          b.sphere(0.55, { at: [0, 2.0 * l, 4.2 * l], mat: 'light', seg: 10, rows: 7 });
          b.orb({ at: [0, 2.0 * l, 4.2 * l], r: 0.9, color: 'energy' });
          b.flare({ at: [0, 2.0 * l, 4.2 * l], r: 2.6, color: 'energy' });
        });
      }
      maw(b, [0, -0.3, 2.0], { size: 3.4 });
      jaw(b, [0, -0.3, -0.6], () => flesh(b, () => {
        b.loft(FLESH, [[-0.6, 3.4, 1.6, 0, -0.4], [1.4, 3.9 * g, 1.5, 0, -1.0], [3.1, 3.2 * g, 1.2, 0, -0.9], [4.1, 1.7 * g, 0.7, 0, -0.5]], { axis: 'z', mat: 'secondary' });
        b.loft(FLESH, [[0.6, 2.6, 0.8, 0, -1.7], [2.4, 2.4 * g, 0.9, 0, -1.6], [3.8, 1.2, 0.5, 0, -1.0]], { axis: 'z', mat: 'white', bias: -0.4 });
        b.mirror(() => sideTeeth(b, p.teeth, [0.7 * g, -0.4, 3.9], [1.7 * g, -0.4, 1.0], 1.6, true));
        teeth(b, 4, 1.0, 1.5, [0, -0.35, 4.0], { flip: true });
      }), 24);
    });
  },
});

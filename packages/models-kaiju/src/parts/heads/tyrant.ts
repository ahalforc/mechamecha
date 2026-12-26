import { definePart, range, toggle } from '#engine';
import { FLESH, PLATE, eye, flesh, horn, sideTeeth, teeth } from '../_shape.ts';
import { jaw, maw, skull } from './_skull.ts';

export const tyrantHead = definePart({
  id: 'head.tyrant', kind: 'head', name: 'KINGMAKER',
  blurb: 'Two tonnes of bite behind a brow that has never once been raised.',
  tags: ['saurian', 'breath'],
  stats: { mass: 6, hide: 10, fury: 26, senses: 12 },
  params: { size: range('Size', 0.8, 1.35, 1), snout: range('Snout', 0.7, 1.5, 1), brow: range('Brow', 0.5, 1.6, 1), teeth: range('Teeth', 4, 9, 7), gullet: toggle('Lit gullet', true) },
  build(b, p) {
    const s = p.snout, tip = 1.4 + 2.1 * s;
    skull(b, p.size, () => {
      b.loft(FLESH, [[-1.8, 2.0, 2.2, 0, -0.1], [-0.6, 2.8, 2.7, 0, 0.1]], { axis: 'z', mat: 'secondary' });
      b.loft(PLATE, [[-1.7, 2.0, 1.4, 0, 0.7], [-0.6, 3.1, 2.1, 0, 0.55], [0.7, 2.9, 1.9, 0, 0.45], [tip * 0.62, 2.0, 1.35, 0, 0.3], [tip, 1.35, 0.85, 0, 0.12]], { axis: 'z', mat: 'primary' });
      // Ridge down the nose and two nostrils.
      b.prism([[-1.4, 1.3], [-0.2, 1.75], [0.8, 1.45], [tip * 0.7, 1.05], [tip * 0.98, 0.55], [tip * 0.6, 0.6], [-1, 0.9]], 0.62, { axis: 'x', mat: 'tertiary', bevel: 0.16 });
      b.mirror((side) => {
        b.sphere(0.17, { at: [0.4, 0.42, tip - 0.02], mat: 'dark', seg: 7, rows: 5 });
        eye(b, 0.36, [1.18, 0.66, 0.95], { turn: 52, tilt: -20, brow: 'tertiary' });
        b.prism([[-1.4, 0.2], [-0.2, 0.9 * p.brow], [1.5, 0.55 * p.brow], [1.9, 0], [0, -0.1]], 0.62, { axis: 'x', at: [1.24, 0.95, 0], rot: [0, -8, 0], mat: 'primary', bevel: 0.18, bias: 0.3 });
        sideTeeth(b, p.teeth, [0.62, -0.18, tip - 0.35], [1.25, -0.3, 0.5], 0.72);
        horn(b, [[1.35, 0.1, -0.5, 0.5], [2.1, -0.2, -1.2, 0.34], [2.5, -0.1, -2.3, 0.04]], { mat: 'white', seg: 6 });
        b.socket(`horn.${side}`, { at: [1.15, 1.3, -0.9], accepts: 'horn', default: 'horn.bull', label: 'Horn' });
      });
      teeth(b, 4, 0.9, 0.7, [0, -0.16, tip - 0.12]);
      b.sphere(0.8, { at: [0, -0.35, 0.3], squash: [1, 0.7, 1.4], mat: 'dark' });
      if (p.gullet) { b.sphere(0.5, { at: [0, -0.4, 0.8], mat: 'energy' }); b.flare({ at: [0, -0.4, 1.4], r: 1.3, color: 'energy' }); }
      maw(b, [0, -0.4, tip * 0.7]);
      jaw(b, [0, -0.45, -0.7], () => flesh(b, () => {
        const t = tip + 0.35;
        b.loft(PLATE, [[-0.4, 2.5, 1.1, 0, -0.1], [1.2, 2.3, 0.85, 0, -0.3], [t * 0.7, 1.7, 0.65, 0, -0.3], [t, 1.05, 0.45, 0, -0.2]], { axis: 'z', mat: 'secondary' });
        b.mirror(() => { sideTeeth(b, p.teeth - 1, [0.5, -0.12, t - 0.3], [1.0, -0.05, 1.2], 0.66, true); b.sphere(0.5, { at: [1.2, 0, 0], squash: [0.6, 1, 1], mat: 'tertiary' }); });
        teeth(b, 3, 0.7, 0.8, [0, -0.08, t - 0.1], { flip: true });
        b.prism([[t * 0.35, -0.5], [t * 0.95, -0.4], [t * 0.8, -1.0], [t * 0.5, -0.9]], 0.7, { axis: 'x', mat: 'primary', bevel: 0.16 });
      }));
    });
  },
});

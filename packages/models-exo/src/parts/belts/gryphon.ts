import { definePart, range, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { shell } from '../_shapes.ts';
import { hang, hips } from './_belt.ts';
import { waist } from './_waist.ts';

export const gryphonBelt = definePart({
  id: 'belt.gryphon', kind: 'belt', name: 'KILT PLATE', blurb: 'Feathers of marble around the hips, and two good belts that hold up a third.',
  tags: ['gryphon'], stats: { mass: 2, armor: 7, mobility: 2 },
  params: { width: range('Hip width', 0.85, 1.25, 1.02), feathers: range('Feathers', 6, 12, 9, 1), length: range('Feather length', 0.6, 1.8, 1), belts: toggle('Belts', true) },
  build(b, p) {
    const w = p.width;
    waist(b, () => {
      hips(b, w);
      // Two rows of feathers, open in front and behind so that the legs can swing.
      for (let j = 1; j >= 0; j--) b.mirror(() => { for (let i = 0; i < p.feathers / 2 - j * 0.5; i++) {
        const t = (i + 0.5 + j * 0.5) / (p.feathers / 2), a = (24 + t * 132) * (Math.PI / 180), l = p.length * (0.42 + j * 0.26), r = 0.54 * w;
        b.group({ at: [Math.sin(a) * r, -0.12 - j * 0.02, Math.cos(a) * r * 0.82], rot: [0, (a * 180) / Math.PI, 0] }, () => b.group({ rot: [-13 + j * 5, 0, 0] }, () => b.prism([[-0.13, 0.08], [0.13, 0.08], [0.14, -l * 0.6], [0, -l], [-0.14, -l * 0.6]], 0.05, { mat: j ? 'primary' : 'white', bevel: 0.02, panel: 0 })));
      } });
      lame(b, 0.5 * w, 0.57 * w, 0.08, -0.16, { arc: 360, squash: 0.8, t: 0.05, mat: 'primary' });
      if (p.belts) for (const [i, a] of [[0, 9], [1, -8]] as const) { shell(b, 0.585 * w, 0.585 * w, -0.02 - i * 0.1, -0.13 - i * 0.1, { arc: 360, squash: 0.82, t: 0.05, rot: [0, 0, a], mat: 'tertiary', panel: 0 }); b.box([0.17, 0.17, 0.05], { at: [i ? 0.16 : -0.14, -0.09 - i * 0.1, 0.475 * w], rot: [0, i ? 14 : -14, a], mat: 'gold', bevel: 0.025, panel: 0 }); }
      hang(b, w, { family: 'gryphon', front: 'cloth.sash', rear: null, frontAt: [0, -0.16, 0.49 * w], rearAt: [0, -0.12, -0.5 * w], sideAt: [0.62 * w, -0.2, 0] });
    });
  },
});

import { definePart, range, strip, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { shell } from '../_shapes.ts';
import { hang, hips } from './_belt.ts';
import { waist } from './_waist.ts';

export const wardenBelt = definePart({
  id: 'belt.warden', kind: 'belt', name: 'GATE GIRDLE', blurb: 'The buckle is the seal of a house that is only this one person now.',
  tags: ['warden'], stats: { mass: 3, armor: 10, mobility: -1 },
  params: { width: range('Hip width', 0.85, 1.3, 1.1), plates: range('Lames', 1, 4, 3, 1), buckle: range('Buckle', 0.6, 1.6, 1), lit: toggle('Lit buckle', true) },
  build(b, p) {
    const w = p.width, k = p.buckle;
    waist(b, () => {
      hips(b, w);
      for (let i = p.plates - 1; i >= 0; i--) for (const turn of [90, 270, 180]) lame(b, (0.52 + i * 0.05) * w, (0.62 + i * 0.05) * w, 0.02 - i * 0.18, -0.24 - i * 0.18, { arc: turn === 180 ? 66 : 82, turn, squash: 0.82, dip: 0.07, t: 0.05, rim: 0.045, mat: i % 2 ? 'secondary' : 'primary' });
      shell(b, 0.58 * w, 0.58 * w, 0.08, -0.08, { arc: 360, squash: 0.8, t: 0.07, mat: 'secondary', panel: 0 });
      b.group({ at: [0, -0.02, 0.48 * w], scale: k }, () => {
        b.prism([[0, 0.2], [0.2, 0.12], [0.26, 0], [0.12, -0.16], [0, -0.3], [-0.12, -0.16], [-0.26, 0], [-0.2, 0.12]], 0.1, { mat: 'gold', bevel: 0.04, panel: 0 });
        b.cyl(0.1, 0.14, { axis: 'z', mat: 'dark', seg: 10, panel: 0 });
        b.sphere(0.065, { at: [0, 0, 0.06], mat: p.lit ? 'glow' : 'steel', seg: 8, rows: 5, panel: 0 });
      });
      b.mirror(() => { if (p.lit) strip(b, [0.18, 0.025], { at: [0.34 * w, 0, 0.405 * w], rot: [0, 34, 0] }); });
      hang(b, w, { family: 'warden', tasset: 'tasset.lames', front: 'cloth.tabard', frontAt: [0, -0.1, 0.5 * w], rearAt: [0, -0.1, -0.52 * w], sideAt: [0.62 * w, -0.14, 0] });
    });
  },
});

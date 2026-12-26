import { bolts, choice, definePart, range, symmetric, type V2 } from '#engine';
import { shell } from '../_shapes.ts';
import { crown, neck } from './_neck.ts';

/** From above: round behind, with a ridge in front. */
const BUCKET: V2[] = symmetric([[0.2, -0.5], [0.42, -0.36], [0.5, 0], [0.4, 0.3], [0, 0.5]]);

export const templarHelm = definePart({
  id: 'helm.templar', kind: 'helm', name: 'GREAT HELM', blurb: 'A bucket with a slit in it. Nine centuries of design and nobody has found anything to add but the light.',
  tags: ['templar'],
  stats: { mass: 2, sensors: 10, armor: 12 },
  params: { size: range('Size', 0.85, 1.25, 1), height: range('Height', 0.8, 1.3, 1), slit: choice('Slit', ['cross', 'bar', 'grille'], 'cross'), holes: range('Air holes', 0, 5, 3, 1) },
  build(b, p) {
    neck(b, p.size, () => {
      const h = p.height, y = (v: number) => 0.06 + v * h;
      b.loft(BUCKET, [[y(0), 0.68, 0.8, 0, 0.02], [y(0.3), 0.82, 0.98], [y(0.78), 0.84, 1.0, 0, -0.01], [y(0.98), 0.72, 0.86, 0, -0.02], [y(1.06), 0.46, 0.56, 0, -0.03]], { mat: 'primary', crease: 40, panel: 0.6 });
      // The slit: a black band with a line of light in it, between two rims.
      const at = y(0.6);
      shell(b, 0.434, 0.434, at + 0.075, at - 0.075, { arc: 150, squash: 1.13, t: 0.05, mat: 'dark', panel: 0 });
      if (p.slit === 'grille') for (let i = -3; i <= 3; i++) shell(b, 0.45, 0.45, at + 0.07, at - 0.07, { arc: 7, turn: i * 17, seg: 2, squash: 1.13, t: 0.03, mat: 'steel', panel: 0 });
      shell(b, 0.442, 0.442, at + 0.022, at - 0.022, { arc: 104, squash: 1.13, t: 0.03, mat: 'glow', panel: 0 });
      for (const s of [1, -1]) shell(b, 0.452, 0.452, at + s * 0.1 + 0.03, at + s * 0.1 - 0.03, { arc: 176, squash: 1.13, t: 0.05, mat: 'gold', panel: 0 });
      if (p.slit === 'cross') {
        b.prism([[0.42, y(1.04)], [0.54, y(0.72)], [0.55, y(0.1)], [0.44, y(0)], [0.44, y(0.5)]], 0.085, { axis: 'x', mat: 'gold', bevel: 0.02, panel: 0 });
      }
      b.mirror(() => {
        for (let i = 0; i < p.holes; i++) b.group({ at: [0.2 + i * 0.012, y(0.34 - i * 0.11), 0.43 - i * 0.02], rot: [0, 34, 0] }, () => bolts(b, [[-0.07, 0], [0.05, 0]], 0.03, { mat: 'dark' }));
        b.cyl(0.13, 0.08, { axis: 'x', at: [0.42, y(0.58), -0.1], mat: 'steel', seg: 14, bevel: 0.03, panel: 0 });
        b.cyl(0.05, 0.12, { axis: 'x', at: [0.42, y(0.58), -0.1], mat: 'gold', seg: 8, panel: 0 });
      });
      b.mirror(() => b.flare({ at: [0.17, at, 0.5], r: 0.12 }));
      shell(b, 0.4, 0.47, 0.2, 0.0, { arc: 230, turn: 180, squash: 1.05, t: 0.05, mat: 'secondary', panel: 0 });
      crown(b, { plume: 'plume.knight', plumeAt: [0, y(1.06), -0.1], hornAt: [0.42, y(0.7), -0.1] });
    });
  },
});

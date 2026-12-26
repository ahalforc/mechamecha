import { choice, definePart, range, squircle } from '#engine';
import { shell, sweep } from '../_shapes.ts';
import { crown, neck } from './_neck.ts';

export const archonHelm = definePart({
  id: 'helm.archon', kind: 'helm', name: 'VISITATION', blurb: 'A smooth face under a golden hood. The first thing it says to everybody is not to be afraid.',
  tags: ['archon'],
  stats: { mass: 1, sensors: 22, armor: 5 },
  params: { size: range('Size', 0.85, 1.25, 0.98), points: range('Crown points', 0, 7, 5, 1), tall: range('Crown height', 0.4, 2, 1), face: choice('Face', ['tears', 'seam', 'blank'], 'tears'), },
  build(b, p) {
    neck(b, p.size, () => {
      const soft = squircle(2.1, 20);
      b.loft(soft, [[0.06, 0.24, 0.26, 0, 0.16], [0.24, 0.48, 0.6, 0, 0.06], [0.52, 0.62, 0.8, 0, 0.0], [0.8, 0.56, 0.74, 0, -0.04], [0.98, 0.3, 0.42, 0, -0.08], [1.03, 0.08, 0.12, 0, -0.09]], { mat: 'white', crease: 70, panel: 0 });
      if (p.face === 'tears') b.mirror(() => {
        b.prism([[0.05, 0], [0.22, 0.05], [0.23, 0.09], [0.06, 0.05]], 0.05, { at: [0, 0.5, 0.355], rot: [0, 28, 0], mat: 'glow', bevel: 0.008, panel: 0 });
        b.prism([[-0.014, 0], [0.014, 0], [0.004, -0.3], [-0.004, -0.3]], 0.05, { at: [0.13, 0.5, 0.33], rot: [10, 22, 0], mat: 'glow', bevel: 0, panel: 0 });
        b.flare({ at: [0.13, 0.53, 0.4], r: 0.14 });
      });
      if (p.face === 'seam') { b.box([0.035, 0.6, 0.05], { at: [0, 0.48, 0.385], mat: 'glow', bevel: 0.005, panel: 0 }); b.flare({ at: [0, 0.56, 0.45], r: 0.2 }); }
      if (p.face === 'blank') b.prism([[0.36, 0.7], [0.45, 0.5], [0.4, 0.2], [0.34, 0.3]], 0.05, { axis: 'x', mat: 'gold', bevel: 0.015, panel: 0 });
      // Hood: open in front, with a gilded hem that comes to a point over the brow.
      shell(b, 0.2, 0.42, 1.06, 0.62, { arc: 250, turn: 180, squash: 1.18, belly: 0.05, t: 0.06, at: [0, 0, -0.06], mat: 'primary', panel: 0 });
      shell(b, 0.42, 0.44, 0.66, 0.0, { arc: 236, turn: 180, squash: 1.1, belly: 0.02, dip: 0.12, t: 0.06, at: [0, 0, -0.06], mat: 'primary', panel: 0 });
      b.mirror(() => {
        sweep(b, [[0.0, 0.96, 0.3, 0.05, 0.03], [0.24, 0.86, 0.26, 0.045, 0.03], [0.36, 0.6, 0.18, 0.04, 0.03], [0.37, 0.24, 0.16, 0.035, 0.03], [0.3, -0.04, 0.2, 0.012]], { mat: 'gold', seg: 6, steps: 4 });
        b.cyl(0.11, 0.07, { axis: 'x', at: [0.38, 0.6, -0.02], mat: 'gold', seg: 14, bevel: 0.02, panel: 0 });
        b.sphere(0.055, { at: [0.42, 0.6, -0.02], mat: 'energy', seg: 8, rows: 5, panel: 0 });
      });
      for (let i = 0; i < p.points; i++) {
        const a = (p.points > 1 ? i / (p.points - 1) - 0.5 : 0) * 150 * (Math.PI / 180), h = p.tall * (0.42 - Math.abs(a) * 0.1), x = Math.sin(a) * 0.32, z = Math.cos(a) * 0.34 - 0.06;
        sweep(b, [[x, 0.84, z, 0.05, 0.03], [x * 1.12, 0.92 + h * 0.4, z * 1.04, 0.038, 0.024], [x * 1.1, 0.92 + h, z * 0.9, 0.004]], { mat: 'gold', seg: 4, k: 1, steps: 2 });
      }
      crown(b, { plume: 'plume.halo', plumeAt: [0, 0.78, -0.46], hornAt: [0.4, 0.66, -0.06] });
    });
  },
});

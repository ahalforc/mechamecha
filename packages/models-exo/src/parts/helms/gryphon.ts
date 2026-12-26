import { choice, definePart, range, symmetric, type V2 } from '#engine';
import { shell } from '../_shapes.ts';
import { crown, neck } from './_neck.ts';

const DOME: V2[] = symmetric([[0.22, -0.5], [0.44, -0.32], [0.5, 0], [0.38, 0.34], [0, 0.5]]);

export const gryphonHelm = definePart({
  id: 'helm.gryphon', kind: 'helm', name: 'AERIE', blurb: 'Open at the front like a proper hero’s helmet. What is inside has no face either, but it is well lit.',
  tags: ['gryphon'],
  stats: { mass: 1, sensors: 16, armor: 7 },
  params: { size: range('Size', 0.85, 1.25, 1), beak: range('Beak', 0.4, 1.8, 1), cheeks: range('Cheek guards', 0.5, 1.4, 1), visor: choice('Visor', ['why', 'eyes', 'pane'], 'why') },
  build(b, p) {
    neck(b, p.size, () => {
      const k = p.beak, c = p.cheeks;
      b.loft(DOME, [[0.34, 0.66, 0.78, 0, -0.08], [0.6, 0.78, 0.96, 0, -0.04], [0.84, 0.7, 0.88, 0, -0.06], [1.02, 0.44, 0.6, 0, -0.1], [1.1, 0.14, 0.24, 0, -0.12]], { mat: 'white', crease: 46, panel: 0.4 });
      b.loft(DOME, [[0.08, 0.46, 0.56, 0, 0], [0.32, 0.6, 0.72, 0, 0.02], [0.6, 0.66, 0.84, 0, 0.0]], { mat: 'dark', panel: 0 });
      if (p.visor === 'pane') { shell(b, 0.36, 0.33, 0.64, 0.4, { arc: 130, squash: 1.12, t: 0.03, mat: 'glass', panel: 0 }); shell(b, 0.345, 0.345, 0.55, 0.5, { arc: 90, squash: 1.12, t: 0.03, mat: 'glow', panel: 0 }); }
      else b.mirror(() => {
        b.prism([[0.04, 0], [0.24, 0.05], [0.26, 0.12], [0.05, 0.07]], 0.05, { at: [0, 0.49, 0.36], rot: [0, 30, 0], mat: 'glow', bevel: 0.008, panel: 0 });
        b.flare({ at: [0.15, 0.55, 0.42], r: 0.14 });
      });
      if (p.visor === 'why') b.prism([[-0.03, 0.02], [0.03, 0.02], [0.022, -0.36], [-0.022, -0.36]], 0.05, { at: [0, 0.48, 0.42], mat: 'glow', bevel: 0.006, panel: 0 });
      // The brow comes down between the eyes like a beak.
      b.prism([[0.1, 0.96], [0.36, 0.84], [0.5 + 0.08 * k, 0.66], [0.52 + 0.1 * k, 0.5], [0.44, 0.58], [0.34, 0.7], [0.08, 0.84]], 0.18, { axis: 'x', mat: 'gold', bevel: 0.04, panel: 0 });
      b.mirror(() => {
        b.prism([[-0.12, 0.64], [0.14, 0.7], [0.4, 0.64], [0.38, 0.58], [0.1, 0.6]], 0.08, { axis: 'x', at: [0.3, 0, 0.02], rot: [0, 26, 0], mat: 'gold', bevel: 0.02, panel: 0 });
        b.prism([[-0.26, 0.6], [0.06, 0.58], [0.2, 0.44], [0.3, 0.16], [0.26, 0.12 - 0.22 * c], [0.02, 0.06], [-0.22, 0.24]], 0.08, { axis: 'x', at: [0.33, 0, 0], rot: [0, 16, 0], mat: 'primary', bevel: 0.025, panel: 0 });
        b.prism([[0.0, 0.5], [0.12, 0.42], [0.22, 0.14], [0.14, 0.12], [0.02, 0.34]], 0.105, { axis: 'x', at: [0.33, 0, 0], rot: [0, 16, 0], mat: 'white', bevel: 0.015, panel: 0 });
        b.cyl(0.13, 0.08, { axis: 'x', at: [0.4, 0.64, -0.1], mat: 'gold', seg: 14, bevel: 0.025, panel: 0 });
      });
      b.prism([[0.2, 0.98], [-0.12, 1.2], [-0.5, 1.02], [-0.6, 0.7], [-0.44, 0.74], [-0.14, 1.04]], 0.08, { axis: 'x', mat: 'gold', bevel: 0.03, panel: 0 });
      for (let i = 0; i < 2; i++) shell(b, 0.4 + i * 0.05, 0.47 + i * 0.05, 0.4 - i * 0.14, 0.2 - i * 0.14, { arc: 180, turn: 180, squash: 1.05, t: 0.05, mat: i ? 'white' : 'primary', panel: 0 });
      crown(b, { horn: 'horn.pinion', hornAt: [0.43, 0.66, -0.1], plumeAt: [0, 1.1, -0.18] });
    });
  },
});

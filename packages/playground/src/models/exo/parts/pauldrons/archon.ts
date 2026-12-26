import { definePart, range, toggle } from '#engine';
import { lame } from '../_armour.ts';
import { rope } from '../_shapes.ts';

export const archonPauldron = definePart({
  id: 'pauldron.archon', kind: 'pauldron', name: 'EPAULETTE', blurb: 'A shell from a sea that no longer exists, set in gold so that it stays that way.',
  tags: ['archon'], stats: { mass: 1, armor: 5, sensors: 2 },
  params: { size: range('Size', 0.8, 1.5, 1.05), flutes: range('Flutes', 5, 11, 7, 1), open: range('Opening', 0.6, 1.5, 1), fringe: toggle('Fringe', true), gem: toggle('Gem', true) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.sphere(0.34, { squash: [1, 0.8, 1], at: [0.05, 0, 0], seg: 12, rows: 7, mat: 'gold', panel: 0 });
      // Flutes fan out from a point near the neck.
      for (let i = 0; i < p.flutes; i++) {
        const t = i / (p.flutes - 1) - 0.5, a = t * 150 * p.open;
        b.group({ at: [-0.1, 0.18, 0], rot: [0, a, 0] }, () => b.group({ rot: [0, 0, -30] }, () => b.loft([[-0.5, -0.4], [0, -0.5], [0.5, -0.4], [0.32, 0.36], [0, 0.5], [-0.32, 0.36]], [[0, 0.06, 0.08], [0.3, 0.2, 0.13, 0, 0.06], [0.56, 0.25, 0.13, 0, 0.02], [0.72 - Math.abs(t) * 0.16, 0.15, 0.06, 0, -0.08]], { axis: 'x', mat: i % 2 ? 'primary' : 'white', crease: 50, panel: 0 })));
      }
      lame(b, 0.36, 0.42, 0.0, -0.3, { arc: 200, turn: 90, t: 0.045, dip: 0.08, at: [0.08, 0, 0], mat: 'white' });
      if (p.fringe) for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 170 * (Math.PI / 180); b.cyl(0.018, 0.26, { at: [0.08 + Math.cos(a) * 0.42, -0.42, Math.sin(a) * 0.42], mat: 'gold', seg: 5, panel: 0 }); }
      if (p.gem) { b.sphere(0.1, { at: [-0.06, 0.26, 0], mat: 'energy', seg: 10, rows: 6, panel: 0 }); b.torus(0.12, 0.026, { at: [-0.06, 0.24, 0], mat: 'gold', seg: 14, tube: 4, panel: 0 }); }
      rope(b, [[-0.16, 0.12, 0.3], [0.1, 0.2, 0.42], [0.34, 0.06, 0.4]], 0.03, { mat: 'gold' });
    });
  },
});

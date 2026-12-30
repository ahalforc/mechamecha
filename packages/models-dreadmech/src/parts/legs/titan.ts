import { bolts, definePart, hatch, hub, piston, range, toggle } from '#engine';
import { legRig } from '../_rig.ts';
import { ladder, ports, slab } from '../_shapes.ts';

export const titanLeg = definePart({
  id: 'leg.titan',
  kind: 'leg',
  name: 'TITAN',
  blurb: 'Straight down, like the piers of a bridge. Each one has a lift inside.',
  tags: ['titan'],
  stats: { mass: 30, armor: 36, mobility: -2 },
  params: { length: range('Length', 0.85, 1.2, 1), bulk: range('Bulk', 0.8, 1.25, 1), cuffs: range('Armour rings', 2, 4, 3, 1), marks: toggle('Hazard marks', true) },
  build(b, p) {
    const up = 1.9 * p.length, low = 2.15 * p.length, k = p.bulk, n = p.cuffs;
    legRig(b, {
      up, low, spread: 6,
      hip: () => b.cyl(0.5 * k, 0.8 * k, { axis: 'x', mat: 'joint', seg: 16, bevel: 0.07, panel: 0 }),
      thigh: () => {
        b.cyl(0.42 * k, up, { at: [0, -up / 2, 0], mat: 'frame', seg: 14, panel: 0 });
        slab(b, [1.24 * k, 1.2 * p.length, 1.3 * k], { at: [0.06, -0.68 * p.length, 0.04], mat: 'primary', cut: 0.22, low: 0.74 });
        slab(b, [0.66 * k, 0.7, 0.3], { at: [0.06, -0.62, 0.68 * k], rot: [4, 0, 0], mat: 'secondary', cut: 0.12 });
        hatch(b, [0.42, 0.5], { at: [0.7 * k, -0.62, 0.04], rot: [0, 90, 0], mat: 'primary' });
        for (const x of [-0.34, 0.34]) piston(b, [x * k, -1.1 * p.length, 0.34 * k], [x * k, -up - 0.24, 0.42 * k], 0.11);
      },
      shin: () => {
        hub(b, 0.46 * k, 1.04 * k, { cap: 'gold' });
        b.socket('knee', { at: [0, 0.0, 0.5 * k], accepts: 'knee', label: 'Knee mount', default: 'knee.block' });
        b.cyl(0.46 * k, low - 0.2, { at: [0, -low / 2, 0], mat: 'frame', seg: 14, panel: 0 });
        // Rings of armour with machinery showing between them, wider toward the ground.
        const h = (low - 0.62) / n;
        for (let i = 0; i < n; i++) {
          const y = -0.44 - (i + 0.5) * h, s = 0.94 + i * 0.09;
          slab(b, [1.16 * k * s, h * 0.86, 1.22 * k * s], { at: [0.04, y, 0.02], mat: i % 2 ? 'secondary' : 'primary', cut: 0.12 });
          slab(b, [0.6 * k, h * 0.6, 0.24], { at: [0.04, y, 0.64 * k * s], mat: i % 2 ? 'primary' : 'secondary', cut: 0.08 });
          bolts(b, [[-0.4 * k, 0], [0.4 * k, 0]], 0.05, { at: [0.04 + 0.58 * k * s, y, 0], rot: [0, 90, 0] });
        }
        ports(b, 0.36, 3, { at: [0.04, -0.44 - h * 0.5, 0.77 * k] });
        ladder(b, low - 0.7, { at: [0.04, -low + 0.3, -0.72 * k], rot: [0, 180, 0] });
        if (p.marks) b.decal('warning', [0.34, 0.34], { at: [0.68 * k, -0.44 - h * 0.5, 0.02], rot: [0, 90, 0], mat: 'hazard' });
      },
      foot: () => {
        b.sphere(0.36 * k, { mat: 'joint', panel: 0 });
        b.prism([[-0.8, -0.56], [1.08, -0.56], [1.1, -0.36], [0.6, -0.06], [0.2, 0.12], [-0.44, 0.1], [-0.8, -0.2]], 1.24 * k, { axis: 'x', mat: 'primary', bevel: 0.12 });
        b.mirror(() => b.prism([[0.3, -0.56], [1.3, -0.56], [1.34, -0.42], [0.8, -0.1], [0.3, -0.04]], 0.46 * k, { axis: 'x', at: [0.4 * k, 0, 0], mat: 'secondary', bevel: 0.08 }));
        b.box([1.34 * k, 0.1, 1.7], { at: [0, -0.56, 0.1], mat: 'dark', bevel: 0.03, panel: 0 });
      },
    });
  },
});

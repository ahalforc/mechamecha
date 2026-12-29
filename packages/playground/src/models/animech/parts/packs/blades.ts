import { definePart, hub, piston, range, toggle } from '#engine';
import { SHELL, cap } from '../_shape.ts';

export const bladePack = definePart({
  id: 'pack.blades', kind: 'pack', name: 'TWIN HORIZON',
  blurb: 'Two laser blades that lie along the back. In a fight they swing out, and the lion runs past you once.',
  tags: ['feline', 'canine', 'swift'],
  stats: { mass: 9, armor: 6, firepower: 44, power: -20 },
  params: { length: range('Blade length', 4.5, 9, 6.8, 0.1), width: range('Blade width', 0.6, 1.5, 1), open: range('Opening', 50, 115, 88, 1), booster: toggle('Booster', true) },
  build(b, p) {
    const l = p.length, w = p.width;
    b.loft(SHELL, [[-1.5, 1.5, 0.7, 0, 0.25], [0.2, 2.0, 1.0, 0, 0.4], [1.5, 1.4, 0.6, 0, 0.2]], { axis: 'z', mat: 'joint' });
    b.prism([[-1.4, 0.5], [-0.5, 1.25], [0.9, 1.1], [1.6, 0.4]], 0.7, { axis: 'x', mat: 'secondary', bevel: 0.16 });
    if (p.booster) b.mirror(() => { b.cyl(0.26, 1.3, { axis: 'z', at: [0.5, 0.55, -1.3], mat: 'frame', seg: 10, bevel: 0.06 }); b.flame({ at: [0.5, 0.55, -1.95], r: 0.24, len: 2.4 }); });
    b.mirror((s) => {
      hub(b, 0.42, 0.7, { at: [1.05, 0.7, 0.35] });
      // Folded they point back over the hips, open they stand out to the side with the edge ahead.
      b.joint(`blade${s}`, { at: [1.35, 0.75, 0.35], axis: 'y', min: -130, max: 30, rest: 0, deploy: -p.open, label: `Blade ${s === 'L' ? 'left' : 'right'}` }, () => {
        cap(b, 0.5, { rot: [0, 0, 90], depth: 0.6 });
        b.group({ rot: [-6, 0, 0] }, () => {
          b.loft(SHELL, [[0.5, 0.4, 0.5], [-0.8, 0.62, 0.7], [-1.9, 0.4, 0.44]], { axis: 'z', mat: 'primary' });
          piston(b, [0, 0.3, 0.1], [0, 0.24, -1.7], 0.09);
          b.group({ at: [0, 0, -1.2], rot: [-90, 0, 0] }, () => {
            b.blade([[-0.4, -0.4 * w, 0.24 * w, 0.2], [l * 0.3, -0.62 * w, 0.3 * w, 0.24], [l * 0.75, -0.56 * w, 0.2 * w, 0.18], [l, -0.2 * w, -0.12 * w, 0.03]], { mat: 'steel', ridge: 0.7 });
            // The lit edge is the one that leads when it is open.
            b.blade([[0, -0.72 * w, -0.34 * w, 0.12], [l * 0.3, -0.92 * w, -0.5 * w, 0.14], [l * 0.75, -0.82 * w, -0.44 * w, 0.12], [l * 1.02, -0.26 * w, -0.2 * w, 0.02]], { mat: 'energy', ridge: 0.5 });
          });
          b.muzzle({ at: [0, 0, -1.2], rot: [0, 180, 0], shot: 'slash', style: 'blade', len: l + 0.6, rate: 0.6, size: 2.4 });
        });
      });
    });
  },
});

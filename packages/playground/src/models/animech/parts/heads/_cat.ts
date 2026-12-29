import { lens, strip, type PartBuilder, type Slot } from '#engine';
import { SHELL, cap, eye, slab } from '../_shape.ts';
import { bite, fangs, skull, teeth } from './_skull.ts';

/** Skull of the big cats: a broad brow with the cockpit in it, a short muzzle, and a jaw that means it. */
export function catHead(b: PartBuilder, o: { size: number; fang: number; ears: number; canopy: boolean; face: Slot; brow: Slot; mane: () => void; extra?: () => void }) {
  const f = o.fang;
  skull(b, {
    size: o.size, jaw: [0, -0.35, 0.1], gape: 46,
    top: () => {
      b.loft(SHELL, [[-0.8, 1.5, 1.7], [0.3, 2.0, 1.9, 0, 0.05], [1.3, 1.5, 1.2, 0, 0.1], [2.4, 0.95, 0.6, 0, 0.0]], { axis: 'z', mat: 'frame' });
      // Skullcap, then the bridge of the nose, then the muzzle in the colour of bone.
      b.loft(SHELL, [[-0.9, 1.8, 0.8, 0, 0.85], [0.2, 2.25, 0.95, 0, 0.95], [1.15, 1.75, 0.75, 0, 0.75], [1.45, 1.4, 0.5, 0, 0.62]], { axis: 'z', mat: o.brow });
      b.prism([[1.1, 0.95], [1.3, 0.55], [2.75, 0.2], [2.85, 0.42], [2.1, 0.78]], 0.62, { axis: 'x', mat: o.brow, bevel: 0.12 });
      b.mirror(() => {
        b.prism([[1.0, 0.62], [2.2, 0.5], [2.95, 0.22], [2.9, -0.14], [1.9, -0.24], [0.9, -0.3]], 0.42, { axis: 'x', at: [0.42, 0, 0], rot: [0, -7, 0], mat: o.face, bevel: 0.13 });
        b.box([0.14, 0.12, 0.3], { at: [0.2, 0.3, 2.86], rot: [30, 0, 0], mat: 'dark', panel: 0 });
        slab(b, [[-0.5, 0.75], [0.7, 0.7], [1.35, 0.2], [1.0, -0.35], [0.2, -0.75], [-0.6, -0.4]], 0.98, 0.26, { mat: 'secondary', rot: [0, 6, 4] });
        cap(b, 0.38, { at: [1.12, -0.35, 0.1], depth: 0.26 });
        eye(b, 0.42, [0.76, 0.52, 1.36], { turn: 34, tilt: 22 });
        // Ears lie back along the head.
        if (o.ears > 0.05) b.group({ at: [0.78, 1.15, -0.05], rot: [0, 0, -20] }, () => { slab(b, [[0.45, 0], [-0.1, 0.72 * o.ears], [-0.95 * o.ears, 0.95 * o.ears], [-0.6, 0]], 0, 0.2, { mat: o.brow, inner: 'tertiary' }); });
        strip(b, [0.08, 0.6], { at: [1.26, 0.1, 0.55], rot: [0, 90, 62], mat: 'glow' });
      });
      if (o.canopy) { b.loft(SHELL, [[0.35, 0.95, 0.35, 0, 1.32], [0.95, 0.95, 0.42, 0, 1.16], [1.55, 0.6, 0.3, 0, 0.86]], { axis: 'z', mat: 'glass', panel: 0 }); }
      else lens(b, 0.24, { at: [0, 1.2, 1.0], rot: [-34, 0, 0] });
      fangs(b, [0.44, -0.1, 2.55], 0.78 * f, 0.15 + 0.03 * f);
      teeth(b, 4, [0.42, -0.16, 2.25], [0.74, -0.24, 1.15], 0.34);
      teeth(b, 1, [0.17, -0.06, 2.8], [0.17, -0.06, 2.8], 0.26);
      bite(b, [0, -0.3, 2.3], 4.6 + 0.5 * Math.min(2, f));
      o.mane();
      o.extra?.();
    },
    low: () => {
      b.loft(SHELL, [[-0.35, 1.5, 0.75, 0, -0.15], [0.9, 1.35, 0.55, 0, -0.3], [2.1, 0.95, 0.42, 0, -0.18], [2.4, 0.6, 0.3, 0, -0.12]], { axis: 'z', mat: 'secondary' });
      b.prism([[0.8, -0.45], [2.3, -0.25], [2.2, -0.62], [1.4, -0.85]], 0.7, { axis: 'x', mat: o.face, bevel: 0.12 });
      fangs(b, [0.32, 0.0, 2.05], -0.62);
      teeth(b, 4, [0.38, -0.02, 1.75], [0.56, -0.04, 0.85], 0.28, true);
    },
  });
}

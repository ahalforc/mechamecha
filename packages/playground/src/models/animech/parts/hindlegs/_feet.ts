import type { PartBuilder } from '#engine';
import { SHELL } from '../_shape.ts';

/** Round foot with nails along the front, for those who stand on the whole of it. `sole` is how far down the ground is. */
export function padFoot(b: PartBuilder, r: number, sole: number, nails: number) {
  b.cyl(r * 0.8, sole * 0.6, { at: [0, -sole * 0.16, 0], seg: 14, mat: 'joint', bevel: 0.08, panel: 0 });
  b.loft(SHELL, [[-sole * 0.3, r * 1.9, r * 2.0, 0, 0.06], [-sole * 0.72, r * 2.25, r * 2.45, 0, 0.14], [-sole, r * 2.2, r * 2.4, 0, 0.14]], { mat: 'primary' });
  b.cyl(r * 1.05, 0.08, { at: [0, -sole + 0.03, 0.12], seg: 14, mat: 'dark', panel: 0 });
  for (let i = 0; i < nails; i++) {
    const a = nails > 1 ? (i / (nails - 1) - 0.5) * 92 : 0;
    b.group({ rot: [0, a, 0] }, () => b.prism([[r * 0.95, -sole], [r * 1.42, -sole], [r * 1.3, -sole * 0.55], [r * 0.95, -sole * 0.42]], r * 0.46, { axis: 'x', mat: 'steel', bevel: 0.08, panel: 0 }));
  }
}

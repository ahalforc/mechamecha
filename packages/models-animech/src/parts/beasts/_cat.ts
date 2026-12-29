import { hose, lens, piston, strip, vent, type PartBuilder, type Slot } from '#engine';
import { SHELL, cap, slab } from '../_shape.ts';
import { quad, type QuadSpec } from '../_rig.ts';

/** The body that lions, tigers and wolves share: a deep chest, a waist that is all machine, and round hips. */
export function catBody(b: PartBuilder, o: { span: number; bulk: number; waist: number; ribs: number; yoke: () => void; croup: () => void; neck: Partial<QuadSpec['neck']> & { head: string }; parts: QuadSpec['parts']; plate?: Slot }) {
  const { bulk: k, waist: w } = o, h = o.span / 2, second = o.plate ?? 'secondary';
  quad(b, {
    span: o.span, girth: [1.62 * k, 1.5 * k], pack: [0, 1.35 * w + 0.35, 0.2], pod: [1.15 * w, 0.35, 0], parts: o.parts,
    belly: () => {
      b.loft(SHELL, [[-h * 0.62, 2.0 * w, 2.3 * w, 0, 0.35], [0, 1.75 * w, 2.0 * w, 0, 0.45], [h * 0.62, 2.1 * w, 2.5 * w, 0, 0.3]], { axis: 'z', mat: 'frame' });
      // Ribs lie over each other like the plates of a gauntlet, so that the back can bend.
      for (let i = 0; i < o.ribs; i++) {
        const t = o.ribs > 1 ? i / (o.ribs - 1) - 0.5 : 0, z = t * h * 0.95;
        b.loft(SHELL, [[z - 0.42, 2.2 * w, 1.5 * w, 0, 0.85], [z + 0.42, 2.45 * w, 1.75 * w, 0, 0.8]], { axis: 'z', mat: i % 2 ? second : 'primary' });
      }
      b.mirror(() => {
        piston(b, [0.7 * w, -0.35 * w, -h * 0.6], [0.7 * w, -0.45 * w, h * 0.55], 0.16);
        hose(b, [0.95 * w, 0.0, -h * 0.55], [0.95 * w, 0.05, h * 0.5], [0.12, -0.35, 0], 0.09);
      });
    },
    chest: () => {
      b.loft(SHELL, [[-1.7, 2.0 * k, 2.5 * k, 0, 0.25], [-0.2, 2.5 * k, 3.3 * k, 0, 0.2], [1.3, 2.0 * k, 2.6 * k, 0, 0.35], [2.0, 1.4 * k, 1.8 * k, 0, 0.6]], { axis: 'z', mat: 'frame' });
      // Breastplate, with the reactor behind the lens.
      b.loft(SHELL, [[0.3, 2.6 * k, 2.4 * k, 0, -0.35], [1.4, 2.3 * k, 2.1 * k, 0, -0.2], [2.25, 1.3 * k, 1.25 * k, 0, 0.05]], { axis: 'z', mat: 'primary' });
      lens(b, 0.42 * k, { at: [0, -0.05, 2.3], color: 'energy' });
      b.mirror(() => {
        vent(b, [0.75 * k, 0.6 * k], { at: [0.85 * k, -0.55, 1.95], rot: [18, 38, 0], slats: 4, depth: 0.14 });
        slab(b, [[-1.9, 0.5], [-0.6, 1.95 * k], [1.3, 1.9 * k], [1.7, 1.2], [0.2, 0.75]], 1.18 * k, 0.4, { mat: 'primary', rot: [0, 0, 8] });
        cap(b, 0.72 * k, { at: [1.45 * k, 0, 0], depth: 0.5, mat: 'joint' });
      });
      o.yoke();
    },
    rump: () => {
      b.loft(SHELL, [[1.5, 1.8 * w, 2.2 * w, 0, 0.35], [0, 2.3 * k, 2.6 * k, 0, 0.25], [-1.5, 1.6 * k, 1.8 * k, 0, 0.45]], { axis: 'z', mat: 'frame' });
      b.loft(SHELL, [[1.35, 2.2 * k, 1.1, 0, 1.2 * k], [-0.1, 2.5 * k, 1.35, 0, 1.15 * k], [-1.75, 1.35 * k, 0.8, 0, 0.95 * k]], { axis: 'z', mat: 'primary' });
      b.mirror(() => {
        cap(b, 0.66 * k, { at: [1.35 * k, 0, 0], depth: 0.5, mat: 'joint' });
        strip(b, [0.16, 0.75], { at: [0.62 * k, 0.45, -1.62 * k], rot: [0, 160, 0], mat: 'heat' });
      });
      o.croup();
    },
    tail: [0, 0.75 * k, -1.65 * k],
    neck: { at: [0, 1.0 * k, 1.15 * k], up: 1.45, ahead: 1.5, r: [0.98 * k, 0.8], ...o.neck },
  });
}

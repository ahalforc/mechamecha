import { greeble, hose, lens, piston, vent, type PartBuilder } from '#engine';
import { ROUND, SHELL, cap } from '../_shape.ts';
import { quad, type QuadSpec } from '../_rig.ts';

/**
 * The body of everything that is too heavy to be careful: a barrel on four pillars. `top` lists the ridge of the back as
 * [z, height] from the hips to the shoulders, `low` is how far the belly hangs.
 */
export function hulkBody(b: PartBuilder, o: { span: number; width: number; low: number; top: readonly [hip: number, back: number, shoulder: number]; armour: () => void; chest?: () => void; rump?: () => void; neck: QuadSpec['neck']; parts: QuadSpec['parts']; pack?: number; tail?: number }) {
  const { width: w, low, top: [hip, back, sh] } = o, h = o.span / 2, girth = w * 0.5 - 0.35;
  /** A slice of the barrel at z, between the belly and a height. */
  const slice = (z: number, wide: number, high: number, deep = low) => [z, wide, high + deep, 0, (high - deep) / 2] as const;
  quad(b, {
    span: o.span, girth: [girth, girth * 0.96], pack: [0, back + 0.05 + (o.pack ?? 0), 0], pod: [w * 0.5, back * 0.32, 0], room: [9, 7, 10], parts: o.parts,
    belly: () => {
      b.loft(ROUND, [slice(-h * 0.7, w * 0.86, hip * 0.9), slice(0, w * 0.94, back * 0.92), slice(h * 0.7, w * 0.86, sh * 0.9)], { axis: 'z', mat: 'frame' });
      // The flanks stay open, and show what is in there.
      b.mirror(() => {
        greeble(b, [h * 1.05, back * 0.9], { at: [w * 0.43, 0.1, 0], rot: [0, 90, 0], density: 0.75, height: 0.4, unit: 0.62, lights: 0.12, mats: ['frame', 'joint', 'dark', 'steel'] });
        hose(b, [w * 0.4, -low * 0.35, -h * 0.55], [w * 0.4, -low * 0.35, h * 0.55], [0.35, -0.5, 0], 0.13);
      });
      o.armour();
    },
    chest: () => {
      b.loft(ROUND, [slice(-1.5, w * 0.84, sh * 0.92), slice(0.4, w * 0.8, sh * 0.95), slice(1.9, w * 0.52, sh * 0.72, low * 0.5)], { axis: 'z', mat: 'frame' });
      b.loft(SHELL, [slice(0.2, w * 0.72, 0.5), slice(1.5, w * 0.62, 0.55, low * 0.86), slice(2.3, w * 0.36, 0.5, low * 0.4)], { axis: 'z', mat: 'primary' });
      lens(b, 0.44, { at: [0, -0.15, 2.4], color: 'energy' });
      b.mirror(() => { cap(b, 0.95, { at: [girth - 0.1, 0, 0], depth: 0.5, mat: 'joint' }); piston(b, [w * 0.22, -low * 0.7, 1.4], [w * 0.3, -low * 0.6, -1.2], 0.18); });
      o.chest?.();
    },
    rump: () => {
      b.loft(ROUND, [slice(1.5, w * 0.84, hip * 0.92), slice(-0.3, w * 0.8, hip * 0.92), slice(-1.9, w * 0.46, hip * 0.62, low * 0.3)], { axis: 'z', mat: 'frame' });
      b.mirror(() => { cap(b, 0.95, { at: [girth - 0.14, 0, 0], depth: 0.5, mat: 'joint' }); vent(b, [w * 0.16, 0.9], { at: [w * 0.15, hip * 0.22, -1.78], rot: [0, 168, 0], glow: 'heat', slats: 4, depth: 0.16 }); });
      o.rump?.();
    },
    tail: [0, o.tail ?? hip * 0.45, -1.8],
    neck: o.neck,
  });
}

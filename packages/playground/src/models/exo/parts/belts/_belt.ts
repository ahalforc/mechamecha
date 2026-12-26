import { type PartBuilder, squircle } from '#engine';
import { FRAME } from '../_armour.ts';

/** Hips under the armour: the turning joint, the pelvis and the two hip balls. */
export function hips(b: PartBuilder, w: number, o: { trim?: 'joint' | 'gold' } = {}) {
  b.cyl(0.3, 0.16, { mat: o.trim ?? 'joint', seg: 16, bevel: 0.03, panel: 0 });
  b.loft(squircle(2.4, 18), [[0.08, 0.76, 0.54], [-0.2, 0.98 * w, 0.64], [-0.5, 1.0 * w, 0.66], [-0.78, 0.52, 0.5], [-0.94, 0.2, 0.28]], { mat: 'dark', crease: 60, panel: 0 });
  b.mirror(() => b.cyl(0.22, 0.2, { axis: 'x', at: [0.42 * w, FRAME.hip[1], 0], mat: 'joint', seg: 14, bevel: 0.04, panel: 0 }));
}

/** Legs, side plates, and cloth in front and behind. */
export function hang(b: PartBuilder, w: number, o: { family: string; tasset?: string | null; front?: string | null; rear?: string | null; frontAt?: readonly [number, number, number]; rearAt?: readonly [number, number, number]; sideAt?: readonly [number, number, number] }) {
  b.mirror((s) => b.socket(`leg.${s}`, { at: [FRAME.hip[0] * w, FRAME.hip[1], 0], accepts: 'leg', label: `Leg ${s}`, default: `leg.${o.family}`, optional: false }));
  b.mirror((s) => b.socket(`tasset.${s}`, { at: o.sideAt ?? [0.56 * w, -0.12, 0], accepts: 'tasset', label: `Hip plate ${s}`, default: o.tasset ?? null }));
  b.socket('front', { at: o.frontAt ?? [0, -0.1, 0.4], accepts: 'cloth', label: 'Cloth, front', default: o.front ?? null, trails: true });
  b.socket('rear', { at: o.rearAt ?? [0, -0.06, -0.38], rot: [0, 180, 0], accepts: 'cloth', label: 'Cloth, back', default: o.rear ?? null, trails: true });
}

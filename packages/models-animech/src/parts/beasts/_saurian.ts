import { lens, piston, vent, type PartBuilder, type V3 } from '#engine';
import { SHELL, cap } from '../_shape.ts';
import { biped, type BipedSpec } from '../_rig.ts';

/** Two legs, a level back and a tail to balance the teeth: raptors, tyrants and everything in between. `k` is the size of the barrel. */
export function saurianBody(b: PartBuilder, o: { k: number; length: number; rise: number; girth: number; armour: (at: (t: number) => V3) => void; hips?: () => void; neck: Pick<BipedSpec['neck'], 'up' | 'ahead' | 'head'> & { r?: readonly [number, number] }; parts: BipedSpec['parts']; pack?: V3; pod?: V3 | null; arm?: V3 }) {
  const { k, length: l, rise } = o;
  /** Middle of the barrel, from the waist to the breast. */
  const at = (t: number): V3 => [0, rise * t * t, l * t];
  biped(b, {
    girth: o.girth, waist: [0, 0.5 * k, 0.9 * k], tail: [0, 0.45 * k, -1.35 * k], parts: o.parts, pod: o.pod === undefined ? [1.05 * k, 0.3 * k, l * 0.45] : o.pod,
    hips: () => {
      b.loft(SHELL, [[-1.5 * k, 1.3 * k, 1.5 * k, 0, 0.4 * k], [0, 1.9 * k, 2.3 * k, 0, 0.35 * k], [1.2 * k, 1.6 * k, 1.9 * k, 0, 0.45 * k]], { axis: 'z', mat: 'frame' });
      b.loft(SHELL, [[-1.6 * k, 1.35 * k, 0.8 * k, 0, 0.95 * k], [-0.1, 2.1 * k, 1.15 * k, 0, 1.15 * k], [1.0 * k, 1.9 * k, 1.0 * k, 0, 1.1 * k]], { axis: 'z', mat: 'primary' });
      b.mirror(() => { cap(b, 0.72 * k, { at: [o.girth - 0.12, 0, 0], depth: 0.6 * k, mat: 'joint' }); piston(b, [0.6 * k, -0.5 * k, 0.9 * k], [0.5 * k, -0.35 * k, -1.2 * k], 0.14 * k); });
      o.hips?.();
    },
    ribs: () => {
      const s = (t: number, w: number, h: number, dy = 0) => { const [, y, z] = at(t); return [z, w * k, h * k, 0, y + dy * k] as const; };
      b.sphere(0.95 * k, { mat: 'joint', seg: 10, rows: 7, panel: 0 });
      b.loft(SHELL, [s(-0.12, 1.4, 1.6), s(0.3, 1.8, 2.3), s(0.72, 2.0, 2.6), s(1.05, 1.3, 1.8, 0.1)], { axis: 'z', mat: 'frame' });
      // Breastplate below, back plate above, and the ribs show between them.
      b.loft(SHELL, [s(0.4, 1.7, 1.3, -0.72), s(0.78, 2.05, 1.5, -0.7), s(1.12, 1.25, 1.15, -0.3)], { axis: 'z', mat: 'secondary' });
      b.mirror(() => { for (let i = 0; i < 4; i++) { const [, y, z] = at(0.18 + i * 0.17); b.box([0.2 * k, 1.35 * k, 0.24 * k], { at: [0.92 * k + i * 0.03, y + 0.1 * k, z], rot: [22, 0, 6], mat: 'steel', bevel: 0.05, panel: 0 }); } });
      const [, y, z] = at(1.08);
      lens(b, 0.34 * k, { at: [0, y - 0.35 * k, z + 0.12 * k], rot: [14, 0, 0], color: 'energy' });
      b.mirror(() => vent(b, [0.5 * k, 0.5 * k], { at: [0.62 * k, y - 0.75 * k, z - 0.12 * k], rot: [24, 36, 0], slats: 3, depth: 0.12 }));
      o.armour(at);
    },
    arm: o.arm ?? [0.98 * k, rise * 0.62 - 0.35 * k, l * 0.86], pack: o.pack ?? [0, rise * 0.3 + 1.3 * k, l * 0.5],
    neck: { at: [0, rise * 0.95 + 0.35 * k, l * 0.98], r: [0.85 * k, 0.6 * k], ...o.neck },
  });
}

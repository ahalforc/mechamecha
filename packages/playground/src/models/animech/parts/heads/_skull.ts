import type { PartBuilder, V2, V3 } from '#engine';
import { horn, sideTeeth } from '../_shape.ts';

/**
 * What every head has: a nod, a tilt and a lower jaw. Build the skull around the end of the neck, facing +Z. `low` is
 * drawn around the hinge of the jaw.
 */
export function skull(b: PartBuilder, o: { size: number; jaw: V3; gape?: number; open?: number; top: () => void; low: () => void }) {
  b.joint('headPitch', { axis: 'x', min: -50, max: 60, sway: [1.6, 0.17, 0.9], label: 'Head nod' }, () =>
    b.joint('headRoll', { axis: 'z', min: -50, max: 50, hidden: true, label: 'Head tilt' }, () => b.group({ scale: o.size }, () => {
      o.top();
      b.joint('jaw', { at: o.jaw, axis: 'x', min: -4, max: o.gape ?? 48, rest: 3, deploy: o.open ?? 16, sway: [1.6, 0.31, 0], label: 'Jaw' }, o.low);
    })));
}

/** Two long teeth in the front corners. `len` below zero makes them stand up, for a lower jaw. */
export function fangs(b: PartBuilder, at: V3, len: number, r = 0.17) {
  b.mirror(() => horn(b, [[at[0], at[1], at[2], r], [at[0] * 1.06, at[1] - len * 0.55, at[2] + 0.1, r * 0.78], [at[0], at[1] - len, at[2] - 0.08 * Math.abs(len), 0.02]], { mat: 'white', seg: 7, steps: 2, flat: 0.75 }));
}

/** The whole row of teeth of one jaw, on both sides. */
export const teeth = (b: PartBuilder, n: number, from: V3, to: V3, len: number, flip = false) => b.mirror(() => sideTeeth(b, n, from, to, len, flip));

/** A bite reaches from the lips. Its style names the clips that go with it. */
export const bite = (b: PartBuilder, at: V3, len: number, style = 'fang') => b.muzzle({ at, shot: 'slash', style, len, rate: 0.7, size: 2.2, color: 'glow' });

/** The same outline moved and stretched, for plates that repeat. */
export const shift = (pts: readonly V2[], dz: number, dy: number, k = 1): V2[] => pts.map(([z, y]) => [z * k + dz, y * k + dy]);

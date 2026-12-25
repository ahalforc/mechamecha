import type { PartBuilder, Slot, V2 } from '#engine';

/** Wing section as (z, y): sharp nose at +0.5, thickest a third of the way back. Loft it along X. */
export const FOIL: V2[] = [[0.5, 0], [0.4, 0.3], [0.16, 0.5], [-0.16, 0.42], [-0.5, 0.1], [-0.5, -0.1], [-0.16, -0.42], [0.16, -0.5], [0.4, -0.3]];

/** Chord line of a wing at span `x`: leading and trailing edge positions along Z, and thickness. */
export interface Section { x: number; front: number; back: number; thick: number; y?: number }

/** Skins a wing between sections. Two sections make one straight bay. */
export function skin(b: PartBuilder, s: readonly Section[], mat: Slot, o: { panel?: number; bias?: number } = {}) {
  b.loft(FOIL, s.map((q) => ({ t: q.x, s: [q.front - q.back, q.thick] as const, o: [(q.front + q.back) / 2, q.y ?? 0] as const })), { axis: 'x', mat, crease: 24, panel: o.panel ?? 0.7, bias: o.bias ?? 0 });
}

import type { PartBuilder } from '#engine';
import { flesh } from '../_shape.ts';

/** The joints every leg shares, with the angles it stands at. The three angles should add up to 0, or the foot is not level. */
export function legRig(b: PartBuilder, o: { hip: number; spread: number; knee: number; ankle: number; thigh: number; shin: number; upper: () => void; lower: () => void; foot: () => void }) {
  flesh(b, () => b.joint('hipPitch', { axis: 'x', min: -110, max: 60, rest: o.hip, label: 'Hip swing' }, () =>
    b.joint('hipRoll', { axis: 'z', min: -20, max: 60, rest: o.spread, label: 'Hip spread' }, () => {
      o.upper();
      b.joint('knee', { at: [0, -o.thigh, 0], axis: 'x', min: -5, max: 140, rest: o.knee, label: 'Knee' }, () => {
        o.lower();
        b.joint('ankle', { at: [0, -o.shin, 0], axis: 'x', min: -110, max: 60, rest: o.ankle, label: 'Ankle' }, o.foot);
      });
    })));
}

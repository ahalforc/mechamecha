import type { PartBuilder } from '#engine';

/**
 * The joint chain of a straight leg, so poses drive all of them. Draw only the looks: `thigh` hangs down -Y from the hip
 * ball, `shin` starts at the knee, `foot` at the ankle with the toes toward +Z.
 */
export function legRig(b: PartBuilder, o: {
  /** Hip to knee, knee to ankle. */
  up: number;
  low: number;
  /** Fixed to the swing joint, so it does not follow when the leg spreads. */
  hip?: () => void;
  thigh: () => void;
  shin: () => void;
  foot: () => void;
  spread?: number;
  turnout?: number;
  knee?: number;
  ankle?: { min?: number; max?: number; rest?: number };
}) {
  b.joint('hipPitch', { axis: 'x', min: -120, max: 60, label: 'Hip swing' }, () => {
    o.hip?.();
    b.joint('hipRoll', { axis: 'z', min: -20, max: 80, rest: o.spread ?? 5, label: 'Hip spread' }, () => {
      b.joint('hipTwist', { axis: 'y', min: -45, max: 60, rest: o.turnout ?? 6, label: 'Hip turnout' }, () => {
        o.thigh();
        b.joint('knee', { at: [0, -o.up, 0], axis: 'x', min: -5, max: 145, rest: o.knee ?? 12, label: 'Knee' }, () => {
          o.shin();
          b.joint('ankle', { at: [0, -o.low, 0], axis: 'x', min: o.ankle?.min ?? -70, max: o.ankle?.max ?? 70, rest: o.ankle?.rest ?? -12, label: 'Ankle' }, o.foot);
        });
      });
    });
  });
}

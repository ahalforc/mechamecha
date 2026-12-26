import type { PartBuilder, V3 } from '#engine';

/**
 * The joint chain every arm shares, so poses drive all of them. Draw only the looks:
 * `upper` is built around the shoulder ball hanging down -Y, `fore` starts at the elbow.
 */
export function armRig(b: PartBuilder, o: {
  /** Shoulder to elbow. */
  up: number;
  /** Fixed to the swing joint: ball, drum, deltoid. */
  shoulder?: () => void;
  upper: () => void;
  fore: () => void;
  pauldron?: string | null;
  pauldronAt?: V3;
  spread?: number;
  elbow?: number;
}) {
  b.joint('shoulderPitch', { axis: 'x', min: -180, max: 75, label: 'Shoulder swing' }, () => {
    o.shoulder?.();
    b.joint('pauldronLift', { axis: 'z', min: -30, max: 100, follow: ['shoulderRoll', 0.55], hidden: true }, () => {
      b.socket('pauldron', { at: o.pauldronAt ?? [0.12, 0.16, 0], accepts: 'pauldron', label: 'Pauldron', default: o.pauldron ?? null });
    });
    b.joint('shoulderRoll', { axis: 'z', min: -15, max: 150, rest: o.spread ?? 14, label: 'Shoulder spread' }, () => {
      b.joint('armTwist', { axis: 'y', min: -90, max: 90, label: 'Arm twist' }, () => {
        o.upper();
        b.joint('elbow', { at: [0, -o.up, 0], axis: 'x', min: -145, max: 5, rest: o.elbow ?? -14, label: 'Elbow' }, o.fore);
      });
    });
  });
}

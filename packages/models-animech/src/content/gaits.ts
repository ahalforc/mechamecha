/**
 * How animals walk. Everything here is an angle that is added to the stance, because every leg stands in its own way. The
 * editor and the playground both use it. Negative pitch swings a leg forward. A foreleg bends at the elbow with negative
 * angles, a hind leg at the knee with positive ones.
 */
export type Joints = Record<string, number>;

const PI2 = Math.PI * 2, { sin, cos, max, min } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * min(1, max(0, t));

/** One leg at `a` radians into its step: on the ground and pushing for half of it, then up and forward again. */
function step(out: Joints, side: 'L' | 'R', fore: boolean, a: number, reach: number, lift: number) {
  const up = max(0, cos(a)) ** 0.8, pitch = -reach * sin(a) - up * lift * (fore ? 0.3 : 0.45), bend = up * lift * (fore ? -1 : 1);
  if (fore) { out[`${side}.forePitch`] = pitch; out[`${side}.foreKnee`] = bend; out[`${side}.foreAnkle`] = -pitch - bend + up * lift * 0.8; }
  else { out[`${side}.hipPitch`] = pitch; out[`${side}.knee`] = bend; out[`${side}.ankle`] = -pitch - bend + up * lift * 0.3; out[`${side}.toe`] = up * lift * 0.5; }
}

/** `a` counts steps in radians. `run` goes from a walk (0) over a trot (0.5) to a gallop (1). */
export interface Gait { a: number; reach: number; lift: number; run: number }

/** Four legs. The order in which they land is what tells a walk from a gallop, and in a gallop the back works as a fifth leg. */
export function quadGait({ a, reach, lift, run }: Gait): Joints {
  const out: Joints = {}, trot = run * 2, dash = run * 2 - 1;
  step(out, 'L', false, a, reach, lift);
  step(out, 'R', false, a + PI2 * mix(0.5, 0.12, dash), reach, lift);
  step(out, 'L', true, a + PI2 * mix(mix(0.25, 0.5, trot), 0.45, dash), reach, lift);
  step(out, 'R', true, a + PI2 * mix(mix(0.75, 1, trot), 0.58, dash), reach, lift);
  const flex = sin(a + 0.4) * max(0, dash) * reach * 0.3, sway = sin(a) * (1 - max(0, dash));
  out.chest = flex + sin(a * 2) * 1.2;
  out.rump = -flex;
  out.chestYaw = sway * 3;
  out.neckPitch = -flex * 0.8 - sin(a * 2 + 0.5) * 1.4;
  out.headPitch = flex * 0.2;
  for (let i = 0; i < 4; i++) out[`tail${i}`] = sin(a - 0.6 - i * 0.6) * (4 + i) * (1 - run * 0.5);
  out.tailLift = -flex * 0.8;
  return out;
}

/** Two legs, with the tail swinging against them and the head held still. */
export function bipedGait({ a, reach, lift, run }: Gait): Joints {
  const out: Joints = {}, s = sin(a);
  step(out, 'L', false, a, reach, lift);
  step(out, 'R', false, a + Math.PI, reach, lift);
  out.chestYaw = s * mix(5, 7, run);
  out.neckYaw = -s * mix(4, 6, run);
  out.chest = sin(a * 2 + 0.6) * mix(1.4, 3, run);
  out.neckPitch = -sin(a * 2 + 0.6) * mix(1, 2.4, run);
  out['L.shoulderPitch'] = s * 8;
  out['R.shoulderPitch'] = -s * 8;
  for (let i = 0; i < 4; i++) out[`tail${i}`] = -sin(a - 0.3 - i * 0.5) * (5 - run + i * 0.6);
  out.tailLift = sin(a * 2 + 0.3) * mix(1.5, 3, run);
  return out;
}

/** Wings, down hard and up again with the tips closed. `force` is 1 for a climb and near 0 for a glide. */
export function wingBeat(a: number, force: number): Joints {
  const s = sin(a), up = max(0, cos(a));
  return { flap: s * 34 * force + 4, wingTip: -cos(a) * 20 * force, wingSweep: up * 10 * force, wingFold: up * 22 * force, chest: -s * 3 * force, tailLift: s * 4 * force };
}

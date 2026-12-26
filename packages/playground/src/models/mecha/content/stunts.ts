import type { Swing } from '#engine';
import { clip, type Arm, type Stance } from './swings.ts';

/** Things the whole body does without hitting anything. Both arms do the same, unless a key says otherwise. Written for a move to the right. */
const free: Arm = [0, 0, 0, 0, 0], back: Arm = [58, 26, -14, 60, 0], tucked: Arm = [-50, 12, -104, 34, 0], out: Arm = [10, 78, -20, 34, 0], ahead: Arm = [-64, 34, -40, 34, 0];
const ball: Stance = [-96, 116, 20, -84, 110, 20, 8], trail: Stance = [20, 24, 50, 40, 56, 50, 7], stride: Stance = [-66, 88, 10, 34, 40, 40, 9];

export const stunts = {
  /** A dash forward: chest down, arms swept back. */
  dart: clip(0.36, 0.5, [0, free, 0, 0, { off: tucked, legs: stride, turn: [0, 0, 0] }], [0.22, free, 0, 0, { off: back, legs: stride, turn: [38, 0, 0] }], [0.66, free, 0, 0, { turn: [32, 0, 0] }], [1, free, 0, 0, { turn: [0, 0, 0] }]),
  /** Backward: hips first, feet still ahead. */
  recoil: clip(0.38, 0.5, [0, free, 0, 0, { off: ahead, legs: [-50, 40, 20, -30, 60, 10, 12], turn: [0, 0, 0] }], [0.22, free, 0, 0, { legs: [-70, 28, 40, -44, 54, 20, 12], turn: [-30, 0, 0] }], [0.62, free, 0, 0, { turn: [-24, 0, 0] }], [1, free, 0, 0, { turn: [0, 0, 0] }]),
  /** To the side on the ground: low, one leg stretched out. */
  slip: clip(0.38, 0.5, [0, free, 0, 0, { off: tucked, legs: [-40, 70, -30, -30, 40, -10, 14, 30], turn: [0, 0, 0] }], [0.22, free, 0, 0, { off: out, legs: [-60, 96, -30, -26, 10, 10, 16, 58], turn: [10, 0, 24] }], [0.6, free, 0, 0, { legs: [-60, 90, -30, -20, 14, 6, 34, 40], turn: [8, 0, -16] }], [1, free, 0, 0, { off: tucked, legs: [-20, 30, -10, -14, 24, -8, 12, 12], turn: [0, 0, 0] }]),
  /** To the side in the air: once around. */
  roll: clip(0.46, 0.5, [0, free, 0, 0, { off: out, legs: trail, turn: [0, 0, 0] }], [0.14, free, 0, 0, { off: tucked, legs: trail, turn: [8, 0, 40] }], [0.78, free, 0, 0, { turn: [8, 0, 336] }], [1, free, 0, 0, { off: out, turn: [0, 0, 360] }]),
  /** Off a wall, backward over the head. */
  flip: clip(0.6, 0.5, [0, free, 0, 0, { off: ahead, legs: ball, turn: [0, 0, 0] }], [0.14, free, 0, 0, { off: back, legs: ball, turn: [-24, 0, 0] }], [0.72, free, 0, 0, { off: tucked, legs: ball, turn: [-326, 0, 0] }], [1, free, 0, 0, { off: out, legs: trail, turn: [-360, 0, 0] }]),
  /** Out of a dash and off the ground: forward over the head. */
  vault: clip(0.62, 0.5, [0, free, 0, 0, { off: back, legs: stride, turn: [0, 0, 0] }], [0.16, free, 0, 0, { off: tucked, legs: ball, turn: [40, 0, 0] }], [0.74, free, 0, 0, { off: tucked, legs: ball, turn: [330, 0, 0] }], [1, free, 0, 0, { off: out, legs: trail, turn: [360, 0, 0] }]),
  /** Down hard: one knee, one fist, and a breath before it gets up. */
  touchdown: clip(0.78, 0.5, [0, free, 0, 10, { off: out, legs: [-70, 96, -26, -40, 90, 0, 16], turn: [0, 0, 0] }], [0.12, free, 0, 24, { off: [30, 66, -10, 34, 0], legs: [-108, 116, -8, 0, 98, 40, 16], turn: [18, 0, 0] }], [0.58, free, 0, 24, { turn: [16, 0, 0] }], [1, free, 0, 0, { off: tucked, legs: [-10, 16, -8, -4, 12, -8, 10], turn: [0, 0, 0] }]),
} satisfies Record<string, Swing>;

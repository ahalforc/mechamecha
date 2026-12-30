import type { PartBuilder, Slot, V3 } from '#engine';

/**
 * The joint chains that poses, aiming and swings drive. Draw only the looks and leave the joints to these. The channel names
 * are the ones a mech uses, so whatever moves a mech moves a dreadmech.
 */

/** Everything around the shoulder ball: `upper` hangs down -Y from it, `fore` starts at the elbow. */
export function armRig(b: PartBuilder, o: {
  /** Shoulder to elbow. */
  up: number;
  /** Fixed to the swing joint: ball, drum. */
  shoulder?: () => void;
  upper: () => void;
  fore: () => void;
  plate?: string | null;
  plateAt?: V3;
  spread?: number;
  elbow?: number;
}) {
  b.joint('shoulderPitch', { axis: 'x', min: -180, max: 70, label: 'Shoulder swing' }, () => {
    o.shoulder?.();
    b.joint('shoulderLift', { axis: 'z', min: -30, max: 90, follow: ['shoulderRoll', 0.45], hidden: true }, () => {
      b.socket('shoulder', { at: o.plateAt ?? [0.2, 0.2, 0], accepts: 'shoulder', label: 'Shoulder armour', default: o.plate ?? null });
    });
    b.joint('shoulderRoll', { axis: 'z', min: -10, max: 130, rest: o.spread ?? 14, label: 'Shoulder spread' }, () => {
      b.joint('armTwist', { axis: 'y', min: -90, max: 90, label: 'Arm twist' }, () => {
        o.upper();
        b.joint('elbow', { at: [0, -o.up, 0], axis: 'x', min: -135, max: 5, rest: o.elbow ?? -14, label: 'Elbow' }, o.fore);
      });
    });
  });
}

/** `thigh` hangs down -Y from the hip ball, `shin` starts at the knee, `foot` at the ankle with the toes toward +Z. */
export function legRig(b: PartBuilder, o: {
  /** Hip to knee, knee to ankle. */
  up: number;
  low: number;
  hip?: () => void;
  thigh: () => void;
  shin: () => void;
  foot: () => void;
  spread?: number;
  turnout?: number;
  knee?: number;
}) {
  b.joint('hipPitch', { axis: 'x', min: -110, max: 55, label: 'Hip swing' }, () => {
    o.hip?.();
    b.joint('hipRoll', { axis: 'z', min: -15, max: 60, rest: o.spread ?? 7, label: 'Hip spread' }, () => {
      b.joint('hipTwist', { axis: 'y', min: -40, max: 50, rest: o.turnout ?? 8, label: 'Hip turnout' }, () => {
        o.thigh();
        b.joint('knee', { at: [0, -o.up, 0], axis: 'x', min: -5, max: 130, rest: o.knee ?? 12, label: 'Knee' }, () => {
          o.shin();
          b.joint('ankle', { at: [0, -o.low, 0], axis: 'x', min: -60, max: 60, rest: -10, label: 'Ankle' }, o.foot);
        });
      });
    });
  });
}

/** Waist bearing shared by every lower body. A chassis must not add it, or the turn counts twice. */
export function waist(b: PartBuilder, fn: () => void) {
  b.joint('waistYaw', { axis: 'y', min: -55, max: 55, label: 'Waist twist' }, () => {
    b.joint('waistPitch', { axis: 'x', min: -25, max: 25, label: 'Waist bend' }, fn);
  });
}

/** A bridge turns with whoever keeps the watch. */
export function neck(b: PartBuilder, size: number, fn: () => void, o: { yaw?: number; pitch?: number } = {}) {
  const yaw = o.yaw ?? 50, pitch = o.pitch ?? 20;
  b.joint('neckYaw', { axis: 'y', min: -yaw, max: yaw, label: 'Bridge turn', aim: 'yaw' }, () => {
    b.joint('neckPitch', { axis: 'x', min: -pitch, max: pitch, label: 'Bridge nod', aim: 'pitch' }, () => b.group({ scale: size }, fn));
  });
}

/** Four thick fingers and a thumb. Origin at the wrist, fingers down, palm toward the body. `claw` ends them in points. */
export function hand(b: PartBuilder, o: { size?: number; claw?: boolean; plate?: Slot; default?: string | null } = {}) {
  const k = o.size ?? 1.6;
  b.group({ scale: k }, () => {
    b.joint('wristTwist', { axis: 'y', min: -90, max: 90, label: 'Wrist twist' }, () => {
      b.joint('wrist', { axis: 'x', min: -60, max: 60, label: 'Wrist bend' }, () => {
        b.cyl(0.17, 0.3, { axis: 'x', mat: 'joint', seg: 12, bevel: 0.03, panel: 0 });
        b.box([0.26, 0.34, 0.48], { at: [0, -0.24, 0.02], mat: 'frame', bevel: 0.05, taper: [0.9, 0.85], panel: 0 });
        b.prism([[0.26, 0.02], [0.32, -0.12], [0.29, -0.34], [-0.25, -0.34], [-0.28, -0.12], [-0.22, 0.02]], 0.12, { axis: 'x', at: [0.16, -0.06, 0], mat: o.plate ?? 'primary', bevel: 0.03, panel: 0 });
        b.row(2, [0, 0, 0.24], () => b.cyl(0.035, 0.05, { axis: 'x', at: [0.23, -0.2, 0], mat: 'joint', seg: 6, panel: 0 }));
        b.joint('grip', { axis: 'z', min: -10, max: 100, rest: 58, label: 'Finger curl' }, () => {});
        for (let i = 0; i < 4; i++) {
          const z = 0.2 - i * 0.125, s = i === 3 ? 0.84 : 1;
          b.joint(`f${i}a`, { at: [0.05, -0.41, z], axis: [0, 0, -1], min: -100, max: 100, follow: ['grip', 1], hidden: true }, () => {
            b.box([0.13, 0.2 * s, 0.108], { at: [0, -0.09 * s, 0], mat: 'joint', bevel: 0.022, panel: 0 });
            b.box([0.05, 0.13 * s, 0.1], { at: [0.075, -0.09 * s, 0], mat: 'secondary', bevel: 0.015, panel: 0 });
            b.joint(`f${i}b`, { at: [0, -0.19 * s, 0], axis: [0, 0, -1], min: -100, max: 110, follow: ['grip', 1.15], hidden: true }, () => {
              if (o.claw) b.prism([[-0.07, 0.03], [0.06, 0.03], [0.055, -0.14 * s], [-0.05, -0.32 * s]], 0.09, { mat: 'steel', bevel: 0.02, panel: 0 });
              else b.box([0.115, 0.2 * s, 0.1], { at: [0, -0.09 * s, 0], mat: 'steel', bevel: 0.025, taper: [0.85, 0.9], panel: 0 });
            });
          });
        }
        b.joint('thumb', { at: [-0.05, -0.16, 0.27], axis: [0, 0.3, -1], min: -100, max: 100, follow: ['grip', 0.5], hidden: true }, () => {
          b.box([0.12, 0.24, 0.12], { at: [0, -0.1, 0.03], rot: [-18, 0, 0], mat: 'joint', bevel: 0.025, panel: 0 });
          b.box([0.1, 0.17, 0.1], { at: [-0.02, -0.27, 0.06], rot: [6, 0, -14], mat: 'steel', bevel: 0.025, panel: 0 });
        });
        b.joint('weaponPitch', { at: [-0.09, -0.47, 0], axis: 'x', min: -100, max: 100, label: 'Weapon angle' }, () => {
          b.socket('hand', { accepts: 'weapon', label: 'Hand weapon', handed: true, default: o.default ?? null, scale: 1 / k });
        });
      });
    });
  });
}

/** Armoured ring with a gun house on it. Everything in `fn` turns with the target, everything in the inner `elevate` nods too. */
export function turret(b: PartBuilder, o: { r?: number; h?: number; yaw?: number; ring?: Slot }, fn: () => void) {
  const r = o.r ?? 0.42, h = o.h ?? 0.16, yaw = o.yaw ?? 60;
  b.cyl(r * 1.18, h, { at: [0, h / 2, 0], seg: 18, mat: 'secondary', bevel: 0.03, panel: 0 });
  b.radial(8, () => b.box([0.05, 0.05, 0.05], { at: [0, h, r * 1.08], mat: 'joint', bevel: 0.01, panel: 0 }), { axis: 'y' });
  b.joint('mountYaw', { at: [0, h, 0], axis: 'y', min: -yaw, max: yaw, aim: 'yaw', label: 'Turret yaw' }, () => {
    b.cyl(r, 0.08, { at: [0, 0.03, 0], seg: 18, mat: o.ring ?? 'joint', panel: 0 });
    fn();
  });
}

/** Barrels that nod with the target. */
export const elevate = (b: PartBuilder, at: V3, rest: number, fn: () => void) =>
  b.joint('elevation', { at, axis: 'x', min: -70, max: 14, rest, aim: 'pitch', label: 'Elevation' }, fn);

/** One gun barrel along +Z that jumps back when it fires. `tip` ends up at the muzzle. */
export function gun(b: PartBuilder, name: string, at: V3, r: number, len: number, o: {
  shot: 'shell' | 'bolt' | 'beam' | 'missile' | 'homing' | 'pulse'; rate: number; delay?: number; size?: number; color?: Slot; mat?: Slot; brake?: boolean; kick?: number; seg?: number;
}) {
  const seg = o.seg ?? 12;
  b.pipe(r * 1.7, r * 1.05, len * 0.22, { axis: 'z', at: [at[0], at[1], at[2] + len * 0.08], seg, mat: 'secondary', panel: 0 });
  b.joint(name, { at, slide: 'z', min: -len * 0.5, max: 0.05, rest: 0, recoil: -(o.kick ?? len * 0.22), hidden: true }, () => {
    b.cyl(r * 1.25, len * 0.5, { axis: 'z', at: [0, 0, len * 0.25], seg, mat: 'joint', panel: 0 });
    b.pipe(r, r * 0.62, len * 0.72, { axis: 'z', at: [0, 0, len * 0.62], seg, mat: o.mat ?? 'steel', panel: 0 });
    b.cyl(r * 0.64, 0.02, { axis: 'z', at: [0, 0, len * 0.9], seg, mat: 'dark', panel: 0 });
    if (o.brake ?? true) {
      b.pipe(r * 1.42, r * 0.7, len * 0.13, { axis: 'z', at: [0, 0, len * 0.93], seg, mat: 'frame', panel: 0 });
      b.box([r * 3.1, r * 0.6, len * 0.05], { at: [0, 0, len * 0.93], mat: 'dark', bevel: 0.005, panel: 0 });
    }
    b.muzzle({ at: [0, 0, len], shot: o.shot, rate: o.rate, delay: o.delay ?? 0, size: o.size ?? 2, color: o.color ?? 'heat' });
  });
}

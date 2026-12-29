import type { PartBuilder, Slot, V3 } from '#engine';
import { bellowsNeck } from './_shape.ts';

/**
 * How animals are put together. Every leg is as long as every other one unless a slider says otherwise, and every body
 * has its shoulders and its hips on one level. That is why any leg fits any body.
 */

/** From the ball of a shoulder or a hip down to the ground. */
export const REACH = 6;

/** Joints of the front and of the hind legs. They need different names, or a gallop would move all four alike. */
export const CHANNELS = {
  fore: ['forePitch', 'foreRoll', 'foreKnee', 'foreAnkle', 'foreToe'],
  hind: ['hipPitch', 'hipRoll', 'knee', 'ankle', 'toe'],
} as const;

export interface LimbSpec {
  /** Angles it stands at. The foot turns itself level. Negative swings forward. */
  roll?: number;
  pitch: number;
  knee: number;
  /** Only for legs with a third segment, that is for everybody who walks on their toes. */
  ankle?: number;
  /** Lengths compared to each other. They are stretched until the sole is on the ground. */
  segs: readonly [number, number] | readonly [number, number, number];
  /** Height of the last joint above the ground. */
  sole: number;
  /** 1 is as long as everybody else's. */
  length: number;
  upper: (l: number) => void;
  lower: (l: number) => void;
  instep?: (l: number) => void;
  foot: () => void;
}

/** A leg from the ball at its top, which is the origin, down to the claws. */
export function leg(b: PartBuilder, which: keyof typeof CHANNELS, o: LimbSpec) {
  const [pitch, roll, knee, ankle, toe] = CHANNELS[which], fore = which === 'fore', RAD = Math.PI / 180, name = fore ? 'Foreleg' : 'Hind leg';
  const shin = o.pitch + o.knee, last = shin + (o.ankle ?? 0), [a, c, e = 0] = o.segs;
  const k = (REACH * o.length - o.sole) / (a * Math.cos(o.pitch * RAD) + c * Math.cos(shin * RAD) + e * Math.cos(last * RAD));
  b.joint(pitch, { axis: 'x', min: -125, max: 110, rest: o.pitch, label: `${name} swing` }, () =>
    b.joint(roll, { axis: 'z', min: -30, max: 75, rest: o.roll ?? 3, label: `${name} spread` }, () => {
      o.upper(a * k);
      b.joint(knee, { at: [0, -a * k, 0], axis: 'x', min: fore ? -130 : -20, max: fore ? 30 : 150, rest: o.knee, label: fore ? 'Elbow' : 'Knee' }, () => {
        o.lower(c * k);
        b.joint(ankle, { at: [0, -c * k, 0], axis: 'x', min: -120, max: 120, rest: e ? o.ankle! : -shin, label: fore ? 'Wrist' : 'Ankle' }, () => {
          if (!e) return o.foot();
          o.instep?.(e * k);
          b.joint(toe, { at: [0, -e * k, 0], axis: 'x', min: -90, max: 90, rest: -last, label: fore ? 'Paw' : 'Toes' }, o.foot);
        });
      });
    }));
}

export interface NeckSpec {
  /** Where it starts, and how far up and forward the head is from there. */
  at: V3;
  up: number;
  ahead: number;
  /** Radius at the body and at the head. */
  r: readonly [number, number];
  head: string;
  mat?: Slot;
  /** Plates on top. +Y runs along the neck, +Z is its throat side turned up front. */
  plates?: (l: number) => void;
}

/** The neck turns the head to whatever it looks at. */
function neck(b: PartBuilder, o: NeckSpec) {
  const l = Math.hypot(o.up, o.ahead), lean = (Math.atan2(o.ahead, o.up) * 180) / Math.PI;
  b.joint('neckYaw', { at: o.at, axis: 'y', min: -60, max: 60, aim: 'yaw', sway: [2, 0.11, 0.2], label: 'Neck turn' }, () =>
    b.joint('neckPitch', { axis: 'x', min: -45, max: 50, aim: 'pitch', sway: [1.4, 0.17, 0.6], label: 'Neck nod' }, () => {
      b.group({ rot: [lean, 0, 0] }, () => { bellowsNeck(b, l, o.r[0], o.r[1], o.mat); o.plates?.(l); });
      b.socket('head', { at: [0, o.up, o.ahead], accepts: 'head', default: o.head, optional: false, label: 'Head' });
    }));
}

const pods = (b: PartBuilder, at: V3 | null, part: string | null) => { if (at) b.mirror((s) => b.socket(`pod.${s}`, { at, accepts: 'pod', default: part, handed: true, label: 'Flank' })); };
const back = (b: PartBuilder, at: V3, part: string | null, room: readonly [number, number, number]) => b.socket('pack', { at, accepts: 'pack', default: part, label: 'Back', room });
const tail = (b: PartBuilder, at: V3, part: string | null) => b.socket('tail', { at, accepts: 'tail', default: part, trails: true, label: 'Tail' });

export interface QuadSpec {
  /** From the shoulders to the hips. */
  span: number;
  /** Half the distance between the front legs, and between the hind ones. */
  girth: readonly [fore: number, hind: number];
  /** Drawn around the middle of the shoulders, of the back and of the hips. */
  chest: () => void;
  belly: () => void;
  rump: () => void;
  neck: NeckSpec;
  tail: V3;
  pack: V3;
  pod: V3 | null;
  room?: readonly [number, number, number];
  parts: { fore: string; hind: string; tail: string | null; pack: string | null; pod?: string | null };
}

/** A body on four legs. It bends in the middle, so that a gallop goes through the whole back. */
export function quad(b: PartBuilder, o: QuadSpec) {
  const h = o.span / 2;
  o.belly();
  back(b, o.pack, o.parts.pack, o.room ?? [7, 5, 9]);
  pods(b, o.pod, o.parts.pod ?? null);
  b.joint('chestYaw', { at: [0, 0, h * 0.35], axis: 'y', min: -25, max: 25, sway: [0.8, 0.09, 0.1], label: 'Chest turn' }, () =>
    b.joint('chest', { axis: 'x', min: -32, max: 32, sway: [0.7, 0.19, 0], label: 'Chest bend' }, () => b.group({ at: [0, 0, h * 0.65] }, () => {
      o.chest();
      b.mirror((s) => b.socket(`foreleg.${s}`, { at: [o.girth[0], 0, 0], accepts: 'foreleg', default: o.parts.fore, optional: false, label: 'Foreleg' }));
      neck(b, o.neck);
    })));
  b.joint('rump', { at: [0, 0, -h * 0.35], axis: 'x', min: -32, max: 32, sway: [0.5, 0.19, 0.5], label: 'Hip bend' }, () => b.group({ at: [0, 0, -h * 0.65] }, () => {
    o.rump();
    b.mirror((s) => b.socket(`hindleg.${s}`, { at: [o.girth[1], 0, 0], accepts: 'hindleg', default: o.parts.hind, optional: false, label: 'Hind leg' }));
    tail(b, o.tail, o.parts.tail);
  }));
}

export interface BipedSpec {
  girth: number;
  /** Drawn around the hips, and from the joint in front of them that carries everything else. */
  hips: () => void;
  ribs: () => void;
  waist: V3;
  /** Shoulders, seen from the waist. What hangs there may also be a wing. */
  arm: V3;
  neck: NeckSpec;
  tail: V3;
  pack: V3;
  pod: V3 | null;
  room?: readonly [number, number, number];
  parts: { arm: string | null; hind: string; tail: string | null; pack: string | null; pod?: string | null };
}

/** A body that hangs between two legs, with the tail for a counterweight. */
export function biped(b: PartBuilder, o: BipedSpec) {
  o.hips();
  b.mirror((s) => b.socket(`hindleg.${s}`, { at: [o.girth, 0, 0], accepts: 'hindleg', default: o.parts.hind, optional: false, label: 'Leg' }));
  tail(b, o.tail, o.parts.tail);
  b.joint('chestYaw', { at: o.waist, axis: 'y', min: -35, max: 35, sway: [1, 0.09, 0.1], label: 'Chest turn' }, () =>
    b.joint('chest', { axis: 'x', min: -35, max: 45, sway: [0.8, 0.17, 0], label: 'Chest bend' }, () => {
      o.ribs();
      b.mirror((s) => b.socket(`arm.${s}`, { at: o.arm, accepts: ['arm', 'wing'], default: o.parts.arm, label: 'Arm or wing' }));
      back(b, o.pack, o.parts.pack, o.room ?? [6, 5, 7]);
      pods(b, o.pod, o.parts.pod ?? null);
      neck(b, o.neck);
    }));
}

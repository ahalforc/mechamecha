import type { PartBuilder } from '../model/builder.ts';

/* ------------------------------------ params ------------------------------------ */

export interface RangeParam { type: 'range'; label: string; default: number; min: number; max: number; step: number }
export interface ToggleParam { type: 'toggle'; label: string; default: boolean }
export interface ChoiceParam<T extends string = string> { type: 'choice'; label: string; default: T; options: readonly T[] }
export type ParamDef = RangeParam | ToggleParam | ChoiceParam;
export type ParamSchema = Record<string, ParamDef>;
export type ParamValue = number | boolean | string;

export type ParamValues<S extends ParamSchema> = {
  [K in keyof S]: S[K] extends RangeParam ? number
    : S[K] extends ToggleParam ? boolean
    : S[K] extends ChoiceParam<infer T> ? T
    : never;
};

/**
 * Slider: `range('Length', 1, 3, 2.5)`. It moves in whole numbers when min, max and default are whole and 2 to 24
 * apart (`range('Barrels', 1, 6, 2)`), and in hundredths otherwise. Pass a step as the last argument to choose.
 */
export const range = (label: string, min: number, max: number, def: number, step?: number): RangeParam => ({
  type: 'range', label, min, max, default: def,
  step: step ?? (Number.isInteger(min) && Number.isInteger(max) && Number.isInteger(def) && max - min >= 2 && max - min <= 24 ? 1 : 0.01),
});
export const toggle = (label: string, def: boolean): ToggleParam => ({ type: 'toggle', label, default: def });
export const choice = <const T extends string>(label: string, options: readonly T[], def?: T): ChoiceParam<T> => ({
  type: 'choice', label, options, default: def ?? options[0]!,
});

/* ------------------------------------- parts ------------------------------------ */

export type Stats = Record<string, number>;

export interface PartDef<S extends ParamSchema = ParamSchema> {
  /** Globally unique, stable: it is what blueprints store. Convention: `kind.name`. */
  id: string;
  /** What sort of thing this is. It fits every socket whose `accepts` lists this kind. */
  kind: string;
  name: string;
  /** One line shown in the catalogue. */
  blurb: string;
  /** Style families. The randomiser prefers parts that share tags. */
  tags?: readonly string[];
  stats?: Stats;
  params?: S;
  build(b: PartBuilder, p: ParamValues<S>): void;
}

/** Declares a part. Export the result from any file under src/parts and it registers itself. */
export function definePart<const S extends ParamSchema = Record<never, never>>(def: PartDef<S>): PartDef {
  return def as unknown as PartDef;
}

/* ------------------------------------ sockets ----------------------------------- */

export type SocketDefault = string | { part: string; params?: Record<string, ParamValue> } | null;

export interface SocketDef {
  id: string;
  /** Part kinds that may be mounted here. */
  accepts: readonly string[];
  label: string;
  /** What is mounted when the blueprint says nothing. `null` leaves it empty. */
  default: SocketDefault;
  /** Id of the mirrored twin. Symmetric editing writes to both. */
  pair?: string;
  /** Sockets sharing a group can be filled in one click ("all main turrets"). */
  group?: string;
  /** What hangs here swings up from its root instead of going through the deck. For tails. */
  trails?: boolean;
  /** The randomiser may fill this differently on the left and right of the unit, e.g. sword and gun. Works on a mirrored pair and on a socket inside a mirrored limb. */
  handed?: boolean;
  /**
   * Largest part [width, height, length] that looks right here. The randomiser tries again when a part is bigger.
   * People may still mount whatever they like.
   */
  room?: readonly [number, number, number];
  /** False for structural sockets that must always hold something. */
  optional: boolean;
}

/* ------------------------------------- joints ----------------------------------- */

/**
 * A movable bone. The channel name is the public contract: poses and clips address
 * channels ("elbow", "hipPitch"), so any limb exposing the same channels animates.
 */
export interface JointDef {
  channel: string;
  label: string;
  axis: readonly [number, number, number];
  /** True for sliding joints (units), false for hinges (degrees). */
  slide: boolean;
  min: number;
  max: number;
  rest: number;
  /** Target value when the unit is in combat mode. */
  deploy?: number;
  /** Tracks the aim point around this axis. */
  aim?: 'yaw' | 'pitch';
  /** Constant spin in degrees per second. */
  spin?: number;
  /** Extra spin while firing, in degrees per second (gatling barrels). */
  fireSpin?: number;
  /** Kick applied on every shot, in joint units. */
  recoil?: number;
  /** Idle oscillation: [amplitude, cycles per second, phase 0..1]. */
  sway?: readonly [number, number, number?];
  /** Copies another channel in the same part, multiplied by a ratio. */
  follow?: readonly [channel: string, ratio: number];
  /** Hides the joint from the rig panel. */
  hidden?: boolean;
}

/* ----------------------------------- blueprints --------------------------------- */

export interface BlueprintNode {
  part: string;
  params?: Record<string, ParamValue>;
  /** Joint overrides set by hand, by channel. */
  joints?: Record<string, number>;
  /** Colour overrides for this part only. */
  paint?: Partial<Record<string, string>>;
  /** By socket id. Missing = socket default, null = deliberately empty. */
  children?: Record<string, BlueprintNode | null>;
}

export interface Livery {
  colors: Record<string, string>;
  pattern: string;
  /** 0..1 */
  patternAmount: number;
  circuit: number;
  wear: number;
  grime: number;
  /** Hue that shadows drift toward. */
  shadow: string;
}

export interface Blueprint {
  v: 1;
  name: string;
  /** Text stencilled on hull number decals. */
  number: string;
  emblem: string;
  root: BlueprintNode;
  livery: Livery;
  pose: string;
}

/* -------------------------------------- poses ----------------------------------- */

export interface Pose {
  id: string;
  name: string;
  /**
   * Values by channel. A plain channel drives every joint with that name, `L.` / `R.`
   * prefixes address one side.
   */
  joints: Record<string, number>;
  /** Feet planted on the deck. Otherwise the unit hovers at `height`. */
  grounded: boolean;
  /**
   * Keeps bending one side by these ratios until its foot is level with the other one, so a lunge
   * or a kneel touches the deck with legs of any shape: `{ side: 'L', channels: { hipPitch: 1, knee: -1 } }`.
   * Units with more than two legs keep standing in such a pose.
   */
  plant?: { side: 'L' | 'R'; channels: Record<string, number> };
  /** How far above the deck the lowest foot hovers. Weapons that hang lower push the unit up. Without feet it hovers around its own middle. */
  height?: number;
  /** Whole-body attitude in degrees: [pitch, yaw, roll]. */
  attitude?: readonly [number, number, number];
  /** Optional animation layered on top, same addressing as `joints` (added to it). */
  loop?(t: number): { joints?: Record<string, number>; height?: number; attitude?: readonly [number, number, number] };
  /** Channels that stay with the pose in combat mode too, instead of going to their `deploy` position. For a game that moves wings by itself. */
  holds?: readonly string[];
  /** How quickly the joints take up new angles, per second. 9 if it does not say. A game that moves a light body wants more. */
  ease?: number;
  /** Engine output while this pose is held, 0..1. */
  throttle?: number;
  /** Turns every gun that can aim this many degrees off the bow: port guns to port, starboard guns to starboard, middle ones to port. */
  bearing?: number;
  /** Camera angle that shows the pose best: [yaw, pitch]. */
  view?: readonly [number, number];
  /** Lets RANDOMISE pick this pose for units that carry one of these kinds or tags. An empty list suits every unit. */
  suits?: readonly string[];
}

/**
 * A cut with a blade, or a blow of any other kind. Values are joint angles, one for each key. The limb that strikes
 * follows `limb`. Everything is written for the right hand, and mirrored for a left-handed cut.
 */
export interface Swing {
  /** Goes with muzzles of this `style`. FIRE takes all that suit a blade in turn. Without a style it suits every blade. */
  style?: string;
  time: number;
  /** When the blade comes through, 0..1, once or several times. A crescent leaves at each of those moments. */
  hit: number | readonly number[];
  /** Moment of each key, 0..1. Without it they are spread evenly. A short gap between two keys is what makes a cut snap. */
  at?: readonly number[];
  /** Left empty for a move of the whole body, such as a bite. Then `rest` moves every limb. */
  limb: Record<string, readonly number[]>;
  /** Adds its angles to whatever a joint is doing instead of replacing it. For units whose legs stand in very different ways, and for cuts in the middle of a run. */
  relative?: boolean;
  /** Joints in the middle of the body. */
  body?: Record<string, readonly number[]>;
  /** The other arm and the legs, addressed as in a pose: `hipRoll`, `L.knee`. */
  rest?: Record<string, readonly number[]>;
  /** Turns the whole unit around its middle: degrees of pitch, yaw and roll at each key. Yaw is around its own length, wherever that points. A flip ends at 360, not back at 0. */
  turn?: readonly (readonly [pitch: number, yaw: number, roll: number])[];
}

import type { Blueprint } from '#engine';
import type { Hazard } from '../content/hazards.ts';
import type { Craft } from '../roster.ts';

/**
 * What the server and the players say to each other. Two things go over the wire:
 *
 *   text      a JSON list of messages: who is here, what happened
 *   binary    where everything is right now. The server sends all of it, a player only sends their own machine
 *
 * This file must not import anything that runs, so that both ends and small scripts can use it.
 */
export const PATH = '/battle';
/** Goes up when an older page could not follow any more. The page then asks to be reloaded. */
export const VERSION = 10;
/** Steps of the battle per second, and how many of them go into one snapshot. */
export const RATE = 40, EVERY = 2;
/** Seconds that players see the world behind the server, so that there is always a next snapshot to move toward. */
export const DELAY = 0.11;
export const MOST_PLAYERS = 24;
export const NAME_LENGTH = 16;

export type Vec = readonly [x: number, y: number, z: number];

/* ---------------------------------- the text ----------------------------------- */

/** Somebody in the battle. Without a machine they are in their hangar. */
export interface Member { id: number; name: string; machine: Machine | null }
export interface Machine {
  craft: Craft;
  bp: Blueprint;
  /** Full integrity, for the bars of the others. */
  hp: number;
  /** Damage per second of its main guns. The server keeps hits within reason of it. */
  damage: number;
  /** The box it fills, measured from its own ground point. */
  low: Vec;
  high: Vec;
}

export interface Score { id: number; score: number; kills: number; kaiju: number; downs: number }
/** Where on which planet the kaiju have landed. Everything that has a place is measured on the map of that site. */
export interface Front { n: number; planet: string; site: string; seed: string }
/** What the sky is up to. `warn` comes a few seconds before `storm`. */
export interface Weather { hazard: Hazard; stage: 'calm' | 'warn' | 'storm'; left: number }
/** How the war goes on one planet, for the map of all of them. */
export interface WorldInfo { id: string; wave: number; /** Kaiju that are there right now. */ kaiju: number; /** Waves until the next ones. */ next: number; pilots: number; site: string; storm: Hazard | null; /** How often it has been freed so far. */ freed: number }
export interface WaveInfo { level: number; left: number; /** Waves until the next kaiju. 0 while one is here. */ next: number; /** How many there are in that wave. */ kaiju: number; rest: boolean }
/** One of the next kaiju, known a few waves early so that it can be built in time. */
export interface Threat { seed: string; title: string; bp: Blueprint }

/** One hit or several on the same monster: id, damage, weak spot, direction, and how much of it goes against its balance. */
export type Hit = readonly [foe: number, amount: number, weak: 0 | 1, x: number, y: number, z: number, shock?: number];

export type ToServer =
  /** `planet` is where the page was before its line broke. */
  | { k: 'hello'; v: number; key: string; planet?: string }
  | { k: 'name'; name: string }
  | { k: 'launch'; machine: Machine }
  | { k: 'hangar' }
  /** Off to another planet. The answer is a `welcome` from over there. */
  | { k: 'jump'; planet: string }
  | { k: 'hits'; hits: Hit[] }
  /** Damage to scenery, by number. */
  | { k: 'props'; props: (readonly [prop: number, amount: number, x: number, z: number])[] }
  | { k: 'down' }
  /** A shot of a monster that flak has stopped. */
  | { k: 'pop'; shot: number };

/** A hit on everybody within reach. Each player's own page decides whether it got them, so what they dodged on screen is dodged. */
export interface Smite { at: Vec; r: number; /** Highest it reaches above the ground. */ up: number; damage: number; shake: number; push: readonly [out: number, up: number]; from: Vec; /** Blows that belong together carry the same name. Nobody is hit by two of them. */ one?: string }

/** A shot of a monster. All pages fly it for themselves, homing in on the same player. */
export interface Bullet {
  id: number; look: 'acid' | 'orb' | 'rock' | 'meteor'; prey: number; p: Vec; v: Vec; damage: number; size: number; color: Vec; life: number; r: number;
  splash?: number; gravity?: number; turn?: number; top?: number;
}

/** Things to see and hear. The first word picks the function in `game/cues.ts`, the rest are its arguments. */
export type Cue =
  | readonly ['puff', at: Vec, size: number, n: number]
  | readonly ['shockwave', at: Vec, r: number]
  | readonly ['scorch', at: Vec, size: number, color: Vec]
  | readonly ['explode', at: Vec, size: number, color: Vec, smoke: boolean]
  | readonly ['muzzle', at: Vec, dir: Vec, size: number, color: Vec]
  | readonly ['impact', at: Vec, back: Vec, size: number, color: Vec]
  | readonly ['rake', at: Vec, along: Vec, ahead: Vec, size: number, color: Vec]
  | readonly ['sound', name: string, at: Vec, size: number]
  | readonly ['bolt', from: Vec, to: Vec]
  | readonly ['boom', at: Vec, size: number]
  | readonly ['shake', at: Vec, amount: number, range: number]
  | readonly ['warn', at: Vec, r: number, life: number, color: Vec]
  | readonly ['quake', at: Vec, max: number, speed: number, damage: number, color: Vec]
  | readonly ['smite', what: Smite]
  | readonly ['shot', what: Bullet];

export type ToPlayer =
  | { k: 'welcome'; v: number; you: number; time: number; front: Front; fallen: number[]; members: Member[]; scores: Score[]; wave: WaveInfo; threats: Threat[]; weather: Weather; atlas: WorldInfo[] }
  | { k: 'full' }
  | { k: 'member'; member: Member }
  | { k: 'left'; id: number }
  | { k: 'scores'; scores: Score[] }
  | { k: 'wave'; wave: WaveInfo }
  /** The `nth` of the next kaiju. Number 0 means that those of the last wave can go. */
  | { k: 'threat'; nth: number; of: number; threat: Threat }
  | { k: 'front'; front: Front }
  | { k: 'weather'; weather: Weather }
  | { k: 'atlas'; atlas: WorldInfo[] }
  /** A new wave comes, or one is over. */
  | { k: 'begin'; level: number; count: number; heavy: string | null }
  | { k: 'clear'; level: number; bonus: number; /** That was the last one, and it all starts over. */ freed: boolean }
  | { k: 'fell'; prop: number; tilt: readonly [x: number, z: number] }
  | { k: 'kill'; foe: number; by: number; points: number; cells: number }
  /** A big one has stopped fighting and will blow up in a moment, or does so now. */
  | { k: 'dying'; foe: number; by: number; name: string; points: readonly (readonly [player: number, points: number])[] }
  | { k: 'burst'; foe: number; cells: number }
  /** A kaiju has had enough and changes its ways. It loses some repair cells over that. */
  | { k: 'phase'; foe: number; phase: number; cells: number; name: string }
  /** A big one has lost its balance and is open for some seconds. */
  | { k: 'reel'; foe: number; by: number; cells: number; name: string }
  | { k: 'down'; id: number; by: string }
  | { k: 'pop'; shot: number }
  /** These wait until the page shows the moment they happened in. */
  | { k: 'cues'; t: number; cues: Cue[] }
  | { k: 'wound'; t: number; damage: number; from: Vec; shake: number; push: Vec };

/* --------------------------------- the binary ---------------------------------- */

export const FLAG = { on: 1, fire: 2, boost: 4, ground: 8, overdrive: 16, guard: 32 } as const;

export interface PlayerState {
  id: number;
  flags: number;
  /** Number of the map that all places are measured on. Whoever flies around the planet goes from one to the next. */
  site: number;
  pos: Vec;
  vel: Vec;
  yaw: number;
  aim: Vec;
  /** 0..1 */
  hp: number;
  /** -1..1, the throttle of a ship. */
  engine: number;
  /** Go up by one with each use, so that none gets lost between two snapshots. */
  salvo: number;
  special: number;
  /** Which blow the last one was, as its place among those of the school. */
  move: number;
  dash: number;
  /** 0..1, how much of its swarm is left. 0 for machines that have none. */
  swarm: number;
}

export const STATES = ['arrive', 'chase', 'wind', 'act', 'rest', 'reel', 'dying', 'gone'] as const;
export type FoeState = (typeof STATES)[number];
export const MOVES = ['', 'slam', 'charge', 'throw', 'stomp', 'breath', 'spines', 'brood', 'dive', 'volley', 'swipe', 'sweep', 'leap', 'gale', 'barrage', 'hurl', 'roar', 'nova', 'rain', 'rupture'] as const;
export type Move = (typeof MOVES)[number];

export interface FoePose {
  id: number;
  /** Place in the list of species. `KAIJU` and up for the ones that are made up on the spot: the first of the pack, the second, and so on. */
  kind: number;
  state: FoeState;
  move: Move;
  /** Seconds in this state. */
  t: number;
  pos: Vec;
  /** Radians. */
  yaw: number;
  /** Degrees. */
  pitch: number;
  roll: number;
  /** 0..1 */
  hp: number;
  /** 0..1, how close a big one is to losing its balance, and how often it has changed its ways. */
  strain: number;
  phase: number;
  /** What a big one looks at, or where its beam ends. */
  spot: Vec;
  /** Angles by joint, in the order that `rig` of the species has. NaN leaves a joint where it rests. */
  joints: number[];
}
export const KAIJU = 240;

export interface Snapshot { t: number; players: PlayerState[]; foes: FoePose[] }

/** Numbers one after the other in a buffer that grows. */
class Writer {
  private view = new DataView(new ArrayBuffer(4096));
  private at = 0;
  private room(n: number) {
    const o = this.at;
    this.at += n;
    if (this.at > this.view.byteLength) { const bigger = new Uint8Array(this.view.byteLength * 2); bigger.set(new Uint8Array(this.view.buffer)); this.view = new DataView(bigger.buffer); }
    return o;
  }
  u8(v: number) { const o = this.room(1); this.view.setUint8(o, v); }
  u16(v: number) { const o = this.room(2); this.view.setUint16(o, v, true); }
  i16(v: number) { const o = this.room(2); this.view.setInt16(o, Math.max(-32767, Math.min(32767, Math.round(v))), true); }
  f32(v: number) { const o = this.room(4); this.view.setFloat32(o, v, true); }
  f64(v: number) { const o = this.room(8); this.view.setFloat64(o, v, true); }
  vec(v: Vec) { this.f32(v[0]); this.f32(v[1]); this.f32(v[2]); }
  /** An angle in radians, a value in 0..1, and an angle in degrees. */
  turn(v: number) { this.i16((v - Math.PI * 2 * Math.round(v / (Math.PI * 2))) * 1e4); }
  part(v: number) { this.u8(Math.round(Math.max(0, Math.min(1, v)) * 255)); }
  deg(v: number) { if (Number.isNaN(v)) { const o = this.room(2); this.view.setInt16(o, -32768, true); } else this.i16(v * 100); }
  get bytes() { return new Uint8Array(this.view.buffer, 0, this.at); }
}

/** Reading past the end throws, which is what should happen to a broken message. */
class Reader {
  private view: DataView;
  private at = 0;
  constructor(data: ArrayBuffer | Uint8Array) { this.view = data instanceof Uint8Array ? new DataView(data.buffer, data.byteOffset, data.byteLength) : new DataView(data); }
  u8() { return this.view.getUint8(this.at++); }
  u16() { this.at += 2; return this.view.getUint16(this.at - 2, true); }
  i16() { this.at += 2; return this.view.getInt16(this.at - 2, true); }
  f32() { this.at += 4; return this.view.getFloat32(this.at - 4, true); }
  f64() { this.at += 8; return this.view.getFloat64(this.at - 8, true); }
  vec(): Vec { return [this.f32(), this.f32(), this.f32()]; }
  turn() { return this.i16() / 1e4; }
  part() { return this.u8() / 255; }
  deg() { const v = this.i16(); return v === -32768 ? NaN : v / 100; }
}

function putPlayer(w: Writer, p: PlayerState) {
  w.u8(p.id); w.u8(p.flags); w.u8(p.site); w.vec(p.pos); for (const v of p.vel) w.i16(v * 100); w.turn(p.yaw); w.vec(p.aim); w.part(p.hp); w.i16(p.engine * 1000); w.u8(p.salvo & 255); w.u8(p.special & 255); w.u8(p.move); w.u8(p.dash & 255); w.part(p.swarm);
}
function getPlayer(r: Reader): PlayerState {
  return { id: r.u8(), flags: r.u8(), site: r.u8(), pos: r.vec(), vel: [r.i16() / 100, r.i16() / 100, r.i16() / 100], yaw: r.turn(), aim: r.vec(), hp: r.part(), engine: r.i16() / 1000, salvo: r.u8(), special: r.u8(), move: r.u8(), dash: r.u8(), swarm: r.part() };
}

export function encodePlayer(p: PlayerState): Uint8Array<ArrayBuffer> { const w = new Writer(); putPlayer(w, p); return w.bytes as Uint8Array<ArrayBuffer>; }
export const decodePlayer = (data: ArrayBuffer | Uint8Array) => getPlayer(new Reader(data));

export function encodeSnapshot(s: Snapshot): Uint8Array<ArrayBuffer> {
  const w = new Writer();
  w.f64(s.t);
  w.u8(s.players.length);
  for (const p of s.players) putPlayer(w, p);
  w.u8(s.foes.length);
  for (const f of s.foes) {
    w.u16(f.id); w.u8(f.kind); w.u8(STATES.indexOf(f.state)); w.u8(MOVES.indexOf(f.move)); w.u16(Math.min(65_000, f.t * 1000)); w.vec(f.pos); w.turn(f.yaw); w.deg(f.pitch); w.deg(f.roll);
    w.u16(Math.round(Math.max(0, Math.min(1, f.hp)) * 65_535)); w.part(f.strain); w.u8(f.phase); w.vec(f.spot); w.u8(f.joints.length); for (const j of f.joints) w.deg(j);
  }
  return w.bytes as Uint8Array<ArrayBuffer>;
}
export function decodeSnapshot(data: ArrayBuffer | Uint8Array): Snapshot {
  const r = new Reader(data), t = r.f64(), players = Array.from({ length: r.u8() }, () => getPlayer(r));
  const foes = Array.from({ length: r.u8() }, (): FoePose => ({
    id: r.u16(), kind: r.u8(), state: STATES[r.u8()] ?? 'gone', move: MOVES[r.u8()] ?? '', t: r.u16() / 1000, pos: r.vec(), yaw: r.turn(), pitch: r.deg(), roll: r.deg(), hp: r.u16() / 65_535, strain: r.part(), phase: r.u8(), spot: r.vec(),
    joints: Array.from({ length: r.u8() }, () => r.deg()),
  }));
  return { t, players, foes };
}

/** A name that is safe to print: no control characters, no runs of spaces, not too long. */
export const cleanName = (raw: unknown) => (typeof raw === 'string' ? [...raw.normalize('NFC').replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim()].slice(0, NAME_LENGTH).join('').trim() : '');

import * as THREE from 'three';
import { cleanBlueprint } from '#engine';
import { REEL, kaijuKind, rollKaiju, type KaijuKind } from '../content/kaiju.ts';
import { HOME, planetOf, wavesOf, type Planet, type Site } from '../content/planets.ts';
import { bossFactor, crewFactor, crewOf, ferocity, kaijuIn, packBites, toughness, waveOf, wavesToKaiju, type Wave } from '../content/waves.ts';
import { TRAITS } from '../content/matchups.ts';
import { species, type Species } from '../content/wildlife.ts';
import { hullOf, middleOf, onFoot, type Ball } from '../game/hull.ts';
import { Globe } from '../game/globe.ts';
import { World } from '../game/world.ts';
import { EVERY, FLAG, MOST_PLAYERS, RATE, VERSION, cleanName, decodePlayer, encodeSnapshot, type Bullet, type Cue, type Front, type Machine, type Member, type PlayerState, type Score, type Threat, type ToPlayer, type ToServer, type Vec, type WaveInfo, type WorldInfo } from '../net/protocol.ts';
import type { Craft } from '../roster.ts';
import type { Arena, Culprit } from './arena.ts';
import { Beast, type Prey } from './beast.ts';
import { Paths } from './paths.ts';
import { brains } from './brains.ts';
import { Sky } from './weather.ts';

/** The line to one player. `eager` is false for what may be dropped when the line is slow. */
export interface Line { send(data: string | Uint8Array, eager: boolean): void; close(reason: string): void }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const short = (v: number) => Math.round(v * 100) / 100;
const vec = (v: THREE.Vector3): Vec => [short(v.x), short(v.y), short(v.z)];
const tint = (v: THREE.Vector3): Vec => [Math.round(v.x * 255) / 255, Math.round(v.y * 255) / 255, Math.round(v.z * 255) / 255];
const isVec = (v: unknown): v is Vec => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x));

/** Nobody is further than this from the middle of a map. Past the edge of the field by `REACH`, or as high as `HIGH`, a player is out of the fight. */
const FAR = 9000, REACH = 70, HIGH = 135;

/** Somebody who is connected. On the field they are also something for monsters to go after. */
export class Seat implements Prey {
  name = '';
  machine: Machine | null = null;
  score = 0;
  kills = 0;
  kaiju = 0;
  downs = 0;
  combo = 0;
  comboLeft = 0;
  /** What their page last said about their machine. Null until the first word after a launch. */
  state: PlayerState | null = null;
  /** Seconds since then. */
  silent = 0;
  down = false;
  /** Damage they may still deal. It fills up with time, so a page that claims too much runs dry. */
  allowance = 0;
  key = '';
  /** Has said hello, so it can make sense of the news. */
  greeted = false;
  /** On their way around the planet, or far above it. No monster can see them, and they count for nothing down here. */
  away = false;
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  balls: Ball[] = [];
  keel = 0;
  private middle = 0;
  private hull: { at: THREE.Vector3; r: number }[] = [];

  constructor(readonly id: number, readonly line: Line) {}

  /** What it can do in a second, for the limits. An exo does most of it with a blade, which its guns do not tell. */
  get worth() { const m = this.machine; return m ? m.damage * (m.craft === 'exo' ? 1.6 : 1) : 0; }
  get craft(): Craft { return this.machine?.craft ?? 'mecha'; }
  get alive() { return !!this.machine && !!this.state && !this.down && this.silent < 4; }
  get member(): Member { return { id: this.id, name: this.name, machine: this.machine }; }
  get tally(): Score { return { id: this.id, score: this.score, kills: this.kills, kaiju: this.kaiju, downs: this.downs }; }

  board(m: Machine) {
    this.machine = m; this.state = null; this.down = false; this.silent = 0; this.allowance = this.worth * 8;
    this.hull = hullOf(m.craft, m.low, m.high);
    this.balls = this.hull.map(({ r }) => ({ p: new THREE.Vector3(), r }));
    this.keel = onFoot(m.craft) ? 0 : m.low[1];
    this.middle = middleOf(m.craft, m.low, m.high);
  }
  leave() { this.machine = this.state = null; this.down = false; }

  /** `front` is the map that the battle is on. */
  hear(s: PlayerState, front: number, radius: number) {
    this.state = { ...s, id: this.id, pos: [clamp(s.pos[0], -FAR, FAR), clamp(s.pos[1], -90, FAR), clamp(s.pos[2], -FAR, FAR)] };
    this.away = s.site !== front || Math.hypot(s.pos[0], s.pos[2]) > radius + REACH || s.pos[1] > HIGH;
    this.silent = 0;
    this.pos.set(...this.state.pos); this.vel.set(...s.vel);
    const c = Math.cos(s.yaw), d = Math.sin(s.yaw);
    this.hull.forEach(({ at }, i) => this.balls[i]!.p.set(this.pos.x + at.x * c + at.z * d, this.pos.y + at.y, this.pos.z - at.x * d + at.z * c));
  }
  center(target = new THREE.Vector3()) { return target.copy(this.pos).setY(this.pos.y + this.middle); }
}

/** Something to walk toward while nobody is there. It strolls around the pad. */
class Lure implements Prey {
  readonly id = 0;
  readonly craft = 'mecha';
  readonly alive = false;
  readonly pos = new THREE.Vector3(0, 0, 60);
  readonly vel = new THREE.Vector3();
  readonly balls: Ball[] = [];
  readonly keel = 0;
  move(time: number, world: World) { const a = time * 0.05, r = 70 + Math.sin(time * 0.031) * 45; this.pos.set(Math.sin(a) * r, 0, Math.cos(a) * r); this.pos.y = world.height(this.pos.x, this.pos.z); }
  center(target = new THREE.Vector3()) { return target.copy(this.pos).setY(this.pos.y + 5); }
}

/** They have to touch somebody to hurt them, so a ship is out of their reach. */
const BITERS = new Set(['skitter', 'brute', 'scarab', 'jackal', 'razorback', 'cairn']);

/** Seconds of calm after a wave, and after a kaiju, when everybody moves on to the next front. */
const CALM = 6, MARCH = 9;

/**
 * The battle for one planet. Everybody who is there is in it, and it goes on for as long as somebody is: players come and
 * go, waves do not end. `server/host.ts` keeps one of these for each planet.
 *
 * The server moves the monsters, counts their integrity and remembers which towers have come down. Each page flies its own
 * machine and says what it hit, since a shot that landed on screen should count. So a page that lies can cheat. Clamps
 * keep that within bounds, but this is made for friends, not for prizes.
 */
export class Battle implements Arena {
  readonly globe: Globe;
  world!: World;
  paths!: Paths;
  readonly sky: Sky;
  readonly seats = new Map<number, Seat>();
  beasts: Beast[] = [];
  time = 0;
  level = 0;
  front!: Front;
  /** The next kaiju, or those that are here. */
  threats: Threat[] = [];
  private kinds: KaijuKind[] = [];
  /** How many there will be. They are rolled one by one, because each takes a moment. */
  private pack = 0;
  private wave: Wave | null = null;
  private queue: (Species['id'] | number)[] = [];
  /** Seconds until the next wave, once this one is over. */
  private rest = 4;
  private marching = false;
  private spawnIn = 0;
  private ticks = 0;
  private owed = 0;
  private nextBeast = 1;
  private nextShot = 1;
  private cues: Cue[] = [];
  private news: ToPlayer[] = [];
  private stale = { scores: false, wave: true };
  private lure = new Lure();
  /** How often the last wave has been beaten here. */
  freed = 0;
  private readonly first: number;
  private readonly last: number;
  /** Somebody wants to go to another planet. */
  onJump: (seat: Seat, planet: string) => void = () => {};
  /** What the other planets are up to. */
  atlas: () => WorldInfo[] = () => [this.info];

  /** `left` are the scores of people whose line broke. They get them back if they return, on whichever planet. */
  constructor(private seed = Math.random().toString(36).slice(2, 8), readonly planet: Planet = planetOf(HOME), private left = new Map<string, Score & { at: number }>(), front = 1) {
    this.globe = new Globe(planet);
    this.sky = new Sky(this, planet.hazards);
    [this.first, this.last] = wavesOf(planet);
    this.level = this.first - 1;
    this.advance(front);
    // Whoever comes in now is told all of this anyway.
    this.news.length = 0;
  }
  private after(n: number) { return n >= this.last ? this.first : n + 1; }
  get info(): WorldInfo { return { id: this.planet.id, wave: Math.max(this.first, this.level), kaiju: this.beasts.filter((b) => b.kaiju && b.alive).length, next: wavesToKaiju(Math.max(this.first, this.level)), pilots: [...this.seats.values()].filter((s) => s.name).length, site: this.front.site, storm: this.sky.now.stage === 'storm' ? this.sky.now.hazard : null, freed: this.freed }; }

  /* ---- people ---- */

  get full() { return this.seats.size >= MOST_PLAYERS; }
  /** Takes somebody in. Returns null if there is no room. */
  join(line: Line): Seat | null {
    let id = 1;
    while (this.seats.has(id)) id++;
    if (id > MOST_PLAYERS) { line.send(JSON.stringify([{ k: 'full' } satisfies ToPlayer]), true); line.close('full'); return null; }
    const seat = new Seat(id, line);
    this.seats.set(id, seat);
    return seat;
  }

  /** `moved` if they only go to another planet and take their score along. */
  leave(seat: Seat, moved = false) {
    if (this.seats.get(seat.id) !== seat) return;
    this.seats.delete(seat.id);
    // After a reload the new line is often there before the old one is known to be dead. Then the score moves over right away.
    const heir = seat.key ? [...this.seats.values()].find((s) => s.key === seat.key) : undefined;
    if (moved) { /* nothing is left behind */ } else if (heir) this.inherit(heir, seat); else if (seat.key && seat.name) this.left.set(seat.key, { ...seat.tally, at: Date.now() / 1000 });
    this.news.push({ k: 'left', id: seat.id });
    for (const b of this.beasts) { b.harm.delete(seat.id); if (b.prey === seat) b.settle = 0; }
    // Time stands still where nobody is, and old news would be the first thing that the next one hears.
    if (!this.seats.size) { this.news = []; this.cues = []; }
  }

  private inherit(seat: Seat, from: Omit<Score, 'id'>) { seat.score += from.score; seat.kills += from.kills; seat.kaiju += from.kaiju; seat.downs += from.downs; this.stale.scores = true; }

  /** Something came in from a page. Nothing in it is trusted, and what makes no sense is ignored. */
  hear(seat: Seat, data: string | ArrayBuffer | Uint8Array) {
    if (typeof data !== 'string') {
      const s = decodePlayer(data);
      if (seat.machine && !seat.down && [...s.pos, ...s.aim].every(Number.isFinite)) seat.hear(s, this.world.index, this.world.layout.radius);
      return;
    }
    const m = JSON.parse(data) as ToServer;
    if (!m || typeof m !== 'object') return;
    switch (m.k) {
      case 'hello': {
        if (m.v !== VERSION) { seat.line.close('version'); return; }
        const key = typeof m.key === 'string' ? m.key.slice(0, 40) : '', old = this.left.get(key);
        seat.key = key; seat.greeted = true;
        if (old) { this.inherit(seat, old); this.left.delete(key); }
        // Back to where they were, if that is not here.
        if (typeof m.planet === 'string' && m.planet !== this.planet.id && planetOf(m.planet).id === m.planet) { this.onJump(seat, m.planet); if (this.seats.get(seat.id) !== seat) return; }
        this.greet(seat);
        break;
      }
      case 'jump': if (typeof m.planet === 'string' && m.planet !== this.planet.id && planetOf(m.planet).id === m.planet) this.onJump(seat, m.planet); break;
      case 'name': {
        const name = cleanName(m.name) || 'PILOT', taken = new Set([...this.seats.values()].filter((s) => s !== seat && (!s.key || s.key !== seat.key)).map((s) => s.name));
        let n = 1;
        seat.name = name;
        while (taken.has(seat.name)) seat.name = `${name} ${++n}`;
        this.meet(seat);
        break;
      }
      case 'launch': {
        const machine = seat.name ? readMachine(m.machine) : null;
        if (!machine) return;
        seat.board(machine);
        this.meet(seat);
        break;
      }
      case 'hangar': if (seat.machine) { seat.leave(); this.meet(seat); } break;
      case 'hits': if (Array.isArray(m.hits)) for (const h of m.hits.slice(0, 60)) if (Array.isArray(h) && h.every(Number.isFinite)) this.hit(seat, h[0], h[1], new THREE.Vector3(h[3], h[4], h[5]), h[6] ?? h[1]); break;
      case 'props':
        if (seat.alive && Array.isArray(m.props)) for (const h of m.props.slice(0, 150)) {
          const p = Array.isArray(h) && h.every(Number.isFinite) ? this.world.props[h[0]] : undefined;
          if (p) this.world.damage(p, clamp(h[1], 0, 4000), new THREE.Vector3(h[2], 0, h[3]));
        }
        break;
      case 'down':
        if (!seat.alive) return;
        seat.down = true; seat.downs++; seat.combo = 0;
        this.stale.scores = true;
        this.news.push({ k: 'down', id: seat.id, by: this.blame(seat) });
        break;
      case 'pop': if (seat.alive && Number.isFinite(m.shot)) this.news.push({ k: 'pop', shot: m.shot }); break;
    }
  }

  /** All that somebody has to know who has just come in. */
  greet(seat: Seat) {
    this.tell(seat, {
      k: 'welcome', v: VERSION, you: seat.id, time: this.time, front: this.front, fallen: this.world.props.filter((p) => p.falling >= 0).map((p) => p.n), members: [...this.seats.values()].filter((s) => s.name).map((s) => s.member),
      scores: this.scores(), wave: this.waveInfo(), threats: this.threats, weather: this.sky.now, atlas: this.atlas(),
    });
  }
  /** Somebody comes over from another planet, with everything they had there. */
  receive(seat: Seat, from: Seat) {
    Object.assign(seat, { name: from.name, key: from.key, greeted: true, score: from.score, kills: from.kills, kaiju: from.kaiju, downs: from.downs });
    if (from.machine) seat.board(from.machine);
    this.greet(seat);
    if (seat.name) this.meet(seat);
  }
  /** Tells everybody what the other planets are up to. */
  gossip() { this.news.push({ k: 'atlas', atlas: this.atlas() }); }

  private hurtBy = new Map<number, { name: string; at: number }>();
  private blame(seat: Seat) { const h = this.hurtBy.get(seat.id); return h && this.time - h.at < 6 ? h.name : this.beasts.find((b) => b.prey === seat)?.kind.name ?? 'THE ENEMY'; }

  private meet(seat: Seat) { this.news.push({ k: 'member', member: seat.member }); this.stale.scores = true; }
  private scores() { return [...this.seats.values()].filter((s) => s.name).map((s) => s.tally); }
  private tell(seat: Seat, m: ToPlayer) { seat.line.send(JSON.stringify([m]), true); }
  private waveInfo(): WaveInfo { return { level: this.level, left: this.queue.length + this.beasts.filter((b) => b.alive).length, next: wavesToKaiju(this.level || 1), kaiju: this.pack || kaijuIn(this.level + wavesToKaiju(this.level || 1)) || 1, rest: this.rest > 0 }; }

  get targets(): Seat[] { return this.alive; }
  private alive: Seat[] = [];
  /** Whatever the weather has to say goes to everybody at once. */
  forecast() { this.news.push({ k: 'weather', weather: this.sky.now }); }

  /* ---- damage ---- */

  private hit(seat: Seat, id: number, amount: number, dir: THREE.Vector3, shock: number) {
    const b = this.beasts.find((x) => x.id === id);
    if (!b?.alive || !seat.machine) return;
    const dealt = clamp(amount, 0, seat.allowance);
    if (!(dealt > 0)) return;
    seat.allowance -= dealt;
    b.hp -= dealt;
    b.harm.set(seat.id, (b.harm.get(seat.id) ?? 0) + dealt);
    if (b.state !== 'act' && b.state !== 'reel' && dir.lengthSq() < 1.2) b.vel.addScaledVector(dir, Math.min(14, (dealt / b.max) * 60 / Math.sqrt(b.kind.mass)));
    if (b.hp <= 0) this.kill(b, seat); else this.lean(b, seat, clamp(shock, 0, dealt * 4));
  }

  /** Enough heavy hits in a short time throw even a kaiju off its feet, whatever it was about to do. */
  private lean(b: Beast, seat: Seat, shock: number) {
    const { footing } = b;
    if (!footing || b.state === 'arrive' || b.state === 'reel' || b.move === 'roar') return;
    b.eased = 0;
    b.strain = Math.min(1, b.strain + shock / footing);
    if (b.strain < 1) return;
    b.breaks++; b.chain = 0;
    b.go('reel');
    this.sound('shatter', b.pos, 2.4); this.sound('roar', b.pos, 1.2); this.shake(b.pos, 0.8, 220); this.shockwave(b.pos, b.kind.radius * 2.2);
    this.news.push({ k: 'reel', foe: b.id, by: seat.id, cells: 3, name: b.kind.name });
  }

  turn(f: Beast) { this.news.push({ k: 'phase', foe: f.id, phase: f.phase, cells: 2, name: f.kind.name }); }

  private kill(b: Beast, by: Seat) {
    const { kind } = b, total = [...b.harm.values()].reduce((x, y) => x + y, 0) || 1;
    b.hp = 0;
    by.kills++; by.combo++; by.comboLeft = 5;
    this.stale.scores = this.stale.wave = true;
    // Points go to everybody who helped. Kills in a row are worth more, but only to the one who makes them.
    const points = [...b.harm].flatMap(([id, harm]) => { const s = this.seats.get(id), n = Math.round((kind.score * harm) / total * (s === by ? 1 + Math.min(20, by.combo - 1) * 0.1 : 1)); if (s) s.score += n; return s ? [[id, n] as const] : []; });
    if (!kind.boss) {
      this.news.push({ k: 'kill', foe: b.id, by: by.id, points: points.find(([id]) => id === by.id)?.[1] ?? 0, cells: Math.random() < kind.drop ? 1 : 0 });
      b.state = 'gone';
      return;
    }
    if (b.kaiju) for (const [id] of points) this.seats.get(id)!.kaiju++;
    b.go('dying');
    this.sound('roar', b.pos, 2.4);
    this.news.push({ k: 'dying', foe: b.id, by: by.id, name: kind.name, points });
    for (const o of this.beasts) if (o !== b && o.alive && !o.kind.boss) o.calm += 4;
  }

  /** The last seconds of a big one. */
  private die(b: Beast, dt: number) {
    if (b.kaiju) { b.joints = { bodyPitch: 34 * Math.min(1, b.t), neckPitch: 30, headPitch: 16, jaw: 30, 'L.knee': 24, 'R.knee': 30, 'L.hipPitch': -14, 'R.hipPitch': -8, 'L.shoulderPitch': 20, 'R.shoulderPitch': 10, wingYaw: 40 }; b.vel.multiplyScalar(Math.exp(-4 * dt)); }
    if (b.t > (b.kaiju ? 3 : 2)) { this.news.push({ k: 'burst', foe: b.id, cells: b.kaiju ? 5 : 3 }); this.world.blast(b.pos, 22, 900); b.state = 'gone'; }
  }

  /** On its knees, and open. It gets up again after some seconds. */
  private reel(f: Beast, dt: number) {
    const down = Math.min(1, f.t * 3) * Math.min(1, Math.max(0, REEL - f.t) * 1.6), sway = Math.sin(f.t * 2.2) * 5, ground = this.world.height(f.pos.x, f.pos.z);
    f.vel.x *= Math.exp(-5 * dt); f.vel.z *= Math.exp(-5 * dt); f.vel.y -= 90 * dt;
    f.pos.addScaledVector(f.vel, dt);
    if (f.pos.y <= ground) { f.pos.y = ground; f.vel.y = 0; }
    f.strain = Math.max(0, 1 - f.t / REEL);
    if (f.kaiju) f.joints = { bodyPitch: 26 * down, bodyYaw: sway * down, neckPitch: 24 * down, headPitch: 18 * down, jaw: 26, 'L.knee': 54 * down, 'R.knee': 60 * down, 'L.hipPitch': -30 * down, 'R.hipPitch': -22 * down, 'L.ankle': -24 * down, 'R.ankle': -30 * down, 'L.shoulderPitch': (16 + sway) * down, 'R.shoulderPitch': (22 - sway) * down, tail0: sway * down, wingYaw: 34 * down };
    else for (const [name, v] of [['pitch', 24 * down], ['jaw', 30], ['hipL', -24 - 30 * down], ['hipR', -24 - 26 * down], ['kneeL', 52 + 44 * down], ['kneeR', 52 + 40 * down], ['neck', 26 * down]] as const) f.set(name, v);
    if (f.t >= REEL) { f.strain = 0; f.calm = 0.5; f.go('chase'); }
  }

  wound(prey: Prey, damage: number, f: Beast, shake: number, push: readonly [number, number, number] = [0, 0, 0]) {
    if (!(prey instanceof Seat)) return;
    this.hurtBy.set(prey.id, { name: f.kind.name, at: this.time });
    this.tell(prey, { k: 'wound', t: this.time, damage: Math.round(damage * ferocity(this.level)), from: vec(f.pos), shake, push: [short(push[0]), short(push[1]), short(push[2])] });
  }

  smite: Arena['smite'] = (f: Culprit, s) => {
    this.cues.push(['smite', { at: vec(s.at), r: short(s.r), up: short(s.up), damage: Math.round(s.damage * ferocity(this.level)), shake: s.shake, push: s.push, from: vec(f.pos), ...(s.one ? { one: s.one } : {}) }]);
    for (const p of this.alive) if (Math.hypot(p.pos.x - s.at.x, p.pos.z - s.at.z) < s.r + 4) this.hurtBy.set(p.id, { name: f.kind.name, at: this.time });
  };

  fire: Arena['fire'] = (prey, s) => {
    this.cues.push(['shot', { ...s, id: (this.nextShot = (this.nextShot % 60_000) + 1), prey: prey.id, p: vec(s.p), v: vec(s.v), color: tint(s.color), damage: Math.round(s.damage * ferocity(this.level)) }]);
  };
  /** Something falls that is not aimed at anybody. */
  drop(s: Omit<Bullet, 'id' | 'prey' | 'p' | 'v' | 'color'> & { p: THREE.Vector3; v: THREE.Vector3; color: THREE.Vector3 }) { this.cues.push(['shot', { ...s, id: (this.nextShot = (this.nextShot % 60_000) + 1), prey: 0, p: vec(s.p), v: vec(s.v), color: tint(s.color) }]); }
  bolt(from: THREE.Vector3, to: THREE.Vector3) { this.cues.push(['bolt', vec(from), vec(to)]); }
  /** Hurts monsters, and nobody gets the credit. It never finishes one off. */
  scathe(at: THREE.Vector3, r: number, amount: number) { for (const b of this.beasts) if (b.alive && Math.hypot(b.pos.x - at.x, b.pos.z - at.z) < r + b.kind.radius) b.hp = Math.max(1, b.hp - amount); }
  warn: Arena['warn'] = (at, r, life, color) => { this.cues.push(['warn', vec(at), short(r), short(life), tint(color)]); };
  quake: Arena['quake'] = (at, max, damage, color, speed = 34) => { this.cues.push(['quake', vec(at), short(max), speed, Math.round(damage * ferocity(this.level)), tint(color)]); };
  puff: Arena['puff'] = (at, size, n) => { this.cues.push(['puff', vec(at), short(size), n]); };
  shockwave: Arena['shockwave'] = (at, r) => { this.cues.push(['shockwave', vec(at), short(r)]); };
  scorch: Arena['scorch'] = (at, size, color) => { this.cues.push(['scorch', vec(at), short(size), tint(color)]); };
  explode: Arena['explode'] = (at, size, color, smoke = true) => { this.cues.push(['explode', vec(at), short(size), tint(color), smoke]); };
  muzzle: Arena['muzzle'] = (at, dir, size, color) => { this.cues.push(['muzzle', vec(at), vec(dir), short(size), tint(color)]); };
  impact: Arena['impact'] = (at, back, size, color) => { this.cues.push(['impact', vec(at), vec(back), short(size), tint(color)]); };
  rake: Arena['rake'] = (at, along, ahead, size, color) => { this.cues.push(['rake', vec(at), vec(along), vec(ahead), short(size), tint(color)]); };
  sound: Arena['sound'] = (name, at, size) => { this.cues.push(['sound', name, vec(at), short(size)]); };
  boom: Arena['boom'] = (at, size) => { this.cues.push(['boom', vec(at), short(size)]); };
  shake: Arena['shake'] = (at, amount, range) => { this.cues.push(['shake', vec(at), short(amount), range]); };

  /* ---- monsters ---- */

  get biting() { return this.beasts.filter((f) => !f.kind.boss && !f.kind.flies && (f.state === 'wind' || f.state === 'act')).length; }
  get bites() { return 3 + this.alive.length; }
  get mayRage() { const pack = this.beasts.filter((f) => f.kaiju); return pack.filter((f) => f.state === 'wind' || f.state === 'act').length < packBites(pack.length, this.alive.length); }

  spawn(id: Species['id'], at: THREE.Vector3) { if (this.beasts.length < 40) this.add(species[id], at); }

  private add(kind: Species | KaijuKind, at: THREE.Vector3) {
    const crew = Math.max(1, this.alive.length), hp = kind.hp * toughness(this.level) * (kind.boss ? bossFactor(crew) : 1 + (crewFactor(crew) - 1) * 0.25);
    const b = new Beast((this.nextBeast = (this.nextBeast % 60_000) + 1), kind, at, Math.round(hp), this.nearest(at) ?? this.lure);
    this.beasts.push(b);
    if (!kind.flies) this.shockwave(new THREE.Vector3(at.x, this.world.height(at.x, at.z), at.z), kind.radius * 1.6);
    return b;
  }

  private nearest(at: THREE.Vector3) { return this.alive.reduce<Seat | null>((best, s) => (!best || s.pos.distanceTo(at) < best.pos.distanceTo(at) ? s : best), null); }

  /** Whom a monster goes after: somebody close, somebody it can reach, somebody who hurt it. Not the one that everybody else is after. */
  private hunt(f: Beast) {
    let best: Prey = this.lure, least = Infinity;
    const total = [...f.harm.values()].reduce((a, b) => a + b, 0) || 1;
    for (const s of this.alive) {
      const ship = !onFoot(s.craft), biter = BITERS.has(f.kind.id), crowd = this.beasts.filter((o) => o !== f && o.prey === s && !!o.kaiju === !!f.kaiju).length;
      // It would rather take on the machine that is made for it. That way everybody gets targets that suit them.
      const worth = f.pos.distanceTo(s.pos) * (biter && ship ? 3 : 1) * (TRAITS[f.kind.trait].hunter === s.craft ? 0.6 : 1) * (f.kind.boss ? 1.4 - (f.harm.get(s.id) ?? 0) / total : 1) + crowd * (f.kaiju ? 22 : f.kind.boss ? 0 : 7) - (f.prey === s ? 14 : 0);
      if (worth < least) { least = worth; best = s; }
    }
    f.prey = best;
    f.settle = 1.5 + Math.random() * 2;
  }

  /** Somewhere to appear: near the players, but not on top of them. */
  private place(kind: Species | KaijuKind): THREE.Vector3 {
    const { world, alive } = this, { radius } = world.layout, suited = alive.filter((o) => o.craft === TRAITS[kind.trait].hunter), some = suited.length && Math.random() < 0.7 ? suited : alive, s = some[Math.floor(Math.random() * some.length)] ?? null, p = s?.pos ?? this.lure.pos, v = new THREE.Vector3();
    for (let i = 0; i < 30; i++) {
      const a = (s?.state?.yaw ?? 0) + (Math.random() - 0.5) * (i < 12 ? 2.4 : 6.28), d = kind.id === 'kaiju' ? 105 : kind.boss ? 85 : (48 + Math.random() * 35) * (s && !onFoot(s.craft) ? 1.3 : 1);
      v.set(p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d);
      if (Math.hypot(v.x, v.z) < radius * 0.92 && alive.every((o) => Math.hypot(o.pos.x - v.x, o.pos.z - v.z) > (kind.boss ? 60 : 26)) && (kind.id !== 'kaiju' || this.beasts.every((o) => !o.kaiju || Math.hypot(o.pos.x - v.x, o.pos.z - v.z) > 44)) && (kind.boss || !world.near(v.x, v.z).some((o) => o.falling < 0 && world.gap(o, v.x, v.z) < kind.radius + 0.5))) break;
    }
    const m = Math.hypot(v.x, v.z), most = radius * 0.9;
    if (m > most) v.multiplyScalar(most / m);
    v.y = world.height(v.x, v.z) + (kind.flies ? 26 + Math.random() * 16 : -kind.middle * 2);
    return v;
  }

  /** Nobody stands inside anybody else. */
  private push() {
    const list = this.beasts;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i]!, b = list[j]!;
      if (!!a.kind.flies !== !!b.kind.flies || a.kind.id === 'wyrm' || b.kind.id === 'wyrm') continue;
      const dx = b.pos.x - a.pos.x, dy = a.kind.flies ? b.pos.y - a.pos.y : 0, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dy, dz) || 0.01, gap = (a.kind.radius + b.kind.radius) * 1.05 - d;
      if (gap <= 0) continue;
      const k = (gap / d) * 0.5, wa = b.kind.mass / (a.kind.mass + b.kind.mass), wb = 1 - wa;
      a.pos.x -= dx * k * wa; a.pos.y -= dy * k * wa; a.pos.z -= dz * k * wa;
      b.pos.x += dx * k * wb; b.pos.y += dy * k * wb; b.pos.z += dz * k * wb;
    }
  }

  /* ---- waves and fronts ---- */

  /** The front moves on: another place on this planet, that nobody has shot at yet. */
  private advance(n: number) {
    const s = siteOf(this.planet, n);
    this.front = { n, planet: this.planet.id, site: s.id, seed: `${s.id}-${this.seed}-${n}` };
    this.world = new World(null, this.globe, s.id).build();
    this.world.onCollapse = (p) => this.news.push({ k: 'fell', prop: p.n, tilt: [short(p.tilt.x), short(p.tilt.z)] });
    this.paths = new Paths(this.world);
    this.beasts = [];
    this.news.push({ k: 'front', front: this.front });
  }

  /** Decides on the kaiju of a wave to come. They are told waves ahead, so that every page has time to put them together. */
  private foresee(wave: number) { this.pack = kaijuIn(wave); this.threats = []; this.kinds = []; this.stale.wave = true; this.roll(); }
  private roll() {
    const nth = this.threats.length, threat = rollKaiju(`${this.seed}-${this.level}-${nth}-${Math.random().toString(36).slice(2, 7)}`);
    this.threats.push(threat);
    this.kinds.push(kaijuKind(threat.bp, threat.title, nth, this.pack));
    this.news.push({ k: 'threat', nth, of: this.pack, threat });
  }

  private runWaves(dt: number) {
    if (this.queue.length || this.beasts.length) {
      this.spawnIn -= dt;
      const next = this.queue[0];
      if (next !== undefined && this.spawnIn <= 0 && this.beasts.length < this.wave!.crowd) {
        this.queue.shift();
        const kind = typeof next === 'number' ? this.kinds[next]! : species[next], b = this.add(kind, this.place(kind));
        // The first one gets a moment to itself. The rest of a pack follows more closely.
        this.spawnIn = !b.kind.boss ? 0.45 : typeof next === 'number' && next > 0 ? 3 : 5;
      }
      return;
    }
    if (this.rest <= 0) {
      // Nobody is left. A moment to breathe, and a longer one after a kaiju.
      this.marching = !!this.wave?.kaiju;
      const coming = this.after(this.level);
      this.rest = this.marching ? MARCH : CALM;
      this.stale.wave = true;
      if (this.wave) {
        const bonus = this.level * 250;
        for (const s of this.alive) s.score += bonus;
        this.stale.scores = true;
        const freed = this.level >= this.last;
        if (freed) this.freed++;
        this.news.push({ k: 'clear', level: this.level, bonus, freed });
      }
      if (!this.threats.length || this.marching) this.foresee(coming + wavesToKaiju(coming));
    }
    const before = this.rest;
    this.rest -= dt;
    if (this.marching && before > CALM && this.rest <= CALM) { this.marching = false; this.advance(this.front.n + 1); }
    if (this.rest <= 0) this.begin(this.after(this.level));
  }

  private begin(n: number) {
    this.rest = 0;
    this.level = n;
    if (!this.threats.length) this.foresee(n + wavesToKaiju(n));
    this.wave = waveOf(n, crewOf(this.alive.map((s) => s.craft)));
    const { kaiju, list } = this.wave, each = Math.ceil(list.length / Math.max(1, kaiju));
    if (kaiju) while (this.threats.length < kaiju) this.roll();
    // Between two kaiju comes a share of the small ones.
    this.queue = kaiju ? Array.from({ length: kaiju }, (_, i) => [i, ...list.slice(i * each, (i + 1) * each)]).flat() : [...list];
    this.spawnIn = 0;
    this.stale.wave = true;
    this.news.push({ k: 'begin', level: n, count: this.queue.length, heavy: this.wave.heavy && species[this.wave.heavy].name });
  }

  /** For tests and for the impatient: jumps to a wave. */
  skipTo(level: number) { this.queue = []; this.beasts = []; this.level = level - 1; this.wave = null; this.rest = 0.5; this.marching = false; this.foresee(level + wavesToKaiju(level)); }

  /* ---- time ---- */

  /** Moves the battle on by some real time, in even steps. */
  run(seconds: number) {
    this.owed = Math.min(0.5, this.owed + seconds);
    while (this.owed >= 1 / RATE) { this.owed -= 1 / RATE; this.step(1 / RATE); }
  }

  step(dt: number) {
    this.time += dt;
    for (const s of this.seats.values()) {
      s.silent += dt;
      if ((s.comboLeft -= dt) <= 0) s.combo = 0;
      // A salvo, the special and overdrive together can go well above the main guns for a few seconds.
      if (s.machine) s.allowance = Math.min(s.worth * 60, s.allowance + s.worth * 13 * dt);
    }
    this.alive = [...this.seats.values()].filter((s) => s.alive && !s.away);
    this.lure.move(this.time, this.world);
    this.push();
    for (const f of [...this.beasts]) {
      if (f.gone) continue; // shot since the last step, and its brain would only bring it back
      f.t += dt; f.calm -= dt; f.skirting -= dt;
      if (f.strain && f.state !== 'reel' && (f.eased += dt) > 3) f.strain = Math.max(0, f.strain - dt * 0.06);
      if (f.state === 'dying') this.die(f, dt);
      else if (f.state === 'reel') this.reel(f, dt);
      else {
        if ((f.settle -= dt) <= 0 || (!f.prey.alive && this.alive.length)) { if (f.state !== 'act' || !f.prey.alive) this.hunt(f); }
        brains[f.kind.id as keyof typeof brains](f, dt, this);
      }
      if (!f.gone) f.stand(dt, this.time);
    }
    const many = this.beasts.length;
    this.beasts = this.beasts.filter((f) => !f.gone);
    if (this.beasts.length !== many) this.stale.wave = true;
    this.runWaves(dt);
    this.sky.step(dt);
    if (this.threats.length && this.threats.length < this.pack && this.ticks % 8 === 0) this.roll();
    if (++this.ticks % EVERY === 0) this.broadcast();
    if (this.ticks % (RATE * 30) === 0) for (const [key, l] of this.left) if (Date.now() / 1000 - l.at > 900) this.left.delete(key);
  }

  private broadcast() {
    if (this.stale.wave) { this.news.push({ k: 'wave', wave: this.waveInfo() }); this.stale.wave = false; }
    if (this.stale.scores && this.ticks % 10 === 0) { this.news.push({ k: 'scores', scores: this.scores() }); this.stale.scores = false; }
    const batch: ToPlayer[] = this.cues.length ? [...this.news, { k: 'cues', t: this.time, cues: this.cues }] : this.news;
    this.news = []; this.cues = [];
    if (!this.seats.size) return;
    const text = batch.length ? JSON.stringify(batch) : '', players = [...this.seats.values()].filter((s) => s.alive).map((s) => ({ ...s.state!, flags: s.state!.flags | FLAG.on }));
    const bytes = encodeSnapshot({ t: this.time, players, foes: this.beasts.map((b) => b.pose()) });
    for (const s of this.seats.values()) if (s.greeted) { if (text) s.line.send(text, true); s.line.send(bytes, false); }
  }
}

const coprime = (a: number, b: number): boolean => (b ? coprime(b, a % b) : a === 1);
/** Where the nth front of a planet is. Never two in a row that are next to each other in the list, and all of them before one comes back. */
export function siteOf({ sites }: Planet, n: number): Site { const step = [3, 4, 5, 2, 1].find((k) => coprime(k, sites.length))!; return sites[((n - 1) * step) % sites.length]!; }

/** The most integrity that the best real machines have. */
const TOUGHEST: Record<Craft, number> = { mecha: 1615, dreadmech: 3400, animech: 1500, exo: 710, dreadnought: 5850, swarm: 1425 };

/** Checks a machine that somebody wants to bring. A made-up one can be no stronger than the best real ones. */
function readMachine(m: unknown): Machine | null {
  const x = (m ?? {}) as Partial<Machine>, craft: Craft = x.craft && Object.hasOwn(TOUGHEST, x.craft) ? x.craft : 'mecha';
  if (!isVec(x.low) || !isVec(x.high)) return null;
  const box = (v: Vec): Vec => [clamp(v[0], -70, 70), clamp(v[1], -70, 70), clamp(v[2], -90, 90)], number = (v: unknown, a: number, b: number) => (Number.isFinite(v) ? clamp(v as number, a, b) : a);
  try { return { craft, bp: cleanBlueprint(x.bp), low: box(x.low), high: box(x.high), hp: number(x.hp, 100, TOUGHEST[craft]), damage: number(x.damage, 50, craft === 'dreadmech' ? 440 : 340) }; } catch { return null; }
}

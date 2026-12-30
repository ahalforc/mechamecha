import * as THREE from 'three';
import type { Slot } from '#engine';
import { BOW, DRIVE, SALVO, bowOf, fireOf, paceOf, rackOf, type Bow, type Fire, type Rack } from '../content/weapons.ts';
import type { FxMount, Instance, Unit } from '../engine/assembly/unit.ts';
import type { ShotKind } from '../engine/model/builder.ts';
import type { Foe } from './foes.ts';
import type { Game } from './game.ts';
import { Melee } from './melee.ts';
import { ExoPilot } from './exo.ts';
import { onFoot } from './hull.ts';
import { Halo } from './halo.ts';
import type { MechPilot, ShipPilot } from './pilot.ts';
import { lob } from './hit.ts';
import { across, lightning, shine } from './ray.ts';
import type { Extra } from './shots.ts';
import type { Craft } from '../roster.ts';
import type { SoundName } from './sound.ts';
import type { Hop } from './sphere.ts';

export type Battery = 'main' | 'salvo' | 'blade' | 'flak' | 'prow';

export interface Gun {
  mount: FxMount;
  kind: ShotKind;
  battery: Battery;
  /** What it does with its part of the damage, by battery. */
  fire: Fire;
  rack: Rack;
  bow: Bow;
  extra: Extra;
  /** Shots per second while it fires, as bursts if it has those, and over a long time, with reloading. */
  each: number;
  rate: number;
  delay: number;
  size: number;
  /** Per shot. */
  damage: number;
  /** Shots left until it is empty, and shots fired in this burst. */
  full: number;
  burst: number;
  /** 0..1, how fast its barrels turn. */
  spin: number;
  /** Moment on the clock of its battery at which it is loaded again. That clock never stops, so letting go of the button does not load a gun. */
  next: number;
  /** Has begun to gather light for the next shot. */
  warm?: boolean;
  /** Has to unfold before it can fire. */
  folds: boolean;
  /** Arm that has to come up first. */
  arm: 'L' | 'R' | null;
  color: THREE.Vector3;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const num = (v: unknown, or: number) => (typeof v === 'number' ? v : or);
const pos = new THREE.Vector3(), fwd = new THREE.Vector3(), to = new THREE.Vector3(), goal = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const rnd = (k: number) => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(k);
/** The sights lead a target for shots of this speed. */
const SIGHTS = 140;
/** The small guns that `addVulcans` puts into a head. */
const VULCANS = new WeakSet<FxMount['def']>();

/** Which button a muzzle belongs to. */
export function batteryOf(kind: ShotKind, partKind: string, ship: boolean): Battery {
  if (kind === 'slash') return 'blade';
  if (ship && partKind === 'prow') return 'prow';
  if (ship && (partKind === 'flak' || partKind === 'escort')) return 'flak';
  return kind === 'missile' || kind === 'homing' ? 'salvo' : 'main';
}

/**
 * Splits `total` damage per second over guns, more to big ones. Two builds with the same firepower hurt the same, whether
 * it comes from one cannon or from forty.
 */
export function share(guns: { size: number; rate: number }[], total: number): number[] {
  const weight = guns.map((g) => g.size ** 0.8 * Math.sqrt(g.rate)), sum = weight.reduce((a, b) => a + b, 0) || 1;
  return guns.map((g, i) => (total * weight[i]!) / sum / g.rate);
}

const shotsPerSecond = (unit: Unit) => {
  let n = 0;
  for (const i of unit.instances) for (const f of i.fx) if (f.def.kind === 'muzzle' && batteryOf(f.def.shot as ShotKind, i.def.kind, false) === 'main') n += num(f.def.rate, 1);
  return n;
};

/** A mech that only has a sword, or one slow cannon, gets a pair of small guns in its head. So does an animal that only has teeth, next to its cheeks. */
function addVulcans(unit: Unit) {
  if (shotsPerSecond(unit) >= 2.5) return;
  const head = unit.instances.find((i) => i.def.kind === 'head' || i.def.kind === 'bridge') ?? unit.instances[0], bone = head?.bones[0];
  if (!head || !bone) return;
  const deck = head.def.kind === 'bridge', [wide, high, ahead] = deck ? [0.62, 0.12, 0.95] : unit.instances.some((i) => i.def.kind === 'beast') ? [0.95, 0.25, 0.7] : [0.36, 0.35, 0.6];
  for (const [i, x] of [wide, -wide].entries()) {
    const object = new THREE.Object3D();
    object.matrix.makeTranslation(x, high, ahead);
    object.matrixAutoUpdate = object.matrixWorldAutoUpdate = false;
    bone.object.add(object);
    const def: FxMount['def'] = { kind: 'muzzle', shot: 'shell', rate: 5, delay: i * (deck ? 0.3 : 0.1), size: deck ? 0.8 : 0.32, len: 1, color: 'energy' };
    VULCANS.add(def);
    head.fx.push({ def, object, inst: head, bone });
  }
}

/** A dreadmech is slow with everything, so one gun is enough. Only without any it gets a pair under the bridge. */
function addDeckGuns(unit: Unit) { if (!shotsPerSecond(unit)) addVulcans(unit); }

/** What a machine gets before its guns are counted. */
export const outfit = (craft: Craft): ((unit: Unit) => void) => (craft === 'mecha' || craft === 'animech' ? addVulcans : craft === 'dreadmech' ? addDeckGuns : () => {});

export interface Trigger {
  main: boolean;
  salvo: boolean;
  /** The big gun of a ship, or the light blows of a mech, for as long as it is held. */
  melee: boolean;
  /** `melee` was pressed in this very frame. */
  fresh?: boolean;
  /** The heavy blow of a mech, and the key that makes it start low or go down. */
  heavy?: boolean;
  down?: boolean;
  /** Somebody else's page has chosen the move already. */
  move?: number;
}

/** Who holds the triggers. The machines of other players fire as well, but only for show. */
export interface Shooter {
  readonly mine: boolean;
  /** What the guns are locked on to. */
  readonly lock: Foe | null;
  /** Up to `n` monsters for a salvo to spread over, best first. */
  marks(n: number): Foe[];
}

/** What the rest of the game sees of the weapons of a machine, whatever they are. */
export interface Weapons {
  /** 0..1, ready at 1. */
  salvo: number;
  special: number;
  /** How often each has been used. Other pages watch these go up. */
  readonly used: { readonly salvo: number; readonly special: number };
  /** Seconds between two salvos, and between two specials. */
  readonly pause: { readonly salvo: number; readonly special: number };
  readonly names: { readonly main: string; readonly salvo: string; readonly special: string };
  readonly hasSalvo: boolean;
  /** What the main trigger can count on right now, and at best: guns that see the target, or drones that are alive. */
  readonly ready: readonly [now: number, of: number];
  /** What the hangar says about them, line by line. */
  readonly sheet: readonly (readonly [name: string, what: string])[];
  update(dt: number, t: Trigger, aim: THREE.Vector3): void;
  /** Takes some of the damage that was meant for the machine. Returns what is left. */
  absorb?(amount: number, from: THREE.Vector3): number;
  /** Something heavy comes down at a place, no higher than `up`. */
  caught?(at: THREE.Vector3, r: number, up: number): void;
  /** The latest move of a mech up close, by its number, and what to print about it. */
  readonly move?: number;
  readonly flair?: { readonly name: string; readonly heavy: boolean; readonly step: number; readonly age: number } | null;
  /** 0..1, how much of a swarm is left, and the same as told by the page of somebody else. */
  readonly share?: number;
  match?(share: number, dt: number): void;
  /** On to another map, with everything that is out there. */
  hop?(h: Hop): void;
}

/** From where a gun is good, in words. */
const reachOf = (f: Fire) => (f.far > 1 ? `best beyond ${Math.round(f.range * 1.8)} m` : f.far >= 0.95 ? 'any range' : `best within ${Math.round(f.range)} m`);
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One beam of a prow gun. `off` is how far to the side of the others it goes. */
interface Lance { gun: Gun; age: number; life: number; tick: number; off: number; pushed: boolean }
/** What the main guns of a ship add when they all fire at once: how often, how hard, how many seconds. */
const BROADSIDE = { haste: 3, power: 1.8, time: 2.4 };
/** How much of a salvo counts for a mean: big tubes more than small ones. */
const mean = <T>(list: readonly T[], weight: (x: T) => number, of: (x: T) => number) => { const sum = list.reduce((a, x) => a + weight(x), 0) || 1; return list.reduce((a, x) => a + weight(x) * of(x), 0) / sum; };
/** What each kind of shot sounds like. */
const NOISE: Partial<Record<NonNullable<Fire['look']>, SoundName>> = { needle: 'snipe', grenade: 'lob', flame: 'flame', mine: 'lob' };

/** All weapons of the build. What they are comes from its parts, how much they hurt from its stats. */
export class Arsenal implements Weapons {
  readonly guns: Record<Battery, Gun[]> = { main: [], salvo: [], blade: [], flak: [], prow: [] };
  /** 0..1, ready at 1. */
  salvo = 1;
  special = 1;
  /** Main guns that point at the target right now. */
  bearing = 0;
  /** Clock of the main guns. Runs faster when they do. */
  private beat = 0;
  /** Seconds since the main trigger was last down. */
  private since = 9;
  private queue: { gun: Gun; at: number; target: Foe | null; nth: number; of: number }[] = [];
  private lances: Lance[] = [];
  private clock = 0;
  private broadside = 0;
  /** How often each has been used. Other pages watch these go up. */
  readonly used = { salvo: 0, special: 0 };
  /** Seconds between two salvos, and between two specials. */
  pause = { salvo: 4.5, special: 0.62 };
  readonly ship: boolean;
  /** What a mech or an exo does up close. */
  private melee: Melee | null = null;
  /** The guns of an exo, which float. */
  private halo: Halo | null = null;
  /** Small guns make small flashes, and those of a ship are as big as a house. */
  private readonly fine: number;

  constructor(private g: Game, private pilot: MechPilot | ShipPilot, private by: Shooter) {
    const { unit } = pilot.actor;
    this.ship = pilot.craft === 'dreadnought';
    this.halo = pilot instanceof ExoPilot ? new Halo(g, pilot) : null;
    this.fine = this.halo ? 0.42 : this.ship ? 1.6 : pilot.craft === 'dreadmech' ? 1.7 : 1;
    for (const inst of unit.instances) for (const mount of inst.fx) {
      if (mount.def.kind !== 'muzzle' || (this.halo && !this.halo.fed(inst))) continue;
      const gun = this.gun(mount, VULCANS.has(mount.def) ? (pilot.craft === 'dreadmech' ? 'deck' : 'vulcan') : inst.def.id, inst.def.kind, mount.def);
      this.guns[gun.battery].push(gun);
    }
    // A carrier has no launchers, but it has fighters to send.
    if (this.ship && !this.guns.salvo.length) this.guns.salvo.push(...this.guns.flak.filter((x) => x.mount.inst.def.kind === 'escort').map((x): Gun => ({ ...x, kind: 'homing', battery: 'salvo', size: 0.9, rack: rackOf('fighters', 'homing') })));
    this.arrange();
    const { main, salvo, blade } = this.guns;
    if (onFoot(pilot.craft)) this.melee = new Melee(g, pilot as MechPilot, by, blade, new Set([...main, ...salvo].flatMap((x) => (x.arm ? [x.arm] : []))));
    if (this.melee && !salvo.length) this.pause.salvo = this.melee.kind.wave.load;
  }

  /** What a muzzle of a part does, from the table in `content/weapons.ts`. */
  gun(mount: FxMount, id: string, partKind: string, def: FxMount['def']): Gun {
    const { pilot } = this, { inst } = mount, { limb } = inst, kind = def.shot as ShotKind, fire = fireOf(id, kind, pilot.craft), color = pilot.coat.color((def.color as Slot) ?? 'energy');
    return {
      mount, kind, battery: batteryOf(kind, partKind, this.ship), fire, rack: rackOf(id, kind), bow: bowOf(id), extra: { crit: fire.crit, shock: fire.shock, burn: fire.burn, chain: fire.chain, pull: fire.pull, color },
      each: fire.rate ?? num(def.rate, 1), rate: paceOf(fire, fire.rate ?? num(def.rate, 1)), delay: num(def.delay, 0), size: kind === 'slash' ? num(def.len, 5) : num(def.size, 1), damage: 0, next: 0, full: fire.clip, burst: 0, spin: 0,
      folds: inst.joints.some((j) => j.def.deploy !== undefined), arm: !this.ship && this.pilot.craft !== 'animech' && limb?.def.kind === 'arm' ? (inst.side as 'L' | 'R') || null : null, color,
    };
  }

  /** Shares the firepower of the build out to its guns. */
  arrange() {
    const { damage } = this.pilot.tuning, { main, salvo, flak, prow } = this.guns;
    const give = (guns: Gun[], each: number[]) => guns.forEach((gun, i) => { gun.damage = (each[i]! * gun.fire.worth) / gun.fire.pellets; });
    give(main, share(main, damage));
    give(flak, share(flak, damage * 0.35));
    // One salvo is worth a few seconds of the main guns, and the longer it takes to load, the more.
    const load = salvo.length ? mean(salvo, (x) => x.size, (x) => x.rack.load) : 4.5, sizes = salvo.reduce((a, b) => a + b.size, 0) || 1, bows = prow.length ? mean(prow, (x) => x.size, (x) => x.bow.load) : 14;
    this.pause = { salvo: load, special: bows };
    for (const gun of salvo) gun.damage = (damage * SALVO * load * gun.rack.worth * gun.size) / sizes / gun.rack.rounds;
    // The one thing a ship waits for: worth as much as all its batteries in that time, and it goes through everything.
    for (const gun of prow) gun.damage = (damage * BOW * bows * gun.bow.worth) / prow.length;
  }

  get hasSalvo() { return this.guns.salvo.length > 0 || this.guns.blade.length > 0; }
  get names() {
    const { salvo, prow } = this.guns;
    return { main: this.ship ? 'BATTERIES' : this.halo ? 'FLOATING GUNS' : 'MAIN GUNS', salvo: !salvo.length ? this.melee?.kind.wave.name ?? 'SALVO' : salvo[0]!.mount.inst.def.kind === 'escort' ? 'FIGHTERS' : 'MISSILES', special: this.melee ? this.melee.set.title : prow.length ? 'PROW' : 'BROADSIDE' };
  }

  /** What it can do up close, for the help page. */
  get moves() { const { melee } = this; return melee ? { set: melee.set, kind: melee.kind } : null; }
  get move() { return this.melee?.move ?? 0; }
  get flair() { return this.melee?.flair ?? null; }
  get ready(): [number, number] { return [this.bearing, this.guns.main.length]; }
  get sheet() {
    const { guns: { main, salvo, flak, prow }, names, pilot } = this, out: [string, string][] = [];
    if (this.halo) {
      const { pods } = this.halo, cold = pods.filter((p) => !p.live).length;
      if (pods.length) out.push(['HALO', cold ? `${pods.length - cold} of ${count(pods.length, 'gun')} run, the core cannot feed more` : `${count(pods.length, 'gun')}, all fed by the core`]);
    }
    out.push(...this.lines(main, 1, (x) => `${x.fire.say}. ${reachOf(x.fire)}`));
    if (!salvo.length && this.hasSalvo) out.push([names.salvo, `${pilot.craft === 'animech' ? 'let out in one go' : 'fired from the blade'}. ${this.pause.salvo} s`]);
    out.push(...this.lines(salvo, 1, (x) => `${x.rack.say}. ${Math.round(x.rack.load * 10) / 10} s`));
    out.push([names.special, this.melee ? `${this.melee.kind.say}. ${this.melee.set.all.length - 1} moves` : prow.length ? prow[0]!.bow.say : 'all batteries at once']);
    if (flak.length) out.push(['FLAK', `${count(flak.length, 'barrel')}, automatic`]);
    return out;
  }
  /** One line for each kind of part. */
  private lines(guns: Gun[], least: number, say: (gun: Gun) => string): [string, string][] {
    const kinds = new Map<string, { gun: Gun; insts: Set<Instance> }>();
    for (const gun of guns) { const key = `${VULCANS.has(gun.mount.def) ? (this.pilot.craft === 'dreadmech' ? 'DECK GUNS' : 'VULCANS') : gun.mount.inst.def.name}/${gun.kind}`, k = kinds.get(key) ?? { gun, insts: new Set<Instance>() }; k.insts.add(gun.mount.inst); kinds.set(key, k); }
    return [...kinds].map(([key, { gun, insts }]) => [`${key.split('/')[0]!}${insts.size > least ? ` x${insts.size}` : ''}`, say(gun)]);
  }

  update(dt: number, t: Trigger, aim: THREE.Vector3) {
    const boost = this.pilot.overdrive > 0 ? DRIVE.haste : 1;
    this.clock += dt;
    this.salvo = Math.min(1, this.salvo + (dt / this.pause.salvo) * boost);
    if (!this.melee) this.special = Math.min(1, this.special + (dt / this.pause.special) * boost);

    this.fireMain(dt, t.main || this.broadside > 0, aim, boost * (this.broadside > 0 ? BROADSIDE.haste : 1));
    this.broadside = Math.max(0, this.broadside - dt);
    if (this.halo && this.queue.length) this.halo.since = 0;
    if (t.salvo && this.salvo >= 1 && this.hasSalvo) { this.salvo = 0; this.used.salvo++; if (this.guns.salvo.length) this.loadSalvo(); else this.melee?.sever(aim); }
    if (this.melee) { this.melee.update(dt * boost, t, aim); this.special = this.melee.ready; this.used.special = this.melee.used; this.pause.special = this.melee.pause; }
    else if (t.melee && this.special >= 1) { this.special = 0; this.used.special++; this.fireProw(); }
    if (this.ship) this.fireFlak();

    this.queue = this.queue.filter((q) => {
      if (this.clock < q.at) return true;
      this.launch(q.gun, q.target, aim, q.nth / q.of);
      return false;
    });
    this.lances = this.lances.filter((l) => this.burn(l, dt, aim));
  }

  /** Only the own guns shake the own camera. */
  private shake(v: number) { if (this.by.mine) this.g.rig.shake(v); }

  private muzzle(gun: Gun) { pos.setFromMatrixPosition(gun.mount.object.matrixWorld); fwd.setFromMatrixColumn(gun.mount.object.matrixWorld, 2).normalize(); }

  private fireMain(dt: number, on: boolean, aim: THREE.Vector3, haste: number) {
    const { g, pilot } = this, { main } = this.guns, spinning = new Set<Instance>();
    if (this.halo) { this.halo.aim.copy(aim); if (on) this.halo.since = 0; }
    this.beat += dt * haste;
    this.each = null;
    // After a break the guns of a row fire one after the other again. A gun that is still loading keeps loading.
    if (on && this.since > 0.3) for (const gun of main) { gun.next = Math.max(gun.next, this.beat + gun.delay * 0.6 + gun.fire.charge); gun.burst = 0; }
    if (on) this.since = 0; else this.since += dt;
    // Arms stay up for a moment, so that tapping the button does not make them flap.
    const up = this.since < 0.9 ? 1 : 0;
    pilot.arms.L = main.some((x) => x.arm === 'L') ? up : 0;
    pilot.arms.R = main.some((x) => x.arm === 'R') ? up : 0;
    // An animal cannot run sideways, so what sits on it turns further than what a mech carries.
    const limit = this.ship ? 0.62 : this.halo ? 0.5 : pilot.craft === 'animech' ? 1.25 : pilot.craft === 'dreadmech' ? 1 : 0.85;
    // Batteries that cannot see the target give their power to those that can. Two ships with the same guns hurt the same, wherever those sit.
    const all = this.broadside > 0, route = all ? BROADSIDE.power : this.ship ? Math.min(1.8, 1 / this.loaded) : 1;
    let seeing = 0, total = 0, nth = 0;
    this.bearing = 0;
    for (const gun of main) {
      const { fire } = gun, open = !gun.folds || pilot.actor.unit.deploy >= 0.75, power = gun.damage * gun.rate;
      this.muzzle(gun);
      const mark = this.sight(gun, aim, nth++), angle = fwd.angleTo(to.subVectors(mark, pos).normalize()), free = angle < (fire.seek !== 'aim' ? 1.5 : gun.arm ? 0.6 : limit);
      total += power;
      if (free) { this.bearing++; seeing += power; }
      gun.spin = fire.spin ? clamp01(gun.spin + (on ? dt * haste : -dt * 1.4) / fire.spin) : 1;
      // Left alone for as long as that takes, a gun is full again.
      if (fire.clip && this.since > fire.load) gun.full = fire.clip;
      if (!on || (!free && !all) || !open) continue;
      spinning.add(gun.mount.inst);
      const wait = gun.next - this.beat;
      if (fire.charge && !gun.burst && wait > 0 && wait < fire.charge) { const t = 1 - wait / fire.charge; g.effects.gather(pos, (0.35 + Math.min(2.4, gun.size) * 0.4) * this.fine * (0.6 + fire.big * 0.4), gun.color, t, dt); if (t < 0.12 && !gun.warm) { gun.warm = true; g.sound.play('gather', pos, gun.size); } }
      if (wait > 0) continue;
      if (fire.stops && Math.random() < 0.5 && this.intercept(gun)) { gun.next = this.beat + 1 / gun.rate; continue; }
      // On time, the next shot follows evenly. Late, it counts from now, or a gun that waited would fire twice.
      gun.next = (-wait < dt * haste * 1.5 ? gun.next : this.beat) + this.cycle(gun);
      gun.warm = false;
      if (free) this.shoot(gun, pos, to, mark, route); else this.bend(gun, route * fire.pellets);
      pilot.actor.unit.recoil(gun.mount);
      this.halo?.kick(gun.mount, gun.size);
    }
    this.loaded = all || !total ? 1 : Math.max(0.2, seeing / total);
    if (spinning.size) pilot.actor.spinUp(spinning, dt);
  }

  /** Seconds until the shot after this one: the next of a burst, the next burst, or a new magazine. */
  private cycle(gun: Gun) {
    const { fire } = gun, { burst, gap, clip, load } = fire, rate = gun.each;
    let wait = ++gun.burst < burst ? gap : 1 / rate - gap * (burst - 1);
    if (gun.burst >= burst) gun.burst = 0;
    // Barrels that are not up to speed yet fire slowly.
    if (fire.spin) wait /= Math.max(0.2, gun.spin);
    if (clip && --gun.full <= 0) { gun.full = clip; gun.burst = 0; wait += load; this.g.sound.play('reload', pos, gun.size); }
    return wait;
  }

  /** Where a gun has to point. The sights lead for a middling shell, and what is faster or slower than that has to be put right. Some look for a target of their own. */
  private sight(gun: Gun, aim: THREE.Vector3, nth: number) {
    const { fire, kind } = gun, { by, g } = this;
    let foe = by.lock;
    goal.copy(aim);
    if (fire.seek === 'near') {
      let near = fire.range * 1.5;
      for (const f of g.foes.live) if (f.solid) { const d = f.center.distanceTo(pos) - f.reach; if (d < near && fwd.angleTo(to.subVectors(f.center, pos)) < 1.4) { near = d; foe = f; } }
      if (foe && near < fire.range * 1.5) goal.copy(foe.center).addScaledVector(foe.vel, (goal.distanceTo(pos) / SIGHTS) * 0.9);
    } else if (fire.seek === 'each') {
      const list = this.each ??= by.marks(6), own = list[nth % Math.max(1, list.length)];
      if (own && own !== foe) { foe = own; goal.copy(own.center).addScaledVector(own.vel, (own.center.distanceTo(pos) / SIGHTS) * 0.9); }
    }
    if (foe) { const d = goal.distanceTo(pos); goal.addScaledVector(foe.vel, ((kind === 'beam' ? 0 : fire.drop ? Math.max(0.3, d / fire.speed) : d / fire.speed) - d / SIGHTS) * 0.9); }
    return goal;
  }
  /** Whom the guns that go for several share out in this frame. */
  private each: Foe[] | null = null;

  /** Part of the main firepower that sees the target, a frame ago. */
  private loaded = 1;

  /** In a broadside the guns on the far side fire too. Their shots come around the ship. */
  private bend(gun: Gun, power: number) {
    const { g } = this;
    g.effects.muzzle(pos, fwd, (0.35 + Math.min(2.4, gun.size) * 0.55) * this.fine, gun.color);
    g.shots.fire({ mine: this.by.mine, look: 'homing', p: pos, v: fwd.clone().multiplyScalar(70), damage: gun.damage * power, size: 0.5 + gun.size * 0.5, color: gun.color, life: 3, turn: 8, top: 130, target: this.by.lock, r: 0.5 });
    g.sound.play('homing', pos, gun.size);
  }

  private shoot(gun: Gun, from: THREE.Vector3, dir: THREE.Vector3, mark: THREE.Vector3, power: number) {
    const { g, by } = this, { size, color, kind, fire, extra } = gun, damage = gun.damage * power, vis = Math.min(2.4, size), { range, far, speed, pellets, big, look, drop } = fire, far2 = g.world.layout.radius;
    g.effects.muzzle(from, dir, (0.35 + vis * 0.55) * this.fine * Math.sqrt(big), color, this.fine < 1);
    if (fire.kick && by.mine) this.pilot.vel.addScaledVector(dir, -fire.kick * (this.ship ? 0.3 : 1));
    if (kind === 'beam' && !look) {
      g.shots.beam(from, dir, far2 * 2, damage, Math.min(3, size), color, by.mine, { range, far, pierce: fire.pierce, big, extra });
      g.sound.play(fire.charge > 0.4 ? 'rail' : 'beam', from, size * big);
      if (fire.kick || big > 1.6) this.shake(0.1 + size * 0.1);
      return;
    }
    const style = look ?? (kind === 'pulse' ? 'pulse' : kind === 'bolt' ? 'bolt' : 'shell'), way = Math.max(1, mark.distanceTo(from)), time = drop ? Math.max(0.3, way / speed) : 0, splash = fire.splash || (size >= 1.4 ? Math.min(6, size * 1.2) : 0);
    // A fan opens flat, a cloud of shot goes everywhere.
    const fan = pellets > 1 && pellets < 5, wide = across(dir).axis;
    for (let i = 0; i < pellets; i++) {
      const v = drop ? lob(from, mark, time, drop).add(rnd(fire.stray * 2 * speed)) : dir.clone().add(rnd(fan ? 0.012 : fire.stray * 2)).addScaledVector(wide, fan ? (i - (pellets - 1) / 2) * fire.stray * 2 : 0).normalize().multiplyScalar(speed);
      g.shots.fire({
        mine: by.mine, look: style, p: from, v, damage, size: (style === 'pulse' ? 0.8 + size : size) * big, color, extra, range, far, gravity: drop, splash, pierce: fire.pierce || style === 'flame',
        life: style === 'mine' ? 11 : far <= 0.01 ? (2 * range) / speed : (far2 * 1.5) / speed, r: 0.15 + size * 0.15 * big, ...(style === 'mine' ? { halt: Math.max(6, Math.min(range, way - 7)) } : {}), ...(style === 'homing' ? { turn: 5, top: speed * 1.6, target: by.lock } : {}),
      });
    }
    g.sound.play((look && NOISE[look]) ?? (pellets > 4 ? 'scatter' : size > 1.2 ? 'cannon' : kind === 'pulse' ? 'pulse' : kind === 'bolt' ? 'bolt' : gun.each > 9 ? 'rattle' : 'gun'), from, size);
    if (size > 1.2 || fire.kick > 2) this.shake(this.ship ? 0.05 : 0.12);
  }

  /** Small guns of a ship look after themselves. */
  private fireFlak() {
    const { g, pilot } = this, { flak } = this.guns;
    for (const gun of flak) {
      const { fire } = gun;
      if (this.clock < gun.next || (gun.folds && pilot.actor.unit.deploy < 0.75)) continue;
      this.muzzle(gun);
      if (Math.random() < 0.6 && this.intercept(gun)) { gun.next = this.clock + (1 / Math.min(6, gun.rate)) * (0.8 + Math.random() * 0.4); continue; }
      let best: Foe | null = null, near = fire.range * 1.25;
      for (const f of g.foes.live) if (f.solid) { const d = f.center.distanceTo(pos) - f.reach; if (d < near) { near = d; best = f; } }
      if (!best) { gun.next = this.clock + 0.2 + Math.random() * 0.2; gun.burst = 0; continue; }
      gun.next = this.clock + this.cycle(gun) * (0.8 + Math.random() * 0.4);
      const look = gun.kind === 'beam' ? null : fire.look ?? (gun.kind === 'bolt' ? 'bolt' : 'shell'), lead = goal.copy(best.center).addScaledVector(best.vel, look ? near / fire.speed : 0).sub(pos).normalize().add(rnd(look ? 0.05 + fire.stray : 0.02)).normalize();
      if (!look) { g.shots.beam(pos.clone(), lead.clone(), fire.range * 1.6, gun.damage, 0.35 * fire.big, gun.color, this.by.mine, { range: fire.range, far: fire.far, extra: gun.extra }); g.sound.play('zap', pos, 0.4); continue; }
      g.shots.fire({
        mine: this.by.mine, look, p: pos, v: lead.clone().multiplyScalar(fire.speed), damage: gun.damage, size: 0.45 * fire.big, color: gun.color, life: (fire.range * 1.9) / fire.speed, r: 0.5, splash: fire.splash, range: fire.range, far: fire.far, extra: gun.extra,
        ...(look === 'homing' ? { turn: 6, top: fire.speed * 1.8, target: best } : {}),
      });
      g.sound.play('flak', pos, 0.3);
    }
  }

  /** Flak also goes for what is coming in, and stops some of it. */
  private intercept(gun: Gun) {
    const { g } = this, shot = g.shots.live.find((s) => s.foe && s.splash > 0 && s.age > 0.25 && s.p.distanceTo(pos) < 34);
    if (!shot) return false;
    g.view.sprites.emit('beam', pos, { size: 0.12, color: gun.color, life: 0.07, axis: shot.p.clone().sub(pos) });
    g.sound.play('flak', pos, 0.3);
    if (this.by.mine && Math.random() < 0.16) { g.link.say({ k: 'pop', shot: shot.id }); g.shots.pop(shot.id); }
    return true;
  }

  private loadSalvo() {
    const { salvo } = this.guns, marks = this.by.marks(this.ship ? 8 : 6), rows = new Map<Instance, Gun[]>();
    for (const gun of salvo) { const row = rows.get(gun.mount.inst) ?? []; row.push(gun); rows.set(gun.mount.inst, row); }
    // Every launcher goes through its own tubes at its own pace, all of them at the same time.
    let k = 0;
    for (const row of rows.values()) {
      const { rounds, gap } = row[0]!.rack, of = rounds * row.length;
      for (let n = 0; n < of; n++) this.queue.push({ gun: row[n % row.length]!, at: this.clock + n * gap, target: marks.length ? marks[k++ % marks.length]! : null, nth: n, of });
    }
  }

  /** `turn` is its place among those that leave together, as 0..1. */
  private launch(gun: Gun, target: Foe | null, aim: THREE.Vector3, turn: number) {
    const { g, pilot } = this, { rack } = gun, homing = gun.kind === 'homing', { path } = rack, big = rack.splash > 8;
    this.muzzle(gun);
    const v = fwd.clone(), a = turn * Math.PI * 2;
    if (path === 'straight') v.copy(aim).sub(pos).normalize().add(rnd(0.03));
    else if (path === 'climb') v.multiplyScalar(0.25).add(new THREE.Vector3(Math.sin(a) * 0.3, 1.1, Math.cos(a) * 0.3)).add(rnd(0.12));
    else if (path === 'torpedo') v.addScaledVector(UP, -0.35).add(rnd(0.2));
    else if (path === 'ring') { const { axis, side } = across(v), b = (turn * 1.25 - 0.06) * Math.PI; v.multiplyScalar(0.4).addScaledVector(axis, Math.cos(b)).addScaledVector(side, Math.sin(b) + 0.12); }
    else v.lerp(new THREE.Vector3(0, 0.5, 0), 0.15).add(rnd(0.35)).addScaledVector(UP, 0.07);
    v.normalize().multiplyScalar(rack.speed).addScaledVector(pilot.vel, path === 'straight' ? 0 : 0.5);
    g.shots.fire({
      mine: this.by.mine, look: homing ? 'homing' : 'missile', p: pos, v, damage: gun.damage, size: (0.5 + Math.min(1.6, gun.size) * 0.7) * (this.halo ? 0.6 : 1) * (big ? 1.7 : 1), color: gun.color, life: path === 'straight' ? 4.5 : 5, turn: rack.turn, top: rack.top,
      target: target?.solid ? target : this.by.lock, splash: rack.splash, r: 0.4, split: rack.split, extra: { crit: rack.crit, shock: rack.shock, burn: rack.burn, color: gun.color },
      arm: { swarm: 0.16, straight: 0.05, climb: 0.5, snake: 0.12, torpedo: 0.6, ring: 0.28 }[path], weave: path === 'snake' ? 0.9 : 0, haste: path === 'torpedo' ? 5 : path === 'climb' ? 2 : 3,
    });
    g.effects.muzzle(pos, fwd, (big ? 1.6 : 0.7) * this.fine, gun.color, this.fine < 1);
    if (path === 'torpedo' || big) g.effects.puff(pos, 1.4, 5);
    pilot.actor.unit.recoil(gun.mount);
    this.halo?.kick(gun.mount, gun.size);
    g.sound.play(homing ? 'homing' : big ? 'rocket' : 'missile', pos, gun.size);
    if (big) this.shake(0.3);
  }

  /* ---- a ship's biggest gun ---- */

  private fireProw() {
    const { g, pilot } = this, { prow } = this.guns;
    if (!prow.length) { this.broadside = BROADSIDE.time; g.sound.play('lance', pilot.pos, 1.4); this.shake(0.5); if (this.by.mine) g.rig.swing(0, 1.6); return; }
    for (const gun of prow) for (let i = 0; i < gun.bow.fan; i++) this.lances.push({ gun, age: 0, life: gun.bow.charge + gun.bow.time, tick: 0, off: (i - (gun.bow.fan - 1) / 2) * gun.bow.open, pushed: false });
    g.sound.play('charge', pilot.pos, 1.6);
  }

  /** Some time of gathering light, and then whatever the prow is made for. */
  private burn(l: Lance, dt: number, aim: THREE.Vector3) {
    const { g, pilot, by } = this, { gun } = l, { bow, extra } = gun, { sprites } = g.view, before = l.age, some = 1 / Math.sqrt(this.guns.prow.length * bow.fan), first = l.off <= 0 && l.off > -bow.open, long = bow.time;
    l.age += dt;
    this.muzzle(gun);
    // A beam is there at once, so what the sights lead by has to come off again.
    goal.copy(aim);
    if (by.lock && bow.way === 'beam') goal.addScaledVector(by.lock.vel, (-goal.distanceTo(pos) / SIGHTS) * 0.9);
    const at = pos.clone(), dir = to.subVectors(goal, at).normalize().clone(), size = Math.min(4.6, gun.size) * bow.wide, limit = 0.55, off = fwd.angleTo(dir);
    if (off > limit) dir.copy(fwd.clone().lerp(dir, limit / off).normalize());
    if (l.age < bow.charge) {
      const t = l.age / bow.charge;
      if (!first) return true;
      g.effects.gather(at, (1.3 + size * 0.75) * this.fine, gun.color, t, dt);
      // Rings close in on the muzzle, and the whole ship trembles.
      if (Math.floor(before / 0.15) !== Math.floor(l.age / 0.15)) sprites.emit('ring', at, { size: 9 + size * 3, grow: 0.08, color: gun.color, life: 0.32 });
      this.shake(dt * t * 1.6 * some);
      return true;
    }
    if (l.off) dir.applyAxisAngle(UP, l.off);
    if (!l.pushed) {
      l.pushed = true;
      g.sound.play('lance', at, 1.6); g.sound.boom(at, 7); this.shake(0.9); if (by.mine) g.rig.swing(0, 2.4);
      g.effects.explode(at, 3 + size * 0.8, gun.color, { smoke: false });
      for (const k of [1, 1.7]) sprites.emit('pulse', at, { size: (3 + size * 1.5) * k, grow: 3, color: gun.color, life: 0.4 * k, ...across(dir) });
      if (by.mine && bow.thrust < 0) pilot.vel.addScaledVector(dir, bow.thrust * some * some);
    }
    if (by.mine && bow.thrust > 0) pilot.vel.lerp(goal.copy(dir).multiplyScalar(bow.thrust), 1 - Math.exp(-3 * dt));
    const more: Extra = { ...extra, shock: bow.shock, burn: 0 }, on = l.age - bow.charge;
    if (bow.way === 'pulse') {
      l.tick -= dt;
      if (l.tick <= 0) {
        l.tick += 0.2;
        g.shots.fire({ mine: by.mine, look: 'pulse', p: at, v: dir.clone().multiplyScalar(120), damage: (gun.damage * 0.2) / long, size: 4.5 + size * 1.3, color: gun.color, life: bow.reach / 120, r: 3 + size * 0.8, pierce: true, extra: more });
        g.effects.muzzle(at, dir, 2 + size * 0.6, gun.color);
        g.sound.play('pulse', at, 2); g.sound.boom(at, 3); this.shake(0.26 * some);
      }
      return l.age < l.life;
    }
    if (bow.way === 'arc') {
      l.tick -= dt;
      if (l.tick <= 0) {
        l.tick += 0.15;
        // To whoever is in front, and from there on to the others.
        const inside = g.foes.live.filter((f) => f.solid && f.center.distanceTo(at) - f.reach < bow.reach && dir.angleTo(to.subVectors(f.center, at)) < 0.5).sort((a, b) => a.center.distanceTo(at) - b.center.distanceTo(at)).slice(0, 5);
        let from = at;
        for (const f of inside) {
          const end = f.balls[Math.floor(Math.random() * f.balls.length)]!.p.clone();
          lightning(g, from, end, gun.color, 0.16, 0.7); lightning(g, from, end, gun.color, 0.1, 0.35); g.effects.impact(end, dir.clone().negate(), 2.4, gun.color);
          if (by.mine) g.strike(f, (gun.damage * 0.15) / long, end, dir, false, more);
          from = end;
        }
        if (!inside.length) lightning(g, at, at.clone().addScaledVector(dir, 60).add(rnd(26)), gun.color, 0.12, 0.6);
        g.sound.play('spark', at, 2); this.shake(0.14 * some);
      }
      return l.age < l.life;
    }
    // What burns on top is paid for by the beam itself.
    if (bow.burn) { more.burn = bow.burn; }
    return shine(g, l, dt, { mine: by.mine, at, dir, size, color: gun.color, damage: gun.damage / bow.fan, on, long, some, reach: bow.reach, keen: bow.keen, extra: more });
  }
}

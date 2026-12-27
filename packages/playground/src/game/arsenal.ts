import * as THREE from 'three';
import type { Slot } from '#engine';
import type { FxMount, Instance, Unit } from '../engine/assembly/unit.ts';
import type { ShotKind } from '../engine/model/builder.ts';
import type { Foe } from './foes.ts';
import type { Game } from './game.ts';
import { Melee } from './melee.ts';
import { ExoPilot } from './exo.ts';
import { Halo } from './halo.ts';
import type { MechPilot, ShipPilot } from './pilot.ts';
import { across, shine } from './ray.ts';

export type Battery = 'main' | 'salvo' | 'blade' | 'flak' | 'prow';

export interface Gun {
  mount: FxMount;
  kind: ShotKind;
  battery: Battery;
  rate: number;
  delay: number;
  size: number;
  damage: number;
  /** Moment on the clock of its battery at which it is loaded again. That clock never stops, so letting go of the button does not load a gun. */
  next: number;
  /** Has to unfold before it can fire. */
  folds: boolean;
  /** Arm that has to come up first. */
  arm: 'L' | 'R' | null;
  color: THREE.Vector3;
}

const num = (v: unknown, or: number) => (typeof v === 'number' ? v : or);
const pos = new THREE.Vector3(), fwd = new THREE.Vector3(), to = new THREE.Vector3();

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

/** A mech that only has a sword, or one slow cannon, gets a pair of small guns in its head. */
export function addVulcans(unit: Unit) {
  if (shotsPerSecond(unit) >= 2.5) return;
  const head = unit.instances.find((i) => i.def.kind === 'head') ?? unit.instances[0], bone = head?.bones[0];
  if (!head || !bone) return;
  for (const [i, x] of [0.36, -0.36].entries()) {
    const object = new THREE.Object3D();
    object.matrix.makeTranslation(x, 0.35, 0.6);
    object.matrixAutoUpdate = object.matrixWorldAutoUpdate = false;
    bone.object.add(object);
    head.fx.push({ def: { kind: 'muzzle', shot: 'shell', rate: 5, delay: i * 0.1, size: 0.32, len: 1, color: 'energy' }, object, inst: head, bone });
  }
}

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
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

interface Lance { gun: Gun; age: number; life: number; tick: number }
/** What the main guns of a ship add when they all fire at once: how often, how hard, how many seconds. */
const BROADSIDE = { haste: 3, power: 1.8, time: 2.4 };
/** Seconds a prow gun gathers light before it fires. */
const CHARGE = 0.9;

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
  private queue: { gun: Gun; at: number; target: Foe | null }[] = [];
  private lances: Lance[] = [];
  private clock = 0;
  private broadside = 0;
  /** How often each has been used. Other pages watch these go up. */
  readonly used = { salvo: 0, special: 0 };
  /** Seconds between two salvos, and between two specials. */
  readonly pause: { salvo: number; special: number };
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
    this.pause = this.ship ? { salvo: 6, special: 14 } : { salvo: 4.5, special: 0.62 };
    this.halo = pilot instanceof ExoPilot ? new Halo(g, pilot) : null;
    this.fine = this.halo ? 0.42 : this.ship ? 1.6 : 1;
    for (const inst of unit.instances) for (const mount of inst.fx) {
      if (this.halo && !this.halo.fed(inst)) continue;
      const { def } = mount;
      if (def.kind !== 'muzzle') continue;
      const kind = def.shot as ShotKind, battery = batteryOf(kind, inst.def.kind, this.ship), { limb } = inst;
      this.guns[battery].push({
        mount, kind, battery, rate: num(def.rate, 1), delay: num(def.delay, 0), size: kind === 'slash' ? num(def.len, 5) : num(def.size, 1), damage: 0, next: 0,
        folds: inst.joints.some((j) => j.def.deploy !== undefined), arm: !this.ship && limb?.def.kind === 'arm' ? (inst.side as 'L' | 'R') || null : null,
        color: pilot.coat.color((def.color as Slot) ?? 'energy'),
      });
    }
    // A carrier has no launchers, but it has fighters to send.
    if (this.ship && !this.guns.salvo.length) this.guns.salvo.push(...this.guns.flak.filter((x) => x.mount.inst.def.kind === 'escort').map((x): Gun => ({ ...x, kind: 'homing', battery: 'salvo', size: 0.9 })));
    const { damage } = pilot.tuning, { main, salvo, blade, flak, prow } = this.guns;
    const give = (guns: Gun[], each: number[]) => guns.forEach((gun, i) => { gun.damage = each[i]!; });
    give(main, share(main, damage));
    give(flak, share(flak, damage * 0.35));
    // One salvo is worth a few seconds of the main guns.
    const rounds = this.rounds(), sizes = salvo.reduce((a, b) => a + b.size, 0) || 1;
    for (const gun of salvo) gun.damage = (damage * (this.ship ? 5 : 3.4) * gun.size) / sizes / rounds;
    if (pilot.craft === 'mecha' || pilot.craft === 'exo') this.melee = new Melee(g, pilot, by, blade, new Set([...main, ...salvo].flatMap((x) => (x.arm ? [x.arm] : []))));
    // The one thing a ship waits for: worth sixteen seconds of all its batteries, and it goes through everything.
    for (const gun of prow) gun.damage = (damage * 16) / prow.length;
  }

  /** Small launchers fire more than once, so that every salvo looks like one. */
  private rounds() { return Math.max(1, Math.ceil(8 / Math.max(1, this.guns.salvo.length))); }

  get hasSalvo() { return this.guns.salvo.length > 0 || this.guns.blade.length > 0; }
  get names() {
    const { salvo, prow } = this.guns;
    return { main: this.ship ? 'BATTERIES' : this.halo ? 'FLOATING GUNS' : 'MAIN GUNS', salvo: !salvo.length ? 'CUTTING WAVE' : salvo[0]!.mount.inst.def.kind === 'escort' ? 'FIGHTERS' : 'MISSILES', special: this.melee ? this.melee.set.title : prow.length ? 'PROW' : 'BROADSIDE' };
  }

  get move() { return this.melee?.move ?? 0; }
  get flair() { return this.melee?.flair ?? null; }
  get ready(): [number, number] { return [this.bearing, this.guns.main.length]; }
  get sheet() {
    const { guns: { main, salvo, blade, flak, prow }, names } = this, out: [string, string][] = [];
    if (this.halo) {
      const { pods } = this.halo, cold = pods.filter((p) => !p.live).length;
      if (pods.length) out.push(['HALO', cold ? `${pods.length - cold} of ${count(pods.length, 'gun')} run, the core cannot feed more` : `${count(pods.length, 'gun')}, all fed by the core`]);
    } else if (main.length) out.push(['MAIN', count(main.length, 'gun')]);
    if (this.hasSalvo) out.push([names.salvo, !salvo.length ? 'from the blade' : names.salvo === 'FIGHTERS' ? `${salvo.length} on call` : count(salvo.length, 'tube')]);
    out.push([names.special, this.melee ? `${this.melee.set.all.length - 1} moves, ${blade.length ? count(blade.length, 'edge') : 'bare hands'}` : prow.length ? 'one very big shot' : 'all batteries at once']);
    if (flak.length) out.push(['FLAK', `${count(flak.length, 'barrel')}, automatic`]);
    return out;
  }

  update(dt: number, t: Trigger, aim: THREE.Vector3) {
    const boost = this.pilot.overdrive > 0 ? 1.5 : 1;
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
      this.launch(q.gun, q.target);
      return false;
    });
    this.lances = this.lances.filter((l) => this.burn(l, dt, aim));
  }

  /** Only the own guns shake the own camera. */
  private shake(v: number) { if (this.by.mine) this.g.rig.shake(v); }

  private muzzle(gun: Gun) { pos.setFromMatrixPosition(gun.mount.object.matrixWorld); fwd.setFromMatrixColumn(gun.mount.object.matrixWorld, 2).normalize(); }

  private fireMain(dt: number, on: boolean, aim: THREE.Vector3, haste: number) {
    const { pilot } = this, { main } = this.guns, spinning = new Set<Instance>();
    if (this.halo) { this.halo.aim.copy(aim); if (on) this.halo.since = 0; }
    this.beat += dt * haste;
    // After a break the guns of a row fire one after the other again. A gun that is still loading keeps loading.
    if (on && this.since > 0.3) for (const gun of main) gun.next = Math.max(gun.next, this.beat + gun.delay * 0.6);
    if (on) this.since = 0; else this.since += dt;
    // Arms stay up for a moment, so that tapping the button does not make them flap.
    const up = this.since < 0.9 ? 1 : 0;
    pilot.arms.L = main.some((x) => x.arm === 'L') ? up : 0;
    pilot.arms.R = main.some((x) => x.arm === 'R') ? up : 0;
    const limit = this.ship ? 0.62 : this.halo ? 0.5 : 0.85;
    // Batteries that cannot see the target give their power to those that can. Two ships with the same guns hurt the same, wherever those sit.
    const all = this.broadside > 0, route = all ? BROADSIDE.power : this.ship ? Math.min(1.8, 1 / this.loaded) : 1;
    let seeing = 0, total = 0;
    this.bearing = 0;
    for (const gun of main) {
      this.muzzle(gun);
      const angle = fwd.angleTo(to.subVectors(aim, pos).normalize()), free = angle < (gun.arm ? 0.6 : limit);
      total += gun.damage * gun.rate;
      if (free) { this.bearing++; seeing += gun.damage * gun.rate; }
      if (!on || (!free && !all) || (gun.folds && pilot.actor.unit.deploy < 0.75)) continue;
      spinning.add(gun.mount.inst);
      if (this.beat < gun.next) continue;
      // On time, the next shot follows evenly. Late, it counts from now, or a gun that waited would fire twice.
      gun.next = (this.beat - gun.next < dt * haste * 1.5 ? gun.next : this.beat) + 1 / gun.rate;
      if (free) this.shoot(gun, pos, to, route); else this.bend(gun, route);
      pilot.actor.unit.recoil(gun.mount);
      this.halo?.kick(gun.mount, gun.size);
    }
    this.loaded = all || !total ? 1 : Math.max(0.2, seeing / total);
    if (spinning.size) pilot.actor.spinUp(spinning, dt);
  }

  /** Part of the main firepower that sees the target, a frame ago. */
  private loaded = 1;

  /** In a broadside the guns on the far side fire too. Their shots come around the ship. */
  private bend(gun: Gun, power: number) {
    const { g } = this;
    g.effects.muzzle(pos, fwd, (0.35 + Math.min(2.4, gun.size) * 0.55) * this.fine, gun.color);
    g.shots.fire({ mine: this.by.mine, look: 'homing', p: pos, v: fwd.clone().multiplyScalar(70), damage: gun.damage * power, size: 0.5 + gun.size * 0.5, color: gun.color, life: 3, turn: 8, top: 130, target: this.by.lock, r: 0.5 });
    g.sound.play('homing', pos, gun.size);
  }

  private shoot(gun: Gun, from: THREE.Vector3, dir: THREE.Vector3, power: number) {
    const { g } = this, { size, color, kind } = gun, damage = gun.damage * power, vis = Math.min(2.4, size), spread = this.ship ? 0.008 : 0.007;
    g.effects.muzzle(from, dir, (0.35 + vis * 0.55) * this.fine, color, this.fine < 1);
    if (kind === 'beam') {
      g.shots.beam(from, dir, g.world.layout.radius * 2, damage, Math.min(3, size), color, this.by.mine);
      g.sound.play('beam', from, size);
      return;
    }
    const d = dir.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(spread * 2)).normalize();
    const speed = kind === 'pulse' ? 62 : kind === 'bolt' ? 165 : 140;
    g.shots.fire({
      mine: this.by.mine, look: kind === 'pulse' ? 'pulse' : kind === 'bolt' ? 'bolt' : 'shell', p: from, v: d.multiplyScalar(speed), damage, size: kind === 'pulse' ? 0.8 + size : size, color,
      life: (g.world.layout.radius * 1.5) / speed, splash: size >= 1.4 ? Math.min(6, size * 1.2) : this.halo && kind === 'shell' && size > 0.6 ? 3 : 0, r: 0.15 + size * 0.15, pierce: kind === 'pulse',
    });
    g.sound.play(size > 1.2 ? 'cannon' : kind === 'pulse' ? 'pulse' : kind === 'bolt' ? 'bolt' : 'gun', from, size);
    if (size > 1.2) this.shake(this.ship ? 0.05 : 0.12);
  }

  /** Small guns of a ship look after themselves. */
  private fireFlak() {
    const { g, pilot } = this, { flak } = this.guns;
    if (!flak.length) return;
    for (const gun of flak) {
      if (this.clock < gun.next || (gun.folds && pilot.actor.unit.deploy < 0.75)) continue;
      this.muzzle(gun);
      if (Math.random() < 0.6 && this.intercept(gun)) continue;
      let best: Foe | null = null, near = 52;
      for (const f of g.foes.live) if (f.solid) { const d = f.center.distanceTo(pos) - f.reach; if (d < near) { near = d; best = f; } }
      if (!best) { gun.next = this.clock + 0.2 + Math.random() * 0.2; continue; }
      gun.next = this.clock + (1 / Math.min(6, gun.rate)) * (0.8 + Math.random() * 0.4);
      const speed = 120, lead = best.center.clone().addScaledVector(best.vel, near / speed).sub(pos).normalize();
      lead.x += (Math.random() - 0.5) * 0.07; lead.y += (Math.random() - 0.5) * 0.07; lead.z += (Math.random() - 0.5) * 0.07;
      g.shots.fire({ mine: this.by.mine, look: 'shell', p: pos, v: lead.normalize().multiplyScalar(speed), damage: (gun.damage * gun.rate) / Math.min(6, gun.rate), size: 0.45, color: gun.color, life: 0.6, r: 0.5 });
      g.sound.play('flak', pos, 0.3);
    }
  }

  /** Flak also goes for what is coming in, and stops some of it. */
  private intercept(gun: Gun) {
    const { g } = this, shot = g.shots.live.find((s) => s.foe && s.splash > 0 && s.age > 0.25 && s.p.distanceTo(pos) < 34);
    if (!shot) return false;
    gun.next = this.clock + (1 / Math.min(6, gun.rate)) * (0.8 + Math.random() * 0.4);
    g.view.sprites.emit('beam', pos, { size: 0.12, color: gun.color, life: 0.07, axis: shot.p.clone().sub(pos) });
    g.sound.play('flak', pos, 0.3);
    if (this.by.mine && Math.random() < 0.16) { g.link.say({ k: 'pop', shot: shot.id }); g.shots.pop(shot.id); }
    return true;
  }

  private loadSalvo() {
    const { salvo } = this.guns, marks = this.by.marks(this.ship ? 8 : 6), rounds = this.rounds(), n = salvo.length * rounds, gap = Math.min(0.05, 0.9 / n);
    for (let r = 0, k = 0; r < rounds; r++) for (const gun of salvo) { this.queue.push({ gun, at: this.clock + k * gap, target: marks.length ? marks[k % marks.length]! : null }); k++; }
  }

  private launch(gun: Gun, target: Foe | null) {
    const { g, pilot } = this, homing = gun.kind === 'homing';
    this.muzzle(gun);
    const v = fwd.clone().lerp(new THREE.Vector3(0, 0.5, 0), 0.15).add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(0.35)).normalize().multiplyScalar(homing ? 48 : 30).addScaledVector(pilot.vel, 0.5);
    g.shots.fire({
      mine: this.by.mine, look: homing ? 'homing' : 'missile', p: pos, v, damage: gun.damage, size: (0.5 + Math.min(1.6, gun.size) * 0.7) * (this.halo ? 0.6 : 1), color: gun.color, life: 3.6, turn: homing ? 7 : 4.6, top: homing ? 105 : 88,
      target: target?.solid ? target : this.by.lock, splash: homing ? 0 : this.ship ? 3.4 : 2.6, r: 0.4,
    });
    g.effects.muzzle(pos, fwd, 0.7 * this.fine, gun.color, this.fine < 1);
    pilot.actor.unit.recoil(gun.mount);
    this.halo?.kick(gun.mount, gun.size);
    g.sound.play(homing ? 'homing' : 'missile', pos, gun.size);
  }

  /* ---- a ship's biggest gun ---- */

  private fireProw() {
    const { g, pilot } = this, { prow } = this.guns;
    if (!prow.length) { this.broadside = BROADSIDE.time; g.sound.play('lance', pilot.pos, 1.4); this.shake(0.5); if (this.by.mine) g.rig.swing(0, 1.6); return; }
    for (const gun of prow) this.lances.push({ gun, age: 0, life: CHARGE + (gun.kind === 'beam' ? 2.4 : 2), tick: 0 });
    g.sound.play('charge', pilot.pos, 1.6);
  }

  /** One second of gathering light, then a beam that melts whatever it passes over, or a row of heavy pulses. */
  private burn(l: Lance, dt: number, aim: THREE.Vector3) {
    const { g, pilot } = this, { gun } = l, { sprites } = g.view, before = l.age, some = 1 / Math.sqrt(this.guns.prow.length);
    l.age += dt;
    this.muzzle(gun);
    const at = pos.clone(), dir = to.subVectors(aim, at).normalize().clone(), size = Math.min(4.6, gun.size), limit = 0.55, off = fwd.angleTo(dir);
    if (off > limit) dir.copy(fwd.clone().lerp(dir, limit / off).normalize());
    if (l.age < CHARGE) {
      const t = l.age / CHARGE;
      g.effects.gather(at, (1.3 + size * 0.75) * this.fine, gun.color, t, dt);
      // Rings close in on the muzzle, and the whole ship trembles.
      if (Math.floor(before / 0.15) !== Math.floor(l.age / 0.15)) sprites.emit('ring', at, { size: 9 + size * 3, grow: 0.08, color: gun.color, life: 0.32 });
      this.shake(dt * t * 1.6 * some);
      return true;
    }
    if (before < CHARGE) {
      g.sound.play('lance', at, 1.6); g.sound.boom(at, 7); this.shake(0.9); if (this.by.mine) g.rig.swing(0, 2.4);
      g.effects.explode(at, 3 + size * 0.8, gun.color, { smoke: false });
      for (const k of [1, 1.7]) sprites.emit('pulse', at, { size: (3 + size * 1.5) * k, grow: 3, color: gun.color, life: 0.4 * k, ...across(dir) });
      if (this.by.mine) pilot.vel.addScaledVector(dir, -16 * some);
    }
    if (gun.kind !== 'beam') {
      l.tick -= dt;
      if (l.tick <= 0) {
        l.tick += 0.2;
        g.shots.fire({ mine: this.by.mine, look: 'pulse', p: at, v: dir.clone().multiplyScalar(120), damage: gun.damage / 10, size: 4.5 + size * 1.3, color: gun.color, life: 3, r: 3 + size * 0.8, pierce: true });
        g.effects.muzzle(at, dir, 2 + size * 0.6, gun.color);
        g.sound.play('pulse', at, 2); g.sound.boom(at, 3); this.shake(0.26 * some);
      }
      return l.age < l.life;
    }
    return shine(g, l, dt, { mine: this.by.mine, at, dir, size, color: gun.color, damage: gun.damage, on: l.age - CHARGE, long: l.life - CHARGE, some });
  }
}

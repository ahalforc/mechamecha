import * as THREE from 'three';
import type { Slot } from '#engine';
import type { FxMount, Instance, Unit } from '../engine/assembly/unit.ts';
import type { ShotKind } from '../engine/model/builder.ts';
import type { Foe } from './foes.ts';
import type { Game } from './game.ts';
import { FIRE } from './effects.ts';
import type { Pilot } from './pilot.ts';

export type Battery = 'main' | 'salvo' | 'blade' | 'flak' | 'prow';

export interface Gun {
  mount: FxMount;
  kind: ShotKind;
  battery: Battery;
  rate: number;
  delay: number;
  size: number;
  damage: number;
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

export interface Trigger { main: boolean; salvo: boolean; melee: boolean }

/** Who holds the triggers. The machines of other players fire as well, but only for show. */
export interface Shooter {
  readonly mine: boolean;
  /** What the guns are locked on to. */
  readonly lock: Foe | null;
  /** Up to `n` monsters for a salvo to spread over, best first. */
  marks(n: number): Foe[];
}

interface Lance { gun: Gun; age: number; life: number; tick: number }

/** All weapons of the build. What they are comes from its parts, how much they hurt from its stats. */
export class Arsenal {
  readonly guns: Record<Battery, Gun[]> = { main: [], salvo: [], blade: [], flak: [], prow: [] };
  /** 0..1, ready at 1. */
  salvo = 1;
  special = 1;
  /** Main guns that point at the target right now. */
  bearing = 0;
  private held = 0;
  private since = 9;
  private stroke = 0;
  private queue: { gun: Gun; at: number; target: Foe | null }[] = [];
  private cuts: { gun: Gun; at: number; side: number; far?: boolean }[] = [];
  private lances: Lance[] = [];
  private ram = 0;
  private rammed = new Set<Foe>();
  private clock = 0;
  private broadside = 0;
  /** How often each has been used. Other pages watch these go up. */
  readonly used = { salvo: 0, special: 0 };
  /** Seconds between two salvos, and between two specials. */
  readonly pause: { salvo: number; special: number };
  readonly ship: boolean;

  constructor(private g: Game, private pilot: Pilot, private by: Shooter) {
    const { unit } = pilot.actor;
    this.ship = pilot.craft === 'dreadnought';
    this.pause = this.ship ? { salvo: 7, special: 15 } : { salvo: 4.5, special: 0.62 };
    for (const inst of unit.instances) for (const mount of inst.fx) {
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
    give(flak, share(flak, damage * 0.3));
    // One salvo is worth a few seconds of the main guns.
    const rounds = this.rounds(), sizes = salvo.reduce((a, b) => a + b.size, 0) || 1;
    for (const gun of salvo) gun.damage = (damage * (this.ship ? 5 : 3.4) * gun.size) / sizes / rounds;
    for (const gun of blade) gun.damage = damage * 1.5;
    for (const gun of prow) gun.damage = (damage * 7) / prow.length;
  }

  /** Small launchers fire more than once, so that every salvo looks like one. */
  private rounds() { return Math.max(1, Math.ceil(8 / Math.max(1, this.guns.salvo.length))); }

  get hasSalvo() { return this.guns.salvo.length > 0 || this.guns.blade.length > 0; }
  get names() {
    const { salvo, blade, prow } = this.guns;
    return { salvo: !salvo.length ? 'CUTTING WAVE' : salvo[0]!.mount.inst.def.kind === 'escort' ? 'FIGHTERS' : 'MISSILES', special: this.ship ? (prow.length ? 'PROW' : 'BROADSIDE') : blade.length ? 'BLADE' : 'RAM' };
  }

  update(dt: number, t: Trigger, aim: THREE.Vector3) {
    const boost = this.pilot.overdrive > 0 ? 1.5 : 1;
    this.clock += dt;
    this.salvo = Math.min(1, this.salvo + (dt / this.pause.salvo) * boost);
    this.special = Math.min(1, this.special + (dt / this.pause.special) * boost);

    this.fireMain(dt, t.main || this.broadside > 0, aim, boost * (this.broadside > 0 ? 3 : 1));
    this.broadside = Math.max(0, this.broadside - dt);
    if (t.salvo && this.salvo >= 1 && this.hasSalvo) { this.salvo = 0; this.used.salvo++; if (this.guns.salvo.length) this.loadSalvo(); else this.wave(); }
    if (t.melee && this.special >= 1) { this.special = 0; this.used.special++; if (this.ship) this.fireProw(); else this.strike(aim); }
    if (this.ship) this.fireFlak();

    this.queue = this.queue.filter((q) => {
      if (this.clock < q.at) return true;
      this.launch(q.gun, q.target);
      return false;
    });
    this.cuts = this.cuts.filter((c) => {
      if (this.clock < c.at) return true;
      this.cut(c.gun, aim, c.side, c.far);
      return false;
    });
    this.lances = this.lances.filter((l) => this.burn(l, dt, aim));
    if (this.ram > 0) this.doRam(dt);
  }

  /** Only the own guns shake the own camera. */
  private shake(v: number) { if (this.by.mine) this.g.rig.shake(v); }

  private muzzle(gun: Gun) { pos.setFromMatrixPosition(gun.mount.object.matrixWorld); fwd.setFromMatrixColumn(gun.mount.object.matrixWorld, 2).normalize(); }

  private fireMain(dt: number, on: boolean, aim: THREE.Vector3, haste: number) {
    const { pilot } = this, { main } = this.guns, spinning = new Set<Instance>();
    if (on) this.since = 0; else this.since += dt;
    this.held = on ? this.held + dt * haste : 0;
    // Arms stay up for a moment, so that tapping the button does not make them flap.
    const up = this.since < 0.9 ? 1 : 0;
    pilot.arms.L = main.some((x) => x.arm === 'L') ? up : 0;
    pilot.arms.R = main.some((x) => x.arm === 'R') ? up : 0;
    const limit = this.ship ? 0.62 : 0.85;
    this.bearing = 0;
    for (const gun of main) {
      this.muzzle(gun);
      const angle = fwd.angleTo(to.subVectors(aim, pos).normalize()), free = angle < (gun.arm ? 0.6 : limit);
      if (free) this.bearing++;
      if (!on) { gun.next = gun.delay * 0.6; continue; }
      if (!free || (gun.folds && pilot.actor.unit.deploy < 0.75)) { gun.next = Math.max(gun.next, this.held + 0.02); continue; }
      spinning.add(gun.mount.inst);
      if (this.held < gun.next) continue;
      gun.next = Math.max(gun.next + 1 / gun.rate, this.held);
      this.shoot(gun, pos, to);
      pilot.actor.unit.recoil(gun.mount);
    }
    if (spinning.size) pilot.actor.spinUp(spinning, dt);
  }

  private shoot(gun: Gun, from: THREE.Vector3, dir: THREE.Vector3) {
    const { g } = this, { size, color, kind, damage } = gun, vis = Math.min(2.4, size), spread = this.ship ? 0.012 : 0.007;
    g.effects.muzzle(from, dir, 0.35 + vis * 0.55, color);
    if (kind === 'beam') {
      g.shots.beam(from, dir, g.world.layout.radius * 2, damage, Math.min(3, size), color, this.by.mine);
      g.sound.play('beam', from, size);
      return;
    }
    const d = dir.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(spread * 2)).normalize();
    const speed = kind === 'pulse' ? 62 : kind === 'bolt' ? 165 : 140;
    g.shots.fire({
      mine: this.by.mine, look: kind === 'pulse' ? 'pulse' : kind === 'bolt' ? 'bolt' : 'shell', p: from, v: d.multiplyScalar(speed), damage, size: kind === 'pulse' ? 0.8 + size : size, color,
      life: (g.world.layout.radius * 1.5) / speed, splash: size >= 1.4 ? Math.min(6, size * 1.2) : 0, r: 0.15 + size * 0.15, pierce: kind === 'pulse',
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
      mine: this.by.mine, look: homing ? 'homing' : 'missile', p: pos, v, damage: gun.damage, size: 0.5 + Math.min(1.6, gun.size) * 0.7, color: gun.color, life: 3.6, turn: homing ? 7 : 4.6, top: homing ? 105 : 88,
      target: target?.solid ? target : this.by.lock, splash: homing ? 0 : this.ship ? 3.4 : 2.6, r: 0.4,
    });
    g.effects.muzzle(pos, fwd, 0.7, gun.color);
    pilot.actor.unit.recoil(gun.mount);
    g.sound.play(homing ? 'homing' : 'missile', pos, gun.size);
  }

  /* ---- a mech up close ---- */

  private strike(aim: THREE.Vector3) {
    const { pilot, g } = this, { blade } = this.guns;
    const { lock } = this.by, near = lock && lock.center.distanceTo(pilot.center(pos)) - lock.reach < 26, dir = to.subVectors(near ? lock.center : aim, pilot.center(pos)).normalize().clone();
    if ('lunge' in pilot && this.by.mine) { // others come with their speed already
      const speed = near ? 34 : 20;
      pilot.vel.x = dir.x * speed; pilot.vel.z = dir.z * speed;
      if (!pilot.grounded) pilot.vel.y = dir.y * speed * 0.8;
      pilot.lunge = 0.28;
    }
    if (!blade.length) { this.ram = 0.34; this.rammed.clear(); if (this.by.mine) pilot.vel.multiplyScalar(1.4); g.sound.play('dash', pilot.pos, 1); return; }
    const gun = blade[this.stroke++ % blade.length]!, wait = pilot.actor.unit.strike(gun.mount);
    this.cuts.push({ gun, at: this.clock + wait, side: this.stroke % 2 });
    // The other blades follow, a little weaker.
    blade.filter((b) => b !== gun).slice(0, 2).forEach((b, i) => this.cuts.push({ gun: b, at: this.clock + pilot.actor.unit.strike(b.mount) + 0.1 * (i + 1), side: (this.stroke + i + 1) % 2 }));
    g.sound.play('swing', pilot.pos, 1);
  }

  /** The blade comes through: an arc that flies a short way and cuts everything in it. */
  private cut(gun: Gun, aim: THREE.Vector3, side: number, far = false) {
    const { pilot, g } = this, at = pilot.center(new THREE.Vector3()), dir = new THREE.Vector3().subVectors(aim, at).normalize();
    const right = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), tilt = side ? 0.35 : -1.0, across = right.applyAxisAngle(dir, tilt);
    const size = Math.min(7, 2.6 + gun.size * 0.55) * (far ? 1.5 : 1), first = this.guns.blade[0] === gun ? 1 : 0.7;
    g.shots.fire({
      mine: this.by.mine, look: 'slash', p: at.addScaledVector(dir, 2), v: dir.multiplyScalar(far ? 82 : 62), damage: gun.damage * (far ? 2.2 : first), size, color: gun.color, life: far ? 1.1 : 0.26, r: size * 0.75, pierce: true, side: across,
    });
    g.view.spark(at, 16, gun.color, 0.2);
    this.shake(far ? 0.35 : 0.16);
    g.sound.play('slash', at, 1);
  }

  /** For a build without launchers: a cut that keeps going. */
  private wave() {
    const { pilot, g } = this, gun = this.guns.blade[0]!, wait = pilot.actor.unit.strike(gun.mount);
    g.sound.play('charge', pilot.pos, 0.5);
    this.cuts.push({ gun, at: this.clock + wait, side: 1, far: true });
  }

  private doRam(dt: number) {
    const { pilot, g } = this, at = pilot.center(pos).clone();
    this.ram -= dt;
    for (const f of g.foes.live) if (f.solid && !this.rammed.has(f) && f.balls.some((b) => b.p.distanceTo(at) < b.r + 4.6)) {
      this.rammed.add(f);
      if (this.by.mine) g.strike(f, pilot.tuning.damage * 1.6, at.clone().lerp(f.center, 0.5), pilot.vel.clone().normalize(), false);
      g.effects.shockwave(new THREE.Vector3(at.x, g.world.height(at.x, at.z), at.z), 7);
      this.shake(0.4);
      g.sound.boom(at, 2);
    }
  }

  /* ---- a ship's biggest gun ---- */

  private fireProw() {
    const { g } = this, { prow } = this.guns;
    if (!prow.length) { this.broadside = 1.6; g.sound.play('charge', this.pilot.pos, 1); return; }
    for (const gun of prow) this.lances.push({ gun, age: 0, life: gun.kind === 'beam' ? 2.5 : 2.1, tick: 0 });
    g.sound.play('charge', this.pilot.pos, 1.4);
  }

  /** One second of gathering light, then a beam that melts whatever it passes over, or a row of heavy pulses. */
  private burn(l: Lance, dt: number, aim: THREE.Vector3) {
    const { g } = this, { gun } = l, CHARGE = 0.9, before = l.age;
    l.age += dt;
    this.muzzle(gun);
    const at = pos.clone(), dir = to.subVectors(aim, at).normalize().clone(), size = Math.min(4.6, gun.size), limit = 0.55, off = fwd.angleTo(dir);
    if (off > limit) dir.copy(fwd.clone().lerp(dir, limit / off).normalize());
    if (l.age < CHARGE) { g.effects.gather(at, 0.8 + size * 0.5, gun.color, l.age / CHARGE, dt); return true; }
    if (before < CHARGE) { g.sound.play('lance', at, 1); this.shake(0.5); g.effects.explode(at, 1.2 + size * 0.3, gun.color, { smoke: false }); }
    const t = (l.age - CHARGE) / (l.life - CHARGE);
    if (gun.kind !== 'beam') {
      l.tick -= dt;
      if (l.tick <= 0) {
        l.tick = 0.2;
        g.shots.fire({ mine: this.by.mine, look: 'pulse', p: at, v: dir.multiplyScalar(95), damage: gun.damage / 6, size: 3 + size, color: gun.color, life: 3, r: 2.4 + size * 0.6, pierce: true });
        g.sound.play('pulse', at, 2); this.shake(0.16);
      }
      return l.age < l.life;
    }
    const reach = g.world.layout.radius * 2, end = at.clone().addScaledVector(dir, reach), wide = 0.6 + size * 0.3, dim = gun.color.clone().multiplyScalar(0.55), k = Math.sin(Math.min(1, t * 6) * Math.PI * 0.5) * Math.min(1, (1 - t) * 5), axis = end.clone().sub(at);
    g.view.sprites.draw('beam', at, wide * (0.9 + 0.2 * Math.random()), dim, 1 - k, axis, undefined, 0.3);
    g.view.sprites.draw('beam', at, wide * 0.35, new THREE.Vector3(1, 1, 1), 1 - k, axis, undefined, 0.7);
    g.view.sprites.draw('glow', at, wide * 1.6, dim, 1 - k * 0.7);
    for (const d of [14, 40, 80]) g.view.spark(at.clone().addScaledVector(dir, d), 26, dim, 0.05);
    this.shake(dt * 1.7);
    l.tick -= dt;
    if (l.tick <= 0) {
      l.tick += 0.1;
      const part = (gun.damage * 0.1) / (l.life - CHARGE);
      for (const f of [...g.foes.live]) {
        if (!f.solid) continue;
        const hit = f.balls.find((b) => { const along = Math.max(0, to.subVectors(b.p, at).dot(dir)); return to.addScaledVector(dir, -along).length() < b.r + wide * 1.8; });
        if (hit) { if (this.by.mine) g.strike(f, part, hit.p.clone(), dir, !!hit.weak); g.effects.impact(hit.p, dir.clone().negate(), 2, gun.color); }
      }
      const land = g.world.cast(at, dir, reach);
      if (land < reach) { const p = at.clone().addScaledVector(dir, land); g.effects.explode(p, 3.4, FIRE); if (this.by.mine) g.world.blast(p, 4, part * 4); g.effects.scorch(p.setY(g.world.height(p.x, p.z)), 4, gun.color); g.sound.boom(p, 2); }
    }
    return l.age < l.life;
  }
}

import * as THREE from 'three';
import type { Blueprint } from '#engine';
import type { Craft } from '../roster.ts';
import type { Sector } from '../content/sectors.ts';
import { toughness, waveOf, type Wave } from '../content/waves.ts';
import { Arsenal, addVulcans } from './arsenal.ts';
import { Debris } from './debris.ts';
import { Effects, scatter } from './effects.ts';
import { Foes, type Foe } from './foes.ts';
import { sweepAll } from './hit.ts';
import { Input } from './input.ts';
import { board, placeBalls, type Controls, type MechPilot, type ShipPilot } from './pilot.ts';
import { Rig } from './rig.ts';
import { Shots } from './shots.ts';
import { Sound } from './sound.ts';
import { ROW, View } from './view.ts';
import { World } from './world.ts';

export type Mode = 'hangar' | 'fight' | 'paused' | 'over';

export interface Tag { p: THREE.Vector3; text: string; age: number; kind: 'hit' | 'weak' | 'heal'; drift: number }
interface Cell { p: THREE.Vector3; v: THREE.Vector3; age: number }

const STILL: Controls = { x: 0, z: 0, up: false, down: false, boost: false, dash: false, yaw: 0 };
const HEAL = new THREE.Vector3(0.3, 1, 0.6), LAMP = new THREE.Vector3(0.62, 0.64, 0.7);
const v = new THREE.Vector3();

/** The rules, and the loop that runs them. Drawing the interface is not its business. */
export class Game {
  readonly view: View;
  readonly world: World;
  readonly rig: Rig;
  readonly input: Input;
  readonly sound = new Sound();
  readonly effects: Effects;
  readonly shots: Shots;
  readonly foes: Foes;
  readonly debris: Debris;
  pilot!: MechPilot | ShipPilot;
  arsenal!: Arsenal;
  mode: Mode = 'hangar';
  /** A ship is bigger and hits harder, so everything that fights it does too. */
  harden = { hp: 1, damage: 1 };

  level = 0;
  wave: Wave = waveOf(1, 'mecha');
  score = 0;
  kills = 0;
  combo = 0;
  private comboLeft = 0;
  /** 0..100. Full, it can be spent on a few seconds of double damage. */
  sync = 0;
  /** What the guns point at, and the monster nearest to it. */
  readonly aim = new THREE.Vector3();
  lock: Foe | null = null;
  private queue: Wave['list'] = [];
  private pause = 0;
  private spawnIn = 0;
  private safe = 0;
  private cells: Cell[] = [];
  /** Things for the interface to draw. */
  tags: Tag[] = [];
  hurts: { from: THREE.Vector3; age: number }[] = [];
  /** 1 right after a hit, then falls. */
  marker = 0;
  markerWeak = false;
  /** Below 1 time runs slower. Goes back up by itself. */
  slow = 1;
  private turntable = 0;
  private overFor = 0;
  /** When the machine last blinked red. Many small hits must not make it flicker. */
  private reddened = 0;
  /** Slides the picture to the side while a panel covers part of it. */
  shift = 0;

  onMode: (m: Mode) => void = () => {};
  onBanner: (title: string, sub: string, kind?: 'warn' | 'good') => void = () => {};

  constructor(canvas: HTMLCanvasElement) {
    this.view = new View(canvas);
    this.world = new World(this.view);
    this.rig = new Rig(this.view);
    this.input = new Input(canvas);
    this.effects = new Effects(this.view);
    this.shots = new Shots(this);
    this.foes = new Foes(this);
    this.debris = new Debris(this.view, this.world, this.effects);
    this.world.onCollapse = (p) => {
      const at = new THREE.Vector3(p.x, this.world.height(p.x, p.z), p.z);
      this.effects.puff(at, 2 + p.r, 16);
      this.effects.explode(at.clone().setY(at.y + (p.top - at.y) * 0.4), 2 + p.r * 0.6);
      this.sound.boom(at, 6);
      if (at.distanceTo(this.pilot.pos) < 70) this.rig.shake(0.16);
    };
    this.input.onRelease = () => this.suspend();
  }

  private setMode(m: Mode) { this.mode = m; this.input.enabled = m === 'fight'; if (m !== 'fight') this.input.release(); this.onMode(m); }

  /** Puts a build on the pad. */
  prepare(craft: Craft, bp: Blueprint, sector: Sector) {
    const same = this.pilot && this.pilot.craft === craft && this.view.sector === sector;
    this.reset();
    this.view.setSector(sector);
    this.effects.setGround(sector.ground.colors.primary!);
    this.pilot?.dispose();
    this.pilot = board(this.view, craft, bp, craft === 'mecha' ? addVulcans : () => {});
    this.arsenal = new Arsenal(this, this.pilot);
    this.harden = craft === 'mecha' ? { hp: 1, damage: 1.2 } : { hp: 3, damage: 2.1 };
    if (!same || this.world.props.some((p) => p.falling >= 0)) this.world.build(craft, `${sector.id}-${craft}`);
    this.toPad();
    if (this.mode !== 'hangar') this.setMode('hangar');
  }

  private toPad() {
    const { pilot } = this;
    pilot.pos.set(0, this.world.height(0, 0) + (pilot.craft === 'mecha' ? 0.35 : 24), 0);
    pilot.vel.set(0, 0, 0);
    pilot.actor.yaw = 0;
    pilot.actor.unit.object.visible = true;
    placeBalls(pilot);
  }

  private reset() { this.foes.clear(); this.shots.clear(); this.debris.clear(); this.view.sprites.clear(); this.cells = []; this.tags = []; this.hurts = []; this.lock = null; this.slow = 1; }

  launch() {
    const { pilot, rig } = this;
    this.sound.start();
    this.reset();
    if (this.world.props.some((p) => p.falling >= 0)) this.world.build(pilot.craft, `${this.view.sector.id}-${pilot.craft}`);
    this.toPad();
    Object.assign(pilot, { hp: pilot.tuning.hp, energy: 100, alive: true, overdrive: 0 });
    if ('engine' in pilot) pilot.engine = 0.35;
    this.arsenal = new Arsenal(this, pilot);
    Object.assign(this, { level: 0, score: 0, kills: 0, combo: 0, sync: 0, queue: [], pause: 2.6, safe: 2 });
    // Side-on to the sun, so that the machine is lit and the sky still glows.
    rig.yaw = pilot.actor.yaw = ((this.view.sector.sun[0] - 78) * Math.PI) / 180;
    rig.pitch = pilot.craft === 'mecha' ? 0.06 : 0.16;
    rig.snap(pilot);
    this.setMode('fight');
    this.input.capture();
    this.sound.play('drive', null, 1);
    this.onBanner(pilot.bp.name, pilot.craft === 'mecha' ? '出撃 // SORTIE' : '抜錨 // WEIGH ANCHOR', 'good');
  }

  suspend() { if (this.mode === 'fight') { this.setMode('paused'); this.sound.engine(0, false); } }
  resume() { if (this.mode === 'paused') { this.setMode('fight'); this.input.capture(); } }
  toHangar() { this.reset(); this.toPad(); this.pilot.hp = this.pilot.tuning.hp; this.pilot.alive = true; this.setMode('hangar'); this.sound.engine(0, false); }

  /* ---- damage ---- */

  /** The player hits a monster. */
  strike(foe: Foe, amount: number, at: THREE.Vector3, dir: THREE.Vector3, weak: boolean) {
    if (!foe.alive) return;
    const dealt = amount * (this.pilot.overdrive > 0 ? 2 : 1) * (weak ? 2 : 1) * (0.92 + Math.random() * 0.16);
    foe.hp -= dealt;
    foe.blinkWhite();
    if (foe.state !== 'act') foe.vel.addScaledVector(dir, Math.min(14, (dealt / foe.max) * 60 / Math.sqrt(foe.kind.mass)));
    this.marker = 1; this.markerWeak = weak;
    if (this.pilot.overdrive <= 0) this.sync = Math.min(100, this.sync + (Math.min(dealt, foe.max) / this.pilot.tuning.damage) * 3.4);
    // Small hits on the same spot add up to one number.
    const near = this.tags.find((t) => t.kind !== 'heal' && t.age < 0.22 && t.p.distanceTo(at) < 2.5 + foe.kind.radius);
    if (near) { near.text = String(Number(near.text) + Math.round(dealt)); if (weak) near.kind = 'weak'; } else if (this.tags.length < 50) this.tags.push({ p: at.clone(), text: String(Math.round(dealt)), age: 0, kind: weak ? 'weak' : 'hit', drift: Math.random() - 0.5 });
    this.sound.play(weak ? 'crit' : 'hit');
    if (foe.hp <= 0) this.kill(foe);
  }

  blast(at: THREE.Vector3, r: number, amount: number, except: Foe | null) {
    for (const f of [...this.foes.live]) {
      if (f === except || !f.solid) continue;
      const near = f.balls.reduce((best, b) => Math.min(best, b.p.distanceTo(at) - b.r), Infinity);
      if (near < r) this.strike(f, amount * (1 - Math.max(0, near) / r * 0.6), at.clone().lerp(f.center, 0.5), v.subVectors(f.center, at).normalize().clone(), false);
    }
    this.world.blast(at, r * 0.8, amount * 0.5);
  }

  private kill(foe: Foe) {
    const { kind } = foe;
    this.kills++;
    this.combo++;
    this.comboLeft = 5;
    this.score += Math.round(kind.score * (1 + Math.min(20, this.combo - 1) * 0.1));
    if (kind.boss) {
      foe.go('dying');
      this.slow = 0.25;
      this.sound.play('roar', foe.pos, 2);
      this.onBanner(`${kind.name} DOWN`, `${kind.jp} 撃破`, 'good');
      for (const o of this.foes.live) if (o !== foe && o.alive && !o.kind.boss) o.calm += 4;
      return;
    }
    this.burst(foe);
    if (Math.random() < kind.drop) this.drop(foe.center, 1);
  }

  /** The last seconds of a boss. Called by the monster itself. */
  dying(foe: Foe, dt: number) {
    if (Math.random() < dt * 13) {
      const b = foe.balls[Math.floor(Math.random() * foe.balls.length)]!, at = b.p.clone().addScaledVector(scatter(), b.r);
      this.effects.explode(at, 2 + Math.random() * 2, foe.glow); this.sound.boom(at, 4); this.rig.shake(0.12);
    }
    if (foe.t > 2) { this.burst(foe); this.drop(foe.center, 4); this.rig.shake(1); this.slow = 0.35; }
  }

  private burst(foe: Foe) {
    const { kind, center } = foe, size = kind.boss ? 11 : 1.2 + kind.radius * 1.1;
    this.debris.shatter(foe.actor, foe.vel, kind.boss ? 26 : 9 + kind.radius * 2.2, foe.glow);
    this.effects.explode(center.clone(), size, foe.glow);
    if (kind.boss) for (const b of foe.balls) this.effects.explode(b.p.clone(), 4, foe.glow);
    const ground = this.world.height(center.x, center.z);
    if (center.y - ground < size * 1.5) this.effects.scorch(new THREE.Vector3(center.x, ground, center.z), size * 1.1, foe.glow);
    this.sound.boom(center, size);
    this.rig.shake(Math.max(0, 0.25 - center.distanceTo(this.pilot.pos) / 200));
    if (this.lock === foe) this.lock = null;
    foe.sleep();
  }

  /** A monster hits the player. `steady` is for beams, which hurt a little every frame. */
  wound(amount: number, from: THREE.Vector3, shake: number, steady = false) {
    const { pilot } = this;
    if (!pilot.alive || this.safe > 0 || this.mode !== 'fight') return;
    const dealt = amount * this.harden.damage * (1 + (this.level - 1) * 0.03);
    pilot.hp -= dealt;
    if (!steady || Math.random() < 0.15) {
      if (this.view.time - this.reddened > 0.3) { this.reddened = this.view.time; pilot.actor.flash(0.06, ROW.hurt); }
      this.hurts.push({ from: from.clone(), age: 0 });
      this.sound.play('hurt', null, 0.6 + Math.min(1, dealt / pilot.tuning.hp * 6));
      this.effects.impact(pilot.center(v).clone(), scatter(), 1.4, new THREE.Vector3(1, 0.5, 0.2));
    }
    this.rig.shake(shake);
    if (pilot.hp <= 0) this.fall();
  }

  private fall() {
    const { pilot } = this;
    pilot.hp = 0; pilot.alive = false;
    this.debris.shatter(pilot.actor, pilot.vel, pilot.craft === 'mecha' ? 15 : 24, new THREE.Vector3(1, 0.45, 0.1));
    pilot.actor.unit.object.visible = false;
    const c = pilot.center(new THREE.Vector3());
    for (let i = 0; i < 6; i++) this.effects.explode(c.clone().addScaledVector(scatter(), pilot.size.length() * 0.22), pilot.craft === 'mecha' ? 3.5 : 8);
    this.sound.boom(c, 9); this.sound.play('over');
    this.rig.shake(1);
    this.slow = 0.2; this.overFor = 0;
    this.onBanner('SIGNAL LOST', '通信途絶', 'warn');
  }

  /* ---- repair cells ---- */

  private drop(at: THREE.Vector3, n: number) { for (let i = 0; i < n; i++) this.cells.push({ p: at.clone(), v: scatter(0.3).multiplyScalar(n > 1 ? 14 : 7), age: 0 }); }

  private gatherCells(dt: number) {
    const { pilot, world, view: { sprites } } = this, c = pilot.center(new THREE.Vector3()), pull = pilot.craft === 'mecha' ? 14 : 60;
    this.cells = this.cells.filter((o) => {
      o.age += dt;
      const to = v.subVectors(c, o.p), d = to.length(), hover = world.height(o.p.x, o.p.z) + 2.2;
      if (d < pull && o.age > 0.5 && pilot.alive) o.v.lerp(to.normalize().multiplyScalar(46), 1 - Math.exp(-6 * dt));
      else { o.v.multiplyScalar(Math.exp(-2 * dt)); o.v.y += (hover - o.p.y) * 9 * dt - (o.p.y > hover ? 4 * dt : 0); }
      o.p.addScaledVector(o.v, dt);
      if (d < (pilot.craft === 'mecha' ? 3.4 : 11) && o.age > 0.4 && pilot.alive) {
        const heal = Math.round(Math.min(pilot.tuning.hp - pilot.hp, pilot.tuning.hp * 0.16));
        pilot.hp += heal; pilot.energy = 100;
        if (heal) this.tags.push({ p: c.clone(), text: `+${heal}`, age: 0, kind: 'heal', drift: 0 });
        this.sound.play('pickup');
        this.effects.shockwave(new THREE.Vector3(c.x, Math.max(pilot.pos.y, world.height(c.x, c.z)), c.z), 5, HEAL, 0.4);
        this.view.spark(c, 24, HEAL, 0.4);
        return false;
      }
      const beat = 0.5 + 0.5 * Math.sin(o.age * 6);
      sprites.draw('orb', o.p, 0.8, HEAL); sprites.draw('glow', o.p, 1.8 + beat * 0.6, HEAL, 0.35);
      sprites.draw('beam', o.p, 0.16, HEAL, 0.45, { x: 0, y: 16, z: 0 });
      return o.age < 40;
    });
  }

  /* ---- aiming ---- */

  /** Monsters in front of the camera, best first, for a salvo to spread over. */
  marks(n: number): Foe[] {
    const { eye, dir } = this.rig;
    return this.foes.live.filter((f) => f.solid).map((f) => ({ f, a: dir.angleTo(v.subVectors(f.center, eye)) - (f === this.lock ? 1 : 0) })).filter((x) => x.a < 0.75).sort((a, b) => a.a - b.a).slice(0, n).map((x) => x.f);
  }

  private takeAim() {
    const { rig: { eye, dir }, pilot, foes, world } = this, far = world.layout.radius * 1.9, near = eye.distanceTo(pilot.center(v)) + (pilot.craft === 'mecha' ? 5 : 16);
    let best: Foe | null = null, least = pilot.craft === 'mecha' ? 0.085 : 0.07;
    for (const f of foes.live) {
      if (!f.solid) continue;
      const to = v.subVectors(f.center, eye), d = to.length();
      if (d > far || d < near * 0.6) continue;
      const a = dir.angleTo(to) - Math.atan(f.kind.radius / d) * 0.8 - (f === this.lock ? 0.03 : 0);
      if (a < least) { least = a; best = f; }
    }
    this.lock = best;
    const end = eye.clone().addScaledVector(dir, far), from = eye.clone().addScaledVector(dir, near), speed = 140;
    let t = world.cast(from, dir, far) + near, on: Foe | null = null;
    for (const f of foes.live) { if (!f.solid) continue; const h = sweepAll(from, end, f.balls); if (h && h.t * (far - near) + near < t) { t = h.t * (far - near) + near; on = f; } }
    if (on) { this.lock = on; this.aim.copy(eye).addScaledVector(dir, t); }
    else if (best) this.aim.copy(best.center);
    else { this.aim.copy(eye).addScaledVector(dir, Math.max(t, near + 4)); return; }
    this.aim.addScaledVector(this.lock!.vel, (this.aim.distanceTo(pilot.pos) / speed) * 0.9);
  }

  /* ---- waves ---- */

  private runWaves(dt: number) {
    const { foes } = this;
    if (this.queue.length || foes.live.length) {
      this.spawnIn -= dt;
      if (this.queue.length && this.spawnIn <= 0 && foes.live.length < this.wave.crowd) {
        const id = this.queue.shift()!, f = foes.spawn(id, foes.place(id));
        f.hp = f.max = Math.round(f.max * toughness(this.level));
        this.spawnIn = f.kind.boss ? 3.5 : 0.45;
      }
      return;
    }
    if (this.pause <= 0) {
      this.pause = 4.5;
      if (this.level > 0) { this.score += this.level * 250; this.onBanner(`WAVE ${this.level} CLEAR`, `+${this.level * 250}`, 'good'); this.pilot.hp = Math.min(this.pilot.tuning.hp, this.pilot.hp + this.pilot.tuning.hp * 0.12); }
    }
    this.pause -= dt;
    if (this.pause <= 0) {
      this.wave = waveOf(++this.level, this.pilot.craft);
      this.queue = [...this.wave.list];
      this.spawnIn = 0;
      this.pause = 0;
      this.sound.play(this.wave.boss ? 'roar' : 'wave', null, 1.2);
      if (this.wave.boss) this.onBanner('WARNING', this.wave.boss === 'wyrm' ? '天竜 接近 // WYRM' : '巨神獣 接近 // COLOSSUS', 'warn'); else this.onBanner(`WAVE ${this.level}`, `第${this.level}波 // ${this.wave.list.length} HOSTILES`);
    }
  }
  get left() { return this.queue.length + this.foes.live.length; }

  /* ---- the frame ---- */

  step(real: number) {
    const { mode, view, pilot } = this;
    if (!pilot) return;
    if (mode === 'paused') { this.draw(0); return; }
    this.slow = Math.min(1, this.slow + real * 0.55);
    const dt = real * this.slow;
    if (mode === 'hangar') { this.showroom(dt); this.draw(dt); return; }
    this.fight(dt, real);
    this.world.update(dt);
    this.shots.update(dt);
    this.debris.update(dt);
    this.gatherCells(dt);
    this.sound.listen(view.camera, pilot.craft === 'mecha' ? 38 : 80);
    this.draw(dt);
    this.input.settle();
  }

  private showroom(dt: number) {
    const { pilot, view } = this;
    this.turntable += dt * 0.22;
    const ship = pilot.craft === 'dreadnought';
    pilot.arms.L = pilot.arms.R = 0;
    if (ship) { pilot.pos.y = 24 + Math.sin(view.time * 0.5) * 0.7; pilot.throttle = 0.35; pilot.actor.pose.attitude = [Math.sin(view.time * 0.31), 0, Math.sin(view.time * 0.23) * 1.6]; }
    else pilot.move(dt, STILL, this.world, v.set(0, pilot.pos.y + pilot.size.y * 0.72, 60));
    pilot.pos.x = pilot.pos.z = 0;
    pilot.events = [];
    pilot.actor.update(dt, view.time, { deploy: 0, aim: null, throttle: pilot.throttle, power: 1, idle: true });
    const r = pilot.size.length() * 0.5, tall = pilot.pos.y + (ship ? 0 : pilot.size.y * 0.47);
    this.rig.orbit(new THREE.Vector3(0, tall, 0), r * (ship ? 2.6 : 3.1), this.turntable + 0.5, r * (ship ? 0.75 : 0.12), this.world, this.shift);
  }

  private fight(dt: number, real: number) {
    const { pilot, input, rig, arsenal, world, view, effects, sound } = this, mech = pilot.craft === 'mecha';
    this.safe -= dt; this.marker = Math.max(0, this.marker - real * 5);
    if ((this.comboLeft -= dt) <= 0) this.combo = 0;
    this.tags = this.tags.filter((t) => (t.age += dt) < 0.9);
    this.hurts = this.hurts.filter((h) => (h.age += dt) < 1);
    const l = input.look(real);
    rig.turn(l.yaw, l.pitch);
    if (input.hit('Escape', 'KeyP')) { this.suspend(); return; }
    if (input.hit('KeyM')) sound.mute();

    if (pilot.alive) {
      if (input.hit('KeyQ') && this.sync >= 100) { this.sync = 0; pilot.overdrive = 9; pilot.energy = 100; sound.play('drive', null, 1.4); rig.shake(0.4); effects.explode(pilot.center(new THREE.Vector3()), mech ? 4 : 10, view.palette.color('glow'), { smoke: false }); this.onBanner('OVERDRIVE', '限界突破', 'good'); }
      if (pilot.overdrive > 0) { pilot.overdrive -= dt; if (Math.random() < dt * 40) { const c = pilot.center(new THREE.Vector3()); view.sprites.emit('spark', c.addScaledVector(scatter(), pilot.size.y * 0.5), { size: 0.12, color: view.palette.color('glow'), life: 0.5, vel: { x: 0, y: 12, z: 0 }, gravity: -10 }); } }
      const dash = input.hit('ShiftLeft', 'ShiftRight'), before = pilot.actor.yaw;
      if (dash) this.safe = Math.max(this.safe, mech ? 0.22 : 0);
      pilot.move(dt, { x: input.axis('KeyA', 'KeyD'), z: input.axis('KeyS', 'KeyW'), up: input.held('Space'), down: input.held('KeyC'), boost: input.held('ShiftLeft', 'ShiftRight'), dash, yaw: rig.yaw }, world, this.aim);
      // The view comes along when a ship turns.
      if (!mech) rig.turn(pilot.actor.yaw - before, 0);
      this.react();
      rig.follow(pilot, dt, world);
      this.takeAim();
      pilot.actor.update(dt, view.time, { deploy: 1, aim: this.aim, throttle: pilot.throttle, power: pilot.overdrive > 0 ? 1.6 : 1, idle: true });
      placeBalls(pilot);
      arsenal.update(dt, { main: input.held('Mouse0', 'KeyJ'), salvo: input.hit('Mouse2', 'KeyR'), melee: input.hit('KeyE', 'KeyF') }, this.aim);
      this.wash(dt);
      sound.engine(pilot.throttle, !mech);
    } else {
      sound.engine(0, false);
      this.overFor += real;
      rig.orbit(pilot.center(new THREE.Vector3()), pilot.camera.distance * 2.2, rig.yaw + Math.PI + this.overFor * 0.12, pilot.camera.distance * 0.7, world);
      if (this.overFor > 2.8 && this.mode === 'fight') this.setMode('over');
    }
    this.foes.update(dt);
    if (pilot.alive) this.runWaves(dt);
  }

  /** Dust, noise and shaking for what the player's machine does. */
  private react() {
    const { pilot, effects, sound, rig, view } = this, c = view.palette.color('glow');
    for (const e of pilot.events) {
      if (e.kind === 'step') { sound.play('step', pilot.pos, 0.5 + e.force * 0.4); effects.puff(pilot.pos, 0.9, 3); rig.shake(0.035 * e.force); }
      else if (e.kind === 'land') { sound.play('land', pilot.pos, 0.6 + e.force); effects.shockwave(pilot.pos, 3 + e.force * 6); rig.shake(0.12 + e.force * 0.3); }
      else if (e.kind === 'jump') { sound.play('jump', pilot.pos, 1); effects.puff(pilot.pos, 1.8, 9); }
      else {
        sound.play('dash', pilot.pos, e.force); rig.shake(0.08);
        const back = pilot.vel.clone().normalize(), p = pilot.center(new THREE.Vector3());
        view.sprites.emit('ring', p.clone().addScaledVector(back, -2), { size: pilot.scale * 0.5, grow: 2, color: c, life: 0.28 });
        for (let i = 0; i < 12; i++) view.sprites.emit('spark', p.clone().addScaledVector(scatter(), pilot.scale * 0.5), { size: 0.12, color: c, life: 0.3, vel: back.clone().multiplyScalar(-20 - Math.random() * 26) });
        if (pilot.grounded) effects.puff(pilot.pos, 2, 8);
      }
    }
    pilot.events = [];
  }

  /** Thrusters stir up what lies under them. */
  private wash(dt: number) {
    const { pilot, world, effects } = this, h = world.height(pilot.pos.x, pilot.pos.z), low = pilot.pos.y - h;
    if (pilot.craft === 'mecha') {
      if ((pilot.boosting || (!pilot.grounded && pilot.throttle > 0.9)) && low < 7 && Math.random() < dt * 34) effects.puff(v.set(pilot.pos.x, h, pilot.pos.z), 1.5, 2);
    } else if (low < 20 && Math.random() < dt * 16) effects.puff(v.set(pilot.pos.x + (Math.random() - 0.5) * 12, h, pilot.pos.z + (Math.random() - 0.5) * 20), 3, 3);
  }

  private draw(dt: number) {
    const { pilot, view, foes, mode } = this, lights = pilot.actor.unit.object.visible ? pilot.actor.lights() : [];
    for (const f of foes.live) lights.push(...f.actor.lights());
    // The camera carries a lamp, or a dark machine in front of a dark town would be a hole in the picture.
    const lamp = pilot.center(new THREE.Vector3()), to = new THREE.Vector3().setFromMatrixPosition(view.camera.matrixWorld).sub(lamp).normalize();
    lights.push({ pos: lamp.addScaledVector(to, pilot.scale * 2.2).setY(lamp.y + pilot.scale * 1.3), radius: pilot.scale * 5.5, color: LAMP });
    const focus = mode === 'hangar' ? pilot.center(new THREE.Vector3()) : pilot.center(new THREE.Vector3()).addScaledVector(this.rig.dir, pilot.scale * 6);
    const shade = mode === 'hangar' ? pilot.size.length() * 0.75 : pilot.scale * 14;
    view.render(dt, { lights, focus, shade, scale: pilot.scale, power: pilot.overdrive > 0 ? 1.6 : 1, selected: this.lock?.index ?? 0 });
  }
}

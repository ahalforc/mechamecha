import * as THREE from 'three';
import type { Game } from './game.ts';
import { onFoot } from './hull.ts';
import { clamp, damp } from './pilot.ts';

/** Seconds of pushing against the ceiling before a machine leaves the ground behind, and seconds of climbing until the drive has what it needs. */
const PUSH = 0.9, SPOOL = 7;
/** From this high up a climb counts, and only from here can anybody jump. */
export const CLEAR = 170;
/** Metres per second close to the ground, what each metre of height adds, and the most there is. */
const PACE = 36, MORE = 0.21, MOST = 430;
/** Seconds that the way between two suns takes at least, and that it takes to get into it and out of it. */
const WAY = 3.4, IN = 1.3, OUT = 0.9;
const { sin, cos, atan2, hypot, min, max, PI, exp } = Math;
const HOT = new THREE.Vector3(1, 0.45, 0.12), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();

export interface Stick { x: number; z: number; up: boolean; down: boolean; boost: boolean }

/**
 * Everything above the roofs. Machines that fight are held down by their ceiling, but whoever keeps pushing gets through
 * it, up out of the air, and around the planet. High enough, the jump drive loads. The autopilot brings people back to
 * the front in one long arc.
 */
export class Flight {
  /** `off` leaves the machine to itself, `free` flies where the player looks, `hop` is the way to the front, and `warp` the one to another planet. */
  mode: 'off' | 'free' | 'hop' | 'warp' = 'off';
  /** 0..1: how close it is to breaking through, and how full the jump drive is. */
  push = 0;
  spool = 0;
  /** 0..1, the glow of coming back into the air. */
  heat = 0;
  /** Seconds in this mode. */
  t = 0;
  private route: { from: THREE.Vector3; to: THREE.Vector3; low: number; land: number; top: number; long: number } | null = null;
  private asked = false;
  private out = 0;
  private target = '';

  constructor(private g: Game) {}

  get on() { return this.mode !== 'off'; }
  get ready() { return this.mode === 'free' && this.spool >= 1; }
  /** Metres above the ground, or above the water. */
  get high() { const { pilot: { pos }, world } = this.g; return pos.y - world.surface(pos.x, pos.z); }
  /** Nobody gets further away than this. */
  get top() { return this.g.view.orb.globe.radius * 1.55; }
  /** 0..1 on the way into the tunnel and out of it. */
  private get veil() { return this.mode !== 'warp' ? 0 : this.out ? max(0, 1 - (this.t - this.out) / OUT) : min(1, this.t / IN); }

  stop() { this.mode = 'off'; this.push = this.t = this.out = 0; this.route = null; this.g.view.sky.warp = 0; this.g.view.orb.hidden = false; }
  clear() { this.stop(); this.spool = this.heat = 0; }
  private go(mode: Flight['mode']) { this.mode = mode; this.t = this.out = 0; this.g.pilot.grounded = false; }

  /** Moves the machine, unless it does that itself. Returns true if so. */
  update(dt: number, c: Stick): boolean {
    const { g } = this, { pilot } = g;
    this.t += dt;
    if (this.mode === 'off') {
      const up = c.up && !pilot.grounded && this.high > pilot.ceiling - 9;
      this.push = up ? this.push + dt / PUSH : max(0, this.push - dt * 2);
      this.heat = damp(this.heat, 0, 3, dt);
      if (this.push < 1) return false;
      this.push = 0;
      this.go('free');
      pilot.vel.y = max(pilot.vel.y, 40);
      g.sound.play('launch', null, 1.2); g.rig.shake(0.5); g.rig.push(a.set(0, -14, 0));
      const at = pilot.center(new THREE.Vector3());
      g.effects.shockwave(at, pilot.scale * 5, pilot.coat.color('glow'), 0.6);
      g.view.sprites.emit('ring', at, { size: pilot.scale, grow: 5, color: pilot.coat.color('glow'), life: 0.5 });
    }
    if (this.mode === 'free') this.free(dt, c); else if (this.mode === 'hop') this.arc(dt); else this.warp(dt);
    pilot.energy = min(100, pilot.energy + 30 * dt); pilot.spent = false;
    return true;
  }

  /** The speed that somebody this high can have. Up there it is a long way to anywhere. */
  private pace(y: number) { return min(MOST, PACE + max(0, y) * MORE); }

  private free(dt: number, c: Stick) {
    const { g } = this, { pilot, rig, world } = g, { pos, vel } = pilot, R = world.globe.radius, { air } = world.globe.planet, heavy = pilot.craft === 'dreadnought' || pilot.craft === 'dreadmech';
    const fast = this.pace(pos.y) * (c.boost ? 1.75 : 1) * (heavy ? 0.85 : 1), { dir } = rig, wish = a.copy(dir).multiplyScalar(c.z);
    wish.x -= cos(rig.yaw) * c.x; wish.z += sin(rig.yaw) * c.x;
    wish.y += (c.up ? 1 : 0) - (c.down ? 1 : 0);
    if (wish.lengthSq() > 1) wish.normalize();
    wish.multiplyScalar(fast);
    // In the air things come down by themselves. Further up they stay where they are.
    const idle = !c.up && !c.down && Math.abs(c.z) + Math.abs(c.x) < 0.1, heavyAir = max(0, 1 - pos.y / max(260, air.high));
    if (idle) wish.y -= 16 * heavyAir;
    const grip = (idle ? 0.9 : 1.9) * (heavy ? 0.7 : 1);
    vel.lerp(wish, 1 - exp(-grip * dt));
    if (pos.y > this.top - 200 && vel.y > 0) vel.y *= clamp((this.top - pos.y) / 200, 0, 1);
    const k = R / (R + max(0, pos.y));
    pos.x += vel.x * k * dt; pos.z += vel.z * k * dt; pos.y += vel.y * dt;

    const climbing = pos.y > CLEAR && (vel.y > 8 || pos.y > this.top - 230);
    const before = this.spool;
    this.spool = clamp(this.spool + (climbing ? dt / SPOOL * (c.boost ? 1.2 : 1) : pos.y < CLEAR ? -dt * 0.5 : 0), 0, 1);
    if (before < 1 && this.spool >= 1) { g.sound.play('spooled', null, 1); g.onBanner('FTL READY', '跳躍準備完了 // JUMP DRIVE CHARGED', 'good'); }

    // Coming down fast into thick air makes it glow.
    const plunge = air.thick * clamp((-vel.y - 60) / 120, 0, 1) * clamp((air.high * 1.5 - pos.y) / 120, 0, 1) * clamp(pos.y / 90, 0, 1);
    this.heat = damp(this.heat, plunge, 2.4, dt);
    if (this.heat > 0.05) { rig.shake(this.heat * dt * 1.3); this.burn(dt); }

    const floor = world.surface(pos.x, pos.z), low = floor + (onFoot(pilot.craft) ? 0.3 : -pilot.box.min.y + 4);
    if (pos.y < low) { pos.y = low; vel.y = max(0, vel.y); }
    pilot.throttle = damp(pilot.throttle, idle ? 0.35 : c.boost ? 1.45 : 1.1, 5, dt);
    this.pose(dt, this.course(dt, idle));
    // Low enough and not on the way up: its own legs and wings take over again.
    if (this.high < pilot.ceiling - 10 && vel.y < 6 && !c.up) { this.mode = 'off'; this.push = 0; vel.multiplyScalar(min(1, 40 / (vel.length() + 1))); if ('engine' in pilot) pilot.engine = 0.35; }
  }

  /** Which way the machine faces. Ships take their time. */
  private course(dt: number, idle: boolean) {
    const { pilot, rig: { yaw } } = this.g, { actor, vel } = pilot, foot = onFoot(pilot.craft), goal = !foot && !idle && hypot(vel.x, vel.z) > 20 ? atan2(vel.x, vel.z) : yaw, off = ((((goal - actor.yaw) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI;
    return actor.yaw + off * (1 - exp(-(pilot.craft === 'dreadmech' ? 3 : foot ? 12 : 1.6) * dt));
  }

  private pose(dt: number, yaw: number) { const { pilot, aim } = this.g; pilot.boosting = true; pilot.carry(dt, yaw, aim); }

  /** Fire around whatever falls out of the sky. */
  private burn(dt: number) {
    const { g } = this, { pilot } = g, c = pilot.center(b), s = pilot.scale * (pilot.craft === 'exo' ? 1.1 : 1), back = n.copy(pilot.vel).normalize().multiplyScalar(-1);
    for (let i = 0; i < 3; i++) if (Math.random() < dt * 60 * this.heat) g.view.sprites.emit('fire', { x: c.x + (Math.random() - 0.5) * s * 1.6 - back.x * s, y: c.y - back.y * s, z: c.z + (Math.random() - 0.5) * s * 1.6 - back.z * s }, { size: s * 0.5, grow: 1.8, color: HOT, life: 0.4, vel: { x: pilot.vel.x + back.x * 40, y: pilot.vel.y + back.y * 40, z: pilot.vel.z + back.z * 40 } });
    g.view.spark(c, s * 8, HOT.clone().multiplyScalar(this.heat * 0.7), 0.06);
  }

  /* ---- the way to the front ---- */

  /** Off to where the kaiju are, in one arc. */
  hop() {
    const { g } = this, { pilot, view: { orb } } = g, { globe } = orb, foot = onFoot(pilot.craft), from = orb.chart.toPlanet(pilot.pos, new THREE.Vector3()), low = from.length() - globe.radius, turn = g.me * 2.4, r = pilot.craft === 'dreadmech' ? 26 : foot ? 16 : 34;
    const x = sin(turn) * r, z = cos(turn) * r, to = globe.charts[g.base]!.dir(x, z), arc = globe.charts[g.base]!.arc(from.clone().normalize(), to), land = globe.heightAt(g.base, x, z) + (foot ? 9 : max(40, 32 - pilot.box.min.y));
    this.route = { from: from.normalize(), to, low, land, top: clamp(arc * 0.3, 70, 560), long: 2.4 + arc / 420 };
    this.push = 0;
    this.go('hop');
    g.sound.play('launch', null, 1);
  }
  /** 0..1, how far along. */
  get way() { return this.route ? min(1, this.t / this.route.long) : 0; }

  private arc(dt: number) {
    const { g, route } = this, { pilot, view: { orb }, rig } = g;
    if (!route) { this.stop(); return; }
    const at = (t: number, to: THREE.Vector3) => {
      const k = min(1, t / route.long), s = k * k * (3 - 2 * k), angle = route.from.angleTo(route.to), w = sin(angle);
      if (w < 1e-5) to.copy(route.to); else to.copy(route.from).multiplyScalar(sin((1 - s) * angle) / w).addScaledVector(route.to, sin(s * angle) / w);
      return to.normalize().multiplyScalar(orb.globe.radius + route.low + (route.land - route.low) * s + route.top * sin(PI * s) ** 0.8);
    };
    const now = at(this.t, new THREE.Vector3());
    g.follow(now);
    orb.chart.toMap(now, a);
    orb.chart.toMap(at(this.t - 0.06, n), b);
    pilot.vel.subVectors(a, b).divideScalar(0.06).clampLength(0, 700);
    pilot.pos.copy(a);
    const { vel } = pilot, k = this.way, goal = hypot(vel.x, vel.z) > 8 ? atan2(vel.x, vel.z) : rig.yaw, off = ((((goal - rig.yaw) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI;
    rig.turn(off * (1 - exp(-2.6 * dt)), (((onFoot(pilot.craft) ? 0.08 : 0.16) + 0.42 * sin(PI * min(1, k * 1.15))) - rig.pitch) * (1 - exp(-2.2 * dt)));
    pilot.throttle = damp(pilot.throttle, k < 0.6 ? 1.4 : 0.6, 4, dt);
    this.heat = damp(this.heat, orb.planet.air.thick * clamp((-vel.y - 60) / 90, 0, 1) * 0.8, 3, dt);
    if (this.heat > 0.05) this.burn(dt);
    this.pose(dt, rig.yaw);
    if (k < 1) return;
    this.stop();
    vel.set(0, -14, 0);
    if ('engine' in pilot) pilot.engine = 0.35;
    if (g.front.n) g.sound.play('ready');
  }

  /* ---- the way to another planet ---- */

  jump(planet: string) {
    const { g } = this;
    this.target = planet; this.asked = false; this.spool = 0;
    this.go('warp');
    g.sound.play('jump_in', null, 1.4);
  }

  private warp(dt: number) {
    const { g, veil } = this, { pilot, view: { sky, orb }, rig } = g;
    sky.warp = veil;
    // What is outside goes away while nobody can see it, and something else comes in its place.
    orb.hidden = veil >= 1;
    pilot.vel.multiplyScalar(exp(-2 * dt));
    pilot.throttle = 1.5;
    rig.shake(dt * (this.out ? 0.6 : 0.35 + veil * 0.9));
    rig.stretch = this.out ? 0 : 0.3 + veil * 0.7;
    const c = pilot.center(b), { dir } = rig, s = pilot.scale;
    if (Math.random() < dt * 50) g.view.sprites.emit('spark', { x: c.x + (Math.random() - 0.5) * s * 4 + dir.x * s * 6, y: c.y + (Math.random() - 0.5) * s * 4 + dir.y * s * 6, z: c.z + (Math.random() - 0.5) * s * 4 + dir.z * s * 6 }, { size: s * 0.03, color: a.set(0.6, 0.75, 1), life: 0.4, vel: { x: -dir.x * 260, y: -dir.y * 260, z: -dir.z * 260 } });
    this.pose(dt, rig.yaw);
    if (veil >= 1 && !this.asked) { this.asked = true; g.arrived = false; g.link.jump(this.target); }
    if (this.asked && !this.out && this.t > IN + WAY && g.arrived && orb.progress >= 1) {
      this.out = this.t;
      this.emerge();
      g.sound.play('jump_out', null, 1.5); rig.shake(0.8);
      g.onArrive();
      if (orb.planet.id !== this.target) g.onNews('There was no room for you over there. The jump brought you back.', 'warn');
    }
    // Somewhere on the way the line may have died. Then this goes on until it is back.
    if (this.out && this.t - this.out > OUT) { this.go('free'); sky.warp = 0; rig.stretch = 0; }
  }

  /** High above the front, with the whole planet in view. */
  private emerge() {
    const { g } = this, { pilot, rig, view: { orb, look } } = g;
    g.take(g.base);
    // The sun is behind the camera, so that what lies ahead is in the light.
    rig.yaw = ((look.lightYaw + 180) * PI) / 180; rig.pitch = 1;
    const back = orb.globe.radius * 0.42;
    pilot.pos.set(-sin(rig.yaw) * back, orb.globe.radius * 0.85, -cos(rig.yaw) * back);
    pilot.vel.set(sin(rig.yaw) * 60, -30, cos(rig.yaw) * 60);
    pilot.actor.yaw = pilot.heading = rig.yaw;
    pilot.actor.unit.snap();
    rig.snap(pilot);
  }
}

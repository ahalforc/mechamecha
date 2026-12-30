import * as THREE from 'three';
import { HAZARDS, type HazardSpec } from '../content/hazards.ts';
import type { Weather } from '../net/protocol.ts';
import type { Game } from './game.ts';
import { onFoot } from './hull.ts';
import { clamp, damp } from './pilot.ts';
import { lightning } from './ray.ts';

/** No storm reaches higher than this, and weather alone never takes the last of a hull. */
const TOP = 230, FLOOR = 0.06;
const { sin, cos, max, min } = Math;
const BOLT = new THREE.Vector3(0.7, 0.85, 1), EMBER = new THREE.Vector3(1, 0.4, 0.1), a = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Vector3();
/** What falls: how many pieces around the camera, how fast, how big, and how long a streak it draws. */
const FALL: Record<Exclude<HazardSpec['fall'], 'none'>, { n: number; box: number; down: number; drift: number; size: number; streak: number }> = {
  rain: { n: 420, box: 46, down: 58, drift: 1, size: 0.035, streak: 0.045 },
  snow: { n: 460, box: 40, down: 7, drift: 2.4, size: 0.13, streak: 0 },
  dust: { n: 170, box: 70, down: 1, drift: 3.4, size: 0.1, streak: 0.09 },
  ash: { n: 260, box: 44, down: 4, drift: 1.6, size: 0.14, streak: 0 },
  mote: { n: 220, box: 44, down: -1.4, drift: 1, size: 0.16, streak: 0 },
};
/** The same numbers every time, one row for each piece. */
const SEEDS = Array.from({ length: 480 }, (_, i) => { const r = (k: number) => { const v = sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; return [r(1), r(2), r(3), r(4)] as const; });

/** The storm over the front, as this page feels it. When it comes and where it strikes is up to the server. */
export class Climate {
  now: Weather = { hazard: 'bolts', stage: 'calm', left: 99 };
  /** 0..1, how much of it there is where the camera is. */
  k = 0;
  /** Something is between the own machine and the sky. */
  sheltered = false;
  /** Up to the knees in something that no hull is made for. */
  bath = false;
  /** Share of the hull that goes per second right now, for the interface. */
  sting = 0;
  readonly wind = new THREE.Vector3();
  private flash = 0;
  private looked = 0;
  /** Seconds without spores after a dash. */
  private clean = 0;
  private thunder = 4;
  private color = new THREE.Vector3();

  constructor(private g: Game) {}
  get spec() { return HAZARDS[this.now.hazard]; }
  get storm() { return this.now.stage === 'storm'; }

  /** `fresh` is another planet, where nobody has heard of the last storm. */
  hear(w: Weather, fresh = false) {
    if (fresh) { this.k = this.flash = this.sting = 0; this.now = { ...w, stage: 'calm' }; }
    const before = this.now;
    this.now = { ...w };
    const { g, spec } = this, col = new THREE.Color(spec.color);
    this.color.set(col.r, col.g, col.b);
    if (before.stage === w.stage || !g.close) return;
    if (w.stage === 'warn') { g.onBanner(spec.name, `${spec.jp} 接近 // IN ${Math.round(w.left)} SECONDS`, 'warn'); g.onNews(`${spec.name}: ${spec.advice}.`, 'warn'); g.sound.play('alarm', null, 1); }
    if (w.stage === 'calm' && before.stage === 'storm') g.onNews(`The ${HAZARDS[before.hazard].name.toLowerCase()} is over`, 'good');
  }

  strike(from: THREE.Vector3, to: THREE.Vector3) {
    const { g } = this, near = clamp(1 - to.distanceTo(g.view.camera.position) / 260, 0, 1);
    for (const wide of [1.1, 0.45]) lightning(g, from, to, BOLT, 0.22, wide);
    g.view.spark(to, 60, BOLT, 0.2);
    this.flash = max(this.flash, 0.25 + near * 0.6);
  }

  /** Speeds of the air on the machine and what it does to the hull. Call before it moves. */
  press(dt: number, out: boolean) {
    const { g, spec } = this, { pilot, world, link } = g, { pos } = pilot, high = pos.y - world.surface(pos.x, pos.z), power = this.k * clamp((TOP - pos.y) / 60, 0, 1);
    if ((this.looked -= dt) <= 0) {
      this.looked = 0.3;
      const at = pilot.center(c), roof = (d: THREE.Vector3, far: number) => world.cast(a.copy(at).addScaledVector(d, pilot.scale * 0.8), d, far, 1) < far - 0.6, tall = pos.y + pilot.size.y;
      this.sheltered = this.now.hazard === 'flare' ? g.view.orb.noon < 0.02 || roof(g.view.orb.outlook.sun, 90) : roof(up, 50) || world.near(pos.x, pos.z).some((o) => o.falling < 0 && o.top > tall + 1 && world.gap(o, pos.x, pos.z) < pilot.scale * 0.9);
    }
    if ('dashing' in pilot && pilot.dashing > 0) this.clean = 3;
    this.clean -= dt;
    // The wind turns slowly, in the same way for everybody.
    const way = link.time * 0.021 + sin(link.time * 0.13) * 0.5, gust = 0.65 + 0.35 * sin(link.time * 0.9) * sin(link.time * 0.37 + 1);
    this.wind.set(sin(way), 0, cos(way)).multiplyScalar(spec.wind * power * gust);
    this.sting = 0; this.bath = false;
    if (!out || !pilot.alive) return;
    const hold = pilot.craft === 'dreadmech' ? (pilot.grounded ? 0.01 : 0.15) : pilot.grounded ? (pilot.craft === 'exo' ? 0.16 : 0.05) : pilot.craft === 'dreadnought' ? 0.2 : pilot.craft === 'exo' ? 0.75 : 0.5;
    pos.x += this.wind.x * hold * dt; pos.z += this.wind.z * hold * dt;
    const safe = this.sheltered || (this.now.hazard === 'spores' && (high > 32 || this.clean > 0));
    this.sting = safe || power < 0.1 ? 0 : spec.burn * power;
    // Seas of acid and of lava, whatever the weather.
    const { liquid } = g.view.orb.planet;
    if ((liquid === 'lava' || liquid === 'acid') && high < 1.6 && world.floods(pos.x, pos.z) && onFoot(pilot.craft)) {
      this.bath = true; this.sting += liquid === 'lava' ? 0.07 : 0.035;
      if (Math.random() < dt * 24) g.view.sprites.emit(liquid === 'lava' ? 'fire' : 'smoke', { x: pos.x + (Math.random() - 0.5) * pilot.scale, y: pos.y + 0.6, z: pos.z + (Math.random() - 0.5) * pilot.scale }, { size: pilot.scale * 0.22, grow: 2, color: liquid === 'lava' ? EMBER : this.fume, life: 0.6, vel: { x: 0, y: 6, z: 0 } });
    }
    if (this.sting) pilot.hp = max(min(pilot.hp, pilot.tuning.hp * FLOOR), pilot.hp - this.sting * pilot.tuning.hp * dt);
  }
  private fume = new THREE.Vector3(0.5, 0.7, 0.25);
  /** What the sky does to the way energy comes back. */
  get charge() { return 1 + (this.spec.charge - 1) * this.k; }

  update(dt: number) {
    const { g, spec, now } = this, { view, world } = g, { position: eye } = view.camera, { sprites } = view, t = g.link.time || view.time;
    now.left -= dt;
    const here = g.flight.mode === 'warp' ? 0 : clamp((560 - this.away()) / 200, 0, 1), goal = now.stage === 'storm' ? here : now.stage === 'warn' ? 0.3 * here * clamp(1 - now.left / 8, 0, 1) : 0;
    this.k = damp(this.k, goal, goal > this.k ? 0.55 : 0.4, dt);
    this.flash = max(0, this.flash - dt * 3.2);
    const low = clamp((TOP - eye.y) / 80, 0, 1);
    if (this.k > 0.25 && low && spec.strike?.kind === 'bolt' && (this.thunder -= dt) <= 0) {
      // Far off between the clouds, only to be seen and heard.
      this.thunder = 1.5 + Math.random() * 5;
      const way = Math.random() * 6.28, d = 260 + Math.random() * 300, at = a.set(eye.x + sin(way) * d, 170, eye.z + cos(way) * d).clone();
      lightning(g, at, new THREE.Vector3(at.x + (Math.random() - 0.5) * 90, max(0, world.height(at.x, at.z)), at.z + (Math.random() - 0.5) * 90), BOLT, 0.2, 1.2);
      this.flash = max(this.flash, 0.3); g.sound.play('thunder', null, 0.5);
    }
    view.sky.storm(this.k, spec.color, spec.dark, spec.sight, this.flash * low);
    if (spec.fall === 'none' || this.k * low < 0.04) return;
    const f = FALL[spec.fall], many = Math.round(f.n * this.k * low * (view.simple ? 0.5 : 1)), { x: wx, z: wz } = this.wind, dx = wx * f.drift, dz = wz * f.drift, wrap = (v: number, at: number) => at - f.box / 2 + ((((v - at) % f.box) + f.box) % f.box) , roofed = this.sheltered && g.out;
    for (let i = 0; i < many; i++) {
      const [r1, r2, r3, r4] = SEEDS[i]!, own = 0.75 + r4 * 0.5, x = wrap(r1 * f.box + dx * own * t + sin(t * own + r4 * 40) * (f.streak ? 0 : 1.2), eye.x), y = wrap(r2 * f.box - f.down * own * t, eye.y + 4), z = wrap(r3 * f.box + dz * own * t + cos(t * own * 0.8 + r4 * 70) * (f.streak ? 0 : 1.2), eye.z);
      a.set(x, y, z);
      if (roofed && Math.hypot(x - eye.x, z - eye.z) < 9) continue;
      if (spec.fall === 'rain') sprites.draw('beam', a, f.size, now.hazard === 'acid' ? this.color : RAIN, 0.55, { x: dx * f.streak, y: -f.down * f.streak, z: dz * f.streak });
      else if (spec.fall === 'dust') sprites.draw('beam', a, f.size * own, this.color, 0.72, { x: dx * f.streak * own, y: -0.2, z: dz * f.streak * own });
      else if (spec.fall === 'ash') sprites.draw('glow', a, f.size * (0.5 + r4), r4 > 0.62 ? EMBER : GRIT, 0.25);
      else sprites.draw('glow', a, f.size * (0.6 + r4 * 0.8), spec.fall === 'mote' ? this.color : FLAKE, 0.2);
    }
    // Walls of it come by.
    if ((spec.fall === 'dust' || spec.fall === 'snow') && Math.random() < dt * 16 * this.k * low) { const way = Math.random() * 6.28, d = 12 + Math.random() * 60, x = eye.x + sin(way) * d - dx * 0.6, z = eye.z + cos(way) * d - dz * 0.6; sprites.emit('smoke', { x, y: max(world.surface(x, z), eye.y - 14) + Math.random() * 9, z }, { size: 4 + Math.random() * 5, grow: 1.8, color: spec.fall === 'dust' ? DUST.copy(this.color).multiplyScalar(0.8) : FLAKE, life: 1.5, vel: { x: dx * 0.9, y: 0.6, z: dz * 0.9 } }); }
  }
  /** Metres from the camera to the front, over the ground. */
  private away() { const { g } = this, { position: p } = g.view.camera; return g.near ? Math.hypot(p.x, p.z) : g.distance; }
}
const RAIN = new THREE.Vector3(0.32, 0.38, 0.46), FLAKE = new THREE.Vector3(0.75, 0.82, 0.92), GRIT = new THREE.Vector3(0.3, 0.27, 0.27), DUST = new THREE.Vector3();

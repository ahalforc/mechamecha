import * as THREE from 'three';
import type { Species } from '../content/wildlife.ts';
import type { Foe } from './foes.ts';
import type { Game } from './game.ts';
import { lob, steer } from './hit.ts';

/**
 * How each monster thinks and moves. All of them go arrive, chase, wind up, act, rest. The wind-up is the promise to the
 * player: nothing hurts that has not been announced.
 */
export type Brain = (f: Foe, dt: number, g: Game) => void;

const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const { sin, cos, PI, max, min, abs, random } = Math;
const DEG = 180 / PI;
const tmp = new THREE.Vector3(), aim = new THREE.Vector3();

const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
const altitude = (g: Game) => g.pilot.pos.y - g.world.height(g.pilot.pos.x, g.pilot.pos.z);

/** Walks over the land, around what is in the way. Returns the speed it really has. */
function walk(f: Foe, dt: number, g: Game, dx: number, dz: number, speed: number, grip = 5) {
  if (f.skirting > 0) { const a = f.skirt * 1.1, x = dx * cos(a) + dz * sin(a); dz = dz * cos(a) - dx * sin(a); dx = x; }
  f.vel.x = damp(f.vel.x, dx * speed, grip, dt);
  f.vel.z = damp(f.vel.z, dz * speed, grip, dt);
  f.pos.x += f.vel.x * dt;
  f.pos.z += f.vel.z * dt;
  const prop = g.world.collide(f.pos, f.kind.radius);
  if (prop) {
    if (f.kind.boss) g.world.damage(prop, 1e6, f.pos);
    else if (f.skirting <= 0) { f.skirt = random() < 0.5 ? 1 : -1; f.skirting = 0.7; }
  }
  f.pos.y = g.world.height(f.pos.x, f.pos.z);
  return Math.hypot(f.vel.x, f.vel.z);
}

/** Digs itself out of the ground. */
function emerge(f: Foe, dt: number, g: Game, depth: number, time: number) {
  const h = g.world.height(f.pos.x, f.pos.z), k = min(1, f.t / time);
  f.pos.y = h - depth * (1 - k) ** 2;
  f.set('pitch', -30 * (1 - k));
  if (random() < dt * 20) g.effects.puff(tmp.set(f.pos.x, h, f.pos.z), f.kind.radius * 0.8, 3);
  if (k >= 1) f.go('chase');
}

const toPlayer = (f: Foe, g: Game) => { const p = g.pilot.pos, d = flat(p, f.pos) || 1; return { d, x: (p.x - f.pos.x) / d, z: (p.z - f.pos.z) / d }; };
/** Does any part of the player come within `r` of a point? */
const touches = (g: Game, p: THREE.Vector3, r: number) => g.pilot.alive && g.pilot.balls.some((b) => b.p.distanceTo(p) < b.r + r);

const skitter: Brain = (f, dt, g) => {
  const { d, x, z } = toPlayer(f, g), high = altitude(g);
  if (f.state === 'arrive') { legs(0); return emerge(f, dt, g, 3.5, 0.7); }
  if (f.state === 'chase') {
    // It weaves, and circles under a player who is out of reach.
    const out = high > 11 || d < 6, a = sin(g.view.time * 1.6 + f.seed) * 0.7 + (out ? PI * 0.5 * (f.seed % 2 < 1 ? 1 : -1) : 0);
    const v = walk(f, dt, g, x * cos(a) + z * sin(a), z * cos(a) - x * sin(a), f.kind.speed);
    f.face(tmp.copy(f.pos).add(f.vel), 8, dt);
    legs(v);
    f.set('pitch', 0); f.set('head', 0);
    if (d < 11 && !out && f.calm <= 0 && g.foes.biting < 4 && g.pilot.alive) f.go('wind');
  } else if (f.state === 'wind') {
    f.face(g.pilot.pos, 9, dt);
    walk(f, dt, g, -x, -z, 3);
    f.set('pitch', -26); f.set('jawL', 46); f.set('jawR', 46); f.set('tail', -40);
    if (f.t > 0.42) { f.go('act'); f.vel.set(x * 27, 9 + clamp(high, 0, 10) * 0.8, z * 27); g.sound.play('hiss', f.pos, 0.4); }
  } else if (f.state === 'act') {
    f.vel.y -= 34 * dt;
    f.pos.addScaledVector(f.vel, dt);
    const h = g.world.height(f.pos.x, f.pos.z);
    f.set('pitch', 14); f.set('jawL', -20); f.set('jawR', -20);
    if (!f.n && touches(g, f.center, 1.6)) { f.n = 1; g.wound(22, f.pos, 0.22); f.vel.set(-x * 9, 8, -z * 9); }
    if (f.pos.y < h) { f.pos.y = h; f.vel.y = 0; f.go('rest'); g.effects.puff(f.pos, 1, 4); }
  } else {
    legs(walk(f, dt, g, 0, 0, 0, 7));
    f.set('pitch', 6); f.set('tail', 0); f.set('jawL', 10); f.set('jawR', 10);
    if (f.t > 0.7) { f.calm = 0.8 + random() * 1.6; f.go('chase'); }
  }
  function legs(v: number) {
    f.gait += v * dt * 1.9;
    const go = min(1, v / 5);
    for (let i = 0; i < 3; i++) for (const s of ['L', 'R']) {
      const p = f.gait + ((i + (s === 'L' ? 0 : 1)) % 2) * PI;
      f.set(`step${i}${s}`, sin(p) * 44 * go); f.set(`lift${i}${s}`, max(0, cos(p)) * 52 * go);
    }
  }
};

const spitter: Brain = (f, dt, g) => {
  const { d, x, z } = toPlayer(f, g), high = altitude(g) > 5 || g.pilot.craft === 'dreadnought';
  if (f.state === 'arrive') { f.set('aim', -28); return emerge(f, dt, g, 5.5, 1); }
  if (f.state === 'chase') {
    const far = g.pilot.craft === 'dreadnought' ? 80 : 42, go = d > far ? 1 : d < 24 ? -0.8 : 0, side = f.seed % 2 < 1 ? 0.5 : -0.5;
    const v = walk(f, dt, g, x * go + z * side, z * go - x * side, f.kind.speed);
    f.face(g.pilot.pos, 2.4, dt);
    f.gait += v * dt * 1.5;
    for (let i = 0; i < 2; i++) for (const s of ['L', 'R']) { const p = f.gait + ((i + (s === 'L' ? 0 : 1)) % 2) * PI; f.set(`step${i}${s}`, sin(p) * 26); f.set(`lift${i}${s}`, max(0, cos(p)) * 24); }
    f.set('aim', -28); f.set('recoil', 0); f.set('pitch', sin(f.gait) * 2);
    if (f.calm <= 0 && d < far * 1.25 && g.pilot.alive) f.go('wind');
  } else if (f.state === 'wind') {
    f.face(g.pilot.pos, 4, dt);
    f.pos.y = g.world.height(f.pos.x, f.pos.z);
    f.set('aim', high ? -clamp(Math.atan2(g.pilot.pos.y - f.pos.y, d) * DEG, 0, 76) : -52);
    f.set('pitch', -6); f.set('recoil', -0.6);
    for (let i = 0; i < 5; i++) f.set(`lip${i}`, 34);
    g.effects.gather(f.point('aim', 0, 0, 1.7), 0.5, f.glow, min(1, f.t / 0.75), dt);
    if (f.t > 0.75) f.go('act');
  } else if (f.state === 'act') {
    const shots = 1 + min(2, Math.floor(g.level / 4));
    if (f.n < shots && f.t > f.n * 0.24) {
      f.n++;
      const from = f.point('aim', 0, 0, 1.9), p = g.pilot;
      f.set('recoil', 0.4); f.set('pitch', 5);
      if (high) {
        const lead = p.center(aim).addScaledVector(p.vel, (from.distanceTo(aim) / 52) * 0.8).sub(from).normalize();
        g.shots.fire({ look: 'acid', foe: true, p: from, v: lead.multiplyScalar(52), damage: 40, splash: 3, size: 0.8, color: f.glow, life: 3.4, turn: 0.35, r: 0.5 });
      } else {
        const T = clamp(d / 36, 0.9, 1.7), to = tmp.copy(p.pos).addScaledVector(p.vel, T * 0.65).add(new THREE.Vector3((random() - 0.5) * 6 * (f.n - 1), 0, (random() - 0.5) * 6 * (f.n - 1)));
        to.y = g.world.height(to.x, to.z);
        g.shots.fire({ look: 'acid', foe: true, p: from, v: lob(from, to, T, 26), gravity: 26, damage: 46, splash: 4.4, size: 0.8, color: f.glow, life: T + 1, r: 0.4 });
        g.foes.warn(to, 4.4, T, f.glow);
      }
      g.effects.muzzle(from, tmp.set(sin(f.actor.yaw), 0.6, cos(f.actor.yaw)), 1, f.glow);
      g.sound.play('spit', f.pos, 1);
    }
    if (f.t > shots * 0.24 + 0.3) { for (let i = 0; i < 5; i++) f.set(`lip${i}`, 6); f.calm = 2.2 + random() * 1.8; f.go('chase'); }
  } else f.go('chase');
};

const wraith: Brain = (f, dt, g) => {
  const p = g.pilot, ship = p.craft === 'dreadnought', wide = ship ? 42 : 25, at = p.center(aim), d = f.pos.distanceTo(at), way = f.seed % 2 < 1 ? 1 : -1;
  let speed = f.kind.speed * (ship ? 1.25 : 1), turn = 2.1;
  if (f.state === 'arrive' || f.state === 'chase' || f.state === 'rest') {
    const a = g.view.time * 0.5 * way + f.seed * 6;
    tmp.set(at.x + sin(a) * wide, at.y + 7 + sin(g.view.time * 0.7 + f.seed) * 5, at.z + cos(a) * wide);
    tmp.y = max(tmp.y, g.world.height(tmp.x, tmp.z) + 6);
    if (f.state === 'arrive') { speed *= 1.6; if (d < wide * 1.6 || f.t > 5) f.go('chase'); }
    if (f.state === 'chase' && f.calm <= 0 && d < wide * 2 && p.alive) f.go('wind');
    if (f.state === 'rest' && f.t > 1.1) { f.calm = 1.4 + random() * 2.2; f.go('chase'); }
  } else {
    tmp.copy(at).addScaledVector(p.vel, 0.3); turn = 3.4;
    if (f.state === 'wind') { speed *= 0.65; if (f.t > 0.55) f.go('act'); }
    else {
      speed *= 1.25;
      if (f.n < 3 && f.t > 0.12 + f.n * 0.17 && f.dir.angleTo(tmp.clone().sub(f.pos).normalize()) < 0.7) {
        f.n++;
        const from = f.point('pitch', 0, -0.1, 2.2);
        g.shots.fire({ look: 'orb', foe: true, p: from, v: tmp.clone().sub(from).normalize().multiplyScalar(ship ? 62 : 48), damage: 15, size: 0.42, color: f.glow, life: 2.6, r: 0.3 });
        g.sound.play('zap', f.pos, 0.5);
      }
      if (d < 9 || f.t > 2.2) { f.go('rest'); f.spot.set(0, 1, 0); }
    }
  }
  const before = Math.atan2(f.dir.x, f.dir.z);
  steer(f.dir, tmp.sub(f.pos).normalize(), turn * dt);
  const now = Math.atan2(f.dir.x, f.dir.z), rate = ((((now - before) % (PI * 2)) + PI * 3) % (PI * 2)) - PI;
  f.vel.lerp(aim.copy(f.dir).multiplyScalar(speed), 1 - Math.exp(-4 * dt));
  f.pos.addScaledVector(f.vel, dt);
  f.pos.y = max(f.pos.y, g.world.height(f.pos.x, f.pos.z) + 2.5);
  f.actor.yaw = now;
  f.actor.pose.attitude = [-Math.asin(clamp(f.dir.y, -1, 1)) * DEG, 0, clamp((-rate / max(dt, 1e-3)) * 24, -58, 58)];
  f.gait += dt * (f.state === 'act' ? 4 : 8 + f.dir.y * 6);
  const flap = f.state === 'act' ? -14 : sin(f.gait) * 34 + 6;
  for (const s of ['L', 'R']) { f.set(`flap${s}`, flap); f.set(`tip${s}`, f.state === 'act' ? -20 : sin(f.gait - 1.1) * 42); }
  if (f.state === 'wind') g.effects.gather(f.point('pitch', 0, -0.1, 2.1), 0.35, f.glow, min(1, f.t / 0.55), dt);
};

const brute: Brain = (f, dt, g) => {
  const { d, x, z } = toPlayer(f, g), high = altitude(g), p = g.pilot;
  const arms = (raise: number, out: number, elbow: number) => { for (const s of ['L', 'R']) { f.set(`arm${s}`, raise); f.set(`out${s}`, out); f.set(`elbow${s}`, elbow); } };
  const stride = (v: number, big: number) => {
    const before = f.gait;
    f.gait += v * dt * 0.72;
    if (Math.floor(before / PI) !== Math.floor(f.gait / PI) && v > 3) { g.effects.puff(f.pos, 1.6, 4); if (d < 45) { g.sound.play('step', f.pos, 1); g.rig.shake(0.05); } }
    const s = sin(f.gait), c = cos(f.gait), go = min(1, v / 4);
    f.set('hipL', s * 40 * go); f.set('hipR', -s * 40 * go); f.set('kneeL', 12 + max(0, -c) * 60 * go); f.set('kneeR', 12 + max(0, c) * 60 * go);
    f.set('armL', -s * big * go - 6); f.set('armR', s * big * go - 6);
    for (const k of ['L', 'R']) { f.set(`out${k}`, 14); f.set(`elbow${k}`, -22); }
    f.set('pitch', 6 + go * 8 + abs(c) * 3);
  };
  if (f.state === 'arrive') { arms(-150 + min(1, f.t) * 120, 30, -20); return emerge(f, dt, g, 11, 1.2); }
  if (f.state === 'chase') {
    stride(walk(f, dt, g, x, z, d > 6 ? f.kind.speed : 0), 34);
    f.face(p.pos, 2.6, dt); f.set('jaw', 8); f.set('head', -8);
    if (f.calm <= 0 && p.alive) {
      if (d < 10 && high < 7) f.go('wind', 'slam');
      else if (d > 20 && d < 62 && high < 9) { f.go('wind', 'charge'); g.sound.play('roar', f.pos, 0.6); }
      else if (high >= 7 && d < 90) f.go('wind', 'throw');
    }
  } else if (f.move === 'slam') {
    if (f.state === 'wind') {
      walk(f, dt, g, x, z, 2); f.face(p.pos, 3, dt);
      arms(-172, 22, -34); f.set('pitch', -16); f.set('jaw', 44);
      if (!f.n) { f.n = 1; f.spot.set(f.pos.x + sin(f.actor.yaw) * 6, 0, f.pos.z + cos(f.actor.yaw) * 6); f.spot.y = g.world.height(f.spot.x, f.spot.z); g.foes.warn(f.spot, 8.5, 0.85, f.glow); }
      if (f.t > 0.75) f.go('act', 'slam');
    } else if (f.state === 'act') {
      walk(f, dt, g, 0, 0, 0, 12);
      arms(-28, 6, -4); f.set('pitch', 34);
      if (!f.n && f.t > 0.12) {
        f.n = 1;
        g.effects.shockwave(f.spot, 9); g.effects.scorch(f.spot, 5, f.glow); g.effects.explode(tmp.copy(f.spot).setY(f.spot.y + 0.6), 2.4, f.glow, { smoke: false });
        g.sound.boom(f.spot, 4); g.rig.shake(clamp(0.7 - d / 70, 0.1, 0.6)); g.world.blast(f.spot, 7, 260);
        if (flat(p.pos, f.spot) < 9.5 && altitude(g) < 4.5) { g.wound(110, f.pos, 0.7); p.shove(x * 24, 9, z * 24); }
      }
      if (f.t > 0.5) f.go('rest');
    }
  } else if (f.move === 'charge') {
    if (f.state === 'wind') {
      stride(walk(f, dt, g, 0, 0, 0), 0); f.face(p.pos, 4, dt);
      f.set('pitch', 26 + sin(f.t * 24) * 4); f.set('head', -34); f.set('jaw', 40);
      if (random() < dt * 16) g.effects.puff(f.pos, 1.2, 2);
      if (f.t > 0.8) { f.go('act', 'charge'); f.dir.set(x, 0, z); }
    } else if (f.state === 'act') {
      steer(f.dir, tmp.set(x, 0, z).normalize(), 0.55 * dt);
      const v = walk(f, dt, g, f.dir.x, f.dir.z, 28, 4);
      f.actor.yaw = Math.atan2(f.dir.x, f.dir.z);
      stride(v, 60); f.set('pitch', 30); f.set('head', -30);
      const prop = g.world.solidAt(tmp.copy(f.pos).addScaledVector(f.dir, 4).setY(f.pos.y + 2), 1.5);
      if (prop) { g.world.damage(prop, 700, f.pos); g.effects.impact(tmp, f.dir.clone().negate(), 3, f.glow); g.sound.boom(f.pos, 3); if (prop.falling < 0) { f.vel.multiplyScalar(-0.3); f.go('rest'); f.t = -0.7; return; } }
      if (!f.n && touches(g, f.center, 3.4)) { f.n = 1; g.wound(85, f.pos, 0.6); p.shove(f.dir.x * 32, 12, f.dir.z * 32); }
      if (f.t > 1.9) f.go('rest');
    }
  } else if (f.move === 'throw') {
    f.face(p.pos, 3, dt); stride(walk(f, dt, g, 0, 0, 0), 0);
    if (f.state === 'wind') {
      arms(-168, 26, -40); f.set('pitch', -12);
      g.view.sprites.draw('orb', f.point('elbowR', 0, -4, 0), 1.3, f.glow);
      if (f.t > 0.85) f.go('act', 'throw');
    } else if (f.state === 'act') {
      arms(-40, 6, -6); f.set('pitch', 26);
      if (!f.n) { f.n = 1; const from = f.point('elbowR', 0, -4, 0), to = p.center(aim).addScaledVector(p.vel, 0.6); g.shots.fire({ look: 'rock', foe: true, p: from, v: to.sub(from).normalize().multiplyScalar(56), damage: 70, splash: 4, size: 1.3, color: f.glow, life: 3, r: 1, turn: 0.25 }); g.sound.play('swing', f.pos, 1.5); }
      if (f.t > 0.5) f.go('rest');
    }
  }
  if (f.state === 'rest') { stride(walk(f, dt, g, 0, 0, 0), 0); f.set('pitch', 16); f.set('head', 14); if (f.t > 0.8) { f.calm = 0.7 + random() * 1.4; f.go('chase'); } }
};

/** Shared by the two that spit light: orbs that hang in the air for a moment and then come. */
function volley(f: Foe, g: Game, from: THREE.Vector3, up: THREE.Vector3, speed: number, damage: number) {
  g.shots.fire({ look: 'orb', foe: true, p: from, v: up.multiplyScalar(speed), damage, splash: 2.4, size: 0.75, color: f.glow, life: 5, turn: 1.15, top: speed * 1.5, r: 0.5 });
  g.effects.muzzle(from, up.clone().normalize(), 1.2, f.glow);
  g.sound.play('zap', from, 1);
}

const colossus: Brain = (f, dt, g) => {
  const { d, x, z } = toPlayer(f, g), p = g.pilot, ship = p.craft === 'dreadnought', rage = f.hp < f.max * 0.45 ? 1.45 : 1;
  const stand = () => { for (const s of ['L', 'R']) { f.set(`hip${s}`, -24); f.set(`knee${s}`, 52); f.set(`ankle${s}`, -28); f.set(`arm${s}`, -20); f.set(`elbow${s}`, -48); f.set(`out${s}`, 16); } };
  const look = () => {
    const h = f.point('neck'), a = ((((Math.atan2(p.pos.x - h.x, p.pos.z - h.z) - f.actor.yaw) % (PI * 2)) + PI * 3) % (PI * 2)) - PI, up = Math.atan2(p.center(aim).y - h.y, max(6, flat(p.pos, h))) * DEG;
    f.set('neckYaw', clamp(a * DEG, -56, 56)); f.set('neck', clamp(-up * 0.4 + 4, -40, 46)); f.set('head', clamp(-up * 0.6, -50, 50));
  };
  if (f.state === 'arrive') {
    stand(); look(); f.set('jaw', f.t > 1.4 ? 44 : 6);
    if (f.t < 0.1) g.sound.play('roar', f.pos, 2);
    g.rig.shake(dt * 1.6);
    return emerge(f, dt, g, 30, 2.6);
  }
  if (f.state === 'chase') {
    const v = walk(f, dt, g, x, z, d > (ship ? 40 : 14) ? f.kind.speed * rage * (d > 60 ? 1.7 : 1) : 0, 2), before = f.gait;
    f.face(p.pos, 0.9 * rage, dt); look();
    f.gait += v * dt * 0.34;
    if (Math.floor(before / PI) !== Math.floor(f.gait / PI)) { g.sound.play('step', f.pos, 3); g.rig.shake(clamp(0.34 - d / 260, 0.04, 0.3)); g.effects.puff(tmp.copy(f.pos), 5, 9); }
    const s = sin(f.gait), c = cos(f.gait), go = min(1, v / 3);
    f.set('hipL', -24 + s * 26 * go); f.set('hipR', -24 - s * 26 * go); f.set('kneeL', 52 + max(0, -c) * 34 * go); f.set('kneeR', 52 + max(0, c) * 34 * go);
    f.set('ankleL', -28 - s * 14 * go); f.set('ankleR', -28 + s * 14 * go); f.set('armL', -20 - s * 18 * go); f.set('armR', -20 + s * 18 * go); f.set('pitch', 2 + abs(c) * 3 * go); f.set('jaw', 8); f.set('elbowL', -48); f.set('elbowR', -48);
    if (f.calm <= 0 && p.alive) {
      const pick = random();
      if (d < 26 && altitude(g) < 14 && pick < 0.7) f.go('wind', 'stomp');
      else if (pick < 0.5) f.go('wind', 'breath');
      else if (pick < 0.78 || ship || g.foes.live.length > 9) f.go('wind', 'spines');
      else f.go('wind', 'brood');
    }
  } else if (f.move === 'stomp') {
    look(); walk(f, dt, g, 0, 0, 0, 4);
    if (f.state === 'wind') {
      if (!f.n) { f.n = 1; f.spot.set(f.pos.x + sin(f.actor.yaw) * 4, 0, f.pos.z + cos(f.actor.yaw) * 4); g.foes.warn(f.spot, 15, 1.1 / rage + 0.1, f.glow); }
      f.set('hipR', -88); f.set('kneeR', 96); f.set('pitch', -12); f.set('armL', -50); f.set('armR', 20); f.set('jaw', 30);
      if (f.t > 1.1 / rage) f.go('act', 'stomp');
    } else if (f.state === 'act') {
      f.set('hipR', -20); f.set('kneeR', 40); f.set('pitch', 14);
      if (!f.n && f.t > 0.14) {
        f.n = 1; f.spot.y = g.world.height(f.spot.x, f.spot.z);
        g.effects.shockwave(f.spot, 16); g.effects.explode(tmp.copy(f.spot).setY(f.spot.y + 1), 4, f.glow); g.sound.boom(f.spot, 8); g.rig.shake(0.8); g.world.blast(f.spot, 14, 900);
        g.foes.quake(f.spot, 58, 75, f.glow);
        if (flat(p.pos, f.spot) < 15.5 && altitude(g) < 6) { g.wound(130, f.pos, 0.9); p.shove(x * 30, 14, z * 30); }
      }
      if (f.t > 0.8) f.go('rest');
    }
  } else if (f.move === 'breath') {
    f.face(p.pos, 0.6, dt); walk(f, dt, g, 0, 0, 0, 4);
    const mouth = f.point('head', 0, -0.4, 2.9);
    if (f.state === 'wind') {
      look(); stand(); f.set('pitch', -8); f.set('jaw', 40);
      if (f.t < dt * 1.5) g.sound.play('charge', f.pos, 2);
      g.effects.gather(mouth, 1.6, f.glow, f.t / 1.4, dt);
      if (f.t > 1.4) { f.go('act', 'breath'); f.spot.copy(p.center(aim)).addScaledVector(p.vel, -0.5).add(tmp.set(z * 12, -4, -x * 12)); g.sound.play('lance', f.pos, 2); }
    } else if (f.state === 'act') {
      look(); f.set('pitch', 6); f.set('jaw', 46);
      // The beam follows the player, but not as fast as somebody who keeps moving.
      const chase = (ship ? 22 : 15) * rage, gap = p.center(aim).sub(f.spot), l = gap.length();
      f.spot.addScaledVector(gap, min(1, (chase * dt) / max(l, 1e-3)));
      const dir = f.spot.clone().sub(mouth).normalize(), far = g.world.cast(mouth, dir, 260), end = mouth.clone().addScaledVector(dir, far), axis = end.clone().sub(mouth), k = min(1, f.t * 6) * min(1, (2.6 - f.t) * 5);
      g.view.sprites.draw('beam', mouth, 1.9 * (0.9 + random() * 0.2), f.glow, 1 - k, axis, undefined, 0.3); g.view.sprites.draw('beam', mouth, 0.8, new THREE.Vector3(1, 1, 1), 1 - k, axis, undefined, 0.6);
      g.view.sprites.draw('glow', mouth, 5, f.glow, 1 - k);
      g.view.spark(end, 24, f.glow, 0.06); g.rig.shake(dt * 0.9);
      if (random() < dt * 14 && far < 259) { g.effects.explode(end, 2.4, f.glow); g.effects.scorch(tmp.copy(end).setY(g.world.height(end.x, end.z)), 3, f.glow); g.world.blast(end, 3, 160); }
      const near = p.balls.some((b) => { const along = clamp(aim.subVectors(b.p, mouth).dot(dir), 0, far); return aim.addScaledVector(dir, -along).length() < b.r + 1.3; });
      if (near && k > 0.3) g.wound(165 * dt, mouth, 0, true);
      if (f.t > 2.6) f.go('rest');
    }
  } else if (f.move === 'spines') {
    look(); stand(); walk(f, dt, g, 0, 0, 0, 4); f.face(p.pos, 0.8, dt);
    if (f.state === 'wind') {
      f.set('pitch', 30); f.set('jaw', 26);
      g.effects.gather(f.point('pitch', 0, 6, -4), 2, f.glow, f.t / 1.1, dt);
      if (f.t > 1.1) f.go('act', 'spines');
    } else if (f.state === 'act') {
      const n = Math.round((ship ? 14 : 8) * rage);
      if (f.n < n && f.t > f.n * 0.1) { const a = (f.n / n) * PI * 2 + f.actor.yaw; f.n++; volley(f, g, f.point('pitch', 0, 6.5, -4), new THREE.Vector3(sin(a) * 0.7, 1, cos(a) * 0.7).normalize(), ship ? 40 : 26, 34); }
      if (f.t > n * 0.1 + 0.4) f.go('rest');
    }
  } else if (f.move === 'brood') {
    stand(); walk(f, dt, g, 0, 0, 0, 4);
    f.set('neck', -30); f.set('head', -34); f.set('jaw', 46); f.set('pitch', -14); f.set('armL', -70); f.set('armR', -70); f.set('outL', 60); f.set('outR', 60);
    if (!f.n) { f.n = 1; g.sound.play('roar', f.pos, 2); g.rig.shake(0.5); }
    if (f.state === 'wind' && f.t > 0.7) { f.go('act', 'brood'); f.n = 1; for (let i = 0; i < 4; i++) { const a = random() * 6.28; tmp.set(f.pos.x + sin(a) * 13, 0, f.pos.z + cos(a) * 13); tmp.y = g.world.height(tmp.x, tmp.z) - 3; g.foes.spawn('skitter', tmp.clone()); } }
    if (f.state === 'act' && f.t > 0.9) f.go('rest');
  }
  if (f.state === 'rest') { stand(); look(); walk(f, dt, g, 0, 0, 0, 4); f.set('pitch', 8); f.set('jaw', 14); if (f.t > 0.9 / rage) { f.calm = (1.4 + random() * 1.6) / rage; f.go('chase'); } }
};

const LINKS = 17, STEP = 2.3;
const wyrm: Brain = (f, dt, g) => {
  const p = g.pilot, ship = p.craft === 'dreadnought', at = p.center(aim), rage = f.hp < f.max * 0.45 ? 1.3 : 1, wide = ship ? 70 : 44, d = f.pos.distanceTo(at);
  let speed = f.kind.speed * rage * (ship ? 1.25 : 1), turn = 1.15;
  const a = g.view.time * 0.34 + f.seed;
  tmp.set(at.x + sin(a) * wide, at.y + 13 + sin(a * 1.7) * 9, at.z + cos(a) * wide);
  if (f.state === 'arrive') { speed *= 1.5; if (f.t < dt * 1.5) g.sound.play('roar', f.pos, 2); if (d < wide * 1.5 || f.t > 6) f.go('chase'); }
  else if (f.state === 'chase' && f.calm <= 0 && p.alive && d < wide * 2.2) { const m = random() < 0.5 ? 'dive' : 'volley'; f.go('wind', m); g.sound.play(m === 'dive' ? 'roar' : 'charge', f.pos, 1.6); }
  else if (f.move === 'dive' && f.state !== 'chase' && f.state !== 'rest') {
    tmp.copy(at).addScaledVector(p.vel, 0.35);
    if (f.state === 'wind') { turn = 2; speed *= 0.7; if (f.t > 0.9 && f.dir.angleTo(tmp.clone().sub(f.pos).normalize()) < 0.4) f.go('act', 'dive'); else if (f.t > 3.5) f.go('chase'); }
    else {
      speed *= 2; turn = 0.95;
      if (random() < dt * 40) g.view.sprites.emit('fire', f.point('head', 0, 0, 4), { size: 1.4, grow: 1.6, color: f.glow, life: 0.5, vel: f.vel.clone().multiplyScalar(0.4) });
      if (!f.n && touches(g, f.point('head', 0, 0, 2), 2.6)) { f.n = 1; g.wound(125, f.pos, 0.9); p.shove(f.dir.x * 30, 10, f.dir.z * 30); }
      if (f.t > 2.4 || (f.n && f.t > 0.4) || f.dir.dot(tmp.clone().sub(f.pos)) < -6) f.go('rest');
    }
  } else if (f.move === 'volley' && f.state !== 'chase' && f.state !== 'rest') {
    tmp.lerp(at, 0.35);
    const mouth = f.point('head', 0, -0.2, 4);
    if (f.state === 'wind') { g.effects.gather(mouth, 1.2, f.glow, f.t / 0.9, dt); if (f.t > 0.9) f.go('act', 'volley'); }
    else {
      const n = Math.round((ship ? 12 : 7) * rage);
      if (f.n < n && f.t > f.n * 0.14) { f.n++; volley(f, g, mouth, at.clone().sub(mouth).normalize().add(new THREE.Vector3(random() - 0.5, random() * 0.7, random() - 0.5).multiplyScalar(0.8)).normalize(), ship ? 46 : 30, 30); }
      if (f.t > n * 0.14 + 0.2) f.go('rest');
    }
  }
  if (f.state === 'rest' && f.t > 1.6) { f.calm = (1.2 + random() * 1.8) / rage; f.go('chase'); }

  tmp.y = max(tmp.y, g.world.height(tmp.x, tmp.z) + 7);
  steer(f.dir, tmp.sub(f.pos).normalize(), turn * dt);
  f.vel.lerp(aim.copy(f.dir).multiplyScalar(speed), 1 - Math.exp(-3 * dt));
  f.pos.addScaledVector(f.vel, dt);
  const floor = g.world.height(f.pos.x, f.pos.z) + 3;
  if (f.pos.y < floor) { f.pos.y = floor; f.dir.y = max(f.dir.y, 0.15); f.dir.normalize(); }
  const yaw = Math.atan2(f.dir.x, f.dir.z), pitch = -Math.asin(clamp(f.dir.y, -1, 1));
  f.actor.yaw = yaw;
  f.actor.pose.attitude = [pitch * DEG, 0, 0];
  f.set('jaw', f.state === 'wind' || f.state === 'act' ? 42 : 10);
  f.set('head', f.state === 'act' ? -8 : 0);

  // Every link points where the head pointed when it was there.
  const { trail } = f, last = trail[0], moved = f.vel.length() * dt;
  let turned = yaw;
  if (last) { turned = last.yaw + ((((yaw - last.yaw) % (PI * 2)) + PI * 3) % (PI * 2)) - PI; for (const h of trail) h.d += moved; }
  trail.unshift({ yaw: turned, pitch, d: 0 });
  while (trail.length > 3 && trail[trail.length - 2]!.d > LINKS * STEP + 4) trail.pop();
  let k = 0, py = turned, pp = pitch;
  for (let i = 0; i < LINKS; i++) {
    const want = 1.2 + i * STEP;
    while (k < trail.length - 1 && trail[k]!.d < want) k++;
    const h = trail[k]!, wave = sin(g.view.time * 2.6 - i * 0.55) * 5;
    f.set(`t${i}`, clamp((h.yaw - py) * DEG, -36, 36) + wave); f.set(`d${i}`, clamp((h.pitch - pp) * DEG, -30, 30));
    py = h.yaw; pp = h.pitch;
  }
};

export const brains: Record<Species['id'], Brain> = { skitter, spitter, wraith, brute, colossus, wyrm };

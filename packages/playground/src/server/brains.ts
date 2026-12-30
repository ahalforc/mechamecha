import * as THREE from 'three';
import type { Species } from '../content/wildlife.ts';
import { lob, steer } from '../game/hit.ts';
import { onFoot } from '../game/hull.ts';
import type { Arena } from './arena.ts';
import type { Beast } from './beast.ts';
import { kaiju } from './kaiju.ts';
import { ahead, altitude, chase, clamp, emerge, flat, footfall, hatch, scorchAt, step, toPrey, touches, volley, walk } from './moves.ts';

/**
 * How each monster thinks and moves. All of them go arrive, chase, wind up, act, rest. The wind-up is the promise to the
 * players: nothing hurts that has not been announced.
 *
 * This runs on the server, for everybody. What happens in one moment goes out as a cue. What glows for as long as a
 * monster does something is left to the pages, in `game/auras.ts`.
 */
export type Brain = (f: Beast, dt: number, g: Arena) => void;

const { sin, cos, PI, max, min, abs, random } = Math;
const DEG = 180 / PI;
const tmp = new THREE.Vector3(), aim = new THREE.Vector3();

const skitter: Brain = (f, dt, g) => {
  const p = f.prey, { d, x, z } = toPrey(f), high = altitude(g, p);
  if (f.state === 'arrive') { legs(0); f.set('pitch', -30 * (1 - emerge(f, g, 3.5, 0.7))); return; }
  if (f.state === 'chase') {
    // It weaves, and circles under somebody who is out of reach.
    const out = high > 11 || d < 6, a = sin(g.time * 1.6 + f.seed) * 0.7 + (out ? PI * 0.5 * (f.seed % 2 < 1 ? 1 : -1) : 0);
    const v = walk(f, dt, g, x * cos(a) + z * sin(a), z * cos(a) - x * sin(a), f.kind.speed);
    f.face(tmp.copy(f.pos).add(f.vel), 8, dt);
    legs(v);
    f.set('pitch', 0); f.set('head', 0);
    if (d < 11 && !out && f.calm <= 0 && g.biting < g.bites && p.alive) f.go('wind');
  } else if (f.state === 'wind') {
    f.face(p.pos, 9, dt);
    walk(f, dt, g, -x, -z, 3);
    f.set('pitch', -26); f.set('jawL', 46); f.set('jawR', 46); f.set('tail', -40);
    if (f.t > 0.42) { f.go('act'); f.vel.set(x * 27, 9 + clamp(high, 0, 10) * 0.8, z * 27); g.sound('hiss', f.pos, 0.4); }
  } else if (f.state === 'act') {
    f.vel.y -= 34 * dt;
    f.pos.addScaledVector(f.vel, dt);
    const h = g.world.height(f.pos.x, f.pos.z);
    f.set('pitch', 14); f.set('jawL', -20); f.set('jawR', -20);
    if (!f.n && touches(p, f.center, 1.6)) { f.n = 1; g.wound(p, 22, f, 0.22); f.vel.set(-x * 9, 8, -z * 9); }
    if (f.pos.y < h) { f.pos.y = h; f.vel.y = 0; f.go('rest'); g.puff(f.pos, 1, 4); }
  } else {
    legs(walk(f, dt, g, 0, 0, 0, 7));
    f.set('pitch', 6); f.set('tail', 0); f.set('jawL', 10); f.set('jawR', 10);
    if (f.t > 0.7) { f.calm = 0.8 + random() * 1.6; f.go('chase'); }
  }
  function legs(v: number) {
    f.gait += v * dt * 1.9;
    const go = min(1, v / 5);
    for (let i = 0; i < 3; i++) for (const s of ['L', 'R']) {
      const a = f.gait + ((i + (s === 'L' ? 0 : 1)) % 2) * PI;
      f.set(`step${i}${s}`, sin(a) * 44 * go); f.set(`lift${i}${s}`, max(0, cos(a)) * 52 * go);
    }
  }
};

const spitter: Brain = (f, dt, g) => {
  const p = f.prey, ship = !onFoot(p.craft), { d, x, z } = toPrey(f), high = altitude(g, p) > 5 || ship;
  if (f.state === 'arrive') { f.set('aim', -28); f.set('pitch', -30 * (1 - emerge(f, g, 5.5, 1))); return; }
  if (f.state === 'chase') {
    const far = ship ? 70 : 42, go = d > far ? 1 : d < 24 ? -0.8 : 0, side = f.seed % 2 < 1 ? 0.5 : -0.5;
    const v = walk(f, dt, g, x * go + z * side, z * go - x * side, f.kind.speed);
    f.face(p.pos, 2.4, dt);
    f.gait += v * dt * 1.5;
    for (let i = 0; i < 2; i++) for (const s of ['L', 'R']) { const a = f.gait + ((i + (s === 'L' ? 0 : 1)) % 2) * PI; f.set(`step${i}${s}`, sin(a) * 26); f.set(`lift${i}${s}`, max(0, cos(a)) * 24); }
    f.set('aim', -28); f.set('recoil', 0); f.set('pitch', sin(f.gait) * 2);
    if (f.calm <= 0 && d < far * 1.25 && p.alive) f.go('wind');
  } else if (f.state === 'wind') {
    f.face(p.pos, 4, dt);
    f.pos.y = g.world.height(f.pos.x, f.pos.z);
    f.set('aim', high ? -clamp(Math.atan2(p.pos.y - f.pos.y, d) * DEG, 0, 76) : -52);
    f.set('pitch', -6); f.set('recoil', -0.6);
    for (let i = 0; i < 5; i++) f.set(`lip${i}`, 34);
    if (f.t > 0.75) f.go('act');
  } else if (f.state === 'act') {
    const shots = 1 + min(2, Math.floor(g.level / 4));
    if (f.n < shots && f.t > f.n * 0.24) {
      f.n++;
      const from = f.point('aim', 0, 0, 1.9);
      f.set('recoil', 0.4); f.set('pitch', 5);
      if (high) {
        const lead = p.center(aim).addScaledVector(p.vel, (from.distanceTo(aim) / 52) * 0.8).sub(from).normalize();
        g.fire(p, { look: 'acid', p: from, v: lead.multiplyScalar(52), damage: 40, splash: 3, size: 0.8, color: f.glow, life: 3.4, turn: 0.35, r: 0.5 });
      } else {
        const T = clamp(d / 36, 0.9, 1.7), to = tmp.copy(p.pos).addScaledVector(p.vel, T * 0.65).add(new THREE.Vector3((random() - 0.5) * 6 * (f.n - 1), 0, (random() - 0.5) * 6 * (f.n - 1)));
        to.y = g.world.height(to.x, to.z);
        g.fire(p, { look: 'acid', p: from, v: lob(from, to, T, 26), gravity: 26, damage: 46, splash: 4.4, size: 0.8, color: f.glow, life: T + 1, r: 0.4 });
        g.warn(to, 4.4, T, f.glow);
      }
      g.muzzle(from, tmp.set(sin(f.yaw), 0.6, cos(f.yaw)), 1, f.glow);
      g.sound('spit', f.pos, 1);
    }
    if (f.t > shots * 0.24 + 0.3) { for (let i = 0; i < 5; i++) f.set(`lip${i}`, 6); f.calm = 2.2 + random() * 1.8; f.go('chase'); }
  } else f.go('chase');
};

const wraith: Brain = (f, dt, g) => {
  const p = f.prey, ship = !onFoot(p.craft), wide = ship ? 40 : 25, at = p.center(aim), d = f.pos.distanceTo(at), way = f.seed % 2 < 1 ? 1 : -1;
  let speed = f.kind.speed * (ship ? 1.25 : 1), turn = 2.1;
  if (f.state === 'arrive' || f.state === 'chase' || f.state === 'rest') {
    const a = g.time * 0.5 * way + f.seed * 6;
    tmp.set(at.x + sin(a) * wide, at.y + 7 + sin(g.time * 0.7 + f.seed) * 5, at.z + cos(a) * wide);
    tmp.y = max(tmp.y, g.world.height(tmp.x, tmp.z) + 6);
    if (f.state === 'arrive') { speed *= 1.6; if (d < wide * 1.6 || f.t > 5) f.go('chase'); }
    if (f.state === 'chase' && f.calm <= 0 && d < wide * 2 && p.alive) f.go('wind');
    if (f.state === 'rest' && f.t > 1.1) { f.calm = 1.4 + random() * 2.2; f.go('chase'); }
    // Every now and then it slips sideways, and whatever was fired at it goes by.
    if (f.state === 'chase' && f.skirting < -1.1) { f.skirting = 0.2 + random() * 0.7; const side = random() < 0.5 ? 24 : -24; f.vel.x += f.dir.z * side; f.vel.z -= f.dir.x * side; f.vel.y += (random() - 0.5) * 14; }
  } else {
    tmp.copy(at).addScaledVector(p.vel, 0.3); turn = 3.4;
    if (f.state === 'wind') { speed *= 0.65; if (f.t > 0.55) f.go('act'); }
    else {
      speed *= 1.25;
      if (f.n < 3 && f.t > 0.12 + f.n * 0.17 && f.dir.angleTo(tmp.clone().sub(f.pos).normalize()) < 0.7) {
        f.n++;
        const from = f.point('pitch', 0, -0.1, 2.2);
        g.fire(p, { look: 'orb', p: from, v: tmp.clone().sub(from).normalize().multiplyScalar(ship ? 62 : 48), damage: 15, size: 0.42, color: f.glow, life: 2.6, r: 0.3 });
        g.sound('zap', f.pos, 0.5);
      }
      if (d < 9 || f.t > 2.2) { f.go('rest'); }
    }
  }
  const before = Math.atan2(f.dir.x, f.dir.z);
  steer(f.dir, tmp.sub(f.pos).normalize(), turn * dt);
  const now = Math.atan2(f.dir.x, f.dir.z), rate = ((((now - before) % (PI * 2)) + PI * 3) % (PI * 2)) - PI;
  f.vel.lerp(aim.copy(f.dir).multiplyScalar(speed), 1 - Math.exp(-4 * dt));
  f.pos.addScaledVector(f.vel, dt);
  f.pos.y = max(f.pos.y, g.world.height(f.pos.x, f.pos.z) + 2.5);
  f.yaw = now;
  f.body.pose.attitude = [-Math.asin(clamp(f.dir.y, -1, 1)) * DEG, 0, clamp((-rate / max(dt, 1e-3)) * 24, -58, 58)];
  f.gait += dt * (f.state === 'act' ? 4 : 8 + f.dir.y * 6);
  const flap = f.state === 'act' ? -14 : sin(f.gait) * 34 + 6;
  for (const s of ['L', 'R']) { f.set(`flap${s}`, flap); f.set(`tip${s}`, f.state === 'act' ? -20 : sin(f.gait - 1.1) * 42); }
};

const brute: Brain = (f, dt, g) => {
  const p = f.prey, { d, x, z } = toPrey(f), high = altitude(g, p);
  const arms = (raise: number, out: number, elbow: number) => { for (const s of ['L', 'R']) { f.set(`arm${s}`, raise); f.set(`out${s}`, out); f.set(`elbow${s}`, elbow); } };
  const stride = (v: number, big: number) => {
    if (step(f, v * dt * 0.72) && v > 3) footfall(f, g, 1);
    const s = sin(f.gait), c = cos(f.gait), go = min(1, v / 4);
    f.set('hipL', s * 40 * go); f.set('hipR', -s * 40 * go); f.set('kneeL', 12 + max(0, -c) * 60 * go); f.set('kneeR', 12 + max(0, c) * 60 * go);
    f.set('armL', -s * big * go - 6); f.set('armR', s * big * go - 6);
    for (const k of ['L', 'R']) { f.set(`out${k}`, 14); f.set(`elbow${k}`, -22); }
    f.set('pitch', 6 + go * 8 + abs(c) * 3);
  };
  if (f.state === 'arrive') { arms(-150 + min(1, f.t) * 120, 30, -20); f.set('pitch', -30 * (1 - emerge(f, g, 11, 1.2))); return; }
  if (f.state === 'chase') {
    stride(walk(f, dt, g, x, z, d > 6 ? f.kind.speed : 0), 34);
    f.face(p.pos, 2.6, dt); f.set('jaw', 8); f.set('head', -8);
    if (f.calm <= 0 && p.alive) {
      if (d < 10 && high < 7) f.go('wind', 'slam');
      else if (d > 20 && d < 62 && high < 9) { f.go('wind', 'charge'); g.sound('roar', f.pos, 0.6); }
      else if (high >= 7 && d < 100) f.go('wind', 'throw');
    }
  } else if (f.move === 'slam') {
    if (f.state === 'wind') {
      walk(f, dt, g, x, z, 2); f.face(p.pos, 3, dt);
      arms(-172, 22, -34); f.set('pitch', -16); f.set('jaw', 44);
      if (!f.n) { f.n = 1; ahead(f, 6, f.mark); f.mark.y = g.world.height(f.mark.x, f.mark.z); g.warn(f.mark, 8.5, 0.85, f.glow); }
      if (f.t > 0.75) f.go('act', 'slam');
    } else if (f.state === 'act') {
      walk(f, dt, g, 0, 0, 0, 12);
      arms(-28, 6, -4); f.set('pitch', 34);
      if (!f.n && f.t > 0.12) {
        f.n = 1;
        g.shockwave(f.mark, 9); g.scorch(f.mark, 5, f.glow); g.explode(tmp.copy(f.mark).setY(f.mark.y + 0.6), 2.4, f.glow, false);
        g.boom(f.mark, 4); g.shake(f.mark, 0.6, 70); g.world.blast(f.mark, 7, 260);
        g.smite(f, { at: f.mark, r: 9.5, up: 4.5, damage: 110, shake: 0.7, push: [24, 9] });
      }
      if (f.t > 0.5) f.go('rest');
    }
  } else if (f.move === 'charge') {
    if (f.state === 'wind') {
      stride(walk(f, dt, g, 0, 0, 0), 0); f.face(p.pos, 4, dt);
      f.set('pitch', 26 + sin(f.t * 24) * 4); f.set('head', -34); f.set('jaw', 40);
      if (f.t > 0.8) { f.go('act', 'charge'); f.dir.set(x, 0, z); f.touched.clear(); }
    } else if (f.state === 'act') {
      steer(f.dir, tmp.set(x, 0, z).normalize(), 0.55 * dt);
      const v = walk(f, dt, g, f.dir.x, f.dir.z, 28, 4);
      f.yaw = Math.atan2(f.dir.x, f.dir.z);
      stride(v, 60); f.set('pitch', 30); f.set('head', -30);
      const prop = g.world.solidAt(tmp.copy(f.pos).addScaledVector(f.dir, 4).setY(f.pos.y + 2), 1.5);
      if (prop) { g.world.damage(prop, 700, f.pos); g.impact(tmp, f.dir.clone().negate(), 3, f.glow); g.boom(f.pos, 3); if (prop.falling < 0) { f.vel.multiplyScalar(-0.3); f.go('rest'); f.t = -0.7; return; } }
      // Whoever stands in the way gets it, not only the one it had in mind.
      for (const o of g.targets) if (!f.touched.has(o.id) && touches(o, f.center, 3.4)) { f.touched.add(o.id); g.wound(o, 85, f, 0.6, [f.dir.x * 32, 12, f.dir.z * 32]); }
      if (f.t > 1.9) f.go('rest');
    }
  } else if (f.move === 'throw') {
    f.face(p.pos, 3, dt); stride(walk(f, dt, g, 0, 0, 0), 0);
    if (f.state === 'wind') {
      arms(-168, 26, -40); f.set('pitch', -12);
      if (f.t > 0.85) f.go('act', 'throw');
    } else if (f.state === 'act') {
      arms(-40, 6, -6); f.set('pitch', 26);
      if (!f.n) { f.n = 1; const from = f.point('elbowR', 0, -4, 0), to = p.center(aim).addScaledVector(p.vel, 0.6); g.fire(p, { look: 'rock', p: from, v: to.sub(from).normalize().multiplyScalar(56), damage: 70, splash: 4, size: 1.3, color: f.glow, life: 3, r: 1, turn: 0.25 }); g.sound('swing', f.pos, 1.5); }
      if (f.t > 0.5) f.go('rest');
    }
  }
  if (f.state === 'rest') { stride(walk(f, dt, g, 0, 0, 0), 0); f.set('pitch', 16); f.set('head', 14); if (f.t > 0.8) { f.calm = 0.7 + random() * 1.4; f.go('chase'); } }
};

/** Never in one place for long. It hangs there just long enough to be aimed at, and then it is a few metres to the side. */
const flicker: Brain = (f, dt, g) => {
  const p = f.prey, ship = !onFoot(p.craft), wide = ship ? 24 : 13, at = p.center(aim), d = f.pos.distanceTo(at);
  let speed = f.kind.speed, grip = 9;
  f.face(p.pos, 9, dt);
  if (f.state === 'arrive' || f.state === 'chase' || f.state === 'rest') {
    // A new spot every half second or so, always around its prey and never straight ahead.
    if (f.skirting <= 0) { f.skirting = 0.45 + random() * 0.5; const a = Math.atan2(f.pos.x - at.x, f.pos.z - at.z) + (0.5 + random() * 0.9) * (random() < 0.5 ? -1 : 1); f.mark.set(sin(a) * wide * (0.7 + random() * 0.6), 2 + random() * (ship ? 16 : 6), cos(a) * wide * (0.7 + random() * 0.6)); }
    tmp.copy(at).add(f.mark);
    if (f.state === 'arrive' && (d < wide * 2.4 || f.t > 4)) f.go('chase');
    if (f.state === 'rest' && f.t > 0.5) { f.calm = 1.3 + random() * 1.8; f.go('chase'); }
    if (f.state === 'chase' && f.calm <= 0 && d < wide * 2 && p.alive) f.go('wind');
    if (d > wide * 3) speed *= 1.5;
    for (let i = 0; i < 4; i++) f.set(`t${i}`, 8);
  } else if (f.state === 'wind') {
    tmp.copy(f.pos); grip = 12;
    for (let i = 0; i < 4; i++) f.set(`t${i}`, 42);
    if (f.t > 0.42) { f.dir.copy(at).addScaledVector(p.vel, 0.18).sub(f.pos).normalize(); f.go('act'); g.sound('hiss', f.pos, 0.5); }
  } else {
    speed = 62; grip = 16; tmp.copy(f.pos).addScaledVector(f.dir, 20);
    if (!f.n && touches(p, f.pos, 1.1)) { f.n = 1; g.wound(p, 24, f, 0.2, [f.dir.x * 8, 2, f.dir.z * 8]); }
    if (f.t > 0.55) f.go('rest');
  }
  const to = tmp.sub(f.pos), far = to.length();
  f.vel.lerp(to.multiplyScalar(min(speed, far * 7) / max(far, 1e-3)), 1 - Math.exp(-grip * dt));
  f.pos.addScaledVector(f.vel, dt);
  f.pos.y = max(f.pos.y, g.world.height(f.pos.x, f.pos.z) + 1.8);
  const s = sin(f.yaw), c = cos(f.yaw), on = (f.vel.x * s + f.vel.z * c) / f.kind.speed, across = (f.vel.x * c - f.vel.z * s) / f.kind.speed;
  f.body.pose.attitude = [clamp(on * 26, -34, 44), 0, clamp(-across * 46, -60, 60)];
  f.gait += dt * 33;
  for (let i = 0; i < 2; i++) for (const s of ['L', 'R']) f.set(`wing${i}${s}`, 10 + sin(f.gait + i * PI) * 42);
};

/** Walks straight at people. Nothing about it is quick or clever, but there is a lot of shell. */
const scarab: Brain = (f, dt, g) => {
  const p = f.prey, { d, x, z } = toPrey(f), high = altitude(g, p);
  const legs = (v: number) => {
    if (step(f, v * dt * 0.9) && v > 3) footfall(f, g, 0.35);
    const go = min(1, v / 4);
    for (let i = 0; i < 3; i++) for (const s of ['L', 'R']) { const a = f.gait + ((i + (s === 'L' ? 0 : 1)) % 2) * PI; f.set(`step${i}${s}`, sin(a) * 30 * go); f.set(`lift${i}${s}`, max(0, cos(a)) * 30 * go); }
  };
  if (f.state === 'arrive') { legs(0); f.set('pitch', -30 * (1 - emerge(f, g, 5, 0.9))); return; }
  if (f.state === 'chase') {
    legs(walk(f, dt, g, x, z, d > 5 ? f.kind.speed : 0));
    f.face(p.pos, 2.2, dt); f.set('head', 10); f.set('pitch', 2);
    if (f.calm <= 0 && p.alive) {
      if (d < 16 && high < 7 && g.biting < g.bites) f.go('wind', 'charge');
      else if (high >= 7 && d < 90) f.go('wind', 'throw');
    }
  } else if (f.state === 'wind') {
    legs(walk(f, dt, g, -x, -z, 2)); f.face(p.pos, 4, dt);
    f.set('head', f.move === 'throw' ? -40 : 26); f.set('pitch', f.move === 'throw' ? -22 : 8);
    if (f.t > 0.65) { f.dir.set(x, 0, z); f.go('act', f.move); f.touched.clear(); g.sound(f.move === 'throw' ? 'spit' : 'heave', f.pos, 0.9); }
  } else if (f.state === 'act' && f.move === 'charge') {
    legs(walk(f, dt, g, f.dir.x, f.dir.z, 25, 9));
    f.yaw = Math.atan2(f.dir.x, f.dir.z); f.set('head', -6); f.set('pitch', 4);
    for (const o of g.targets) if (!f.touched.has(o.id) && touches(o, f.center, 2.6)) { f.touched.add(o.id); g.wound(o, 58, f, 0.45, [f.dir.x * 26, 10, f.dir.z * 26]); }
    if (f.t > 0.75) f.go('rest');
  } else if (f.state === 'act') {
    legs(walk(f, dt, g, 0, 0, 0)); f.set('head', 20); f.set('pitch', 8);
    if (!f.n) { f.n = 1; const from = f.point('head', 0, 0.8, 2.4), to = p.center(aim).addScaledVector(p.vel, 0.5); g.fire(p, { look: 'rock', p: from, v: to.sub(from).normalize().multiplyScalar(50), damage: 44, splash: 3, size: 0.9, color: f.glow, life: 2.6, r: 0.7, turn: 0.2 }); }
    if (f.t > 0.4) f.go('rest');
  } else {
    legs(walk(f, dt, g, 0, 0, 0)); f.set('head', 16); f.set('pitch', 6);
    if (f.t > 0.9) { f.calm = 0.9 + random() * 1.4; f.go('chase'); }
  }
};

/** Runs around its prey until it is behind it, and there are always others doing the same. */
const jackal: Brain = (f, dt, g) => {
  const p = f.prey, { d, x, z } = toPrey(f), high = altitude(g, p), way = f.seed % 2 < 1 ? 1 : -1;
  const run = (v: number) => {
    f.gait += v * dt * 0.62;
    const go = min(1, v / 7), a = f.gait;
    f.set('foreL', -4 - sin(a) * 44 * go); f.set('foreR', -4 - sin(a + 0.7) * 44 * go); f.set('pawL', 8 - max(0, cos(a)) * 62 * go); f.set('pawR', 8 - max(0, cos(a + 0.7)) * 62 * go);
    f.set('hindL', -20 - sin(a + 2.9) * 42 * go); f.set('hindR', -20 - sin(a + 3.5) * 42 * go); f.set('hockL', 30 + max(0, cos(a + 2.9)) * 54 * go); f.set('hockR', 30 + max(0, cos(a + 3.5)) * 54 * go);
    f.set('pitch', cos(a + 0.4) * 7 * go); f.set('rise', max(0, sin(a - 0.5)) * 0.5 * go); f.set('tail', -6 + sin(a) * 12 * go); f.set('head', 4 - cos(a) * 6 * go);
  };
  if (f.state === 'arrive') { run(0); f.set('pitch', -34 * (1 - emerge(f, g, 4, 0.7))); return; }
  if (f.state === 'chase') {
    // Around, a little closer every time, and in as soon as nobody is looking.
    const near = clamp((d - 15) / 12, -0.7, 1), side = d > 34 ? 0.15 : 0.9 * way;
    const l = Math.hypot(near, side) || 1, v = walk(f, dt, g, (x * near + z * side) / l, (z * near - x * side) / l, f.kind.speed);
    f.face(tmp.copy(f.pos).add(f.vel), 7, dt);
    run(v); f.set('jaw', 12);
    if (f.calm <= 0 && p.alive && d < 24 && high < 12 && g.biting < g.bites) f.go('wind', 'leap');
    else if (f.calm <= 0 && p.alive && d < 46 && high >= 12) f.go('wind', 'throw');
  } else if (f.state === 'wind') {
    f.face(p.pos, 12, dt); walk(f, dt, g, 0, 0, 0, 9);
    for (const s of ['L', 'R']) { f.set(`fore${s}`, -34); f.set(`paw${s}`, 8); f.set(`hind${s}`, -46); f.set(`hock${s}`, 74); }
    f.set('rise', -0.65); f.set('pitch', f.move === 'throw' ? -16 : 5); f.set('head', f.move === 'throw' ? -34 : -10); f.set('jaw', 42); f.set('tail', 30);
    if (f.t > 0.42) {
      f.go('act', f.move);
      if (f.move === 'leap') { const fast = clamp(d * 1.9, 22, 42); f.vel.set(x * fast, 9 + clamp(high, 0, 12) * 1.1, z * fast); g.sound('hiss', f.pos, 0.6); }
    }
  } else if (f.state === 'act' && f.move === 'leap') {
    f.vel.y -= 32 * dt;
    f.pos.addScaledVector(f.vel, dt);
    const h = g.world.height(f.pos.x, f.pos.z);
    for (const s of ['L', 'R']) { f.set(`fore${s}`, -84); f.set(`paw${s}`, 26); f.set(`hind${s}`, 52); f.set(`hock${s}`, 12); }
    f.set('pitch', clamp(-f.vel.y * 2, -24, 26)); f.set('head', 6); f.set('jaw', f.n ? 0 : 48); f.set('tail', -14);
    if (!f.n && touches(p, f.center, 1.9)) { f.n = 1; g.wound(p, 34, f, 0.3, [x * 10, 3, z * 10]); f.vel.set(-x * 8, 9, -z * 8); }
    if (f.pos.y < h) { f.pos.y = h; f.vel.y = 0; f.go('rest'); g.puff(f.pos, 1.2, 4); }
  } else if (f.state === 'act') {
    walk(f, dt, g, 0, 0, 0); f.face(p.pos, 6, dt); f.set('head', -30); f.set('jaw', 50);
    if (!f.n) { f.n = 1; const from = f.point('head', 0, 0, 1.8), to = p.center(aim).addScaledVector(p.vel, 0.4); g.fire(p, { look: 'orb', p: from, v: to.sub(from).normalize().multiplyScalar(54), damage: 20, size: 0.5, color: f.glow, life: 2.4, r: 0.35 }); g.sound('zap', f.pos, 0.5); }
    if (f.t > 0.3) f.go('rest');
  } else {
    // It runs on, and that is the moment to catch it.
    run(walk(f, dt, g, f.vel.x / 26, f.vel.z / 26, 14, 2));
    if (f.t > 0.75) { f.calm = 1 + random() * 1.7; f.go('chase'); }
  }
};

/** Three times through you, turning on the spot in between. Then it has to breathe, with its back to somebody. */
const razorback: Brain = (f, dt, g) => {
  const p = f.prey, { d, x, z } = toPrey(f), high = altitude(g, p);
  const run = (v: number) => {
    if (step(f, v * dt * 0.42) && v > 4) footfall(f, g, min(1, 0.4 + v * 0.02));
    const go = min(1, v / 6), a = f.gait;
    f.set('foreL', -sin(a) * 36 * go); f.set('foreR', -sin(a + 1.1) * 36 * go); f.set('pawL', -max(0, cos(a)) * 58 * go); f.set('pawR', -max(0, cos(a + 1.1)) * 58 * go);
    f.set('hindL', -10 - sin(a + 2.8) * 34 * go); f.set('hindR', -10 - sin(a + 3.7) * 34 * go); f.set('hockL', 14 + max(0, cos(a + 2.8)) * 50 * go); f.set('hockR', 14 + max(0, cos(a + 3.7)) * 50 * go);
    f.set('pitch', cos(a + 0.5) * 4 * go); f.set('rise', max(0, sin(a - 0.4)) * 0.6 * go * min(1, v / 20)); f.set('tail', -20 + sin(a * 2) * 14);
  };
  if (f.state === 'arrive') { run(0); f.set('pitch', -28 * (1 - emerge(f, g, 9, 1.1))); return; }
  if (f.state === 'chase') {
    run(walk(f, dt, g, x, z, d > 7 ? f.kind.speed : 0));
    f.face(p.pos, 2.8, dt); f.set('head', 4); f.set('jaw', 4);
    if (f.calm <= 0 && p.alive) {
      if (d < 10 && high < 8) f.go('wind', 'slam');
      else if (d < 75 && high < 9) { f.chain = 0; f.go('wind', 'charge'); g.sound('roar', f.pos, 0.6); }
      else if (high >= 9 && d < 95) f.go('wind', 'throw');
    }
  } else if (f.state === 'wind') {
    // The first time it scrapes the ground for a while. After that it is already angry.
    const long = f.move === 'charge' ? (f.chain ? 0.5 : 0.85) : 0.55;
    run(walk(f, dt, g, 0, 0, 0, 8)); f.face(p.pos, f.chain ? 9 : 4.5, dt);
    f.set('head', f.move === 'throw' ? 34 : 24); f.set('pitch', 7); f.set('jaw', 24); f.set('foreR', -30 + sin(f.t * 17) * 34); f.set('pawR', -34);
    if (f.t > long) { f.go('act', f.move); f.dir.set(x, 0, z); f.touched.clear(); if (f.move !== 'charge') g.sound('heave', f.pos, 1); }
  } else if (f.state === 'act' && f.move === 'charge') {
    steer(f.dir, tmp.set(x, 0, z).normalize(), 0.5 * dt);
    run(walk(f, dt, g, f.dir.x, f.dir.z, 36, 4.5));
    f.yaw = Math.atan2(f.dir.x, f.dir.z); f.set('head', 20); f.set('jaw', 10);
    const prop = g.world.solidAt(tmp.copy(f.pos).addScaledVector(f.dir, 4.5).setY(f.pos.y + 2), 1.5);
    // A wall that does not give ends it early.
    if (prop) { g.world.damage(prop, 700, f.pos); g.impact(tmp, f.dir.clone().negate(), 3, f.glow); g.boom(f.pos, 3); if (prop.falling < 0) { f.vel.multiplyScalar(-0.3); f.chain = 0; f.go('rest'); f.t = -1; return; } }
    for (const o of g.targets) if (!f.touched.has(o.id) && touches(o, f.center, 3.2)) { f.touched.add(o.id); g.wound(o, 72, f, 0.6, [f.dir.x * 30, 13, f.dir.z * 30]); }
    // It goes a good way past, and turns.
    if (f.t > 1.5 || (f.t > 0.5 && f.dir.x * x + f.dir.z * z < -0.2 && d > 16)) { if (++f.chain < 3 && p.alive && high < 9) f.go('wind', 'charge'); else { f.chain = 0; f.go('rest'); f.t = -0.9; } }
  } else if (f.state === 'act') {
    run(walk(f, dt, g, x, z, f.move === 'slam' && f.t < 0.2 ? 16 : 0, 9));
    f.set('head', -40); f.set('pitch', -12); f.set('jaw', 20);
    if (!f.n && f.t > 0.12) {
      f.n = 1;
      if (f.move === 'slam') { ahead(f, 5.5, f.mark); f.mark.y = g.world.height(f.mark.x, f.mark.z); g.smite(f, { at: f.mark, r: 6.5, up: 6, damage: 80, shake: 0.5, push: [16, 16] }); g.puff(f.mark, 2.4, 6); g.boom(f.mark, 2); }
      else { const from = f.point('head', 0, 0.6, 3), to = p.center(aim).addScaledVector(p.vel, 0.6); g.fire(p, { look: 'rock', p: from, v: to.sub(from).normalize().multiplyScalar(58), damage: 60, splash: 4, size: 1.2, color: f.glow, life: 3, r: 0.9, turn: 0.25 }); g.sound('swing', f.pos, 1.5); }
    }
    if (f.t > 0.5) f.go('rest');
  } else {
    run(walk(f, dt, g, 0, 0, 0, 3)); f.set('head', 22 + sin(f.t * 9) * 4); f.set('pitch', 5); f.set('jaw', 26 + sin(f.t * 9) * 8);
    if (f.t > 0.8) { f.calm = 1 + random() * 1.4; f.go('chase'); }
  }
};

/** Hops. Every landing is felt, and the last one is meant. */
const cairn: Brain = (f, dt, g) => {
  const p = f.prey, { d, x, z } = toPrey(f), high = altitude(g, p), near = p.craft === 'dreadmech' ? 14 : 10;
  const stones = (lift: number) => { for (let i = 0; i < 3; i++) f.set(`stone${i}`, lift + sin(g.time * 1.7 + i * 2.1 + f.seed) * 0.35); };
  f.set('ring', sin(g.time * 0.5 + f.seed) * 170);
  if (f.state === 'arrive') { stones(0); f.set('pitch', -20 * (1 - emerge(f, g, 7, 1))); return; }
  if (f.state === 'chase') {
    const v = walk(f, dt, g, x, z, d > near * 0.7 ? f.kind.speed : 0, 4), go = min(1, v / 3);
    if (step(f, v * dt * 0.55) && v > 2) footfall(f, g, 0.7);
    f.face(p.pos, 2.4, dt); f.set('rise', abs(sin(f.gait)) * 1.5 * go); f.set('pitch', cos(f.gait) * abs(cos(f.gait)) * 9 * go); f.set('head', 4); stones(0);
    if (f.calm <= 0 && p.alive) {
      if (d < near && high < 9 && g.biting < g.bites) f.go('wind', 'slam');
      else if (d > near && d < 88) { f.go('wind', 'throw'); g.sound('gather', f.pos, 0.8); }
    }
  } else if (f.state === 'wind') {
    walk(f, dt, g, 0, 0, 0, 7); f.face(p.pos, 3, dt);
    const k = min(1, f.t / 0.7);
    if (f.move === 'slam') { f.set('rise', -0.7 * k); f.set('pitch', 6 * k); f.set('head', 20); stones(-0.4 * k); } else { f.set('rise', 0); f.set('pitch', -8 * k); f.set('head', -20); stones(3.4 * k); }
    if (f.t > 0.8) { f.go('act', f.move); f.dir.set(x, 0, z); if (f.move === 'slam') g.sound('heave', f.pos, 1.2); }
  } else if (f.state === 'act' && f.move === 'slam') {
    // Up, over, and down with everything it has.
    const T = 0.62, k = min(1, f.t / T), far = clamp(d - 1, 0, 9);
    if (k < 1) walk(f, dt, g, f.dir.x, f.dir.z, far / T, 8); else walk(f, dt, g, 0, 0, 0, 12);
    f.set('rise', 6 * 4 * k * (1 - k)); f.set('pitch', -12 + 24 * k); stones(1.5 * (1 - k));
    if (!f.n && k >= 1) {
      f.n = 1; f.mark.copy(f.pos);
      g.smite(f, { at: f.mark, r: 7, up: 6, damage: 66, shake: 0.5, push: [16, 11] }); g.shockwave(f.mark, 8); g.puff(f.mark, 2.6, 7); g.boom(f.mark, 3); g.world.blast(f.mark, 6, 260);
    }
    if (f.t > T + 0.25) f.go('rest');
  } else if (f.state === 'act') {
    walk(f, dt, g, 0, 0, 0); f.set('pitch', 5); f.set('head', 8);
    for (let i = 0; i < 3; i++) f.set(`stone${i}`, i < f.n ? -1.6 : 3.4);
    if (f.n < 3 && f.t > f.n * 0.26) {
      const from = f.point(`stone${f.n++}`, 0, 0, 2.9), to = p.center(aim).addScaledVector(p.vel, (from.distanceTo(aim) / 56) * 0.8);
      g.fire(p, { look: 'rock', p: from, v: to.sub(from).normalize().multiplyScalar(56), damage: 30, splash: 3, size: 0.95, color: f.glow, life: 2.8, r: 0.7, turn: 0.15 }); g.sound('swing', f.pos, 1.1);
    }
    if (f.t > 1) f.go('rest');
  } else {
    // New ones come out of the ground.
    walk(f, dt, g, 0, 0, 0); f.set('rise', 0); f.set('pitch', 4); f.set('head', 16); stones(-1.6 + 1.6 * min(1, f.t));
    if (f.t > 1.1) { f.calm = 1.3 + random() * 1.6; f.go('chase'); }
  }
};

/** A tower that walks up to you and falls over. From further away it lets the ground do it. */
const menhir: Brain = (f, dt, g) => {
  const p = f.prey, ship = !onFoot(p.craft), { d, x, z } = toPrey(f), high = altitude(g, p), near = p.craft === 'dreadmech' ? 19 : 15;
  const hands = (y: number, grip: number) => { for (const s of ['L', 'R']) { f.set(`hand${s}`, y + sin(g.time * 1.1 + (s === 'L' ? 0 : 1.6) + f.seed) * 0.5); f.set(`grip${s}`, grip); } };
  const legs = (v: number) => { if (step(f, v * dt * 0.6) && v > 1) footfall(f, g, 1.6); const go = min(1, v / 3), s = sin(f.gait) * 30 * go; f.set('hipL', s); f.set('hipR', -s); f.set('rise', abs(cos(f.gait)) * 0.4 * go); };
  f.set('eye', clamp(((((Math.atan2(x, z) - f.yaw) % (PI * 2)) + PI * 3) % (PI * 2) - PI) * DEG, -45, 45));
  if (f.state === 'arrive') { legs(0); hands(0, 0); f.set('pitch', -8 * (1 - emerge(f, g, 15, 1.9))); return; }
  if (f.state === 'chase') {
    legs(walk(f, dt, g, x, z, d > near * 0.7 ? f.kind.speed * (d > 70 ? 1.6 : 1) : 0, 3)); f.face(p.pos, 1.1, dt);
    f.set('pitch', 2 + sin(f.gait * 2) * 1.5); hands(0, sin(f.gait) * 14);
    if (f.calm <= 0 && p.alive) {
      if (d < near && high < 12) { f.go('wind', 'slam'); g.sound('heave', f.pos, 1.8); }
      else if (d < 95 && high < 6 && !ship) { f.go('wind', 'spines'); g.sound('charge', f.pos, 1.4); }
      else if (d < 130) { f.go('wind', 'throw'); g.sound('charge', f.pos, 1.2); }
    }
  } else if (f.move === 'slam' && f.state !== 'rest') {
    legs(walk(f, dt, g, 0, 0, 0, 6));
    if (f.state === 'wind') {
      // Leans back first. Where it will lie is marked, and it does not change its mind.
      const k = min(1, f.t / 1.15);
      if (f.t < 0.45) f.face(p.pos, 1.6, dt);
      else if (!f.n) { f.n = 1; for (const far of [5, 10, 14.5]) { const at = ahead(f, far); at.y = g.world.height(at.x, at.z); g.warn(at, 4.6, 0.95, f.glow); } }
      f.set('pitch', -15 * k); hands(5 * k, -60 * k);
      if (f.t > 1.15) f.go('act', 'slam');
    } else {
      const k = min(1, f.t / 0.3);
      f.set('pitch', -15 + 101 * k * k); hands(5 - 2 * k, 40);
      if (!f.n && k >= 1) {
        f.n = 1;
        // One line of ground, and whoever is in it is hit once.
        const one = `${f.id}/${f.attacks}`;
        for (const far of [5, 10, 14.5]) { const at = ahead(f, far); at.y = g.world.height(at.x, at.z); g.smite(f, { at, r: 4.8, up: 7, damage: 118, shake: 0.7, push: [20, 12], one }); g.puff(at, 3, 7); g.world.blast(at, 5.5, 800); }
        const mid = ahead(f, 9); mid.y = g.world.height(mid.x, mid.z); g.shockwave(mid, 14); g.boom(mid, 6); g.shake(mid, 0.6, 110);
      }
      if (f.t > 0.7) f.go('rest', 'slam');
    }
  } else if (f.move === 'spines' && f.state !== 'rest') {
    legs(walk(f, dt, g, 0, 0, 0, 6)); f.face(p.pos, 0.6, dt);
    if (f.state === 'wind') { const k = min(1, f.t / 0.9); f.set('pitch', -5 * k); hands(7 * k, -150 * k); if (f.t > 0.9) f.go('act', 'spines'); }
    else {
      // Three in a row, each where somebody is about to be.
      const gap = 0.62, wait = 0.95, k = clamp(f.t / 0.2, 0, 1);
      f.set('pitch', -5 + 9 * k); hands(7 - 9 * k, 20);
      if (f.n % 2 === 0 && f.n < 6 && f.t > (f.n / 2) * (gap + wait)) { f.n++; f.mark.copy(p.pos).addScaledVector(p.vel, wait * 0.55); f.mark.y = g.world.height(f.mark.x, f.mark.z); g.warn(f.mark, 6, wait, f.glow); }
      else if (f.n % 2 === 1 && f.t > ((f.n - 1) / 2) * (gap + wait) + wait) { f.n++; g.smite(f, { at: f.mark, r: 6.2, up: 9, damage: 60, shake: 0.5, push: [8, 18] }); g.explode(tmp.copy(f.mark).setY(f.mark.y + 1), 3, f.glow); g.shockwave(f.mark, 7); g.boom(f.mark, 3.4); g.world.blast(f.mark, 5, 320); }
      if (f.n >= 6) f.go('rest', 'spines');
    }
  } else if (f.state !== 'rest') {
    legs(walk(f, dt, g, 0, 0, 0, 6)); f.face(p.pos, 1.2, dt);
    if (f.state === 'wind') { const k = min(1, f.t); f.set('pitch', -8 * k); hands(8 * k, -90 * k); if (f.t > 1) f.go('act', 'throw'); }
    else {
      f.set('pitch', 4); hands(8, 30);
      if (f.n < 2 && f.t > f.n * 0.5) {
        const from = f.point(f.n++ ? 'gripR' : 'gripL', 0, 1, 0), to = p.center(aim).addScaledVector(p.vel, (from.distanceTo(aim) / 68) * 0.8);
        g.fire(p, { look: 'rock', p: from, v: to.sub(from).normalize().multiplyScalar(68), damage: 62, splash: 5, size: 1.8, color: f.glow, life: 3, r: 1.2, turn: 0.25 }); g.boom(from, 3);
      }
      if (f.t > 1.1) f.go('rest', 'throw');
    }
  } else {
    // Down on its face it takes a while to get up again, with its back to the sky.
    const fell = f.last === 'slam', long = fell ? 2.3 : 1.1, k = fell ? clamp((f.t - 1.1) / 1.1, 0, 1) : 1;
    legs(walk(f, dt, g, 0, 0, 0, 6)); f.set('pitch', fell ? 86 * (1 - k * k * (3 - 2 * k)) : 3); hands(fell ? 3 * (1 - k) : 0, 10);
    if (f.t > long) { f.calm = 1.8 + random() * 1.8; f.go('chase'); }
  }
};

/** Artillery. It hardly moves, and it reaches almost everything. */
const rampart: Brain = (f, dt, g) => {
  const p = f.prey, ship = !onFoot(p.craft), { d, x, z } = toPrey(f), range = ship ? 135 : 80, high = ship || altitude(g, p) > 9, at = p.center(aim);
  const off = ((((Math.atan2(x, z) - f.yaw) % (PI * 2)) + PI * 3) % (PI * 2)) - PI, up = high ? clamp(Math.atan2(at.y - f.pos.y - 9, d) * DEG, -4, 80) : 58;
  if (f.state === 'arrive') { f.set('barrel', -20); f.set('pitch', -24 * (1 - emerge(f, g, 12, 1.8))); return; }
  const v = walk(f, dt, g, x, z, f.state === 'chase' && d > range * 0.85 ? f.kind.speed : 0, 3);
  if (step(f, v * dt * 0.5) && v > 1) footfall(f, g, 1.4);
  const s = sin(f.gait) * 18 * min(1, v / 2);
  f.set('hip0L', s); f.set('hip1R', s); f.set('hip0R', -s); f.set('hip1L', -s);
  f.face(p.pos, 0.35, dt);
  f.set('turn', off * DEG); f.set('barrel', -up); f.set('head', clamp(-up * 0.3, -30, 10));
  if (f.state === 'chase') { f.set('recoil', 0); f.set('pitch', 0); if (f.calm <= 0 && p.alive && d < range * 1.15) { f.go('wind', 'barrage'); g.sound('charge', f.pos, 1.4); } }
  else if (f.state === 'wind') { f.set('recoil', -1.2 * min(1, f.t)); f.set('pitch', 4); if (f.t > 1.25) f.go('act', 'barrage'); }
  else if (f.state === 'act') {
    const shells = 3 + min(2, Math.floor(g.level / 10));
    if (f.n < shells && f.t > f.n * 0.42) {
      const from = f.point('barrel', 0, 0, 5.4), spread = f.n++ * 3;
      f.set('recoil', -1.6);
      if (high) g.fire(p, { look: 'rock', p: from, v: at.addScaledVector(p.vel, (from.distanceTo(at) / 74) * 0.85).sub(from).normalize().multiplyScalar(74), damage: 56, splash: 6, size: 1.7, color: f.glow, life: 3.4, turn: 0.3, r: 1.2 });
      else {
        const T = clamp(d / 34, 1.3, 2.4), to = tmp.copy(p.pos).addScaledVector(p.vel, T * 0.6).add(new THREE.Vector3((random() - 0.5) * spread, 0, (random() - 0.5) * spread)).clone();
        to.y = g.world.height(to.x, to.z);
        g.fire(p, { look: 'rock', p: from, v: lob(from, to, T, 30), gravity: 30, damage: 64, splash: 6, size: 1.5, color: f.glow, life: T + 1, r: 0.8 });
        g.warn(to, 6, T, f.glow);
      }
      g.muzzle(from, at.copy(p.pos).sub(from).normalize(), 3, f.glow); g.boom(from, 4); g.shake(f.pos, 0.25, 60);
    } else f.set('recoil', f.t - (f.n - 1) * 0.42 < 0.1 ? -1.6 : 0);
    if (f.t > shells * 0.42 + 0.4) f.go('rest');
  } else if (f.t > 1.2) { f.calm = 2.4 + random() * 1.8; f.go('chase'); }
};

/** Drifts closer and lets its sacs go off all at once. */
const hive: Brain = (f, dt, g) => {
  const p = f.prey, wide = onFoot(p.craft) ? 17 : 32, at = p.center(aim), d = f.pos.distanceTo(at), a = g.time * 0.13 * (f.seed % 2 < 1 ? 1 : -1) + f.seed, busy = f.state === 'wind' || f.state === 'act';
  tmp.set(at.x + sin(a) * wide, at.y + 8 + sin(g.time * 0.6 + f.seed) * 2, at.z + cos(a) * wide);
  tmp.y = max(tmp.y, g.world.height(tmp.x, tmp.z) + 8);
  if (f.state === 'arrive' && (d < wide * 2 || f.t > 4)) f.go('chase');
  if (f.state === 'chase' && f.calm <= 0 && d < wide * 2.4 && p.alive) { f.go('wind'); g.sound('gather', f.pos, 1); }
  if (f.state === 'wind' && f.t > 0.95) f.go('act');
  if (f.state === 'act') {
    if (f.n < 6 && f.t > f.n * 0.11) { const i = f.n++, b = f.yaw + (i / 6) * PI * 2; volley(f, g, f.point(`pod${i}`, 0, -2.2, 1), new THREE.Vector3(sin(b), 0.35, cos(b)).normalize(), 24, 13); }
    if (f.t > 1) { f.calm = 2.6 + random() * 2; f.go('chase'); }
  }
  const to = tmp.sub(f.pos), far = to.length();
  f.vel.lerp(to.multiplyScalar(min(f.kind.speed * (d > 70 ? 2.4 : busy ? 0.3 : 1), far) / max(far, 1e-3)), 1 - Math.exp(-1.6 * dt));
  f.pos.addScaledVector(f.vel, dt);
  f.pos.y = max(f.pos.y, g.world.height(f.pos.x, f.pos.z) + 5);
  f.yaw += dt * (busy ? 1.6 : 0.35);
  f.body.pose.attitude = [clamp(f.vel.z * 1.4, -16, 16), 0, clamp(-f.vel.x * 1.4, -16, 16)];
  const swell = f.state === 'wind' ? -58 * min(1, f.t * 1.4) : f.state === 'act' ? 14 : -8 + sin(g.time * 1.7 + f.seed) * 7;
  f.set('pitch', sin(g.time * 0.9 + f.seed) * 5);
  for (let i = 0; i < 6; i++) f.set(`pod${i}`, swell);
};

const colossus: Brain = (f, dt, g) => {
  const p = f.prey, { d, x, z } = toPrey(f), ship = !onFoot(p.craft), rage = f.hp < f.max * 0.45 ? 1.45 : 1;
  const stand = () => { for (const s of ['L', 'R']) { f.set(`hip${s}`, -24); f.set(`knee${s}`, 52); f.set(`ankle${s}`, -28); f.set(`arm${s}`, -20); f.set(`elbow${s}`, -48); f.set(`out${s}`, 16); } };
  const look = () => {
    const h = f.point('neck'), a = ((((Math.atan2(p.pos.x - h.x, p.pos.z - h.z) - f.yaw) % (PI * 2)) + PI * 3) % (PI * 2)) - PI, up = Math.atan2(p.center(aim).y - h.y, max(6, flat(p.pos, h))) * DEG;
    f.set('neckYaw', clamp(a * DEG, -56, 56)); f.set('neck', clamp(-up * 0.4 + 4, -40, 46)); f.set('head', clamp(-up * 0.6, -50, 50));
  };
  if (f.state === 'arrive') {
    stand(); look(); f.set('jaw', f.t > 1.4 ? 44 : 6);
    if (!f.n) { f.n = 1; g.sound('roar', f.pos, 2); }
    f.set('pitch', -30 * (1 - emerge(f, g, 30, 2.6)));
    return;
  }
  if (f.state === 'chase') {
    const v = walk(f, dt, g, x, z, d > (ship ? 40 : 14) ? f.kind.speed * rage * (d > 60 ? 1.7 : 1) : 0, 2);
    f.face(p.pos, 0.9 * rage, dt); look();
    if (step(f, v * dt * 0.34)) footfall(f, g, 3);
    const s = sin(f.gait), c = cos(f.gait), go = min(1, v / 3);
    f.set('hipL', -24 + s * 26 * go); f.set('hipR', -24 - s * 26 * go); f.set('kneeL', 52 + max(0, -c) * 34 * go); f.set('kneeR', 52 + max(0, c) * 34 * go);
    f.set('ankleL', -28 - s * 14 * go); f.set('ankleR', -28 + s * 14 * go); f.set('armL', -20 - s * 18 * go); f.set('armR', -20 + s * 18 * go); f.set('pitch', 2 + abs(c) * 3 * go); f.set('jaw', 8); f.set('elbowL', -48); f.set('elbowR', -48);
    if (f.calm <= 0 && p.alive) {
      const pick = random();
      if (d < 26 && altitude(g, p) < 14 && pick < 0.7) f.go('wind', 'stomp');
      else if (pick < 0.5) { f.go('wind', 'breath'); g.sound('charge', f.pos, 2); }
      else if (pick < 0.78 || ship || g.beasts.length > 12) f.go('wind', 'spines');
      else f.go('wind', 'brood');
    }
  } else if (f.move === 'stomp') {
    look(); walk(f, dt, g, 0, 0, 0, 4);
    if (f.state === 'wind') {
      if (!f.n) { f.n = 1; ahead(f, 4, f.mark); g.warn(f.mark, 15, 1.1 / rage + 0.1, f.glow); }
      f.set('hipR', -88); f.set('kneeR', 96); f.set('pitch', -12); f.set('armL', -50); f.set('armR', 20); f.set('jaw', 30);
      if (f.t > 1.1 / rage) f.go('act', 'stomp');
    } else if (f.state === 'act') {
      f.set('hipR', -20); f.set('kneeR', 40); f.set('pitch', 14);
      if (!f.n && f.t > 0.14) {
        f.n = 1; f.mark.y = g.world.height(f.mark.x, f.mark.z);
        g.shockwave(f.mark, 16); g.explode(tmp.copy(f.mark).setY(f.mark.y + 1), 4, f.glow); g.boom(f.mark, 8); g.shake(f.mark, 0.8, 150); g.world.blast(f.mark, 14, 900);
        g.quake(f.mark, 58, 75, f.glow);
        g.smite(f, { at: f.mark, r: 15.5, up: 6, damage: 130, shake: 0.9, push: [30, 14] });
      }
      if (f.t > 0.8) f.go('rest');
    }
  } else if (f.move === 'breath') {
    f.face(p.pos, 0.6, dt); walk(f, dt, g, 0, 0, 0, 4);
    if (f.state === 'wind') {
      look(); stand(); f.set('pitch', -8); f.set('jaw', 40);
      if (f.t > 1.4) { f.go('act', 'breath'); f.spot.copy(p.center(aim)).addScaledVector(p.vel, -0.5).add(tmp.set(z * 12, -4, -x * 12)); g.sound('lance', f.pos, 2); }
    } else if (f.state === 'act') {
      look(); f.set('pitch', 6); f.set('jaw', 46);
      chase(f, dt, 16 * rage);
      if (random() < dt * 14) scorchAt(f, g, f.point('head', 0, -0.4, 2.9));
      if (f.t > 2.6) f.go('rest');
    }
  } else if (f.move === 'spines') {
    look(); stand(); walk(f, dt, g, 0, 0, 0, 4); f.face(p.pos, 0.8, dt);
    if (f.state === 'wind') {
      f.set('pitch', 30); f.set('jaw', 26);
      if (f.t > 1.1) f.go('act', 'spines');
    } else if (f.state === 'act') {
      const n = Math.round((ship ? 14 : 9) * rage);
      if (f.n < n && f.t > f.n * 0.1) { const a = (f.n / n) * PI * 2 + f.yaw, { targets } = g; f.n++; volley(f, g, f.point('pitch', 0, 6.5, -4), new THREE.Vector3(sin(a) * 0.7, 1, cos(a) * 0.7).normalize(), 32, 34, targets[f.n % targets.length] ?? p); }
      if (f.t > n * 0.1 + 0.4) f.go('rest');
    }
  } else if (f.move === 'brood') {
    stand(); walk(f, dt, g, 0, 0, 0, 4);
    f.set('neck', -30); f.set('head', -34); f.set('jaw', 46); f.set('pitch', -14); f.set('armL', -70); f.set('armR', -70); f.set('outL', 60); f.set('outR', 60);
    if (!f.n) { f.n = 1; g.sound('roar', f.pos, 2); g.shake(f.pos, 0.5, 160); }
    if (f.state === 'wind' && f.t > 0.7) { f.go('act', 'brood'); f.n = 1; hatch(f, g, 4, 13); }
    if (f.state === 'act' && f.t > 0.9) f.go('rest');
  }
  if (f.state === 'rest') { stand(); look(); walk(f, dt, g, 0, 0, 0, 4); f.set('pitch', 8); f.set('jaw', 14); if (f.t > 0.9 / rage) { f.calm = (1.4 + random() * 1.6) / rage; f.go('chase'); } }
};

const LINKS = 17, STEP = 2.3;
const wyrm: Brain = (f, dt, g) => {
  const p = f.prey, ship = !onFoot(p.craft), at = p.center(aim), rage = f.hp < f.max * 0.45 ? 1.3 : 1, wide = ship ? 62 : 44, d = f.pos.distanceTo(at);
  let speed = f.kind.speed * rage * (ship ? 1.2 : 1), turn = 1.15;
  const a = g.time * 0.34 + f.seed;
  tmp.set(at.x + sin(a) * wide, at.y + 13 + sin(a * 1.7) * 9, at.z + cos(a) * wide);
  if (f.state === 'arrive') { speed *= 1.5; if (!f.n) { f.n = 1; g.sound('roar', f.pos, 2); } if (d < wide * 1.5 || f.t > 6) f.go('chase'); }
  else if (f.state === 'chase' && f.calm <= 0 && p.alive && d < wide * 2.2) { const m = random() < 0.5 ? 'dive' : 'volley'; f.go('wind', m); g.sound(m === 'dive' ? 'roar' : 'charge', f.pos, 1.6); }
  else if (f.move === 'dive' && f.state !== 'chase' && f.state !== 'rest') {
    tmp.copy(at).addScaledVector(p.vel, 0.35);
    if (f.state === 'wind') { turn = 2; speed *= 0.7; if (f.t > 0.9 && f.dir.angleTo(tmp.clone().sub(f.pos).normalize()) < 0.4) { f.go('act', 'dive'); f.touched.clear(); } else if (f.t > 3.5) f.go('chase'); }
    else {
      speed *= 2; turn = 0.95;
      const mouth = f.point('head', 0, 0, 2);
      for (const o of g.targets) if (!f.touched.has(o.id) && touches(o, mouth, 2.6)) { f.touched.add(o.id); f.n = 1; g.wound(o, 125, f, 0.9, [f.dir.x * 30, 10, f.dir.z * 30]); }
      if (f.t > 2.4 || (f.n && f.t > 0.4) || f.dir.dot(tmp.clone().sub(f.pos)) < -6) f.go('rest');
    }
  } else if (f.move === 'volley' && f.state !== 'chase' && f.state !== 'rest') {
    tmp.lerp(at, 0.35);
    if (f.state === 'wind') { if (f.t > 0.9) f.go('act', 'volley'); }
    else {
      const n = Math.round((ship ? 11 : 8) * rage), mouth = f.point('head', 0, -0.2, 4);
      if (f.n < n && f.t > f.n * 0.14) { f.n++; volley(f, g, mouth, at.clone().sub(mouth).normalize().add(new THREE.Vector3(random() - 0.5, random() * 0.7, random() - 0.5).multiplyScalar(0.8)).normalize(), ship ? 40 : 30, 30, g.targets[f.n % g.targets.length] ?? p); }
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
  f.yaw = yaw;
  f.body.pose.attitude = [pitch * DEG, 0, 0];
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
    const h = trail[k]!, wave = sin(g.time * 2.6 - i * 0.55) * 5;
    f.set(`t${i}`, clamp((h.yaw - py) * DEG, -36, 36) + wave); f.set(`d${i}`, clamp((h.pitch - pp) * DEG, -30, 30));
    py = h.yaw; pp = h.pitch;
  }
};

export const brains: Record<Species['id'] | 'kaiju', Brain> = { skitter, spitter, wraith, brute, colossus, wyrm, flicker, scarab, rampart, hive, jackal, razorback, cairn, menhir, kaiju };

import * as THREE from 'three';
import { TIMES, muzzles } from '../content/kaiju.ts';
import { lob, steer } from '../game/hit.ts';
import type { FxMount } from '../engine/assembly/unit.ts';
import type { Move } from '../net/protocol.ts';
import type { Arena } from './arena.ts';
import type { Beast, Prey } from './beast.ts';
import type { Brain } from './brains.ts';
import { ahead, altitude, chase, clamp, emerge, footfall, hatch, scorchAt, step, toPrey, volley, walk } from './moves.ts';

/**
 * One brain for every kaiju, whatever it is made of. It can only do what its parts allow (see `TAGS` in
 * `content/kaiju.ts`), and among those it picks what suits the moment: claws for whoever stands close, breath for whoever
 * does not.
 *
 * Joint angles here are added to the stance that the parts come with, so 0 is at rest.
 */
const { sin, cos, PI, max, min, abs, random } = Math;
const tmp = new THREE.Vector3(), aim = new THREE.Vector3();
/** Gravity during a leap. More makes it higher and steeper. */
const HOP = 170;
const UP = new THREE.Vector3(0, 1, 0);
/** How many times the ground breaks open along one line, and when, in seconds after the blow. */
const CRACKS = 7, CRACK = (i: number) => 0.14 + i * 0.13;

/** How much it wants to, given the distance on the ground and the height of its prey, both in units of its own size. 0 is never. How long each takes is in `TIMES`. */
const WANTS: Partial<Record<Move, (d: number, high: number, g: Arena) => number>> = {
  swipe: (d, h) => (d < 19 && h < 24 ? 4 : 0),
  slam: (d, h) => (d < 20 && h < 7 ? 2.5 : 0),
  stomp: (d, h) => (d < 17 && h < 7 ? 2.5 : 0),
  sweep: (d, h) => (d < 21 && h < 9 ? 2.5 : 0),
  leap: (d, h) => (d > 24 && d < 75 && h < 12 ? 2 : 0),
  charge: (d, h) => (d > 24 && d < 85 && h < 9 ? 2 : 0),
  breath: (d) => (d < 110 ? (d > 16 ? 3 : 1) : 0),
  barrage: (d) => (d < 130 ? (d > 14 ? 2.5 : 1) : 0),
  gale: (d) => (d < 45 ? 1.5 : 0),
  brood: (_d, _h, g) => (g.beasts.length < 9 ? 1 : 0),
  nova: (d, h) => (d < 26 && h < 20 ? 3 : 0),
  rain: (d, _h, g) => (d < 130 ? min(3.5, 2 + g.targets.length * 0.3) : 0),
  rupture: (d, h) => (d < 60 && h < 13 ? 3 : 0),
  hurl: (d) => (d > 18 ? 0.7 : 0),
};
/** What it goes on with right away, if it can. Each of these starts about where the other one ends. */
const THEN: Partial<Record<Move, readonly Move[]>> = {
  swipe: ['sweep', 'slam', 'stomp'], slam: ['rupture', 'swipe', 'sweep'], stomp: ['swipe', 'slam'], sweep: ['swipe', 'leap', 'charge'], leap: ['nova', 'sweep', 'swipe'], charge: ['sweep', 'swipe', 'stomp'],
  breath: ['charge', 'leap', 'barrage'], barrage: ['leap', 'charge', 'rain'], gale: ['rain', 'barrage', 'breath'], rain: ['charge', 'leap', 'breath'], hurl: ['charge', 'leap'],
};

export const kaiju: Brain = (f, dt, g) => {
  const k = f.kaiju!, S = k.scale, p = f.prey, { d, x, z } = toPrey(f), { temper } = k, rage = temper.rage[f.phase]!, wild = f.phase > 1, hurt = k.fury;
  // Nothing it did before counts any more, unless it is said again.
  f.joints = {};
  const both = (name: string, v: number) => { f.set(`L.${name}`, v); f.set(`R.${name}`, v); };
  const stride = (v: number) => {
    if (step(f, (v * dt * 2 * PI) / (15 * S)) && v > 1.5) footfall(f, g, 3);
    const s = sin(f.gait), c = cos(f.gait), go = min(1, v / 4);
    f.set('L.hipPitch', s * 21 * go); f.set('R.hipPitch', -s * 21 * go); f.set('L.knee', max(0, -c) * 30 * go); f.set('R.knee', max(0, c) * 30 * go); f.set('L.ankle', -s * 13 * go); f.set('R.ankle', s * 13 * go);
    f.set('L.shoulderPitch', -s * 13 * go); f.set('R.shoulderPitch', s * 13 * go);
    f.set('bodyYaw', s * 6 * go); f.set('bodyPitch', 3 * go + abs(c) * 2 * go); f.set('tail0', s * 8 * go); f.set('tail1', sin(f.gait - 0.7) * 8 * go);
    f.body.pose.attitude = [2 * go, 0, s * 2 * go];
  };
  const halt = () => stride(walk(f, dt, g, 0, 0, 0, 4));
  if (f.state !== 'act' || f.move !== 'breath') { p.center(aim); f.spot.lerp(aim, 1 - Math.exp(-5 * dt)); }

  if (f.state === 'arrive') {
    // Up out of the ground, and everybody hears about it.
    if (!f.n) { f.n = 1; g.sound('roar', f.pos, 2.4); }
    const e = emerge(f, g, 34 * S, 3.4);
    f.set('bodyPitch', -16 * e); f.set('jaw', e > 0.5 ? 44 : 0); both('shoulderRoll', 40 * e); both('shoulderPitch', -30 * e); f.set('wingRoll', 26 * e);
    if (f.n === 1 && e > 0.6) { f.n = 2; g.sound('roar', f.pos, 2.4); g.shake(f.pos, 0.8, 260); g.shockwave(tmp.copy(f.pos).setY(g.world.height(f.pos.x, f.pos.z)), 16 * S); }
    return;
  }

  if (f.state === 'chase') {
    const near = f.kind.radius + temper.near, hurry = d > 80 ? 1.9 : 1;
    stride(walk(f, dt, g, x, z, d > near ? k.speed * rage * hurry : 0, 2));
    f.face(p.pos, 0.85 * rage, dt);
    f.set('jaw', 4);
    if (turns(f, g)) return;
    if (f.calm <= 0 && p.alive && !g.mayRage) f.calm = 0.25 + random() * 0.4;
    else if (f.calm <= 0 && p.alive) { const m = choose(f, g, d / S, altitude(g, p) / S); if (m) { f.go('wind', m); if (m === 'breath' || m === 'barrage' || m === 'nova') g.sound('charge', f.pos, 2); else if (m === 'charge' || m === 'leap' || m === 'rain' || m === 'rupture') g.sound('roar', f.pos, 1.4); } else f.calm = 0.4; }
    return;
  }

  if (f.state === 'rest') {
    // Out of breath. The bigger the attack was, the longer this takes, and that is the moment to hit it.
    const tired = TIMES[f.last]?.[2] ?? 0.8, heave = sin(f.t * 5) * min(1, tired * 0.5);
    halt(); f.face(p.pos, 0.3, dt);
    f.set('bodyPitch', 10 + tired * 5 + heave * 3); f.set('neckPitch', tired * 5); f.set('headPitch', 4 + heave * 4); f.set('jaw', 14 + heave * 6); both('shoulderPitch', 8 + tired * 4); both('knee', tired * 7); both('hipPitch', -tired * 4); both('ankle', -tired * 3);
    if (turns(f, g)) return;
    if (f.t > (tired + f.chain * 0.5) / rage) { f.chain = 0; f.calm = ((0.7 + random() * 1.3) * temper.calm) / rage; f.go('chase'); }
    return;
  }

  const [wind, act] = TIMES[f.move] ?? TIMES.roar!, plan = { wind, act }, winding = f.state === 'wind', at = f.t / (winding ? wind / rage : act);
  switch (f.move) {
    case 'swipe': {
      // With the arm that is closer. When it is angry, the other one follows.
      if (winding && !f.n) { f.n = 1; f.skirt = x * cos(f.yaw) - z * sin(f.yaw) > 0 ? 1 : -1; }
      const cut = (second: boolean) => {
        const m = (second ? -1 : 1) * f.skirt, s = m > 0 ? 'L' : 'R', dir = tmp.set(sin(f.yaw), 0, cos(f.yaw)).clone(), across = new THREE.Vector3(dir.z, 0, -dir.x), mid = ahead(f, 11 * S).setY(f.pos.y + min(13 * S, max(5, p.pos.y - f.pos.y + 4)));
        g.rake(mid.addScaledVector(across, m * 7 * S), across.multiplyScalar(-m * 15 * S).setY(-5 * S), dir, S * 1.5, f.glow);
        g.sound('slash', f.pos, 1.6); g.shake(f.pos, 0.3, 90); g.world.blast(ahead(f, 12 * S).setY(f.pos.y + 4), 9 * S, 700);
        g.smite(f, { at: ahead(f, 10 * S), r: 13 * S, up: 26 * S, damage: 95 * hurt, shake: 0.7, push: [24, 8] });
        return s;
      };
      const pose = (m: number, back: boolean) => { const s = m > 0 ? 'L' : 'R'; f.set(`${s}.shoulderPitch`, back ? -96 : -44); f.set(`${s}.shoulderRoll`, back ? 62 : -14); f.set(`${s}.elbow`, back ? -12 : 26); f.set('bodyYaw', m * (back ? 30 : -34)); f.set('bodyPitch', back ? -6 : 18); };
      halt(); f.set('jaw', 30);
      if (winding) { f.face(p.pos, 1.5, dt); pose(f.skirt, true); break; }
      const again = wild && f.t > 0.42;
      pose(again ? -f.skirt : f.skirt, again && f.t < 0.56);
      if (!f.n && f.t > 0.12) { f.n = 1; cut(false); }
      if (again && f.n === 1 && f.t > 0.62) { f.n = 2; cut(true); }
      break;
    }
    case 'slam': {
      halt();
      if (winding) {
        f.face(p.pos, 1.1, dt);
        if (!f.n && at > 0.25) { f.n = 1; ahead(f, 11 * S, f.mark); g.warn(f.mark, 12 * S, plan.wind / rage - f.t + 0.16, f.glow); }
        both('shoulderPitch', -130); both('shoulderRoll', 14); both('elbow', -10); f.set('bodyPitch', -18); f.set('jaw', 46);
      } else {
        both('shoulderPitch', -42); both('elbow', 30); f.set('bodyPitch', 36); f.set('jaw', 20);
        if (!f.n && f.t > 0.16) { f.n = 1; crash(f, g, f.mark, 12 * S, 115 * hurt); }
      }
      break;
    }
    case 'stomp': {
      halt();
      if (winding) {
        f.face(p.pos, 1.1, dt);
        if (!f.n && at > 0.2) { f.n = 1; ahead(f, 6 * S, f.mark); g.warn(f.mark, 11 * S, plan.wind / rage - f.t + 0.16, f.glow); }
        f.set('R.hipPitch', -52); f.set('R.knee', 38); f.set('R.ankle', 8); f.set('bodyPitch', -12); f.set('jaw', 30); both('shoulderRoll', 24);
      } else {
        f.set('R.hipPitch', -12); f.set('bodyPitch', 14);
        if (!f.n && f.t > 0.14) { f.n = 1; crash(f, g, f.mark, 11 * S, 115 * hurt); }
      }
      break;
    }
    case 'sweep': {
      halt();
      if (winding) {
        f.face(p.pos, 0.8, dt);
        if (!f.n) { f.n = 1; g.warn(f.pos, 20 * S, plan.wind / rage + 0.3, f.glow); }
        f.set('bodyYaw', 34); f.set('bodyPitch', 12); both('shoulderRoll', 34); for (let i = 0; i < 5; i++) f.set(`tail${i}`, -26);
      } else {
        // All the way around once, tail last.
        f.yaw += (dt / plan.act) * PI * 2 * min(1.35, 2.7 * (1 - at));
        f.set('bodyYaw', 28); f.set('bodyPitch', 16); both('shoulderRoll', 40); for (let i = 0; i < 5; i++) f.set(`tail${i}`, 22 - i * 3);
        if (!f.n && f.t > 0.26) {
          f.n = 1;
          g.sound('swing', f.pos, 2); g.shockwave(f.pos, 20 * S); g.shake(f.pos, 0.5, 130); g.world.blast(f.pos, 19 * S, 800);
          g.smite(f, { at: f.pos, r: 20.5 * S, up: 9 * S, damage: 100 * hurt, shake: 0.8, push: [36, 13] });
        }
      }
      break;
    }
    case 'leap': {
      if (winding) {
        halt(); f.face(p.pos, 1.6, dt);
        both('hipPitch', -26); both('knee', 46); both('ankle', -20); f.set('bodyPitch', 22); both('shoulderPitch', 26); f.set('wingYaw', 30);
      } else if (f.t < plan.act - 0.25) {
        const T = plan.act - 0.25, r = g.world.layout.radius * 0.9;
        if (!f.n) {
          f.n = 1;
          f.mark.copy(p.pos).addScaledVector(p.vel, 0.7); f.mark.y = 0;
          const m = Math.hypot(f.mark.x, f.mark.z); if (m > r) f.mark.multiplyScalar(r / m);
          f.mark.y = g.world.height(f.mark.x, f.mark.z);
          g.warn(f.mark, 13 * S, T, f.glow); g.shockwave(f.pos, 9 * S); g.sound('jump', f.pos, 2); g.boom(f.pos, 4); g.shake(f.pos, 0.5, 120);
          f.vel.copy(lob(f.pos, f.mark, T, HOP));
        }
        f.vel.y -= HOP * dt; f.pos.addScaledVector(f.vel, dt);
        f.pos.y = max(f.pos.y, g.world.height(f.pos.x, f.pos.z));
        const up = f.vel.y > 0;
        both('hipPitch', up ? 18 : -34); both('knee', up ? 10 : 34); f.set('bodyPitch', up ? -10 : 14); both('shoulderPitch', -70); both('shoulderRoll', 36); f.set('wingRoll', 30); f.set('jaw', 46);
      } else {
        if (f.n === 1) { f.n = 2; f.vel.set(0, 0, 0); f.pos.y = g.world.height(f.pos.x, f.pos.z); crash(f, g, f.pos, 13 * S, 125 * hurt); }
        halt(); both('hipPitch', -30); both('knee', 50); both('ankle', -20); f.set('bodyPitch', 30);
      }
      break;
    }
    case 'charge': {
      if (winding) {
        halt(); f.face(p.pos, 1.8, dt);
        f.set('bodyPitch', 28 + sin(f.t * 22) * 3); f.set('headPitch', -16); f.set('jaw', 34); both('shoulderPitch', 24);
        f.dir.set(x, 0, z); f.touched.clear();
      } else {
        steer(f.dir, tmp.set(x, 0, z).normalize(), 0.4 * dt);
        stride(walk(f, dt, g, f.dir.x, f.dir.z, 34 * min(1, (plan.act - f.t) * 2.5), 3.5));
        f.yaw = Math.atan2(f.dir.x, f.dir.z);
        f.set('bodyPitch', 34); f.set('headPitch', -20); both('shoulderPitch', 40);
        for (const o of g.targets) if (!f.touched.has(o.id) && altitude(g, o) < 14 * S && near2(o, f, f.kind.radius + 4)) { f.touched.add(o.id); g.wound(o, 105 * hurt, f, 0.8, [f.dir.x * 38, 15, f.dir.z * 38]); }
        if (Math.hypot(f.pos.x, f.pos.z) > g.world.layout.radius * 0.985) { f.go('rest'); g.boom(f.pos, 6); g.shake(f.pos, 0.6, 160); return; }
      }
      break;
    }
    case 'breath': {
      halt();
      if (winding) { f.face(p.pos, 0.9, dt); f.set('bodyPitch', -10); f.set('jaw', 40); f.set('headPitch', -6); both('shoulderRoll', 20); break; }
      if (!f.n) { f.n = 1; g.sound('lance', f.pos, 2.4); g.shake(f.pos, 0.4, 200); f.spot.copy(p.center(aim)).addScaledVector(p.vel, -0.5).add(tmp.set(z * 14, -6, -x * 14)); }
      f.face(p.pos, 0.55, dt); f.set('bodyPitch', 12); f.set('jaw', 48); both('shoulderPitch', 16); both('shoulderRoll', 30);
      chase(f, dt, 17 * rage);
      if (random() < dt * 14) { const [m] = muzzles(f.body.unit, 'breath'); scorchAt(f, g, m ? out(m).from : f.point('headPitch')); }
      break;
    }
    case 'barrage': {
      halt(); f.face(p.pos, 0.7, dt);
      f.set('bodyPitch', winding ? 26 : 20); f.set('jaw', 26); f.set('tailLift', 24); both('shoulderPitch', -30);
      if (winding) break;
      const guns = muzzles(f.body.unit, 'barrage'), n = Math.round(12 * rage);
      while (guns.length && f.n < n && f.t > (f.n / n) * plan.act * 0.85) {
        const gun = guns[f.n % guns.length]!, prey = g.targets[f.n % Math.max(1, g.targets.length)] ?? p, { from, dir } = out(gun);
        f.n++;
        if (gun.def.shot === 'homing' || gun.def.shot === 'missile' || altitude(g, prey) > 9) volley(f, g, from, dir.lerp(tmp.set(0, 1, 0), 0.4).normalize(), 32, 32 * hurt, prey);
        else {
          const T = clamp(from.distanceTo(prey.pos) / 42, 1, 2.2), to = tmp.copy(prey.pos).addScaledVector(prey.vel, T * 0.6 * random()).add(new THREE.Vector3((random() - 0.5) * 12, 0, (random() - 0.5) * 12)).clone();
          to.y = g.world.height(to.x, to.z);
          g.fire(prey, { look: 'acid', p: from, v: lob(from, to, T, 30), gravity: 30, damage: 48 * hurt, splash: 5.5, size: 1.1, color: f.glow, life: T + 1, r: 0.5 });
          g.warn(to, 5.5, T, f.glow); g.muzzle(from, dir, 1.6, f.glow); g.sound('cannon', from, 1.4);
        }
      }
      break;
    }
    case 'gale': {
      // The push itself happens on each page, for as long as this lasts.
      halt(); f.face(p.pos, 0.6, dt);
      if (winding) { f.set('wingYaw', 52); f.set('wingRoll', 30); f.set('bodyPitch', -12); f.set('jaw', 30); break; }
      if (f.t > f.n * 0.42) { f.n++; g.sound('swing', f.pos, 2.4); g.shake(f.pos, 0.22, 120); }
      f.set('wingYaw', sin((f.t / 0.42) * PI * 2) * 60); f.set('wingRoll', cos((f.t / 0.42) * PI * 2) * 26); f.set('bodyPitch', 14);
      break;
    }
    case 'brood': {
      halt(); f.set('bodyPitch', winding ? 30 : -8); both('shoulderRoll', 40); f.set('jaw', 40);
      if (winding && !f.n) { f.n = 1; g.sound('roar', f.pos, 1.8); }
      if (!winding && !f.n) { f.n = 1; hatch(f, g, 4 + Math.floor(g.targets.length / 2), f.kind.radius + 5); g.shake(f.pos, 0.4, 120); }
      break;
    }
    case 'nova': {
      // Curls up around the light in its chest, and then lets go of it. Outside the ring or high above it nothing happens.
      halt();
      if (winding) {
        if (!f.n) { f.n = 1; f.mark.copy(f.pos); g.warn(f.mark, 24 * S, plan.wind / rage + 0.12, f.glow); }
        f.set('bodyPitch', 34 * at); f.set('neckPitch', 20 * at); f.set('jaw', 8); both('shoulderPitch', -40 * at); both('shoulderRoll', -8 * at); both('elbow', 34 * at); f.set('wingYaw', -20 * at);
      } else {
        f.set('bodyPitch', -22); f.set('headPitch', -18); f.set('jaw', 52); both('shoulderPitch', -20); both('shoulderRoll', 74); f.set('wingRoll', 34);
        if (!f.n && f.t > 0.12) {
          f.n = 1;
          const from = f.mark.clone().setY(f.mark.y + 13 * S);
          g.explode(from, 6 * S, f.glow, false); g.shockwave(f.mark, 24 * S); g.scorch(f.mark, 14 * S, f.glow); g.boom(f.mark, 11); g.shake(f.mark, 1, 240); g.sound('lance', f.mark, 2);
          for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, p = new THREE.Vector3(f.mark.x + sin(a) * 17 * S, 0, f.mark.z + cos(a) * 17 * S); p.y = g.world.height(p.x, p.z) + 2; g.explode(p, 1.7 * S, f.glow); }
          g.world.blast(f.mark, 21 * S, 1300);
          g.smite(f, { at: f.mark, r: 24 * S, up: 22 * S, damage: 125 * hurt, shake: 1, push: [44, 16] });
          if (wild) g.quake(f.mark, 58 * S, 65 * hurt, f.glow);
        }
      }
      break;
    }
    case 'rain': {
      // Calls something down on everybody at once. The rings on the ground say where, a moment ahead.
      halt(); f.face(p.pos, 0.5, dt);
      f.set('bodyPitch', -20); f.set('headPitch', -30); f.set('neckPitch', -14); f.set('jaw', winding ? 30 : 54); both('shoulderPitch', winding ? -60 : -120); both('shoulderRoll', 40); f.set('wingRoll', 24);
      if (winding) break;
      const crowd = max(1, g.targets.length), n = Math.round((8 + 4 * min(5, crowd)) * rage);
      while (f.n < n && f.t > (f.n / n) * plan.act * 0.85) {
        const prey = g.targets[f.n % crowd] ?? p, T = 1.5 + random() * 0.35, wide = Math.floor(f.n / crowd) % 3 ? 17 : 4, low = altitude(g, prey) < 9;
        f.n++;
        // Every third one is meant for somebody, the others are for wherever they run to.
        const to = prey.center().addScaledVector(prey.vel, T * 0.7 * random()).add(tmp.set((random() - 0.5) * 2 * wide, 0, (random() - 0.5) * 2 * wide));
        if (low) to.y = g.world.height(to.x, to.z);
        const from = to.clone().add(tmp.set(-x * 26 + (random() - 0.5) * 16, 78, -z * 26 + (random() - 0.5) * 16)), v = to.clone().sub(from).divideScalar(T);
        // Aimed at somebody in the air, it goes on down to the ground.
        const land = T + max(0, to.y - g.world.height(to.x, to.z)) / -v.y, ground = from.clone().addScaledVector(v, land);
        g.fire(prey, { look: 'meteor', p: from, v, damage: 50 * hurt, splash: 7.5, size: 1.5, color: f.glow, life: land + 0.6, r: 0.9 });
        g.warn(ground, 7.5, land, f.glow);
      }
      break;
    }
    case 'rupture': {
      // Both arms into the ground, and it breaks open away from there. Between the lines, or off the ground, it is safe.
      halt();
      const lanes = wild ? [0, -1, 1, -2, 2] : [0, -1, 1], r = 5.2 * S, start = plan.wind / rage;
      const crack = (i: number, each: (at: THREE.Vector3, lane: number) => void) => {
        const far = (10 + i * 8.6) * S;
        // The outer lines branch off once there is room for them.
        for (const lane of lanes) if (!lane || i > abs(lane)) {
          const a = Math.atan2(f.dir.x, f.dir.z) + lane * 0.42, q = new THREE.Vector3(f.mark.x + sin(a) * far, 0, f.mark.z + cos(a) * far);
          if (Math.hypot(q.x, q.z) < g.world.layout.radius * 1.03) { q.y = g.world.height(q.x, q.z); each(q, lane); }
        }
      };
      if (winding) {
        if (!f.n) f.face(p.pos, 1.6, dt);
        if (!f.n && at > 0.3) { f.n = 1; f.mark.copy(f.pos); f.dir.set(sin(f.yaw), 0, cos(f.yaw)); for (let i = 0; i < CRACKS; i++) crack(i, (q) => g.warn(q, r, start - f.t + CRACK(i), f.glow)); }
        both('shoulderPitch', -140); both('shoulderRoll', 20); both('elbow', -14); f.set('bodyPitch', -20); f.set('jaw', 44);
      } else {
        both('shoulderPitch', -30); both('elbow', 26); f.set('bodyPitch', 42); f.set('headPitch', -20); f.set('jaw', 30);
        while (f.n < CRACKS && f.t > CRACK(f.n)) crack(f.n++, (q, lane) => {
          g.explode(q.clone().setY(q.y + 2), 1.4 * S, f.glow); g.muzzle(q, UP, 2.2 * S, f.glow); g.shockwave(q, r); g.scorch(q, r * 0.8, f.glow); g.world.blast(q, r, 900);
          if (!lane) { g.boom(q, 7); g.shake(q, 0.5, 100); }
          g.smite(f, { at: q, r, up: 11 * S, damage: 95 * hurt, shake: 0.7, push: [12, 24], one: `${f.id}.${f.attacks}` });
        });
      }
      break;
    }
    case 'hurl': {
      // Tears something out of the ground and throws it. For prey that nothing else reaches.
      halt(); f.face(p.pos, 1.2, dt);
      if (winding) { f.set('R.shoulderPitch', -130); f.set('R.elbow', -20); f.set('bodyYaw', -20); f.set('bodyPitch', -8); break; }
      f.set('R.shoulderPitch', -40); f.set('R.elbow', 24); f.set('bodyYaw', 24); f.set('bodyPitch', 18);
      if (!f.n) {
        f.n = 1;
        const from = ahead(f, 5 * S).setY(f.pos.y + 24 * S), to = p.center(aim).addScaledVector(p.vel, 0.7);
        g.fire(p, { look: 'rock', p: from, v: to.sub(from).normalize().multiplyScalar(62), damage: 80 * hurt, splash: 6.5, size: 2.2, color: f.glow, life: 4, r: 1.6, turn: 0.3 });
        g.sound('swing', f.pos, 2);
      }
      break;
    }
    default: {
      halt(); f.set('bodyPitch', -16); f.set('jaw', 50); f.set('headPitch', -14); both('shoulderPitch', -34); both('shoulderRoll', 46); both('elbow', -20); f.set('wingRoll', 30);
      if (!winding && !f.n) { f.n = 1; g.sound('roar', f.pos, 2.4); g.shake(f.pos, 0.7, 260); g.shockwave(f.pos, 18 * S); }
    }
  }
  if (at < 1) return;
  if (winding) { f.go('act', f.move); return; }
  // Later on it strings several together, and then has to breathe for longer. Not while it is about to change its ways: that comes first.
  const next = f.due <= f.phase && f.chain < temper.combo[f.phase]! && p.alive && f.move !== 'roar' && random() < 0.45 + f.phase * 0.15 ? THEN[f.move]?.find((m) => k.moves.includes(m) && WANTS[m]!(d / S, altitude(g, p) / S, g) > 0) : undefined;
  if (next) { f.chain++; f.go('wind', next); if (next !== 'swipe') g.sound(next === 'breath' || next === 'barrage' || next === 'nova' ? 'charge' : 'roar', f.pos, 1.5); }
  else f.go('rest');
};

/** Hurt badly enough, it roars, and from then on it is somebody else. */
function turns(f: Beast, g: Arena) {
  if (f.due <= f.phase) return false;
  f.phase = f.due; f.chain = 0;
  f.go('wind', 'roar');
  g.turn(f);
  return true;
}

/** Something very heavy comes down. */
function crash(f: Beast, g: Arena, at: THREE.Vector3, r: number, damage: number) {
  const p = at.clone(); p.y = g.world.height(p.x, p.z);
  g.shockwave(p, r); g.explode(p.clone().setY(p.y + 1), 5, f.glow); g.scorch(p, r * 0.6, f.glow); g.boom(p, 9); g.shake(p, 0.9, 190); g.world.blast(p, r, 1200);
  g.quake(p, r * 3.4, damage * 0.6, f.glow);
  g.smite(f, { at: p, r: r + 0.5, up: 8, damage, shake: 0.9, push: [32, 15] });
}

const near2 = (o: Prey, f: Beast, r: number) => Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z) < r + o.balls[0]!.r;

/** Where a muzzle is and where it points. */
const out = (m: FxMount) => ({ from: new THREE.Vector3().setFromMatrixPosition(m.object.matrixWorld), dir: new THREE.Vector3().setFromMatrixColumn(m.object.matrixWorld, 2).normalize() });

/** Weighs what it can do against where its prey is. It does not like to repeat itself. */
export function choose(f: Beast, g: Arena, d: number, high: number): Move | '' {
  const list = [...f.kaiju!.moves, 'hurl' as const].map((m) => ({ m, w: (WANTS[m]?.(d, high, g) ?? 0) * (f.kaiju!.temper.likes[m] ?? 1) * (m === f.last ? 0.3 : 1) })), sum = list.reduce((a, b) => a + b.w, 0);
  let r = random() * sum;
  for (const { m, w } of list) if (w > 0 && (r -= w) <= 0) return m;
  return '';
}

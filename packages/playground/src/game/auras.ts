import * as THREE from 'three';
import { TIMES, muzzles } from '../content/kaiju.ts';
import { ferocity } from '../content/waves.ts';
import { scatter } from './effects.ts';
import type { Foe } from './foes.ts';
import type { Game } from './game.ts';
import { sweep } from './hit.ts';
import { onFoot } from './hull.ts';

/**
 * What can be seen on a monster for as long as it does something: light that gathers, a beam that burns, dust. Each page
 * draws these for itself from the state that the server sends.
 *
 * Two of them also touch the own machine, the beam and the gale. Both go on every frame, so asking the server each time
 * would make them feel like mud.
 */
const { min, max, random } = Math;
const STAR = new THREE.Vector3(1, 0.86, 0.35);
const WHITE = new THREE.Vector3(1, 1, 1), tmp = new THREE.Vector3();

export function aura(f: Foe, dt: number, g: Game) {
  const { state, move, t, glow, kind } = f, { effects, view: { sprites } } = g, winding = state === 'wind';
  if (state === 'dying') return dying(f, dt, g);
  if (state === 'arrive' && !kind.flies) {
    const h = g.world.height(f.pos.x, f.pos.z);
    if (f.pos.y < h - 0.2 && random() < dt * (kind.boss ? 34 : 20)) effects.puff(tmp.set(f.pos.x + (random() - 0.5) * kind.radius, h, f.pos.z + (random() - 0.5) * kind.radius), kind.radius * 0.8, 3);
    if (f.kaiju) g.rig.shake(dt * 0.9 * near(f, g, 200));
  }
  if (kind.id === 'spitter' && winding) effects.gather(f.point('aim', 0, 0, 1.7), 0.5, glow, min(1, t / 0.75), dt);
  else if (kind.id === 'wraith' && winding) effects.gather(f.point('pitch', 0, -0.1, 2.1), 0.35, glow, min(1, t / 0.55), dt);
  else if (kind.id === 'flicker' && winding) effects.gather(f.point('t3', 0, -0.3, -1), 0.22, glow, min(1, t / 0.42), dt);
  else if (kind.id === 'scarab' && winding) { if (random() < dt * 14) effects.puff(f.pos, 1, 2); if (move === 'throw') sprites.draw('orb', f.point('head', 0, 0.8, 2.6), 0.9, glow); }
  else if (kind.id === 'rampart' && winding) effects.gather(f.point('barrel', 0, 0, 5.4), 1.5, glow, min(1, t / 1.25), dt);
  else if (kind.id === 'hive' && winding) { for (let i = 0; i < 6; i++) sprites.draw('glow', f.point(`pod${i}`, 0, -1.7, 1), 0.8 + min(1, t) * 1.4, glow, 0.4); effects.gather(f.point('pitch', 0, -0.3, 0), 0.7, glow, min(1, t / 0.95), dt); }
  else if (kind.id === 'jackal' && winding) { if (move === 'throw') effects.gather(f.point('head', 0, 0, 1.8), 0.3, glow, min(1, t / 0.42), dt); }
  else if (kind.id === 'razorback') { if ((winding || (state === 'act' && move === 'charge')) && random() < dt * 22) effects.puff(f.pos, 1.4, 2); if (move === 'throw' && winding) sprites.draw('orb', f.point('head', 0, 0.6, 3), 1.2, glow); }
  else if (kind.id === 'cairn' && winding) { if (random() < dt * 12) effects.puff(f.pos, 1.1, 2); if (move === 'throw') for (let i = 0; i < 3; i++) sprites.draw('glow', f.point(`stone${i}`, 0, 0, 0.6), 0.9 + min(1, t / 0.7) * 1.3, glow, 0.45); }
  else if (kind.id === 'menhir' && winding) {
    if (move === 'slam') { if (random() < dt * 18) effects.puff(f.pos, 2.4, 4); }
    else for (const s of ['L', 'R']) effects.gather(f.point(`grip${s}`, 0, 1, 0), move === 'throw' ? 1.3 : 0.9, glow, min(1, t / 0.95), dt);
  }
  else if (kind.id === 'brute') {
    if (move === 'charge' && winding && random() < dt * 16) effects.puff(f.pos, 1.2, 2);
    if (move === 'throw' && winding) sprites.draw('orb', f.point('elbowR', 0, -4, 0), 1.3, glow);
  } else if (kind.id === 'colossus') {
    if (move === 'breath') breath(f, dt, g, [f.point('head', 0, -0.4, 2.9)], 1.4, 2.6, 165);
    if (move === 'spines' && winding) effects.gather(f.point('pitch', 0, 6, -4), 2, glow, min(1, t / 1.1), dt);
  } else if (kind.id === 'wyrm') {
    if (move === 'dive' && state === 'act' && random() < dt * 40) sprites.emit('fire', f.point('head', 0, 0, 4), { size: 1.4, grow: 1.6, color: glow, life: 0.5, vel: f.vel.clone().multiplyScalar(0.4) });
    if (move === 'volley' && winding) effects.gather(f.point('head', 0, -0.2, 4), 1.2, glow, min(1, t / 0.9), dt);
  } else if (f.kaiju) kaiju(f, dt, g);
  if (state === 'reel') {
    // Sparks from every joint, and stars around its head: hit it now.
    for (let i = 0; i < 3; i++) { const a = g.view.time * 5 + (i * Math.PI * 2) / 3, r = kind.radius * 0.9; sprites.draw('orb', tmp.set(f.center.x + Math.sin(a) * r, f.center.y + kind.middle * 0.75, f.center.z + Math.cos(a) * r), 0.7, STAR); }
    if (random() < dt * 22) { const b = f.balls[Math.floor(random() * f.balls.length)]!; sprites.emit('spark', b.p, { size: 0.24, color: STAR, life: 0.5, vel: scatter(0).multiplyScalar(26), gravity: 40 }); }
  } else if (f.strain > 0.7 && random() < dt * 14) { const b = f.balls[Math.floor(random() * f.balls.length)]!; sprites.emit('spark', b.p, { size: 0.16, color: STAR, life: 0.35, vel: scatter(0).multiplyScalar(16), gravity: 30 }); }
  // Nearly dead, and it shows.
  if (kind.boss && f.hp < 0.4 && random() < dt * 9) { const b = f.balls[Math.floor(random() * f.balls.length)]!; sprites.emit('fire', b.p, { size: b.r * 0.5, grow: 1.6, color: glow, life: 0.6, vel: { x: 0, y: 5, z: 0 } }); }
}

/** 1 right next to it, 0 at `range`. */
const near = (f: Foe, g: Game, range: number) => max(0, 1 - f.pos.distanceTo(g.view.camera.position) / range);

function kaiju(f: Foe, dt: number, g: Game) {
  const k = f.kaiju!, { effects } = g, S = k.scale, { move, state, t, glow } = f, winding = state === 'wind', rage = k.temper.rage[f.phase] ?? 1, [wind, act] = TIMES[move] ?? TIMES.roar!;
  if (move === 'roar' && state !== 'chase' && random() < dt * 30) g.view.sprites.emit('ring', f.center, { size: 3 * S, grow: 5, color: glow, life: 0.5 });
  if (state !== 'wind' && state !== 'act') return;
  if (move === 'breath') {
    const mouths = muzzles(f.actor.unit, 'breath').slice(0, 3).map((m) => new THREE.Vector3().setFromMatrixPosition(m.object.matrixWorld));
    breath(f, dt, g, mouths.length ? mouths : [f.point('headPitch')], wind / rage, act, 170 * k.fury);
  } else if (move === 'barrage' && winding) {
    for (const m of muzzles(f.actor.unit, 'barrage').slice(0, 6)) effects.gather(tmp.setFromMatrixPosition(m.object.matrixWorld).clone(), 0.8 * S, glow, min(1, t * rage), dt);
  } else if (move === 'nova' && winding) {
    // The light in its chest grows until it does not fit any more.
    const full = min(1, (t * rage) / wind);
    effects.gather(f.center, 4.2 * S, glow, full, dt);
    g.view.spark(f.center, 30 + 50 * full, glow, 0.06);
    g.rig.shake(dt * full * 1.4 * near(f, g, 170));
  } else if (move === 'rain') {
    const top = f.center.clone().setY(f.center.y + 26 * S);
    if (winding) effects.gather(top, 2.6 * S, glow, min(1, (t * rage) / wind), dt);
    else if (random() < dt * 40) g.view.sprites.emit('spark', top, { size: 0.3, color: glow, life: 0.6, vel: scatter(0.6).multiplyScalar(70) });
  } else if (move === 'rupture' && winding) {
    if (random() < dt * 26) effects.puff(tmp.copy(f.pos).add(scatter(0).multiplyScalar(8 * S)).setY(g.world.height(f.pos.x, f.pos.z)), 2.4 * S, 2);
    g.rig.shake(dt * 1.2 * near(f, g, 150));
  } else if (move === 'charge' || (move === 'leap' && winding)) {
    if (random() < dt * 30) effects.puff(tmp.copy(f.pos).add(scatter(0).multiplyScalar(5 * S)).setY(g.world.height(f.pos.x, f.pos.z)), 3 * S, 3);
    if (state === 'act') g.rig.shake(dt * 1.6 * near(f, g, 130));
  } else if (move === 'gale' && state === 'act') {
    const { pilot } = g, to = tmp.subVectors(pilot.pos, f.pos).setY(0), d = to.length(), ahead = new THREE.Vector3(Math.sin(f.actor.yaw), 0, Math.cos(f.actor.yaw));
    for (let i = 0; i < 2; i++) if (random() < dt * 60) {
      const p = f.center.clone().addScaledVector(ahead, 6 * S).add(scatter().multiplyScalar(9 * S));
      g.view.sprites.emit('smoke', p, { size: 2.4, grow: 2.4, color: effects.dust, life: 0.9, vel: ahead.clone().multiplyScalar(46 + random() * 24) });
      g.view.sprites.emit('spark', p, { size: 0.12, color: glow, life: 0.6, vel: ahead.clone().multiplyScalar(80) });
    }
    to.divideScalar(max(d, 1e-3));
    if (pilot.alive && d < 75 && to.dot(ahead) > 0.25) { const push = (1 - d / 90) * (pilot.craft === 'dreadmech' ? 24 : onFoot(pilot.craft) ? 78 : 30) * dt; pilot.shove(to.x * push, push * 0.12, to.z * push); g.rig.shake(dt * 0.8); }
  }
}

/** A beam from every mouth to the point that the server moves around. */
function breath(f: Foe, dt: number, g: Game, mouths: THREE.Vector3[], wind: number, act: number, dps: number) {
  const { effects, view, pilot } = g, { glow, t } = f, S = f.kaiju?.scale ?? 1;
  if (f.state === 'wind') { for (const m of mouths) effects.gather(m, 1.6 * S, glow, min(1, t / wind), dt); return; }
  if (f.state !== 'act') return;
  const k = min(1, t * 5) * min(1, max(0, act - t) * 5);
  for (const [i, mouth] of mouths.entries()) {
    const dir = f.spot.clone().sub(mouth).normalize(), far = g.world.cast(mouth, dir, 280), end = mouth.clone().addScaledVector(dir, far), axis = end.clone().sub(mouth), thick = i ? 0.6 : 1;
    view.sprites.draw('beam', mouth, 1.9 * S * thick * (0.9 + random() * 0.2), glow, 1 - k, axis, undefined, 0.3);
    view.sprites.draw('beam', mouth, 0.8 * S * thick, WHITE, 1 - k, axis, undefined, 0.6);
    view.sprites.draw('glow', mouth, 5 * S * thick, glow, 1 - k);
    view.spark(end, 24, glow, 0.06);
    if (random() < dt * 14 && far < 279) { effects.explode(end.clone(), 2.6, glow); effects.scorch(tmp.copy(end).setY(g.world.height(end.x, end.z)), 3.4, glow); }
    if (!i && k > 0.3 && pilot.alive && pilot.balls.some((b) => sweep(mouth, end, b.p, b.r + 1.3 * S) !== null)) g.wound(dps * ferocity(g.level) * dt, mouth, 0, true);
  }
  g.rig.shake(dt * 1.1 * near(f, g, 220));
}

/** The last seconds of a big one. */
function dying(f: Foe, dt: number, g: Game) {
  if (random() >= dt * (f.kaiju ? 18 : 13)) return;
  const b = f.balls[Math.floor(random() * f.balls.length)]!, at = b.p.clone().addScaledVector(scatter(), b.r);
  g.effects.explode(at, (2 + random() * 2) * (f.kaiju ? 1.5 : 1), f.glow);
  g.sound.boom(at, 4);
  g.rig.shake(0.14 * near(f, g, 200));
}

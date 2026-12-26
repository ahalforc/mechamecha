import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { batteryOf, share } from '../src/game/arsenal.ts';
import { lob, steer, sweep, sweepAll } from '../src/game/hit.ts';
import { noise2D } from '../src/game/noise.ts';

const v = (x: number, y = 0, z = 0) => new THREE.Vector3(x, y, z);

describe('hits', () => {
  it('a fast shot does not skip through a ball', () => {
    expect(sweep(v(-100), v(100), v(0), 1)).toBeCloseTo(0.495);
    expect(sweep(v(-100), v(-2), v(0), 1)).toBeNull(); // stops short
    expect(sweep(v(-100), v(100), v(0, 1.1), 1)).toBeNull(); // passes by
    expect(sweep(v(2), v(100), v(0), 1)).toBeNull(); // flies away from it
    expect(sweep(v(0.5), v(100), v(0), 1)).toBe(0); // starts inside
    expect(sweep(v(5), v(5), v(0), 1)).toBeNull(); // stands still outside
  });

  it('takes the first ball, but a weak spot wins over the armour around it', () => {
    const near = { p: v(10), r: 2 }, far = { p: v(20), r: 2 }, weak = { p: v(11), r: 1.8, weak: true };
    expect(sweepAll(v(0), v(40), [far, near])!.ball).toBe(near);
    expect(sweepAll(v(0), v(40), [near, weak])!.ball).toBe(weak);
    expect(sweepAll(v(0), v(40), [near, { ...far, weak: true }])!.ball).toBe(near);
    expect(sweepAll(v(0), v(0, 40), [near])).toBeNull();
  });

  it('steering turns by the given angle and then stops', () => {
    expect(steer(v(1), v(0, 0, 1), 0.2).angleTo(v(1))).toBeCloseTo(0.2);
    expect(steer(v(1), v(0, 0, 1), 9).z).toBeCloseTo(1);
    expect(steer(v(1), v(-1), 0.2).length()).toBeCloseTo(1); // straight back has no axis of its own
  });

  it('a lob comes down where it was sent', () => {
    const p = v(1, 2, 3), to = v(40, 7, -12), vel = lob(p, to, 1.6, 20), n = 20_000, dt = 1.6 / n;
    for (let i = 0; i < n; i++) { vel.y -= 20 * dt; p.addScaledVector(vel, dt); }
    expect(p.distanceTo(to)).toBeLessThan(0.05);
  });
});

describe('guns', () => {
  it('a build hurts the same with one gun as with many', () => {
    const dps = (guns: { size: number; rate: number }[]) => share(guns, 500).reduce((a, d, i) => a + d * guns[i]!.rate, 0);
    expect(dps([{ size: 3, rate: 0.5 }])).toBeCloseTo(500);
    expect(dps(Array.from({ length: 40 }, (_, i) => ({ size: 0.3 + i / 20, rate: 1 + (i % 5) })))).toBeCloseTo(500);
    expect(share([], 500)).toEqual([]);
  });

  it('go to the right button', () => {
    expect(batteryOf('slash', 'weapon', false)).toBe('blade');
    expect(batteryOf('homing', 'shoulder', false)).toBe('salvo');
    expect(batteryOf('shell', 'flak', false)).toBe('main'); // only ships have flak
    expect(batteryOf('shell', 'flak', true)).toBe('flak');
    expect(batteryOf('beam', 'prow', true)).toBe('prow');
  });
});

it('the land is the same for the same seed', () => {
  const a = noise2D('basin'), b = noise2D('basin'), c = noise2D('harbor');
  let differs = false;
  for (let i = -40; i < 40; i++) {
    const n = a(i * 0.37, i * -1.13);
    expect(n).toBe(b(i * 0.37, i * -1.13));
    expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(1);
    if (n !== c(i * 0.37, i * -1.13)) differs = true;
  }
  expect(differs).toBe(true);
});

import type { PartBuilder } from '#engine';

export interface Flight {
  /** How many. */
  n: number;
  /** Distance from the heart. */
  r: number;
  /** Degrees per second around it. Negative goes the other way, and they face that way too. */
  speed: number;
  /** How far above and below the ring they weave. */
  weave?: number;
  size?: number;
}

/**
 * A ring of drones around the heart. Inside `fn` one drone is built around its own middle, with +Z ahead.
 *
 * The chain of joints is what lets everybody move them: `spread` and `tilt` belong to the whole flight and to the poses.
 * In the game each drone leaves this ring: it is found by its joint, `drone0`, `drone1` and so on, and from then on it goes
 * where the fight is. So everything that belongs to a drone has to be built inside of `fn`.
 */
export function flight(b: PartBuilder, o: Flight, fn: (i: number) => void) {
  const way = o.speed < 0 ? -1 : 1;
  b.joint('spread', { slide: 'z', min: -3, max: 9, rest: 0, deploy: 1.2, label: 'Spread' }, () => {});
  b.joint('tilt', { axis: 'x', min: -60, max: 60, rest: 0, label: 'Tilt' }, () => {
    for (let i = 0; i < o.n; i++) {
      const t = i / o.n;
      b.joint(`orbit${i}`, { axis: 'y', min: -180, max: 180, rest: t * 360 - 180, spin: o.speed, hidden: true }, () =>
        b.joint(`reach${i}`, { at: [0, 0, o.r + (i % 2) * 0.5], slide: 'z', min: -20, max: 20, follow: ['spread', 1], hidden: true }, () =>
          b.joint(`weave${i}`, { slide: 'y', min: -9, max: 9, rest: 0, sway: [o.weave ?? 0.7, 0.21, (t * 3) % 1], hidden: true }, () =>
            b.group({ rot: [0, 90 * way, 0] }, () => b.joint(`look${i}`, { axis: 'y', min: -180, max: 180, aim: 'yaw', hidden: true }, () => b.joint(`nod${i}`, { axis: 'x', min: -80, max: 80, aim: 'pitch', hidden: true }, () =>
              b.joint(`drone${i}`, { axis: 'z', min: -90, max: 90, rest: 14 * way, sway: [7, 0.33, t], hidden: true }, () => b.group({ scale: o.size ?? 1, panel: 0 }, () => fn(i)))))))));
    }
  });
}

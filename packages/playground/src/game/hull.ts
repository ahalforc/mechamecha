import * as THREE from 'three';
import type { Vec } from '../net/protocol.ts';
import type { Craft } from '../roster.ts';

export interface Ball { p: THREE.Vector3; r: number; weak?: boolean }

/** Goes on two legs. The others fly. */
export const onFoot = (craft: Craft) => craft === 'mecha' || craft === 'exo';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * The balls that stand in for a machine when something tries to hit it, measured from its ground point: a stack for a
 * mech, a row from bow to stern for a ship, and only the core for a swarm. The server bites with the same ones that the page shoots at.
 */
export function hullOf(craft: Craft, low: Vec, high: Vec): { at: THREE.Vector3; r: number }[] {
  const x = high[0] - low[0], y = high[1] - low[1], z = high[2] - low[2];
  if (craft === 'mecha') return Array.from({ length: 4 }, (_, i) => ({ at: new THREE.Vector3(0, y * (0.14 + i * 0.23), 0), r: 1.55 }));
  // A small thing is hard to hit, and that is most of what keeps it alive.
  if (craft === 'exo') return Array.from({ length: 3 }, (_, i) => ({ at: new THREE.Vector3(0, y * (0.18 + i * 0.3), 0), r: clamp(y * 0.24, 0.26, 0.42) }));
  if (craft === 'swarm') {
    // Along whichever way the core is longest. Some lie, some stand.
    const long = Math.max(y, z), r = clamp(Math.min(y, z) * 0.26, 1.2, 2.1), n = clamp(Math.round(long / 2.6), 2, 5), up = y > z, from = up ? low[1] : low[2];
    return Array.from({ length: n }, (_, i) => { const at = from + r * 0.8 + ((long - r * 1.6) * i) / (n - 1); return { at: up ? new THREE.Vector3(0, at, 0) : new THREE.Vector3(0, 0, at), r }; });
  }
  const n = clamp(Math.round(z / 8.4), 3, 24), r = clamp(x * 0.24, 4.8, 8);
  return Array.from({ length: n }, (_, i) => ({ at: new THREE.Vector3(0, 0, low[2] + r * 0.6 + ((z - r * 1.2) * i) / (n - 1)), r }));
}

/** Height of its middle above its ground point, where monsters aim. */
export const middleOf = (craft: Craft, low: Vec, high: Vec) => (onFoot(craft) ? (high[1] - low[1]) * 0.55 : 0);

import type { PartBuilder, V3 } from '#engine';
import './_station.ts';

export interface Orbit {
  /** Unique joint name. */
  id: string;
  /** Slider distance. 7.5 is as close as the ship's outline allows, more keeps that much further out. */
  r: number;
  /** Station along the ship. */
  z: number;
  /** Degrees around the ship, 0 = above the bridge. */
  phase: number;
  /** Degrees per second. */
  speed: number;
  /** Radius of the craft, or of the flight that moves as one, plus the air it wants around it. */
  gap: number;
  /** Half the length of ship it has to clear. Defaults to `gap`. */
  half?: number;
  /** Place in the parade formation the part shows on its own, without a ship. */
  show: V3;
  /** Keep the craft's own up pointing up instead of away from the ship. */
  upright?: boolean;
  /** Extra distance in combat mode. */
  spread?: number;
  /** Bobbing in units. */
  bob?: number;
}

/**
 * Circles craft around the ship's long axis, which clears long hulls that a flat orbit would cut through.
 * Inside `fn` +Z is the ship's heading and +Y points outward or up.
 */
export function orbit(b: PartBuilder, o: Orbit, fn: () => void) {
  b.fx('station', { id: o.id, r: o.r, z: o.z, phase: o.phase, gap: o.gap + (o.bob ?? 0.15), half: (o.half ?? o.gap) + 0.3 });
  b.joint(`${o.id}orbit`, { at: o.show, axis: 'z', min: -180, max: 180, rest: 0, spin: o.speed, hidden: true }, () => {
    b.joint(`${o.id}range`, { slide: 'y', min: -2, max: 5, rest: 0, deploy: o.spread ?? 0, sway: [o.bob ?? 0.15, 0.09, (o.phase % 100) / 100], hidden: true }, () => {
      if (o.upright) b.joint(`${o.id}level`, { axis: 'z', min: -180, max: 180, rest: 0, spin: -o.speed, hidden: true }, fn);
      else fn();
    });
  });
}

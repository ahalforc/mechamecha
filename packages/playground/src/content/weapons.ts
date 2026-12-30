import type { ShotKind } from '../engine/model/builder.ts';
import type { Craft } from '../roster.ts';

/**
 * What sets one gun apart from the next. How hard a build hits comes from its `firepower`, and all of its guns share that. This
 * table says what a gun does with its part: from where, how often, how sure it is to land, and what happens when it does.
 *
 * `worth` pays for the trouble. What only works up close, has to be led or runs dry gets more, what hits everything from
 * safety gets less. `npm run balance -- guns` measures the result, so change a number and look.
 */
export interface Fire {
  /** For the hangar, in a few words. */
  say: string;
  worth: number;
  /** Metres at which it still does all of its damage, and the part of that which is left at twice as far and beyond. */
  range: number;
  far: number;
  /** Metres per second. A beam is there at once. */
  speed: number;
  /** Radians that a shot may stray. */
  stray: number;
  /** Shots per second. Left out, the part decides. With a burst it counts those. */
  rate?: number;
  /** Splinters per shot, shots per burst and seconds between those. */
  pellets: number;
  burst: number;
  gap: number;
  /** Shots until it is empty, and seconds to fill it up again. 0 never runs dry. */
  clip: number;
  load: number;
  /** Seconds until the barrels are up to speed, and seconds of gathering light before a shot. */
  spin: number;
  charge: number;
  /** Pull toward the ground. Anything with it is thrown in an arc. */
  drop: number;
  splash: number;
  pierce: boolean;
  /** Times the damage on a weak spot. */
  crit: number;
  /** How far it throws a big one off balance, compared to its damage. */
  shock: number;
  /** Others that it jumps on to. */
  chain: number;
  /** Seconds that it goes on burning. Every one of them adds a tenth of the hit. */
  burn: number;
  /** Drags small ones closer instead of pushing them away. */
  pull: boolean;
  /** Where it points: with the sights, at whoever is closest, or each barrel at somebody else. */
  seek: 'aim' | 'near' | 'each';
  /** Stops some of what is coming in. */
  stops: boolean;
  look?: 'bolt' | 'shell' | 'pulse' | 'grenade' | 'flame' | 'mine' | 'needle' | 'homing';
  /** Times its size on screen. */
  big: number;
  /** Metres per second that it throws back whoever fires it. */
  kick: number;
}

/** How a salvo gets there. */
export type Path =
  /** Out in a loose bunch, then in from everywhere. */
  | 'swarm'
  /** Where the sights are, and nowhere else. */
  | 'straight'
  /** Up first, and then down on them. */
  | 'climb'
  /** Winds its way in. */
  | 'snake'
  /** Drops out, waits for a breath, and is very fast after that. */
  | 'torpedo'
  /** Out to all sides like the rays of a halo, and back in together. */
  | 'ring';
export interface Rack {
  say: string;
  worth: number;
  /** Seconds until the next salvo. A build with several kinds gets the mean of them. */
  load: number;
  /** Shots per tube, and seconds between two of them. */
  rounds: number;
  gap: number;
  path: Path;
  /** Metres per second out of the tube, and at best. Radians per second. */
  speed: number;
  top: number;
  turn: number;
  splash: number;
  crit: number;
  shock: number;
  burn: number;
  /** Comes apart into this many on the way. */
  split: number;
}

/** The gun in the bow of a ship. */
export interface Bow {
  say: string;
  worth: number;
  /** Seconds between two shots, of gathering light, and that it lasts. */
  load: number;
  charge: number;
  time: number;
  /** Times its width on screen, and against whom it hits. */
  wide: number;
  reach: number;
  /** Rays side by side, and radians between them. */
  fan: number;
  open: number;
  way: 'beam' | 'pulse' | 'arc';
  /** Metres per second forward while it is on. Below 0 it pushes the ship back once. */
  thrust: number;
  /** Finds a weak spot. Something wide cannot. */
  keen: boolean;
  burn: number;
  shock: number;
}

/** Overdrive: times the damage and the speed of all weapons, for some seconds. `gain` is how fast hits fill it up. */
export const DRIVE = { power: 1.6, haste: 1.35, time: 9, gain: 1.9 };
/** How long a salvo is worth the main guns, for every second that it takes to load. */
export const SALVO = 0.78;
/** The same for the gun in the bow. */
export const BOW = 1.15;

/* ---- what a gun is if the table does not say otherwise ---- */

const PLAIN: Fire = { say: '', worth: 1, range: 70, far: 0.6, speed: 140, stray: 0.007, pellets: 1, burst: 1, gap: 0, clip: 0, load: 0, spin: 0, charge: 0, drop: 0, splash: 0, pierce: false, crit: 2, shock: 1, chain: 0, burn: 0, pull: false, seek: 'aim', stops: false, big: 1, kick: 0 };
const BY_KIND: Partial<Record<ShotKind, Partial<Fire>>> = { bolt: { speed: 165, say: 'fast light bolts' }, pulse: { speed: 62, pierce: true, say: 'slow rings that pass through targets' }, beam: { say: 'beam, hits instantly' }, shell: { say: 'plain shells' } };
/** Everything about a ship is further away, and everything about an exo is closer. A dreadmech has the guns of a ship on legs. */
const BY_CRAFT: Record<Craft, Partial<Fire>> = { mecha: {}, dreadmech: { range: 120, stray: 0.008 }, animech: { range: 60, far: 0.5 }, exo: { range: 45 }, dreadnought: { range: 150, stray: 0.008 }, swarm: { range: 46 } };
const TUBES: Rack = { say: 'homing missiles', worth: 1, load: 4.5, rounds: 1, gap: 0.05, path: 'swarm', speed: 30, top: 88, turn: 4.6, splash: 2.6, crit: 2, shock: 1, burn: 0, split: 0 };
const BALLS: Partial<Rack> = { say: 'homing energy bolts', speed: 48, top: 105, turn: 7, splash: 0 };
const PROW: Bow = { say: 'one very big beam', worth: 1, load: 14, charge: 0.9, time: 2.4, wide: 1, reach: 420, fan: 1, open: 0, way: 'beam', thrust: -16, keen: false, burn: 0, shock: 1 };

/* ---- the guns ---- */

const FIRES: Record<string, Partial<Fire>> = {
  /* -- on a mech: everything between arm's length and a city block -- */
  'arm.cannon': { say: 'arcing shell, explodes', worth: 1.2, range: 220, far: 1, speed: 78, drop: 42, splash: 6.5, shock: 1.7, look: 'grenade', rate: 0.9, stray: 0.012, kick: 3 },
  'forearm.grapple': { say: 'hook that pulls the target in', worth: 1.42, range: 24, far: 0.2, speed: 95, pull: true, shock: 1.6, rate: 1.4 },
  'forearm.twin-gatling': { say: 'very fast fire at short range, wide spread', worth: 1.42, range: 30, far: 0.22, spin: 0.7, stray: 0.034, rate: 12 },
  'head.oni': { say: 'slow beam, very high damage on weak spots', worth: 0.88, range: 80, far: 0.7, crit: 3.4, rate: 0.7 },
  'head.relic': { say: 'flamethrower, sets targets on fire', worth: 1.3, range: 17, far: 0, speed: 44, look: 'flame', pierce: true, pellets: 1, rate: 9, stray: 0.09, burn: 2.5 },
  'mount.beam-cannon': { say: 'beam that passes through every target', worth: 0.95, range: 130, far: 0.9, pierce: true, rate: 0.6, big: 1.5, charge: 0.25 },
  'mount.drones': { say: 'six light beams, each picks its own target', worth: 0.96, range: 55, far: 0.5, seek: 'each', crit: 1.5 },
  'mount.laser-dome': { say: 'fast and accurate, 27 shots, then reloads', worth: 1.05, range: 60, far: 0.6, speed: 240, stray: 0.002, rate: 9, clip: 27, load: 1.6, look: 'needle' },
  'mount.long-cannon': { say: 'heavy shell with a flat path, explodes', worth: 1, range: 150, far: 0.9, speed: 230, stray: 0.003, rate: 0.7, splash: 3.6, shock: 2, big: 1.2, kick: 7 },
  'mount.railgun': { say: 'charges, then passes through every target', worth: 0.96, range: 200, far: 1, rate: 0.45, charge: 0.5, pierce: true, crit: 2.6, shock: 1.4, kick: 4 },
  'mount.rotary': { say: 'spins up, 84 rounds, long reload', worth: 1.3, range: 48, far: 0.4, spin: 1.3, stray: 0.017, rate: 12, clip: 84, load: 1.8 },
  'mount.scope-cannon': { say: 'does more damage the further away the target is', worth: 0.72, range: 40, far: 1.7, rate: 0.5, crit: 3, big: 1.3 },
  'mount.shoulder-gun': { say: 'aims itself at the closest enemy', worth: 1.06, range: 40, far: 0.5, seek: 'near', rate: 6, stray: 0.012 },
  'mount.stalk/pulse': { say: 'slow rings that jump to two more enemies', worth: 1.05, range: 45, far: 0.4, chain: 2, rate: 1.1 },
  'mount.stalk/bolt': { say: 'pairs of light bolts', worth: 1, range: 70, far: 0.6, burst: 2, gap: 0.09, rate: 1.4 },
  'tail.scorpion': { say: 'slow shot, keeps burning for 5 seconds', worth: 0.8, range: 36, far: 0.35, rate: 0.55, burn: 5, big: 1.2 },
  'torso.aperture': { say: 'charges, then a wide short beam', worth: 1.28, range: 34, far: 0.2, rate: 0.5, charge: 0.6, pierce: true, big: 2.6, shock: 1.6 },
  'torso.vulture': { say: 'shotgun, seven pellets', worth: 1.4, range: 20, far: 0.12, pellets: 7, rate: 1.7, stray: 0.075, speed: 120, shock: 1.3, kick: 2 },
  'weapon.assault-rifle': { say: 'bursts of four, good at most ranges', worth: 1, range: 80, far: 0.6, burst: 4, gap: 0.07, rate: 1.7, stray: 0.006 },
  'weapon.beam-rifle': { say: 'six accurate shots, then reloads', worth: 1.02, range: 100, far: 0.75, rate: 1.9, clip: 6, load: 1.5, crit: 2.4 },
  'weapon.energy-bow': { say: 'charges, then three piercing arrows', worth: 1.08, range: 90, far: 0.8, speed: 125, rate: 0.85, charge: 0.45, pellets: 3, stray: 0.022, pierce: true, crit: 2.5, look: 'needle' },
  'weapon.railgun': { say: 'one very heavy shot, long charge', worth: 1.06, range: 210, far: 1, rate: 0.28, charge: 0.85, pierce: true, crit: 2.4, shock: 2.6, big: 1.8, kick: 11 },
  'weapon.rotary-cannon': { say: 'slow spin-up, 170 rounds, long reload', worth: 1.3, range: 62, far: 0.4, spin: 2, stray: 0.024, rate: 11, clip: 170, load: 3, kick: 0.4 },
  'weapon.gunblade': { say: 'six rounds, quick reload, high damage on weak spots', worth: 1.1, range: 38, far: 0.45, rate: 5, clip: 6, load: 1, crit: 2.8 },
  'forearm.pile-bunker': { say: 'blast at touching distance', worth: 1.6, range: 11, far: 0, rate: 0.9, shock: 3, big: 1.5, speed: 70 },
  'weapon.drill-lance': { say: 'fast rings, short range', worth: 1.25, range: 26, far: 0.2, rate: 5, speed: 76 },
  'weapon.rocket-hammer': { say: 'blast of steam at very short range', worth: 1.35, range: 18, far: 0, rate: 1, pellets: 3, stray: 0.16, speed: 58, big: 1.1, shock: 1.8 },
  /** The two in the head of a mech that has nothing else. */
  vulcan: { say: 'light machine guns in the head', worth: 0.95, range: 40, far: 0.45, stray: 0.012, rate: 6 },

  /* -- on a dreadmech: few shots, and each of them an event -- */
  'turret.triple': { say: 'three huge shells every 4 seconds, flat path', worth: 1.02, range: 150, far: 0.8, speed: 190, rate: 0.25, stray: 0.007, splash: 5, shock: 2, kick: 1 },
  'turret.mortar': { say: 'high arc, enormous explosion, very slow', worth: 1.16, range: 300, far: 1, speed: 74, drop: 44, splash: 14, shock: 2.4, look: 'grenade', rate: 0.16, stray: 0.014, big: 0.7 },
  'turret.railgun': { say: 'long charge, then passes through every target', worth: 0.94, range: 240, far: 1, rate: 0.2, charge: 1.1, pierce: true, crit: 2.6, shock: 2.2, big: 1.7, kick: 3 },
  'turret.flak': { say: 'aims itself at the closest enemy, small explosions', worth: 0.98, range: 58, far: 0.5, seek: 'near', rate: 1.3, stray: 0.02, speed: 150, splash: 3 },
  'weapon.howitzer': { say: 'one shell as big as a car every 5 seconds', worth: 1.1, range: 260, far: 1, speed: 150, drop: 10, splash: 12, shock: 3.2, look: 'grenade', rate: 0.2, big: 0.85, kick: 5 },
  'weapon.rotary': { say: 'very slow spin-up, 40 heavy rounds, long reload', worth: 1.3, range: 80, far: 0.4, spin: 2.4, stray: 0.02, rate: 3.6, clip: 40, load: 5, shock: 1.3, splash: 2 },
  'weapon.sunlance': { say: 'very long charge, burns through everything in line', worth: 1, range: 170, far: 0.85, rate: 0.16, charge: 1.6, pierce: true, burn: 3, big: 2.6, shock: 2, kick: 4 },
  'battery.gatehouse': { say: 'heavy bolts in bursts of three', worth: 1.04, range: 90, far: 0.6, burst: 3, gap: 0.16, rate: 0.4, stray: 0.012, speed: 210, shock: 1.4 },
  'skirt.keep': { say: 'guns at the hip, aim themselves at what is close', worth: 1.05, range: 70, far: 0.5, seek: 'near', rate: 0.5, splash: 2.5, speed: 160 },
  'arm.broadside': { say: 'an arm of three naval guns, one volley every 6 seconds', worth: 1.06, range: 190, far: 0.9, rate: 0.18, splash: 7, speed: 160, shock: 2.6, kick: 3, stray: 0.006 },
  /** What a crew bolts under the bridge when there is nothing else to fire. */
  deck: { say: 'light guns under the bridge', worth: 0.9, range: 60, far: 0.45, stray: 0.014, rate: 1.6, speed: 170 },

  /* -- on an animal: enough to get it there, the rest is teeth -- */
  'arm.tyrant': { say: 'small machine guns, 36 rounds, quick reload', worth: 1.12, range: 40, far: 0.35, rate: 9, clip: 36, load: 1.1, stray: 0.02 },
  'head.elephant/shell': { say: 'explosive shells lobbed out of the trunk', worth: 1.2, range: 200, far: 1, speed: 72, drop: 40, splash: 6, shock: 2, look: 'grenade', rate: 0.95, stray: 0.012 },
  'head.rhino/shell': { say: 'shotgun on each cheek, five pellets', worth: 1.42, range: 19, far: 0.12, pellets: 5, rate: 1.5, stray: 0.07, speed: 115, shock: 1.6 },
  'head.spinosaurus/beam': { say: 'beam that sets targets on fire', worth: 0.95, range: 55, far: 0.5, rate: 0.55, charge: 0.4, burn: 3, big: 1.4 },
  'head.stegosaurus/bolt': { say: 'accurate bursts of three', worth: 1.02, range: 75, far: 0.6, burst: 3, gap: 0.07, rate: 1.5, crit: 2.3, stray: 0.004 },
  'head.triceratops/beam': { say: 'charges, then a beam that passes through every target', worth: 0.98, range: 120, far: 0.85, rate: 0.42, charge: 0.55, pierce: true, crit: 2.4, big: 1.5 },
  'head.tyrant/beam': { say: 'particle cannon in the throat, very long charge', worth: 1.2, range: 90, far: 0.6, rate: 0.24, charge: 1.2, pierce: true, big: 2.6, shock: 2.6, kick: 5 },
  'head.pterodactyl/bolt': { say: 'fast bolts in pairs', worth: 1.04, range: 65, far: 0.55, speed: 230, burst: 2, gap: 0.08, rate: 2 },
  'pack.cannon': { say: 'heavy bolts, long range, high damage on weak spots', worth: 1, range: 125, far: 0.9, speed: 205, rate: 0.9, crit: 2.7, big: 1.4, shock: 1.4, stray: 0.003 },
  'pack.gatling': { say: 'spins up, 96 rounds, long reload', worth: 1.3, range: 44, far: 0.35, spin: 1.1, rate: 11, clip: 96, load: 2, stray: 0.02 },
  'pack.howdah': { say: 'siege gun, big explosion, very slow', worth: 1.14, range: 260, far: 1, speed: 118, drop: 18, splash: 10, shock: 2.8, rate: 0.34, look: 'grenade', big: 1.1, kick: 4 },
  'pack.plates': { say: 'slow rings that jump to two more enemies', worth: 1.08, range: 48, far: 0.4, chain: 2, rate: 0.9 },
  'pod.shock': { say: 'short blasts, strong stagger', worth: 1.34, range: 22, far: 0.2, rate: 1.3, speed: 78, shock: 2.4, big: 1.3 },
  'pod.vulcan': { say: 'steady fire, medium range', worth: 1.12, range: 48, far: 0.45, rate: 8, stray: 0.014 },
  'tail.lash': { say: 'aims itself at the closest enemy', worth: 0.98, range: 36, far: 0.45, seek: 'near', rate: 2.6 },

  /* -- around an exo: close work -- */
  'gun.aegis': { say: 'aims itself and shoots down incoming fire', worth: 0.95, range: 28, far: 0.4, seek: 'near', stops: true },
  'gun.arbalest': { say: 'heavy bolt that passes through targets', worth: 0.96, range: 80, far: 0.9, speed: 190, rate: 0.6, pierce: true, crit: 3, shock: 1.6, look: 'needle', big: 1.3 },
  'gun.bell': { say: 'blast that jumps to two more enemies', worth: 1.14, range: 24, far: 0.3, rate: 0.8, splash: 4, chain: 2, shock: 1.6 },
  'gun.culverin': { say: 'arcing shell, explodes', worth: 1.2, range: 120, far: 1, speed: 52, drop: 40, splash: 5, shock: 2.2, look: 'grenade', rate: 0.55, stray: 0.012 },
  'gun.hailer': { say: 'shotgun that keeps firing, very short range', worth: 1.4, range: 12, far: 0.15, rate: 5, pellets: 3, stray: 0.07, spin: 0.4 },
  'gun.lantern': { say: 'slow beam, sets targets on fire', worth: 0.76, range: 34, far: 0.45, rate: 1.2, burn: 4 },
  'gun.needle': { say: 'accurate bursts of three, high damage on weak spots', worth: 1, range: 45, far: 0.55, burst: 3, gap: 0.06, rate: 1.6, crit: 3, stray: 0.003, speed: 210, look: 'needle' },
  'gun.votive': { say: 'two spreading bolts per shot, short range', worth: 1.16, range: 22, far: 0.35, pellets: 2, rate: 1.7, stray: 0.045, speed: 105 },

  /* -- on a ship: across the bay -- */
  'battery.beam': { say: 'beam that passes through every target', worth: 0.95, range: 170, far: 0.8, pierce: true, rate: 0.6 },
  'battery.mortar': { say: 'high arc, big explosion', worth: 1.2, range: 300, far: 1, speed: 74, drop: 46, splash: 10, shock: 1.5, look: 'grenade', rate: 0.5, stray: 0.016 },
  'battery.organ': { say: 'rolling fire, small explosions', worth: 1.12, range: 110, far: 0.5, rate: 0.5, burst: 2, gap: 0.35, stray: 0.02, splash: 2.4 },
  'battery.plasma': { say: 'big slow shot, sets targets on fire', worth: 1.05, range: 120, far: 0.6, speed: 58, rate: 0.7, big: 2, burn: 3 },
  'battery.prism': { say: 'beam that jumps to three more enemies', worth: 1, range: 130, far: 0.7, chain: 3, rate: 0.8 },
  'battery.rail': { say: 'charges, then a near-instant piercing shot', worth: 0.92, range: 260, far: 1, speed: 430, pierce: true, crit: 2.8, shock: 1.6, rate: 0.32, charge: 0.5, stray: 0.001, look: 'needle' },
  'battery.rotary': { say: 'spins up, very fast fire at short range', worth: 1.34, range: 75, far: 0.3, spin: 1.8, stray: 0.022, rate: 3.2 },
  'battery.siege': { say: 'one huge shell every 5 seconds', worth: 1.12, range: 260, far: 1, speed: 125, drop: 14, splash: 14, shock: 3, rate: 0.2, big: 1.2, look: 'grenade' },
  'battery.triple': { say: 'three-gun turret, small explosions', worth: 1.02, range: 180, far: 0.75, rate: 0.55, stray: 0.007, speed: 175, splash: 2 },
  'silo.mines': { say: 'floating mines, big explosion', worth: 1.15, range: 300, far: 1, speed: 34, look: 'mine', splash: 9, rate: 0.4, shock: 1.6 },
  'sponson.gallery': { say: 'four fast volleys, then a 5 second reload', worth: 1.2, range: 120, far: 0.5, rate: 2.4, clip: 4, load: 5, stray: 0.014, splash: 2, shock: 1.3 },
  'sponson.outrigger': { say: 'charges, then a heavy beam', worth: 1.02, range: 200, far: 0.9, rate: 0.3, charge: 0.9, big: 1.8, crit: 2.5 },
  'tool.cannon': { say: 'shotgun, five pellets, short range', worth: 1.4, range: 60, far: 0.15, pellets: 5, rate: 1.1, stray: 0.06 },
  'tool.harpoon': { say: 'heavy harpoon that pulls the target in', worth: 1.05, range: 140, far: 0.8, speed: 210, pull: true, shock: 2.8, crit: 2.8, rate: 0.35, look: 'needle', big: 1.3 },
  'wing.xfoil': { say: 'fast bolts in pairs', worth: 1.12, range: 105, far: 0.5, burst: 2, gap: 0.08, rate: 1.8, speed: 260 },

  /* -- the small guns of a ship, which look after themselves -- */
  'flak.laser': { say: 'accurate beam, one target at a time', worth: 0.9, range: 66, far: 1, rate: 1.4 },
  'flak.pompom': { say: 'shells that explode in the air', worth: 1.05, range: 48, far: 0.6, splash: 4, rate: 2.2, speed: 95 },
  'flak.rocket': { say: 'small homing rockets', worth: 1.05, range: 58, far: 1, look: 'homing', rate: 1, speed: 60 },
  'flak.twin': { say: 'steady fire, medium range', worth: 1, range: 54, far: 0.7, rate: 4 },
  'flak.vulcan': { say: 'very fast fire close to the hull', worth: 1.35, range: 34, far: 0.3, rate: 6, stray: 0.05 },
  'escort.bits': { say: 'small drones with light beams', worth: 1, range: 70, far: 1, rate: 0.8, big: 0.8 },
  'escort.fighters': { say: 'fighters that fire in bursts', worth: 1.05, range: 62, far: 0.8, rate: 2, burst: 3, gap: 0.06 },
  'escort.picket': { say: 'small ships with explosive shells', worth: 1.05, range: 80, far: 0.8, rate: 0.8, splash: 2.5 },
  'escort.squadron': { say: 'mechs with rifles', worth: 1.05, range: 74, far: 0.8, rate: 1.1, speed: 200, crit: 2.4 },
};

const RACKS: Record<string, Partial<Rack>> = {
  /* -- on a mech -- */
  'backpack.halo': { say: 'homing shots that spread out in a ring', path: 'ring', load: 4, rounds: 2, gap: 0.06, worth: 0.95, turn: 9 },
  'forearm.missile-box': { say: 'many small homing missiles, short reload', path: 'snake', load: 3, rounds: 2, gap: 0.045, worth: 1, splash: 1.8, turn: 6 },
  'head.bastion': { say: 'three fast darts, very short reload', path: 'straight', load: 1.7, rounds: 1, gap: 0.09, worth: 1.05, speed: 90, top: 150, turn: 1.4, splash: 1.5, crit: 2.6 },
  'head.saint': { say: 'slow shots with very strong homing', load: 5, rounds: 2, gap: 0.12, worth: 1, turn: 14, top: 78 },
  'hip.missiles': { say: 'fast missiles that turn sharply', path: 'ring', load: 3.4, rounds: 2, gap: 0.07, worth: 0.98, speed: 44, top: 130, turn: 8, splash: 2 },
  'mount.missile-rack': { say: 'missiles that climb, then drop on the target', path: 'climb', load: 6.5, rounds: 2, gap: 0.035, worth: 1.12, splash: 4, turn: 7 },
  'pauldron.binder': { say: 'heavy homing bolts, strong stagger', load: 6, rounds: 1, gap: 0.16, worth: 1.1, speed: 34, top: 74, turn: 5, shock: 2.6, splash: 3 },
  'pauldron.seraph': { say: 'a stream of homing feathers', path: 'ring', load: 3.2, rounds: 4, gap: 0.09, worth: 0.98, top: 120, turn: 9 },
  'pauldron.missile': { say: 'homing missiles that split into four', path: 'swarm', load: 5.5, rounds: 1, gap: 0.06, worth: 1.08, split: 4, splash: 1.8 },
  'weapon.bazooka': { say: 'one unguided rocket, big explosion', path: 'straight', load: 2.6, rounds: 1, worth: 1.3, speed: 62, top: 125, turn: 0.35, splash: 9, shock: 2.8 },
  /* -- on a dreadmech -- */
  'turret.silo': { say: 'big missiles that climb, then drop, 9 second reload', path: 'climb', load: 9, rounds: 2, gap: 0.14, worth: 1.1, speed: 26, top: 92, turn: 5, splash: 8, shock: 2 },
  'battery.rockets': { say: 'a row of unguided rockets out of the forearm', path: 'straight', load: 7, rounds: 2, gap: 0.1, worth: 1.16, speed: 56, top: 135, turn: 0.5, splash: 6, shock: 1.6 },
  /* -- on an animal -- */
  'pack.missile': { say: 'missiles that climb, then drop on the target', path: 'climb', load: 5.6, rounds: 2, gap: 0.05, worth: 1.1, splash: 3.6, turn: 7 },
  'pack.sail': { say: 'homing bolts that weave, set targets on fire', path: 'snake', load: 4.4, rounds: 3, gap: 0.08, worth: 0.98, turn: 9, burn: 1 },
  'pod.missile': { say: 'quick volleys of small missiles', load: 3.1, rounds: 2, gap: 0.06, worth: 1, speed: 42, top: 112, turn: 6, splash: 2 },
  /* -- around an exo -- */
  'gun.choir': { say: 'homing bolts that spread out in a ring', path: 'ring', load: 4, rounds: 2, gap: 0.07, worth: 1, turn: 10 },
  'gun.quiver': { say: 'arrows that climb, then drop on the target', path: 'climb', load: 5, rounds: 2, gap: 0.04, worth: 1.1, splash: 2.4, turn: 7 },
  /* -- on a ship -- */
  'battery.launcher': { say: 'volley of homing missiles', load: 6, rounds: 2, gap: 0.045, worth: 1, splash: 3.4 },
  'hull.leviathan': { say: 'homing bolts, set targets on fire', path: 'snake', load: 7, rounds: 2, gap: 0.06, worth: 1.05, turn: 6, burn: 2 },
  'silo.cells': { say: 'missiles that climb, then drop on the target', path: 'climb', load: 6.5, rounds: 1, gap: 0.09, worth: 1.08, splash: 5, turn: 6 },
  'silo.hive': { say: 'homing drones that weave', path: 'snake', load: 4.5, rounds: 2, gap: 0.05, worth: 0.98, turn: 8, splash: 2 },
  'silo.icbm': { say: 'very big missiles, 12 second reload', path: 'climb', load: 12, rounds: 1, gap: 0.35, worth: 1.25, speed: 26, top: 96, turn: 4.5, splash: 15, shock: 2.6 },
  'silo.torpedo': { say: 'slow start, then very fast, strong stagger', path: 'torpedo', load: 7.5, rounds: 1, gap: 0.12, worth: 1.12, speed: 12, top: 170, turn: 2.4, splash: 5, shock: 2.6, crit: 2.5 },
  fighters: { say: 'fighters that dive at the target', load: 6, rounds: 1, gap: 0.06, worth: 1, speed: 48, top: 105, turn: 7, splash: 0 },
};

const BOWS: Record<string, Partial<Bow>> = {
  'prow.cross': { say: 'three beams side by side', load: 13, charge: 0.9, time: 2, wide: 0.8, fan: 3, open: 0.05, worth: 1.12 },
  'prow.drill': { say: 'rams forward and drills through', load: 11, charge: 0.5, time: 2.6, wide: 1.3, way: 'pulse', reach: 75, thrust: 46, worth: 1.4, shock: 2 },
  'prow.fork': { say: 'lightning that jumps between enemies', load: 12, charge: 0.8, time: 1.8, way: 'arc', reach: 170, thrust: -6, worth: 1.02 },
  'prow.lance': { say: 'thin beam, extreme range, precise', load: 14, charge: 1.2, time: 1.2, wide: 0.55, keen: true, worth: 0.86, shock: 1.5 },
  'prow.maw': { say: 'wide cone of fire, short range', load: 13, charge: 0.7, time: 2.8, wide: 2.1, reach: 105, burn: 4, worth: 1.12, thrust: -8 },
  'prow.skull': { say: 'long charge, then fires for over 5 seconds', load: 21, charge: 1.9, time: 5.5, wide: 1.5, worth: 1.12, thrust: -26 },
};

/* ---- the drones ---- */

/** How a kind of drone works. `range` is for those with a gun, `rate` is shots or passes compared to what the part says. */
export interface Flight { say: string; worth: number; range: number; rate: number; /** How far it keeps from its target, and how fast it goes. */ orbit: number; pace: number; crit: number; shock: number; burn: number; chain: number }
const FLIGHT: Flight = { say: '', worth: 1, range: 46, rate: 1, orbit: 1, pace: 1, crit: 2, shock: 1, burn: 0, chain: 0 };
const FLIGHTS: Record<string, Partial<Flight>> = {
  'drone.arc': { say: 'stay close, lightning jumps to two more enemies', worth: 1.04, range: 20, rate: 1.2, orbit: 0.35, chain: 2 },
  'drone.hornet': { say: 'keep their distance and shoot', worth: 0.94, range: 66, rate: 0.9, orbit: 1.9, pace: 0.85, shock: 1.3 },
  'drone.lancer': { say: 'ram straight through the target', worth: 1.05, pace: 1.12, crit: 2.4, shock: 1.7 },
  'drone.mantis': { say: 'land on the target and cut', worth: 1.12, rate: 1, pace: 1, burn: 0, shock: 0.8 },
  'drone.moth': { say: 'hover close and set targets on fire', worth: 0.86, range: 30, rate: 1, orbit: 0.7, pace: 0.8, burn: 3 },
  'drone.stinger': { say: 'fast beams, high damage on weak spots', worth: 0.97, range: 46, rate: 1.7, orbit: 1.1, pace: 1.15, crit: 2.9 },
  'drone.mirror': { say: 'fly in the way of incoming shots', worth: 0 },
};
/** What a formation is worth in seconds of the main attack, and how long the next one takes. */
export const FORMATION = { spear: { worth: 15, load: 13 }, gate: { worth: 17, load: 16 }, nova: { worth: 9.5, load: 9 }, hammer: { worth: 20, load: 17 } } as const;

/* ---- asking ---- */

/** Every part that has an entry, for the tests. */
export const armed = { fires: FIRES, racks: RACKS, bows: BOWS, flights: FLIGHTS };
export const fireOf = (id: string, kind: ShotKind, craft: Craft): Fire => ({ ...PLAIN, ...BY_KIND[kind], ...BY_CRAFT[craft], ...(FIRES[`${id}/${kind}`] ?? FIRES[id]) });
export const rackOf = (id: string, kind: ShotKind): Rack => ({ ...TUBES, ...(kind === 'homing' ? BALLS : {}), ...RACKS[id] });
export const bowOf = (id: string): Bow => ({ ...PROW, ...BOWS[id] });
export const flightOf = (id: string): Flight => ({ ...FLIGHT, ...FLIGHTS[id] });

/** Shots per second over a long time, with everything that gets in between. */
export function paceOf(f: Fire, rate = f.rate ?? 1) {
  const each = f.burst * rate;
  return f.clip ? f.clip / (f.clip / each + f.load) : each;
}
/** What is left of a shot after some metres. */
export const fade = (d: number, range: number, far: number) => (d <= range ? 1 : 1 + (far - 1) * Math.min(1, (d - range) / range));

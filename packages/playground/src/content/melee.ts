import type { Swing } from '#engine';
import { clips as natural, crash, roar, stoop, type Style as Wild } from '../models/animech/content/swings.ts';
import { STYLES as GIANTS, clips as hulks, type ClipName as HulkClip, type Style as Giant } from '../models/dreadmech/content/swings.ts';
import { STYLES, clips as arms, type ClipName as ArmClip, type Style } from '../models/mecha/content/swings.ts';

/** What animals do with their whole body. Some of it is called the same as something that arms do, so it all goes by `beast.` and its name. */
const wild = { ...natural, roar, stoop, crash };
type WildClip = keyof typeof wild;
/** The same for a dreadmech, whose arms take their time: `dread.` and the name. */
export type ClipName = ArmClip | `beast.${WildClip}` | `dread.${HulkClip}`;
const under = (prefix: string, all: object) => Object.fromEntries(Object.entries(all).map(([name, swing]) => [`${prefix}.${name}`, swing]));
export const clips = { ...arms, ...under('beast', wild), ...under('dread', hulks) } as Record<ClipName, Swing>;

/**
 * What a blow reaches.
 *   arc      everything in front, `tilt` radians around the line of sight: 0 comes from the right, -1.57 from above. `way` -1 starts at the other end
 *   thrust   a long thin line
 *   spin     everything around
 *   slam     a circle on the ground in front, or around the mech after a dive
 *   punch    the first thing in front, very close
 *   crack    a narrow arc that is long and hits hardest at its end
 */
export type Shape = 'arc' | 'thrust' | 'spin' | 'slam' | 'punch' | 'crack';
export interface Blow { shape: Shape; tilt: number; way: 1 | -1; reach: number; share: number }

export interface Move {
  name: string;
  clip: ClipName;
  /** Seconds that the whole swing takes, and until the next move may start. */
  time: number;
  next: number;
  /** One for each time the clip comes through. */
  blows: readonly Blow[];
  /** Hits everything it touches this hard, in seconds of the main guns. Shared out over the blows. */
  power: number;
  heavy: boolean;
  /** Metres per second it carries the mech forward when nothing is near. With a target it goes as far as it has to. */
  step: number;
  /** Speed upward. */
  rise: number;
  /** Goes through the target and stops on the other side. */
  through: boolean;
  /** The last blow also sends a crescent across the field. */
  wave: boolean;
  /** The weapon itself leaves the hand, and comes back. */
  thrown: boolean;
  /** What the weapon does on top of cutting. */
  quirk: Quirk | null;
}

/**
 * What some weapons have built in, and what every blow of a move marked with it does.
 *   grind    it stays in there for a moment, and hits four times
 *   blast    it blows up, and catches whoever stands around
 *   volley   a gun goes off with it, in a short cone
 *   ram      goes through armour: always hits as if it had found a weak spot
 */
export type Quirk = 'grind' | 'blast' | 'volley' | 'ram';

export interface Moveset {
  title: string;
  /** Compared to the length of the blade. */
  reach: number;
  /** Pressed again and again. The last one ends the run. */
  light: readonly Move[];
  /** What F does after none, one, two... of the light ones. */
  heavy: readonly Move[];
  /** The same off the ground. */
  air: readonly Move[];
  airHeavy: Move;
  /** Out of a dash, off the ground with C held, and down out of the air with C held. `land` is the end of a dive. */
  dash: Move;
  rise: Move;
  dive: Move;
  land: Move;
  /** All of the above in one row. Other pages are told the place of a move in it. */
  all: readonly Move[];
}

/* ---- blows ---- */

type B = Omit<Blow, 'share'> & { share?: number };
export const arc = (tilt: number, way: 1 | -1 = 1, reach = 1): B => ({ shape: 'arc', tilt, way, reach });
export const thrust = (reach = 1): B => ({ shape: 'thrust', tilt: 0, way: 1, reach });
export const spin = (reach = 1, tilt = 0): B => ({ shape: 'spin', tilt, way: 1, reach });
export const slam = (reach = 1): B => ({ shape: 'slam', tilt: -1.5, way: 1, reach });
export const punch = (way: 1 | -1 = 1, tilt = 0): B => ({ shape: 'punch', tilt, way, reach: 1 });
export const crack = (tilt: number, way: 1 | -1 = 1, reach = 1): B => ({ shape: 'crack', tilt, way, reach });
/** A blow that counts for more than the others of its move. */
export const big = (b: B, share = 2.5): B => ({ ...b, share });

/** How the clips cut, where a move does not say otherwise. */
const CUTS: Record<ClipName, readonly B[]> = {
  down: [arc(-0.85)], up: [arc(-0.6, -1)], level: [arc(-0.08)], backhand: [arc(0.05, -1)], overhead: [slam()], stab: [thrust(1.2)], riser: [arc(-1.4, -1, 1.1)], whirl: [spin()], pass: [arc(0.1, -1, 1.2)],
  perch: [thrust(0.6)], crash: [slam(1.2)], slant: [arc(-1.05)], rebound: [arc(-0.7, -1)], corkscrew: [spin(0.9, 0.4), spin(1, 0.4)], wheel: [arc(-1.57, 1, 1.1), big(arc(-1.57, 1, 1.2), 1.6)],
  draw: [arc(0.12, -1, 1.25)], flurry: [arc(-0.85), arc(-0.6, -1), arc(-0.08), arc(0.3, -1), big(arc(-1.5, 1, 1.25))],
  heave: [arc(-1.05, 1, 1.1)], haul: [arc(0.02, -1, 1.1)], cyclone: [spin(), spin(), big(spin(1.15), 1.6)], quake: [slam(1.35)],
  jab: [thrust()], skewers: [thrust(), thrust(), thrust(), big(thrust(1.3))], sweep: [arc(0.35, 1, 1.05)], vault: [slam(1.2)],
  reap: [arc(0.15, 1, 1.1)], glean: [arc(-0.35, -1, 1.1)], throw: [arc(0.05)],
  lash: [crack(-1.1)], whip: [crack(0.05, -1)], lasso: [spin(0.8), spin(0.9), spin(1), big(crack(-1.4, 1, 1.25), 3)],
  lead: [punch()], cross: [punch(-1)], hook: [punch(1, -0.1)], upper: [punch(1, -1.5)], roundhouse: [arc(-0.2, 1, 0.9)], heel: [arc(-0.1, -1, 1)], knee: [punch(1, -1.2)], stomp: [slam()], dropkick: [thrust(0.9)], barrage: [punch(), punch(-1), punch(), punch(-1), punch(), big(punch(), 4)],
  scissor: [arc(-0.05)], open: [arc(0.05, -1)], claw: [arc(-0.85), arc(-2.3)], cross2: [arc(-1.1, -1, 1.1)], drill: [thrust(0.8), thrust(0.8), thrust(0.8), big(spin(1.1), 2)], gale: [spin(), spin(), spin(), big(spin(1.15), 1.8)],
  twirl: [arc(-0.1), arc(-0.2)], mill: [arc(-1.5), arc(-1.5, -1)],
  saw: [thrust(0.8), thrust(0.8), thrust(0.8), thrust(0.8), big(arc(-1.4), 2)], volley: [thrust(), thrust(), big(thrust(1.1), 1.8)], bore: [thrust(0.8), thrust(0.85), thrust(0.9), thrust(0.95), big(thrust(1.2), 2.5)], rocket: [spin(), spin(1.1), big(slam(1.35), 2)],
  bunker: [punch(), big(punch(), 3.5)], maul: [arc(-1.5)], fleche: [thrust(1.5)], swat: [arc(-0.05, 1, 1.1)], gaff: [thrust(1.2), big(arc(-1.5, 1, 1.15), 2)], zanshin: [arc(0.12, -1, 1.2), big(arc(-0.8, 1, 1.45), 3)],
  needles: [thrust(), thrust(), thrust(), thrust(), thrust(), big(thrust(1.25), 3)], hew: [arc(-1.05, 1, 1.05), big(arc(-2.1, 1, 1.1), 1.4)], roll: [punch(), arc(0.05, -1), big(spin(1.05), 1.8)], ram: [punch()],

  /* -- and those of an animal -- */
  'beast.rake': [arc(-0.7, 1, 1.05)], 'beast.maul': [slam(1.05)], 'beast.pounce': [arc(-1.5, 1, 1.15)],
  'beast.chomp': [punch()], 'beast.shake': [punch(), punch(-1), big(punch(), 1.6)],
  'beast.gore': [arc(-1.4, -1, 1.1)], 'beast.hook': [arc(0.15), arc(0.15, -1)], 'beast.ram': [thrust(0.95), big(thrust(1.2), 2)],
  'beast.tusks': [arc(-1.2, -1, 1.1)], 'beast.trunk': [crack(0.05, -1, 1.1)], 'beast.stomp': [slam(1.35)],
  'beast.stab': [thrust(0.95)], 'beast.peck': [thrust(0.8), thrust(0.8), big(thrust(1), 1.6)],
  'beast.lash': [arc(0.1, 1, 1.2)], 'beast.spin': [spin(), spin(1.1)], 'beast.slam': [slam(1.25)],
  'beast.kick': [arc(-1.2)], 'beast.bicycle': [arc(-1.2), arc(-1.35)], 'beast.somersault': [arc(-1.45, -1, 1.15)],
  'beast.shear': [arc(0, 1, 1.1)], 'beast.corkscrew': [spin(0.9, 0.4), spin(1, 0.4)],
  'beast.pass': [arc(0.05, -1, 1.25)], 'beast.reel': [spin(1.05), spin(1.15)],
  'beast.roar': [spin(1.2)], 'beast.stoop': [thrust(0.6)], 'beast.crash': [slam(1.25)],

  /* -- and those of a dreadmech -- */
  'dread.fell': [slam()], 'dread.swath': [arc(-0.1, 1, 1.05)], 'dread.counter': [arc(0.05, -1, 1.05)], 'dread.heave': [arc(-1.2, -1, 1.05)], 'dread.quake': [slam(1.15)],
  'dread.carousel': [spin(), big(spin(1.1), 1.5)], 'dread.drive': [thrust()], 'dread.pile': [thrust(0.9), thrust(0.9), big(thrust(1.1), 1.8)], 'dread.charge': [thrust(0.85)],
  'dread.rip': [arc(-1.3, 1, 0.9), arc(-1.3, 1, 0.9), arc(-1.3, 1, 0.9), arc(-1.3, 1, 0.9), big(arc(-1.4, -1, 1.1), 2)],
  'dread.jab': [punch()], 'dread.cross': [punch(-1)], 'dread.haymaker': [arc(-0.1, 1, 0.95)], 'dread.uppercut': [punch(1, -1.5)], 'dread.hammers': [slam(0.95)], 'dread.stomp': [slam(1.05)],
  'dread.plunge': [thrust(0.6)], 'dread.landfall': [slam(1.35)],
};

/** Seconds of the main guns that a second of melee is worth, by what kind of move it is. What is hard to land, or ends a run, is worth more. */
const WORTH = { light: 2.8, end: 3.5, heavy: 3.6, air: 2.9, airHeavy: 3.5, dash: 3, rise: 2.6, dive: 0, land: 3.4 };
/** And by how much of the field it covers. */
const RISK: Record<Shape, number> = { arc: 1, thrust: 1.12, spin: 0.92, slam: 1, punch: 1.18, crack: 0.9 };

export interface Spec { name: string; clip: ClipName; pace?: number; next?: number; blows?: readonly B[]; step?: number; rise?: number; through?: boolean; wave?: boolean; thrown?: boolean; quirk?: Quirk }
/** `pace` 1 plays the clip as fast as it was made, 1.3 faster. */
export const m = (name: string, clip: ClipName, o: Omit<Spec, 'name' | 'clip'> = {}): Spec => ({ name, clip, ...o });

/** How a single weapon differs from its school: faster or slower, longer or shorter, and what it gets for that. */
export interface Temper { pace: number; reach: number; worth: number }

function make(s: Spec, kind: keyof typeof WORTH, { pace, worth }: Temper): Move {
  const time = clips[s.clip].time / ((s.pace ?? 1) * pace), heavy = kind !== 'light' && kind !== 'air' && kind !== 'dash', through = [clips[s.clip].hit].flat().at(-1)!, next = time * Math.max(s.next ?? (heavy ? 0.84 : 0.7), kind === 'dive' ? 0 : through + 0.1), raw = s.blows ?? CUTS[s.clip], sum = raw.reduce((a, b) => a + (b.share ?? 1), 0);
  const blows = raw.map((b) => ({ ...b, share: (b.share ?? 1) / sum })), risk = blows.reduce((a, b) => a + RISK[b.shape] * b.share, 0);
  return { name: s.name, clip: s.clip, time, next, blows, power: next * WORTH[kind] * risk * worth, heavy, step: s.step ?? (heavy ? 30 : 22), rise: s.rise ?? 0, through: s.through ?? false, wave: s.wave ?? false, thrown: s.thrown ?? false, quirk: s.quirk ?? null };
}

export interface Draft { title: string; reach?: number; light: Spec[]; heavy: Spec[]; air: Spec[]; airHeavy: Spec; dash: Spec; rise: Spec; dive?: string; land?: Spec; /** How somebody without arms comes down, and lands. */ fall?: readonly [down: ClipName, land: ClipName] }
export function set(d: Draft, t: Temper = { pace: 1, reach: 1, worth: 1 }): Moveset {
  const move = (s: Spec, kind: keyof typeof WORTH) => make(s, kind, t), [down, ground] = d.fall ?? ['perch', 'crash'];
  const light = d.light.map((s, i) => move(s, i === d.light.length - 1 ? 'end' : 'light')), heavy = d.heavy.map((s) => move(s, 'heavy')), air = d.air.map((s) => move(s, 'air'));
  const airHeavy = move(d.airHeavy, 'airHeavy'), dash = move(d.dash, 'dash'), rise = move({ rise: 23, step: 8, ...d.rise }, 'rise'), dive = move(m(d.dive ?? 'DIVE', down), 'dive'), land = move({ step: 0, ...(d.land ?? m(d.dive ?? 'DIVE', ground)) }, 'land');
  return { title: d.title, reach: (d.reach ?? 1) * t.reach, light, heavy, air, airHeavy, dash, rise, dive, land, all: [...light, ...heavy, ...air, airHeavy, dash, rise, dive, land] };
}

/* ---- the schools ---- */

export const schools: Record<Style, Draft> = {
  /** A bit of everything. */
  sword: {
    title: 'SWORD',
    light: [m('DOWNSTROKE', 'down'), m('BACKSWING', 'up'), m('CROSSCUT', 'level'), m('HELM SPLITTER', 'overhead')],
    heavy: [m('LUNGE', 'stab', { pace: 0.85, step: 46 }), m('FULL MOON', 'whirl'), m('GALE CUT', 'pass', { through: true, step: 44 }), m('SKY RENDER', 'overhead', { wave: true, pace: 0.95 })],
    air: [m('FALLING LEAF', 'slant'), m('REBOUND', 'rebound'), m('CORKSCREW', 'corkscrew')],
    airHeavy: m('GUILLOTINE WHEEL', 'wheel', { wave: true }), dash: m('FLASH CUT', 'pass', { through: true, step: 40, pace: 1.15 }), rise: m('RISING FANG', 'riser'), dive: 'SKYFALL',
  },
  /** Fast cuts, a held breath, and then it is over. */
  katana: {
    title: 'KATANA', reach: 0.95,
    light: [m('IAI', 'draw', { pace: 1.1 }), m('KESA', 'down', { pace: 1.25 }), m('GYAKU', 'up', { pace: 1.2 }), m('TSUBAME', 'backhand', { pace: 1.2 }), m('HUNDRED BLOSSOMS', 'flurry')],
    heavy: [m('VACUUM DRAW', 'draw', { wave: true, pace: 0.8 }), m('MOONLIT PASS', 'pass', { through: true, step: 50 }), m('SEVERED HORIZON', 'flurry', { wave: true, pace: 1.1 })],
    air: [m('SWALLOW', 'slant', { pace: 1.2 }), m('SWALLOW RETURN', 'rebound', { pace: 1.2 }), m('CRANE', 'slant', { pace: 1.15 }), m('MAELSTROM', 'corkscrew', { pace: 1.1 })],
    airHeavy: m('FALLING STARS', 'flurry', { pace: 1.15 }), dash: m('LIGHTNING STEP', 'pass', { through: true, step: 52, pace: 1.35 }), rise: m('CARP LEAP', 'riser', { pace: 1.15 }), dive: 'HEAVEN DROP',
  },
  /** Slow, wide, and nothing gets up after it. */
  great: {
    title: 'GREAT WEAPON', reach: 1.1,
    light: [m('HEAVE', 'heave', { step: 26 }), m('HAUL', 'haul', { step: 26 }), m('EARTHBREAKER', 'quake', { step: 24 })],
    heavy: [m('TREMOR', 'quake', { wave: true, pace: 0.95 }), m('CYCLONE', 'cyclone', { step: 26 }), m('AVALANCHE', 'vault', { step: 34, blows: [slam(1.5)] })],
    air: [m('MILLSTONE', 'wheel', { pace: 0.92 }), m('BACKHAUL', 'rebound', { pace: 0.7, blows: [arc(-0.7, -1, 1.15)] })],
    airHeavy: m('GRAVITY WELL', 'cyclone', { pace: 1.1 }), dash: m('BATTERING SWEEP', 'reap', { step: 36, pace: 1.05 }), rise: m('UPHEAVAL', 'riser', { pace: 0.8 }), dive: 'METEOR',
  },
  /** Keeps them at the end of the shaft. */
  spear: {
    title: 'POLEARM', reach: 1.15,
    light: [m('FIRST POINT', 'jab'), m('SECOND POINT', 'jab', { pace: 1.1 }), m('LOW SWEEP', 'sweep'), m('IMPALE', 'stab', { step: 40, pace: 0.8, blows: [thrust(1.45)] })],
    heavy: [m('LANCE CHARGE', 'stab', { through: true, step: 60, pace: 0.75, blows: [thrust(1.5)] }), m('THOUSAND POINTS', 'skewers'), m('PILLAR VAULT', 'vault', { step: 38 })],
    air: [m('KINGFISHER', 'stab', { step: 36 }), m('WINDMILL', 'corkscrew'), m('HALYARD', 'wheel')],
    airHeavy: m('JAVELIN', 'throw', { thrown: true }), dash: m('CAVALRY', 'stab', { through: true, step: 56, blows: [thrust(1.4)] }), rise: m('PIKE LIFT', 'riser'), dive: 'LIGHTNING ROD',
  },
  /** Round and round. It lets go of the thing, too. */
  scythe: {
    title: 'SCYTHE', reach: 1.1,
    light: [m('REAP', 'reap'), m('GLEAN', 'glean'), m('THRESH', 'heave', { pace: 1.2 }), m('LAST HARVEST', 'cyclone', { pace: 1.1 })],
    heavy: [m('CRESCENT THROW', 'throw', { thrown: true, step: 0 }), m('GRAVEDIGGER', 'vault', { step: 30 }), m('WIDOWMAKER', 'cyclone', { wave: true, step: 32 })],
    air: [m('PENDULUM', 'corkscrew', { pace: 0.95 }), m('NIGHTFALL', 'wheel')],
    airHeavy: m('BLACK SUN', 'throw', { thrown: true, step: 0 }), dash: m('SWATHE', 'reap', { through: true, step: 44, pace: 1.15 }), rise: m('UPROOT', 'glean', { pace: 1.05, blows: [arc(-1.3, -1, 1.15)] }), dive: 'EXECUTION',
  },
  /** Never has to come close. */
  whip: {
    title: 'WHIP', reach: 1.8,
    light: [m('LASH', 'lash', { step: 8 }), m('RETURN LASH', 'whip', { step: 8 }), m('SNAP', 'lash', { step: 8, pace: 1.25 }), m('LASSO', 'lasso', { step: 8, pace: 1.1 })],
    heavy: [m('LONG CRACK', 'lash', { step: 4, pace: 0.7, wave: true, blows: [crack(-1.4, 1, 1.3)] }), m('ENTANGLE', 'whirl', { step: 8, blows: [spin(0.9)] }), m('SERPENT DANCE', 'lasso', { step: 8, wave: true })],
    air: [m('STREAMER', 'whip', { step: 10 }), m('TAILSPIN', 'corkscrew', { step: 10, blows: [spin(0.75, 0.4), spin(0.85, 0.4)] })],
    airHeavy: m('THUNDERCLAP', 'wheel', { step: 10, blows: [crack(-1.5), big(crack(-1.5, 1, 1.2), 1.6)] }), dash: m('SLIPSTREAM LASH', 'whip', { step: 34, pace: 1.1 }), rise: m('FLYING NOOSE', 'riser', { blows: [crack(-1.4, -1)] }), dive: 'BULLWHIP',
  },
  /** Fists, and feet. Every mech has those. */
  fist: {
    title: 'BRAWLER',
    light: [m('JAB', 'lead', { step: 26 }), m('CROSS', 'cross', { step: 26 }), m('HOOK', 'hook', { step: 26 }), m('UPPERCUT', 'upper', { step: 26 }), m('ROUNDHOUSE', 'roundhouse', { step: 26, blows: [arc(-0.2, 1, 1.05)] })],
    heavy: [m('SPINNING HEEL', 'heel', { step: 38 }), m('STEAM HAMMER', 'barrage'), m('AXE KICK', 'stomp', { step: 34 }), m('METEOR FISTS', 'barrage', { wave: true, pace: 1.1 })],
    air: [m('FLYING KNEE', 'knee', { step: 34 }), m('AIR ROUNDHOUSE', 'roundhouse', { pace: 1.1 }), m('TORNADO KICK', 'heel')],
    airHeavy: m('DROPKICK', 'dropkick', { step: 62 }), dash: m('SHOULDER KNEE', 'knee', { step: 50 }), rise: m('DRAGON UPPERCUT', 'upper', { rise: 26 }), dive: 'ELBOW DROP',
  },
  /** One in each hand. Both arms work, and so does the rest. */
  twin: {
    title: 'TWIN BLADES', reach: 0.95,
    light: [m('TWO STEP', 'claw'), m('SCISSORS', 'scissor', { pace: 1.1 }), m('WINGSPREAD', 'open', { pace: 1.1 }), m('SABRE DANCE', 'gale', { pace: 1.1 })],
    heavy: [m('RISING CROSS', 'cross2', { wave: true }), m('BLADE STORM', 'gale'), m('DRILL', 'drill', { step: 40, through: true })],
    air: [m('SHEARS', 'claw', { pace: 1.1 }), m('PINWHEEL', 'corkscrew', { pace: 1.15 }), m('WINGBEAT', 'open', { pace: 1.1 })],
    airHeavy: m('SPIRAL DRIVER', 'drill', { step: 54, through: true }), dash: m('CROSSING', 'scissor', { through: true, step: 46, pace: 1.1 }), rise: m('TWIN FANGS', 'cross2'), dive: 'TALON DROP',
  },
  /** A blade at both ends: whatever it does, it does twice. */
  staff: {
    title: 'TWINBLADE', reach: 1.05,
    light: [m('TWIRL', 'twirl'), m('MILL', 'mill'), m('LOW GATE', 'sweep', { pace: 1.1 }), m('CAROUSEL', 'cyclone', { pace: 1.2 })],
    heavy: [m('BOOMERANG', 'throw', { thrown: true, step: 0 }), m('GYRE', 'cyclone', { pace: 1.1, step: 36 }), m('POLE STAR', 'vault', { step: 36, wave: true })],
    air: [m('ROTOR', 'corkscrew', { pace: 1.1 }), m('PADDLE WHEEL', 'wheel', { pace: 1.1 })],
    airHeavy: m('HELICOPTER', 'gale', { step: 34 }), dash: m('SLIDING GATE', 'twirl', { step: 44, pace: 1.1 }), rise: m('UPDRAFT', 'riser', { blows: [arc(-1.4, -1, 1.1)] }), dive: 'TENT PEG',
  },
  /** The arm is the weapon. Hunched, close, and all over them. */
  reaper: {
    title: 'ARM BLADES', reach: 1.05,
    light: [m('RIP', 'claw', { pace: 1.1 }), m('TEAR', 'backhand', { pace: 1.1 }), m('MAUL', 'scissor', { pace: 1.1 }), m('FEAST', 'flurry', { pace: 1.05 })],
    heavy: [m('POUNCE', 'pass', { through: true, step: 56 }), m('DISEMBOWEL', 'cross2'), m('MEAT GRINDER', 'drill', { step: 44, through: true })],
    air: [m('RAPTOR', 'slant', { pace: 1.1 }), m('CARRION', 'corkscrew', { pace: 1.1 }), m('FEEDING FRENZY', 'claw', { pace: 1.15 })],
    airHeavy: m('BORE', 'drill', { step: 58, through: true }), dash: m('RUN DOWN', 'pass', { through: true, step: 50, pace: 1.25 }), rise: m('GUT HOOK', 'riser', { pace: 1.1 }), dive: 'STOOP',
  },
};
/** The schools as they are, before any weapon has changed them. */
export const movesets = Object.fromEntries(STYLES.map((s) => [s, set(schools[s])])) as Record<Style, Moveset>;
export { GIANTS, STYLES, type Giant, type Style, type Wild };
/** Any way to fight there is. */
export type School = Style | Wild | Giant;

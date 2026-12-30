import { NATURE, wilds } from './beasts.ts';
import { ARMOURY, giants } from './giants.ts';
import { arc, big, crack, m, schools, set, slam, spin, thrust, type Draft, type Giant, type Moveset, type School, type Style, type Temper, type Wild } from './melee.ts';

/**
 * What a blade does with SALVO when its build has no launchers.
 *   cuts     `n` cuts fly off, one after the other or side by side
 *   quake    the ground breaks open in a line ahead
 *   lance    a line of light through everything
 *   shell    one heavy shot that blows up
 *   ring     everything around, all at once
 */
export interface Wave {
  name: string;
  way: 'cuts' | 'quake' | 'lance' | 'shell' | 'ring';
  /** Seconds until the next one. It is worth more the longer that is. */
  load: number;
  n?: number;
  /** Seconds between two cuts, radians between them side by side, and how far each one is turned from the last. */
  gap?: number;
  fan?: number;
  tilt?: number;
  /** Times the usual size and speed. */
  big?: number;
  fast?: number;
}

/**
 * What sets one blade apart from the next of its school. The school says how it is held. `pace`, `reach` and `worth` are
 * compared to that: a fast blade hits as hard per second as a slow one, in smaller pieces. A long one gets less.
 */
export interface Blade extends Temper {
  title: string;
  say: string;
  /** Times the damage on a weak spot, which thrusts, fists and the tip of a whip can find. */
  crit: number;
  /** How far it throws a big one off balance, compared to its damage. */
  shock: number;
  /** Seconds that a wound goes on hurting, a tenth of the hit in each. */
  burn: number;
  /** Others that the hit jumps on to. */
  chain: number;
  wave: Wave;
  /** Moves of its own, in place of those of the school. */
  moves?: Partial<Omit<Draft, 'title' | 'reach'>>;
}

const CUT: Wave = { name: 'CUTTING WAVE', way: 'cuts', load: 4.5 };
const blade = (title: string, say: string, o: Partial<Omit<Blade, 'title' | 'say'>> = {}): Blade => ({ title, say, pace: 1, reach: 1, worth: 1, crit: 1.5, shock: 1, burn: 0, chain: 0, wave: CUT, ...o });

/** By the id of the part. A blade that is not in here fights like its school. */
export const BLADES: Record<string, Blade> = {
  /* ---- one hand ---- */
  'weapon.beam-saber': blade('BEAM SABER', 'fast, sets targets on fire', { pace: 1.14, worth: 0.92, shock: 0.6, burn: 2, wave: { name: 'CROSSED LIGHT', way: 'cuts', load: 4, n: 2, gap: 0.12, tilt: 1.57 } }),
  'weapon.longsword': blade('LONGSWORD', 'slower, long reach, high damage on weak spots', {
    pace: 0.92, reach: 1.16, crit: 2.1, shock: 1.15, wave: { name: 'LONG CUT', way: 'cuts', load: 5, big: 1.35, fast: 0.9 },
    moves: {
      light: [m('OBERHAU', 'down'), m('UNTERHAU', 'up'), m('ZWERCHHAU', 'backhand', { pace: 1.1 }), m('MURDER STROKE', 'overhead')],
      heavy: [m('HALF SWORD', 'stab', { pace: 0.8, step: 48, blows: [thrust(1.35)] }), m('WINDING', 'fleche', { through: true, step: 52 }), m('CROWN CUT', 'whirl', { pace: 0.9 }), m('THE KING FALLS', 'vault', { wave: true, step: 34 })],
      dash: m('LONG POINT', 'stab', { through: true, step: 48, pace: 1.1 }), rise: m('OX', 'riser', { pace: 0.95 }), dive: 'PLUNGE',
    },
  }),
  'weapon.chainsaw': blade('CHAINSAW', 'slow, every cut hits four times', {
    pace: 0.86, reach: 0.94, worth: 1.12, shock: 0.8, burn: 1, wave: { name: 'LOOSE CHAIN', way: 'cuts', load: 5, n: 4, gap: 0.09, big: 0.7, fast: 0.8 },
    moves: {
      light: [m('RIP CORD', 'down', { quirk: 'grind' }), m('BACK RIP', 'backhand', { quirk: 'grind', pace: 0.9 }), m('LIMBING', 'level', { quirk: 'grind' }), m('TIMBER', 'saw', { pace: 1.1 })],
      heavy: [m('BITE DOWN', 'saw', { step: 40 }), m('CLEARCUT', 'cyclone'), m('STUMP GRINDER', 'quake', { quirk: 'grind', step: 30 }), m('FELLING CUT', 'hew', { quirk: 'grind' })],
      air: [m('WIDOWMAKER', 'slant', { quirk: 'grind' }), m('KICKBACK', 'rebound', { quirk: 'grind' }), m('BUZZ', 'corkscrew')],
      airHeavy: m('LOG ROLL', 'wheel', { quirk: 'grind' }), dash: m('RUNAWAY SAW', 'pass', { through: true, step: 42, quirk: 'grind' }), rise: m('UPCUT', 'riser', { quirk: 'grind' }), dive: 'WOODCHIPPER',
    },
  }),
  'weapon.gunblade': blade('GUNBLADE', 'heavy attacks also fire the gun', {
    crit: 1.8, shock: 1.2, wave: { name: 'FULL CHARGE', way: 'shell', load: 5 },
    moves: {
      light: [m('DRAW CUT', 'draw'), m('HAMMER BACK', 'backhand'), m('CYLINDER', 'level', { pace: 1.1 }), m('TRIGGER PULL', 'overhead', { quirk: 'volley' })],
      heavy: [m('POINT BLANK', 'stab', { step: 46, pace: 0.85, quirk: 'volley' }), m('SIX CHAMBERS', 'volley', { step: 24, quirk: 'volley' }), m('ROULETTE', 'whirl', { quirk: 'volley' }), m('LAST ROUND', 'quake', { quirk: 'volley', step: 26 })],
      airHeavy: m('RICOCHET', 'wheel', { quirk: 'volley' }), dash: m('QUICKDRAW', 'pass', { through: true, step: 44, pace: 1.15, quirk: 'volley' }), rise: m('SKYWARD ROUND', 'riser', { quirk: 'volley' }), dive: 'DEAD DROP',
    },
  }),

  /* ---- drawn ---- */
  'weapon.katana': blade('KATANA', 'fast combos', {
    pace: 1.12, worth: 0.98, crit: 2, shock: 0.7, wave: { name: 'THOUSAND LEAVES', way: 'cuts', load: 4.2, n: 5, gap: 0.07, tilt: 0.9, big: 0.75, fast: 1.25 },
    moves: { heavy: [m('VACUUM DRAW', 'draw', { wave: true, pace: 0.8 }), m('MOONLIT PASS', 'pass', { through: true, step: 50 }), m('ZANSHIN', 'zanshin', { step: 44, through: true }), m('SEVERED HORIZON', 'flurry', { wave: true, pace: 1.1 })] },
  }),

  /* ---- both hands ---- */
  'weapon.greatsword': blade('GREATSWORD', 'slow, very long, combo enders send waves', {
    reach: 1.22, worth: 0.96, shock: 1.3, wave: { name: 'TIDAL CUT', way: 'cuts', load: 5.5, big: 1.7, fast: 0.75 },
    moves: {
      light: [m('GRAND ARC', 'heave', { step: 26 }), m('RETURN TIDE', 'haul', { step: 26 }), m('MOON GATE', 'whirl', { pace: 0.8, step: 26 }), m('EARTHBREAKER', 'quake', { step: 24, wave: true })],
      heavy: [m('TREMOR', 'quake', { wave: true, pace: 0.95 }), m('CYCLONE', 'cyclone', { step: 26, wave: true }), m('AVALANCHE', 'vault', { step: 34, blows: [slam(1.5)] }), m('WORLD CUTTER', 'heave', { wave: true, pace: 0.8, step: 36 })],
    },
  }),
  'weapon.greataxe': blade('GREATAXE', 'slow and heavy, high damage on weak spots', {
    pace: 0.94, reach: 0.98, worth: 1.06, crit: 2, shock: 1.5, wave: { name: 'SPLIT THE EARTH', way: 'quake', load: 5.5 },
    moves: {
      light: [m('CHOP', 'hew', { step: 26, pace: 1.1 }), m('HAUL', 'haul', { step: 26 }), m('KINDLING', 'overhead', { pace: 0.85, step: 24 }), m('SPLITTING MAUL', 'quake', { step: 24 })],
      heavy: [m('HEADSMAN', 'quake', { pace: 1.05, step: 32, blows: [slam(1.2)] }), m('LUMBERJACK', 'hew', { step: 34 }), m('RED WHEEL', 'cyclone', { step: 28 }), m('NO QUARTER', 'vault', { step: 38 })],
      airHeavy: m('GUILLOTINE', 'wheel', { pace: 0.9 }), dash: m('CHARGE AND CHOP', 'heave', { step: 40, pace: 1.1 }), dive: 'EXECUTIONER',
    },
  }),
  'weapon.kanabo': blade('KANABO', 'slow, very strong stagger', {
    pace: 0.86, reach: 0.95, worth: 0.94, crit: 1.3, shock: 2.6, wave: { name: 'ONI ROAD', way: 'quake', load: 6, big: 1.3 },
    moves: {
      light: [m('BATTER UP', 'swat', { step: 26 }), m('FOUL TIP', 'haul', { step: 24, pace: 1.1 }), m('GROUND RULE', 'quake', { step: 24 })],
      heavy: [m('HOME RUN', 'swat', { step: 44, pace: 0.9, blows: [arc(-0.05, 1, 1.25)] }), m('DEMON DRUM', 'hew', { step: 26, blows: [slam(), big(slam(1.2), 1.4)] }), m('GATE OF ONI', 'quake', { step: 30, pace: 0.9, blows: [slam(1.6)] })],
      air: [m('MILLSTONE', 'wheel', { pace: 0.92 }), m('CURVEBALL', 'corkscrew', { pace: 0.8 })],
      airHeavy: m('BELL RINGER', 'swat', { step: 40 }), dash: m('SLIDE INTO HOME', 'swat', { step: 42, pace: 1.15 }), dive: 'TEMPLE BELL',
    },
  }),
  'weapon.rocket-hammer': blade('ROCKET HAMMER', 'heavy, blows explode', {
    pace: 0.95, reach: 0.98, worth: 1.02, crit: 1.3, shock: 1.8, burn: 1, wave: { name: 'BOOSTER', way: 'shell', load: 6, big: 1.4 },
    moves: {
      light: [m('IGNITION', 'heave', { step: 30 }), m('BACKBLAST', 'haul', { step: 30, pace: 1.1 }), m('AFTERBURNER', 'rocket', { step: 28, pace: 1.1 })],
      heavy: [m('RE-ENTRY', 'quake', { quirk: 'blast', step: 32 }), m('SECOND STAGE', 'rocket', { quirk: 'blast', step: 36 }), m('SEPARATION', 'vault', { quirk: 'blast', step: 40 })],
      airHeavy: m('ORBITAL DECAY', 'wheel', { quirk: 'blast' }), dash: m('FULL THRUST', 'swat', { step: 54, pace: 1.2, quirk: 'blast' }), rise: m('LIFTOFF', 'riser', { pace: 0.9, quirk: 'blast', rise: 27 }), dive: 'IMPACTOR', land: m('IMPACTOR', 'crash', { quirk: 'blast' }),
    },
  }),

  /* ---- shafts ---- */
  'weapon.halberd': blade('HALBERD', 'long reach, mixes thrusts and cuts', {
    pace: 0.96, reach: 1.1, shock: 1.3, crit: 1.7, wave: { name: 'GATEHOUSE', way: 'cuts', load: 5, n: 3, fan: 0.3 },
    moves: {
      light: [m('POINT', 'jab'), m('HOOK AND AXE', 'gaff', { pace: 1.1 }), m('LOW GATE', 'sweep'), m('HIGH GATE', 'heave', { pace: 1.1 })],
      heavy: [m('DRAWBRIDGE', 'gaff', { step: 40 }), m('PORTCULLIS', 'cyclone', { step: 28 }), m('SIEGE LADDER', 'vault', { step: 38, wave: true })],
      airHeavy: m('CATAPULT', 'wheel'), dash: m('BREACH', 'sweep', { step: 46, pace: 1.1 }), dive: 'BATTLEMENT',
    },
  }),
  'weapon.trident': blade('TRIDENT', 'thrusts, lightning jumps to other enemies', {
    reach: 1, worth: 0.96, chain: 2, crit: 1.7, shock: 0.8, wave: { name: 'STORM SURGE', way: 'lance', load: 4.8, n: 3, fan: 0.14 },
    moves: {
      light: [m('FIRST TINE', 'jab'), m('SECOND TINE', 'jab', { pace: 1.1 }), m('THIRD TINE', 'jab', { pace: 1.1, blows: [thrust(1.2)] }), m('UNDERTOW', 'sweep', { blows: [spin(1)] })],
      heavy: [m('HARPOON', 'throw', { thrown: true, step: 0 }), m('SCHOOL OF FISH', 'skewers'), m('TIDEBREAKER', 'vault', { step: 38, wave: true })], dash: m('RIPTIDE', 'fleche', { through: true, step: 56 }), dive: 'DEPTH CHARGE',
    },
  }),
  'weapon.drill-lance': blade('DRILL LANCE', 'thrusts that hit many times', {
    pace: 0.92, reach: 0.96, worth: 1.1, crit: 1.9, shock: 1.4, wave: { name: 'LONG BORE', way: 'lance', load: 5.5, big: 1.8 },
    moves: {
      light: [m('PILOT HOLE', 'jab', { quirk: 'grind' }), m('COUNTERSINK', 'jab', { quirk: 'grind', pace: 0.95 }), m('BORE', 'bore', { pace: 1.1, step: 30 })],
      heavy: [m('TUNNEL', 'bore', { step: 50 }), m('CORE SAMPLE', 'stab', { through: true, step: 60, pace: 0.7, quirk: 'grind', blows: [thrust(1.5)] }), m('SHAFT SINKER', 'vault', { step: 38, quirk: 'grind' })],
      air: [m('GIMLET', 'drill', { step: 36 }), m('AUGER', 'corkscrew')], airHeavy: m('DOWNHOLE', 'drill', { step: 60, through: true, quirk: 'grind' }), dash: m('BREAKTHROUGH', 'fleche', { through: true, step: 60, quirk: 'grind' }), dive: 'BEDROCK',
    },
  }),

  /* ---- hooks ---- */
  'weapon.scythe': blade('SCYTHE', 'wide sweeps, fast for its size', { pace: 1.06, burn: 1, shock: 0.8, wave: { name: 'NEW MOON', way: 'ring', load: 5 } }),
  'weapon.war-scythe': blade('WAR SCYTHE', 'slow, wide and heavy', {
    pace: 0.86, reach: 1.14, crit: 2.2, shock: 1.4, wave: { name: 'LEVY', way: 'cuts', load: 5.5, n: 2, gap: 0.22, big: 1.35, tilt: 1.57 },
    moves: {
      light: [m('MOW', 'reap'), m('AFTERMATH', 'haul', { pace: 1.1 }), m('HARROW', 'hew', { pace: 1.15 })],
      heavy: [m('HARVEST HOME', 'gaff', { step: 38 }), m('CONSCRIPT', 'cyclone', { step: 30 }), m('PALE HORSE', 'pass', { through: true, step: 54, pace: 0.8, wave: true })],
      airHeavy: m('GALLOWS', 'wheel', { pace: 0.9, wave: true }), dash: m('CAVALRY SWATHE', 'heave', { through: true, step: 46, pace: 1.2 }), dive: 'LAST FURROW',
    },
  }),

  /* ---- what bends ---- */
  'weapon.whipblade': blade('WHIPBLADE', 'very long reach, wounds keep burning', {
    pace: 1.12, reach: 1.02, worth: 0.96, burn: 3, shock: 0.6, wave: { name: 'RIBBONS', way: 'cuts', load: 4.4, n: 5, fan: 0.16, big: 0.7 },
    moves: {
      light: [m('LASH', 'lash', { step: 8 }), m('RETURN LASH', 'whip', { step: 8 }), m('UNCOIL', 'corkscrew', { step: 8, blows: [spin(0.7), spin(0.95)] }), m('RAZOR LASSO', 'lasso', { step: 8, pace: 1.2 })],
      heavy: [m('THREAD THE NEEDLE', 'stab', { step: 10, pace: 0.85, blows: [thrust(1.1)] }), m('ENTANGLE', 'whirl', { step: 8, blows: [spin(0.9)] }), m('SERPENT DANCE', 'flurry', { step: 8, wave: true, blows: [crack(-0.85), crack(-0.6, -1), crack(-0.08), crack(0.3, -1), big(crack(-1.5, 1, 1.2))] })],
    },
  }),
  'weapon.meteor': blade('METEOR', 'very long reach, heavy blows that shake the ground', {
    pace: 0.82, reach: 0.96, worth: 1.06, crit: 1.4, shock: 2.2, wave: { name: 'FALLING STAR', way: 'shell', load: 6, big: 1.6 },
    moves: {
      light: [m('SLING', 'whip', { step: 10 }), m('BACKSLING', 'lash', { step: 10 }), m('ORBIT', 'lasso', { step: 8, blows: [spin(0.8), spin(0.9), spin(1), big(slam(0.9), 2.5)] })],
      heavy: [m('COMET', 'overhead', { step: 10, quirk: 'blast', blows: [slam(1)] }), m('PERIHELION', 'lasso', { step: 10, quirk: 'blast', blows: [spin(0.8), spin(0.9), spin(1), big(slam(1.05), 3)] }), m('CRATER', 'quake', { step: 14, quirk: 'blast', blows: [slam(1.1)] })],
      airHeavy: m('METEORITE', 'wheel', { step: 10, quirk: 'blast', blows: [crack(-1.5), big(slam(1), 1.6)] }), dive: 'STARFALL',
    },
  }),

  /* ---- one in each hand ---- */
  'weapon.tanto': blade('TANTO', 'very fast, short reach, high damage on weak spots', {
    pace: 1.2, reach: 0.88, worth: 1.04, crit: 2.6, shock: 0.5, wave: { name: 'THROWN STEEL', way: 'cuts', load: 3.4, n: 7, fan: 0.09, big: 0.42, fast: 1.5 },
    moves: {
      light: [m('TWO STEP', 'claw'), m('NEEDLEWORK', 'needles'), m('WINGSPREAD', 'open', { pace: 1.1 }), m('SABRE DANCE', 'gale', { pace: 1.1 })],
      heavy: [m('BACKSTAB', 'fleche', { through: true, step: 58 }), m('THOUSAND NEEDLES', 'needles', { pace: 0.9 }), m('HEARTSEEKER', 'drill', { step: 44, through: true })],
    },
  }),

  /* ---- a blade at both ends ---- */
  'weapon.twinblade': blade('TWINBLADE', 'attacks that hit twice', { crit: 1.4, wave: { name: 'PROPELLER', way: 'cuts', load: 4.6, n: 2, gap: 0.16, tilt: 0.5, big: 1.1 } }),

  /* ---- fists ---- */
  'forearm.gauntlet': blade('GAUNTLETS', 'heavy punches, ground shockwaves', {
    reach: 1.05, shock: 1.9, crit: 1.6, wave: { name: 'PRESSURE WAVE', way: 'quake', load: 4.6, big: 0.85 },
    moves: {
      light: [m('LEFT', 'lead', { step: 26 }), m('RIGHT', 'cross', { step: 26 }), m('BODY BLOW', 'hook', { step: 26 }), m('CANNONBALL', 'ram', { step: 34 })],
      heavy: [m('DEMOLITION', 'ram', { step: 48, pace: 0.85 }), m('STEAM HAMMER', 'barrage'), m('GROUND POUND', 'maul', { step: 28, blows: [slam(1.3)] }), m('HAYMAKER', 'swat', { step: 40, blows: [arc(-0.05, 1, 1.2)] })],
      airHeavy: m('WRECKING BALL', 'maul', { step: 50, blows: [slam(1.2)] }), dive: 'PILEDRIVER',
    },
  }),
  'forearm.pile-bunker': blade('PILE BUNKER', 'slow single hits that ignore armor', {
    pace: 0.82, reach: 0.95, worth: 0.78, crit: 1.7, shock: 1.6, wave: { name: 'STAKE SHOT', way: 'lance', load: 5, big: 1.3 },
    moves: {
      light: [m('SET', 'lead', { step: 26 }), m('BRACE', 'cross', { step: 26 }), m('DRIVE', 'bunker', { step: 32, quirk: 'ram' })],
      heavy: [m('PILE BUNKER', 'bunker', { step: 50, quirk: 'ram', pace: 0.9 }), m('FOUNDATION', 'stomp', { step: 34 }), m('RIVET GUN', 'barrage', { quirk: 'ram', pace: 0.9 })],
      airHeavy: m('DEEP FOUNDATION', 'bunker', { step: 60, quirk: 'ram' }), dash: m('RUNNING STAKE', 'bunker', { step: 56, pace: 1.3, quirk: 'ram' }), dive: 'KEYSTONE',
    },
  }),
  'forearm.talons': blade('TALONS', 'fast claws, wounds keep burning', {
    pace: 1.12, reach: 1.08, worth: 0.94, burn: 3, shock: 0.7, wave: { name: 'FIVE LINES', way: 'cuts', load: 3.8, n: 5, fan: 0.05, tilt: 0.05, big: 0.8 },
    moves: {
      light: [m('RAKE', 'claw'), m('BACK RAKE', 'backhand', { pace: 1.1 }), m('REND', 'scissor', { pace: 1.1 }), m('DEVOUR', 'maul')],
      heavy: [m('POUNCE', 'maul', { step: 56 }), m('CARVE', 'cross2'), m('FRENZY', 'flurry', { pace: 1.15 })],
      air: [m('SWOOP', 'claw', { pace: 1.1 }), m('MOBBING', 'rebound', { pace: 1.1 }), m('DEATH ROLL', 'corkscrew')], airHeavy: m('BIRD OF PREY', 'drill', { step: 56, through: true }), dash: m('SNATCH', 'pass', { through: true, step: 50, pace: 1.2 }), dive: 'STOOP',
    },
  }),

  /* ---- blades along the arm ---- */
  'forearm.folding-blade': blade('FOLDING BLADES', 'long blades on the forearms', { reach: 1.12, pace: 0.96, crit: 1.8, wave: { name: 'UNFOLD', way: 'cuts', load: 4.4, n: 2, gap: 0.02, tilt: 1.2 } }),
  'forearm.reaper': blade('REAPERS', 'mantis hooks, wounds keep burning', {
    pace: 1.05, burn: 2, shock: 0.8, wave: { name: 'MANTIS PRAYER', way: 'cuts', load: 4.4, n: 3, gap: 0.1, tilt: 1.05, big: 0.85 },
    moves: {
      light: [m('CATCH', 'cross2', { pace: 1.15 }), m('TEAR', 'backhand', { pace: 1.1 }), m('PULL APART', 'open', { pace: 1.05 }), m('FEAST', 'flurry', { pace: 1.05 })],
      heavy: [m('POUNCE', 'pass', { through: true, step: 56 }), m('MATING RITUAL', 'gaff', { step: 38 }), m('MEAT GRINDER', 'drill', { step: 44, through: true })],
    },
  }),
  'forearm.tonfa': blade('TONFA', 'very fast elbow strikes and spins', {
    pace: 1.12, reach: 0.92, shock: 1.7, crit: 1.4, wave: { name: 'WHIRLWIND', way: 'ring', load: 4 },
    moves: {
      light: [m('ELBOW', 'hook', { step: 26 }), m('BACK OF THE HAND', 'backhand', { pace: 1.1 }), m('TURNSTILE', 'roll', { pace: 1.1 }), m('RIOT ACT', 'gale', { pace: 1.1 })],
      heavy: [m('CROWD CONTROL', 'roll', { step: 40 }), m('SPINNING HEEL', 'heel', { step: 38 }), m('NIGHTSTICK', 'maul', { step: 34 })],
      airHeavy: m('CROSSBAR', 'gale', { step: 44 }), dash: m('SHOULDER CHECK', 'roll', { step: 50, pace: 1.3 }),
    },
  }),

  /* ---- for exos ---- */
  'melee.longsword': blade('ARMING SWORD', 'all-round sword with good reach', { reach: 1.1, crit: 1.8, wave: { name: 'KNIGHTLY CUT', way: 'cuts', load: 4.4, big: 1.2 }, moves: { heavy: [m('LUNGE', 'fleche', { through: true, step: 46 }), m('FULL MOON', 'whirl'), m('CROWN CUT', 'hew', { step: 30 }), m('SKY RENDER', 'overhead', { wave: true, pace: 0.95 })] } }),
  'melee.katana': blade('IAITO', 'fast combos', { pace: 1.14, worth: 0.98, crit: 2, shock: 0.7, wave: { name: 'FALLING PETALS', way: 'cuts', load: 4, n: 4, gap: 0.08, tilt: 1.2, big: 0.8, fast: 1.25 }, moves: { heavy: [m('VACUUM DRAW', 'draw', { wave: true, pace: 0.8 }), m('ZANSHIN', 'zanshin', { step: 48, through: true }), m('SEVERED HORIZON', 'flurry', { wave: true, pace: 1.1 })] } }),
  'melee.greatsword': blade('ZWEIHANDER', 'slow, long reach, sends waves', {
    reach: 1.2, worth: 0.97, shock: 1.4, wave: { name: 'BREAKER', way: 'cuts', load: 5, big: 1.6, fast: 0.8 },
    moves: { light: [m('GRAND ARC', 'heave', { step: 26 }), m('RETURN TIDE', 'haul', { step: 26 }), m('MOON GATE', 'whirl', { pace: 0.8, step: 26 }), m('EARTHBREAKER', 'quake', { step: 24, wave: true })] },
  }),
  'melee.mace': blade('MACE', 'short reach, strong stagger', {
    pace: 0.92, reach: 0.95, worth: 0.98, crit: 1.3, shock: 2.6, wave: { name: 'VERDICT', way: 'quake', load: 5 },
    moves: {
      light: [m('GAVEL', 'overhead', { pace: 1.1, step: 26 }), m('OBJECTION', 'haul', { step: 24, pace: 1.1 }), m('OVERRULED', 'swat', { step: 26 }), m('SENTENCE', 'quake', { step: 24 })],
      heavy: [m('OUT OF ORDER', 'swat', { step: 46 }), m('DOUBLE JEOPARDY', 'hew', { step: 28, blows: [slam(), big(slam(1.2), 1.4)] }), m('CONTEMPT', 'quake', { step: 30, blows: [slam(1.6)] })], dash: m('BAILIFF', 'swat', { step: 44, pace: 1.2 }), dive: 'FINAL JUDGEMENT',
    },
  }),
  'melee.glaive': blade('GLAIVE', 'wide sweeps with long reach', {
    pace: 1.05, reach: 1.12, wave: { name: 'CRANE WING', way: 'cuts', load: 4.6, n: 3, fan: 0.26 },
    moves: {
      light: [m('OPENING SWEEP', 'reap'), m('RETURN SWEEP', 'glean'), m('FIRST POINT', 'jab'), m('LOW SWEEP', 'sweep')],
      heavy: [m('CRESCENT BLADE', 'sweep', { wave: true, pace: 0.85 }), m('THOUSAND POINTS', 'skewers'), m('GREEN DRAGON', 'vault', { step: 38, wave: true })],
    },
  }),
  'melee.rapier': blade('RAPIER', 'fast thrusts, high damage on weak spots', {
    pace: 1.2, reach: 0.96, worth: 0.94, crit: 2.7, shock: 0.6, wave: { name: 'LONG THRUST', way: 'lance', load: 3.4, big: 0.6 },
    moves: {
      light: [m('PRISE DE FER', 'jab'), m('REMISE', 'jab', { pace: 1.1 }), m('REDOUBLE', 'jab', { pace: 1.2 }), m('SEWING MACHINE', 'skewers', { pace: 1.15 }), m('COUP DROIT', 'fleche', { step: 40 })],
      heavy: [m('FLECHE', 'fleche', { through: true, step: 62, pace: 0.9 }), m('BALESTRA', 'stab', { step: 50, blows: [thrust(1.5)] }), m('THOUSAND POINTS', 'needles')],
      air: [m('KINGFISHER', 'stab', { step: 36 }), m('PASSATA', 'fleche', { step: 36 })], airHeavy: m('STILETTO', 'drill', { step: 54, through: true }), dash: m('CORPS A CORPS', 'fleche', { through: true, step: 60, pace: 1.1 }), dive: 'TOUCHE',
    },
  }),
  'melee.scythe': blade('SICKLE MOON', 'wide sweeps, fast for its size', { pace: 1.08, burn: 1.5, shock: 0.8, wave: { name: 'NEW MOON', way: 'ring', load: 4.6 } }),
  'melee.chain': blade('CHAIN', 'very long reach, hits jump to one more enemy', {
    pace: 0.98, shock: 1.5, crit: 1.6, chain: 1, wave: { name: 'BALL AND CHAIN', way: 'ring', load: 4.8, big: 1.25 },
    moves: { heavy: [m('LONG CRACK', 'lash', { step: 4, pace: 0.7, blows: [crack(-1.4, 1, 1.35)] }), m('ANCHOR', 'overhead', { step: 10, blows: [slam(0.9)] }), m('SERPENT DANCE', 'lasso', { step: 8, wave: true })] },
  }),
  'melee.dagger': blade('DAGGERS', 'very fast, short reach, high damage on weak spots', {
    pace: 1.22, reach: 0.9, worth: 1.05, crit: 2.5, shock: 0.5, wave: { name: 'KNIFE FAN', way: 'cuts', load: 3.2, n: 7, fan: 0.1, big: 0.4, fast: 1.5 },
    moves: { light: [m('TWO STEP', 'claw'), m('SCISSORS', 'scissor', { pace: 1.1 }), m('STITCHES', 'needles'), m('SABRE DANCE', 'gale', { pace: 1.1 })], heavy: [m('BACKSTAB', 'fleche', { through: true, step: 58 }), m('BLADE STORM', 'gale'), m('HEARTSEEKER', 'needles', { pace: 0.9, step: 34 })] },
  }),
  'melee.twinblade': blade('DOUBLE BLADE', 'attacks that hit twice', { pace: 1.08, crit: 1.4, wave: { name: 'PROPELLER', way: 'cuts', load: 4.4, n: 2, gap: 0.16, tilt: 0.5, big: 1.1 }, moves: { heavy: [m('BOOMERANG', 'throw', { thrown: true, step: 0 }), m('REVOLVING DOOR', 'gale', { step: 40 }), m('POLE STAR', 'vault', { step: 36, wave: true })] } }),
  'melee.katar': blade('KATARS', 'fast punches, high damage on weak spots', {
    pace: 1.12, reach: 0.94, crit: 2.2, shock: 0.9, wave: { name: 'TIGER TEETH', way: 'cuts', load: 3.8, n: 4, gap: 0.08, fan: 0.07, big: 0.6, fast: 1.3 },
    moves: { light: [m('TIGER BITE', 'needles', { pace: 1.1 }), m('TEAR', 'backhand', { pace: 1.1 }), m('MAUL', 'scissor', { pace: 1.1 }), m('PIT FIGHT', 'cross2')], heavy: [m('POUNCE', 'fleche', { through: true, step: 58 }), m('DISEMBOWEL', 'cross2', { wave: true, pace: 0.85 }), m('MEAT GRINDER', 'drill', { step: 44, through: true })] },
  }),
  'melee.cestus': blade('CESTUS', 'heavy punches, strong stagger', { pace: 1.1, reach: 1.1, shock: 2, crit: 1.6, wave: { name: 'SHOCK PALM', way: 'shell', load: 4, big: 0.8 }, moves: { light: [m('JAB', 'lead', { step: 26 }), m('CROSS', 'cross', { step: 26 }), m('HOOK', 'hook', { step: 26 }), m('DOUBLE PALM', 'ram', { step: 34 })], heavy: [m('GATE BREAKER', 'ram', { step: 50, pace: 0.9 }), m('HUNDRED HANDS', 'barrage', { pace: 1.1 }), m('AXE KICK', 'stomp', { step: 34 }), m('SPINNING HEEL', 'heel', { step: 38 })] } }),

  /* ---- what an animal has grown ---- */
  ...Object.fromEntries(Object.entries(NATURE).map(([id, { title, say, ...o }]) => [id, blade(title, say, o)])),

  /* ---- what a dreadmech can lift ---- */
  ...Object.fromEntries(Object.entries(ARMOURY).map(([id, { title, say, ...o }]) => [id, blade(title, say, o)])),
};

const HANDS = blade('BRAWLER', 'punches and kicks, for builds without a blade', { shock: 1.3 }), known = new Map<string, Moveset>();

/** How somebody fights, with whatever they have. */
const draftOf = (style: School): Draft => (style in wilds ? wilds[style as Wild] : style in giants ? giants[style as Giant] : schools[style as Style]);
export const bladeOf = (id: string | undefined, style: School): Blade => (id ? BLADES[id] : undefined) ?? (style === 'fist' ? HANDS : { ...HANDS, title: draftOf(style).title, say: 'standard moves', shock: 1 });

/** Everything that somebody with this blade can do. `style` is `twin` for somebody with one in each hand, and then both hands fight like that. */
export function movesOf(id: string | undefined, style: School, own: School): Moveset {
  const key = `${id}/${style}`, b = bladeOf(id, style), pair = style !== own;
  let made = known.get(key);
  if (!made) known.set(key, (made = set({ ...draftOf(style), ...(pair ? {} : b.moves), title: pair ? `TWIN ${b.title}S` : b.title }, b)));
  return made;
}

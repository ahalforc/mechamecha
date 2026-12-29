import type { Blade } from './blades.ts';
import { arc, big, crack, m, slam, spin, thrust, type Draft, type Wild } from './melee.ts';

/** Claws out on the way down, and all four feet under it at the end. */
const FALL = ['beast.stoop', 'beast.crash'] as const;

/**
 * How an animal fights, by what it fights with. None of them has hands, so every move is one of the whole body, and
 * whatever leads, the rest helps: something with claws has teeth, too.
 */
export const wilds: Record<Wild, Draft> = {
  /** Paws, left and right, until something gives. */
  claw: {
    title: 'CLAWS', fall: FALL,
    light: [m('SWIPE', 'beast.rake', { pace: 1.15 }), m('BACK SWIPE', 'beast.rake', { pace: 1.2, blows: [arc(-0.5, 1, 1.1)] }), m('SNAP', 'beast.chomp'), m('PIN DOWN', 'beast.maul')],
    heavy: [m('POUNCE', 'beast.pounce', { step: 58 }), m('MAUL', 'beast.maul', { step: 34, blows: [slam(1.3)] }), m('KILLING BITE', 'beast.shake', { step: 36 })],
    air: [m('SWAT', 'beast.rake', { pace: 1.2 }), m('CAT TWIST', 'beast.reel', { pace: 1.1, blows: [spin(0.9), spin(1)] })],
    airHeavy: m('DROP BEAR', 'beast.pounce', { step: 60 }), dash: m('RUNNING TACKLE', 'beast.pounce', { step: 56, pace: 1.25 }), rise: m('HIGH PAW', 'beast.maul', { pace: 1.1, blows: [arc(-1.4, -1, 1.1)] }), dive: 'NINE LIVES',
  },
  /** Gets hold of something and does not let go. */
  fang: {
    title: 'FANGS', fall: FALL,
    light: [m('BITE', 'beast.chomp'), m('CLAW', 'beast.rake', { pace: 1.1 }), m('BITE AGAIN', 'beast.chomp', { pace: 1.1 }), m('THRASH', 'beast.shake')],
    heavy: [m('LEAP', 'beast.pounce', { step: 60 }), m('TEAR APART', 'beast.shake', { step: 38 }), m('ROAR', 'beast.roar', { step: 0, pace: 1.35, blows: [spin(1.5)] })],
    air: [m('SNATCH', 'beast.chomp', { step: 34 }), m('RAKE', 'beast.rake')],
    airHeavy: m('FANGS FIRST', 'beast.pounce', { step: 62 }), dash: m('RUN DOWN', 'beast.chomp', { step: 54, through: true }), rise: m('LUNGE UP', 'beast.gore'), dive: 'DEATH FROM ABOVE',
  },
  /** Head down, and through. */
  horn: {
    title: 'HORNS', fall: FALL, reach: 1.02,
    light: [m('TOSS', 'beast.gore', { step: 28 }), m('LEFT AND RIGHT', 'beast.hook', { step: 24 }), m('RUN THROUGH', 'beast.ram', { step: 34 })],
    heavy: [m('STAMPEDE', 'beast.ram', { step: 66, through: true }), m('HOOK AND THROW', 'beast.hook', { step: 40, blows: [arc(0.1), big(arc(-1.4, -1, 1.2), 2)] }), m('TRAMPLE', 'beast.stomp', { step: 30 })],
    air: [m('BUCK', 'beast.gore'), m('KICK OUT', 'beast.spin', { pace: 1.15 })],
    airHeavy: m('BATTERING RAM', 'beast.ram', { step: 66 }), dash: m('CHARGE', 'beast.ram', { step: 64, through: true, pace: 1.15 }), rise: m('UP AND OVER', 'beast.gore', { pace: 0.95 }), dive: 'ROCKSLIDE',
  },
  /** Slow, enormous, and with a very long nose. */
  tusk: {
    title: 'TUSKS', fall: FALL, reach: 1.05,
    light: [m('TUSK', 'beast.tusks', { step: 26 }), m('TRUNK LASH', 'beast.trunk', { step: 18 }), m('OTHER TUSK', 'beast.tusks', { step: 26, pace: 1.1 }), m('STAMP', 'beast.stomp', { step: 24 })],
    heavy: [m('EARTHQUAKE', 'beast.stomp', { step: 26, wave: true, blows: [slam(1.6)] }), m('BULLDOZE', 'beast.ram', { step: 56, through: true }), m('TRUMPET', 'beast.roar', { step: 0, pace: 1.3, blows: [spin(1.5)] })],
    air: [m('BELLY FLOP', 'beast.stomp', { pace: 1.15 }), m('SWING', 'beast.trunk')],
    airHeavy: m('TEN TONS', 'beast.stomp', { pace: 1.05, blows: [slam(1.6)] }), dash: m('BREAK THE GATE', 'beast.ram', { step: 58, pace: 1.1 }), rise: m('HEAVE HO', 'beast.tusks', { pace: 1.05 }), dive: 'GROUNDED',
  },
  /** Quick, exact, and always for the eyes. */
  beak: {
    title: 'BEAK', fall: FALL, reach: 0.98,
    light: [m('PECK', 'beast.stab', { pace: 1.1 }), m('PECK AGAIN', 'beast.stab', { pace: 1.2 }), m('WOODPECKER', 'beast.peck'), m('KICK', 'beast.kick')],
    heavy: [m('SPEARFISHER', 'beast.stab', { step: 60, pace: 0.8, through: true, blows: [thrust(1.4)] }), m('DRUMMER', 'beast.peck', { step: 34, blows: [thrust(0.9), thrust(1), big(thrust(1.3), 2)] }), m('WHEEL KICK', 'beast.somersault', { step: 36 })],
    air: [m('GANNET', 'beast.stab', { step: 38 }), m('BARREL ROLL', 'beast.corkscrew')],
    airHeavy: m('HARPOON', 'beast.stab', { step: 66, pace: 0.8, through: true, blows: [thrust(1.4)] }), dash: m('SKEWER', 'beast.stab', { step: 58, through: true }), rise: m('FLUSH', 'beast.somersault'), dive: 'KINGFISHER',
  },
  /** Turns its back on you, and that is the dangerous side. */
  tail: {
    title: 'TAIL', fall: FALL, reach: 1.05,
    light: [m('TAIL LASH', 'beast.lash', { step: 20 }), m('RETURN', 'beast.lash', { step: 20, pace: 1.1, blows: [arc(-0.2, 1, 1.2)] }), m('TAIL SLAM', 'beast.slam', { step: 24 })],
    heavy: [m('WHIRLIGIG', 'beast.spin', { step: 30 }), m('SLEDGE', 'beast.slam', { step: 34, wave: true, blows: [slam(1.5)] }), m('WRECKING BALL', 'beast.spin', { step: 40, blows: [spin(1.1), big(spin(1.3), 2)] })],
    air: [m('TAILSPIN', 'beast.spin', { pace: 1.1 }), m('WHIPCRACK', 'beast.lash', { blows: [crack(-0.4, 1, 1.3)] })],
    airHeavy: m('FLAIL', 'beast.slam', { step: 36 }), dash: m('SWEEP', 'beast.lash', { step: 48 }), rise: m('UPSWING', 'beast.lash', { blows: [arc(-1.4, -1, 1.15)] }), dive: 'ANVIL',
  },
  /** Kicks, and one long claw on each foot. */
  talon: {
    title: 'TALONS', fall: FALL,
    light: [m('KICK', 'beast.kick', { pace: 1.1 }), m('OTHER FOOT', 'beast.kick', { pace: 1.2, blows: [arc(-1.0, 1, 1.05)] }), m('RUN UP', 'beast.bicycle'), m('SNAP', 'beast.chomp', { pace: 1.1 })],
    heavy: [m('SICKLE POUNCE', 'beast.pounce', { step: 62 }), m('GUTTING KICK', 'beast.bicycle', { step: 40, blows: [arc(-1.2), big(arc(-1.5, 1, 1.15), 2)] }), m('BACKFLIP', 'beast.somersault', { step: 34 })],
    air: [m('AIR KICK', 'beast.kick'), m('PEDAL', 'beast.bicycle', { pace: 1.1 })],
    airHeavy: m('SPUR', 'beast.kick', { step: 62, pace: 0.85, blows: [arc(-1.2, 1, 1.25)] }), dash: m('HIT AND RUN', 'beast.kick', { step: 56, through: true, pace: 1.15 }), rise: m('FLASH KICK', 'beast.somersault'), dive: 'STOMP',
  },
  /** The leading edge is an edge. */
  wing: {
    title: 'WINGS', fall: FALL, reach: 1.08,
    light: [m('WING CUT', 'beast.shear', { pace: 1.1 }), m('OTHER WING', 'beast.shear', { pace: 1.15, blows: [arc(-0.3, 1, 1.1)] }), m('PECK', 'beast.stab', { pace: 1.1 }), m('PIROUETTE', 'beast.corkscrew')],
    heavy: [m('SWOOP', 'beast.shear', { step: 62, through: true }), m('CYCLONE', 'beast.corkscrew', { step: 40, blows: [spin(1), big(spin(1.25), 1.8)] }), m('TALON GRAB', 'beast.somersault', { step: 38 })],
    air: [m('SLICE', 'beast.shear', { step: 34 }), m('CORKSCREW', 'beast.corkscrew', { step: 36 }), m('SNATCH', 'beast.kick', { step: 34 })],
    airHeavy: m('STRAFE', 'beast.shear', { step: 70, through: true, wave: true, pace: 0.9 }), dash: m('FLYBY', 'beast.shear', { step: 64, through: true, pace: 1.2 }), rise: m('TAKEOFF', 'beast.somersault', { rise: 27 }), dive: 'STOOP',
  },
  /** Blades out to both sides, and then it simply runs past. */
  blade: {
    title: 'SIDE BLADES', fall: FALL, reach: 1.08,
    light: [m('PASS', 'beast.pass', { step: 32 }), m('RETURN PASS', 'beast.pass', { step: 32, pace: 1.1, blows: [arc(-0.2, -1, 1.25)] }), m('CLAW', 'beast.rake', { pace: 1.1 }), m('MERRY-GO-ROUND', 'beast.reel')],
    heavy: [m('STRIKE LASER CLAW', 'beast.pounce', { step: 64, wave: true }), m('MOWER', 'beast.reel', { step: 42, blows: [spin(1.1), big(spin(1.3), 1.8)] }), m('CLEAN SWEEP', 'beast.pass', { step: 66, through: true, wave: true })],
    air: [m('BANKING CUT', 'beast.pass', { step: 32 }), m('GYRO', 'beast.reel', { pace: 1.1 })],
    airHeavy: m('FALLING PASS', 'beast.pass', { step: 62, through: true }), dash: m('DRIVE-BY', 'beast.pass', { step: 62, through: true, pace: 1.2 }), rise: m('CREST', 'beast.reel', { blows: [spin(1), spin(1.1)] }), dive: 'GUILLOTINE',
  },
};

/** The parts, each with a temper of its own. It reads like the table in `blades.ts`, which takes it in. */
export const NATURE: Record<string, Pick<Blade, 'title' | 'say'> & Partial<Blade>> = {
  /* ---- on the legs ---- */
  'foreleg.claw': { title: 'STRIKE CLAWS', say: 'fast swipes, wounds keep burning', pace: 1.08, burn: 2, crit: 1.7, wave: { name: 'FOUR LINES', way: 'cuts', load: 4, n: 4, fan: 0.06, tilt: 0.06, big: 0.85 } },
  'arm.raptor': {
    title: 'SICKLE HANDS', say: 'very fast, short reach', pace: 1.2, reach: 0.9, crit: 2.1, shock: 0.7, wave: { name: 'TEN FINGERS', way: 'cuts', load: 3.4, n: 6, fan: 0.08, big: 0.5, fast: 1.35 },
    moves: { light: [m('LEFT HAND', 'beast.rake', { pace: 1.1 }), m('RIGHT HAND', 'beast.rake', { pace: 1.2 }), m('BOTH HANDS', 'beast.maul', { pace: 1.2, blows: [arc(-1.3)] }), m('SNAP', 'beast.chomp', { pace: 1.1 })] },
  },
  'arm.hook': {
    title: 'FISHING HOOKS', say: 'long reach, strong stagger', pace: 0.94, reach: 1.14, shock: 1.6, wave: { name: 'BIG CATCH', way: 'cuts', load: 5, n: 2, gap: 0.16, tilt: 1.3, big: 1.35 },
    moves: {
      light: [m('GAFF', 'beast.rake'), m('LAND IT', 'beast.maul', { blows: [arc(-1.3, 1, 1.1)] }), m('GUT IT', 'beast.rake', { pace: 0.9, blows: [arc(-1.1, -1, 1.15)] })],
      heavy: [m('SPEARFISHING', 'beast.pounce', { step: 56, blows: [thrust(1.35)] }), m('NET', 'beast.reel', { step: 34 }), m('UPSTREAM', 'beast.maul', { step: 38, wave: true })],
    },
  },
  'hindleg.raptor': {
    title: 'SICKLE CLAWS', say: 'fast kicks, high damage on weak spots', pace: 1.12, crit: 2.3, shock: 0.9, wave: { name: 'CRESCENT KICK', way: 'cuts', load: 3.8, n: 2, gap: 0.12, tilt: 1.57 },
  },
  'hindleg.talon': {
    title: 'TALONS', say: 'kicks from above, strong stagger', pace: 0.98, reach: 1.04, crit: 1.8, shock: 1.6, wave: { name: 'DOWNDRAFT', way: 'ring', load: 4.8 },
    moves: { heavy: [m('GRAB AND DROP', 'beast.somersault', { step: 40, blows: [slam(1.2)] }), m('DOUBLE KICK', 'beast.bicycle', { step: 38 }), m('BIRD OF PREY', 'beast.pounce', { step: 64, through: true })] },
  },

  /* ---- in the mouth ---- */
  'head.lion': {
    title: 'LION', say: 'balanced, ends its runs with a roar', shock: 1.3, crit: 1.7, wave: { name: 'KING\'S ROAR', way: 'ring', load: 5, big: 1.2 },
    moves: {
      light: [m('RIGHT PAW', 'beast.rake'), m('LEFT PAW', 'beast.rake', { pace: 1.1 }), m('JAWS', 'beast.chomp'), m('PIN DOWN', 'beast.maul')],
      heavy: [m('POUNCE', 'beast.pounce', { step: 60 }), m('THROAT HOLD', 'beast.shake', { step: 36 }), m('STRIKE LASER CLAW', 'beast.rake', { step: 64, pace: 0.8, through: true, wave: true }), m('KING OF BEASTS', 'beast.roar', { step: 0, pace: 1.35, blows: [spin(1.6)] })],
      dive: 'PRIDE GOES BEFORE',
    },
  },
  'head.tiger': {
    title: 'TIGER', say: 'heavy pounces, high damage on weak spots', pace: 0.98, reach: 1.06, crit: 2.3, shock: 1.1, wave: { name: 'BURNING BRIGHT', way: 'cuts', load: 4.6, n: 3, gap: 0.09, tilt: 0.5, big: 1.1 },
    moves: {
      light: [m('STALK', 'beast.rake', { step: 30 }), m('AMBUSH', 'beast.maul', { pace: 1.15 }), m('FEARFUL SYMMETRY', 'beast.reel', { pace: 1.1 }), m('NAPE BITE', 'beast.chomp', { pace: 0.9, blows: [thrust(1)] })],
      heavy: [m('TIGER LEAP', 'beast.pounce', { step: 68, through: true }), m('DRAG AWAY', 'beast.shake', { step: 44 }), m('TWO-PAW SMASH', 'beast.maul', { step: 40, wave: true, blows: [slam(1.35)] })],
      dash: m('FROM THE GRASS', 'beast.pounce', { step: 64, pace: 1.3, through: true }), dive: 'TREE DROP',
    },
  },
  'head.wolf': {
    title: 'WOLF', say: 'very fast bites, never stands still', pace: 1.2, reach: 0.95, crit: 1.8, shock: 0.8, worth: 1.02, wave: { name: 'HOWL', way: 'cuts', load: 3.8, n: 5, fan: 0.24, big: 0.75 },
    moves: {
      light: [m('NIP', 'beast.chomp', { step: 30 }), m('WORRY', 'beast.chomp', { step: 30, pace: 1.1 }), m('SIDESTEP', 'beast.rake', { pace: 1.1 }), m('NIP AGAIN', 'beast.chomp', { step: 30, pace: 1.15 }), m('SHAKE IT', 'beast.shake', { pace: 1.1 })],
      heavy: [m('HAMSTRING', 'beast.chomp', { step: 62, through: true, pace: 0.85, blows: [arc(-0.1, 1, 1.15)] }), m('DOGPILE', 'beast.pounce', { step: 56 }), m('HOWL', 'beast.roar', { step: 0, pace: 1.4, blows: [spin(1.4)] })],
      dash: m('CHASE', 'beast.chomp', { step: 58, through: true, pace: 1.1 }),
    },
  },
  'head.raptor': {
    title: 'RAPTOR BITE', say: 'fast snaps between kicks', pace: 1.16, reach: 0.94, crit: 2, shock: 0.7, wave: { name: 'PACK CALL', way: 'cuts', load: 3.6, n: 3, fan: 0.3, big: 0.8, fast: 1.2 },
    moves: { light: [m('SNAP', 'beast.chomp', { pace: 1.1 }), m('KICK', 'beast.kick'), m('SNAP AGAIN', 'beast.chomp', { pace: 1.15 }), m('CLEVER GIRL', 'beast.bicycle')], rise: m('JUMP KICK', 'beast.somersault') },
  },
  'head.tyrant': {
    title: 'TYRANT JAWS', say: 'slow bites that hit very hard', pace: 0.84, reach: 1.1, worth: 1.02, crit: 1.6, shock: 2.2, wave: { name: 'EXTINCTION', way: 'quake', load: 6, big: 1.3 },
    moves: {
      light: [m('BONE CRUSHER', 'beast.chomp', { step: 30 }), m('FOOT DOWN', 'beast.kick', { blows: [slam(1)] }), m('SWALLOW', 'beast.shake', { pace: 1.1 })],
      heavy: [m('CRUNCH', 'beast.chomp', { step: 46, pace: 0.8, quirk: 'ram' }), m('TAIL TO THE FACE', 'beast.lash', { step: 30, blows: [arc(0.1, 1, 1.35)] }), m('GLASS OF WATER', 'beast.stomp', { step: 30, blows: [slam(1.5)] }), m('TYRANT ROARS', 'beast.roar', { step: 0, pace: 1.2, wave: true, blows: [spin(1.6)] })],
      airHeavy: m('SIXTY TEETH', 'beast.chomp', { step: 60, pace: 0.8, quirk: 'ram' }), dash: m('OBJECTS IN MIRROR', 'beast.chomp', { step: 58, pace: 1.1 }), dive: 'IMPACT WINTER',
    },
  },
  'head.spinosaurus': {
    title: 'RIVER JAWS', say: 'long snout, bites that hold on', pace: 0.94, reach: 1.14, crit: 1.8, shock: 1.3, burn: 1, wave: { name: 'HIGH WATER', way: 'quake', load: 5, big: 0.95 },
    moves: {
      light: [m('SNAP SHUT', 'beast.chomp', { blows: [thrust(0.95)] }), m('HOOK', 'beast.rake', { pace: 1.05 }), m('DEATH ROLL', 'beast.shake', { quirk: 'grind', pace: 1.05 })],
      heavy: [m('OUT OF THE WATER', 'beast.pounce', { step: 58, blows: [thrust(1.3)] }), m('ROLL UNDER', 'beast.corkscrew', { step: 44 }), m('SAIL AWAY', 'beast.spin', { step: 32 })],
      dive: 'DEEP END',
    },
  },
  'head.pterodactyl': { title: 'LONG BEAK', say: 'fast thrusts, high damage on weak spots', pace: 1.14, crit: 2.5, shock: 0.6, worth: 0.98, wave: { name: 'NEEDLE', way: 'lance', load: 3.8, big: 0.7 } },
  'head.elephant': { title: 'TUSKS', say: 'slow and wide, very strong stagger', pace: 0.86, reach: 1.08, worth: 1.04, crit: 1.4, shock: 2.6, wave: { name: 'TRUMPET BLAST', way: 'shell', load: 6, big: 1.5 } },
  'head.rhino': {
    title: 'RHINO HORN', say: 'charges that ignore armor', pace: 0.92, reach: 1.02, worth: 0.94, crit: 1.7, shock: 2, wave: { name: 'RED MIST', way: 'lance', load: 5, big: 1.5 },
    moves: {
      light: [m('TOSS', 'beast.gore', { step: 30 }), m('BARGE', 'beast.ram', { step: 34 }), m('UPROOT', 'beast.gore', { step: 30, pace: 0.9, quirk: 'ram' })],
      heavy: [m('FULL CHARGE', 'beast.ram', { step: 74, through: true, quirk: 'ram' }), m('DIG IN', 'beast.gore', { step: 44, pace: 0.85, wave: true, quirk: 'ram' }), m('STAMPEDE OF ONE', 'beast.ram', { step: 60, quirk: 'ram' })],
      dash: m('RED CARD', 'beast.ram', { step: 70, through: true, pace: 1.2, quirk: 'ram' }),
    },
  },
  'head.triceratops': {
    title: 'THREE HORNS', say: 'long reach, sweeps left and right', pace: 0.95, reach: 1.1, crit: 1.6, shock: 1.7, wave: { name: 'THREE SPEARS', way: 'lance', load: 5.2, n: 3, fan: 0.12 },
    moves: {
      light: [m('LEFT HORN', 'beast.gore', { step: 26 }), m('CROSSED HORNS', 'beast.hook', { step: 26 }), m('RIGHT HORN', 'beast.gore', { step: 26, pace: 1.1 }), m('ALL THREE', 'beast.ram', { step: 32, blows: [thrust(1), big(thrust(1.35), 2.4)] })],
      heavy: [m('LOWER THE FRILL', 'beast.ram', { step: 62, through: true }), m('CLEAR THE NEST', 'beast.hook', { step: 38, blows: [arc(0.1, 1, 1.2), arc(0.1, -1, 1.3)] }), m('STAND GROUND', 'beast.stomp', { step: 24, wave: true })],
    },
  },

  /* ---- on the back and behind ---- */
  'pack.blades': { title: 'SIDE BLADES', say: 'cuts on the run, combo enders send waves', pace: 1.04, reach: 1.08, worth: 0.97, crit: 1.6, wave: { name: 'BOTH SIDES', way: 'cuts', load: 4.4, n: 2, fan: 0.34, big: 1.4 } },
  'tail.thagomizer': {
    title: 'THAGOMIZER', say: 'four spikes, wounds keep burning', pace: 0.98, reach: 1.04, crit: 2, shock: 1.3, burn: 2, wave: { name: 'FOUR SPIKES', way: 'cuts', load: 4.6, n: 4, fan: 0.12, big: 0.8 },
    moves: { light: [m('SPIKES', 'beast.lash', { step: 20 }), m('SPIKES AGAIN', 'beast.lash', { step: 20, pace: 1.15 }), m('NAIL IT DOWN', 'beast.slam', { step: 24, quirk: 'ram' }), m('TURN AWAY', 'beast.spin', { pace: 1.1 })] },
  },
  'tail.club': {
    title: 'TAIL CLUB', say: 'slow, breaks everything it hits', pace: 0.84, reach: 1.02, worth: 0.98, crit: 1.3, shock: 2.8, wave: { name: 'LAST ORDERS', way: 'quake', load: 6, big: 1.4 },
    moves: {
      light: [m('SWING', 'beast.lash', { step: 22 }), m('BELL', 'beast.slam', { step: 24, pace: 1.1 }), m('AROUND', 'beast.spin', { step: 24, pace: 1.1 })],
      heavy: [m('KNOCK DOWN', 'beast.slam', { step: 36, blows: [slam(1.6)] }), m('HOME RUN', 'beast.lash', { step: 46, pace: 0.9, blows: [arc(0.05, 1, 1.4)] }), m('CLOSING TIME', 'beast.spin', { step: 32, wave: true })],
    },
  },
  'wing.membrane': { title: 'WING EDGES', say: 'fast passes in the air', pace: 1.08, crit: 1.7, shock: 0.8, wave: { name: 'GUST', way: 'cuts', load: 4, n: 3, fan: 0.2, big: 1.05 } },
  'wing.jet': {
    title: 'JET WINGS', say: 'long passes, cuts send waves', pace: 1.02, reach: 1.1, worth: 0.98, crit: 1.6, wave: { name: 'SONIC BOOM', way: 'ring', load: 4.8, big: 1.15 },
    moves: {
      heavy: [m('STRAFING RUN', 'beast.shear', { step: 72, through: true, wave: true, pace: 0.9 }), m('AILERON ROLL', 'beast.corkscrew', { step: 50, through: true }), m('TAIL TURN', 'beast.somersault', { step: 34, wave: true })],
      dash: m('MACH ONE', 'beast.corkscrew', { step: 70, through: true, pace: 1.2 }), dive: 'DIVE BOMBER',
    },
  },
};

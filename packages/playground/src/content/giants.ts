import type { Blade } from './blades.ts';
import { arc, big, m, slam, thrust, type Draft, type Giant } from './melee.ts';

/** With all of it, feet and steel first. */
const FALL = ['dread.plunge', 'dread.landfall'] as const;

/**
 * How a dreadmech fights, by what it holds. There is not much to it: it lifts something that weighs as much as a house and
 * lets it come down. That takes over a second, it goes where the chest points and nowhere else, and it does not have to be done twice.
 * None of them jumps out of a swing. C and E together is a foot instead.
 */
export const giants: Record<Giant, Draft> = {
  /** Up, and down. */
  maul: {
    title: 'SIEGE MAUL', fall: FALL,
    light: [m('FELL', 'dread.fell'), m('SWATH', 'dread.swath'), m('GROUNDBREAKING', 'dread.quake')],
    heavy: [m('EARTHQUAKE', 'dread.quake', { wave: true, pace: 0.92 }), m('WRECKING BALL', 'dread.carousel'), m('CITY LIMITS', 'dread.quake', { blows: [slam(1.3)], pace: 0.85 })],
    air: [m('FALLING CRANE', 'dread.fell', { pace: 1.1 }), m('LOOSE LOAD', 'dread.swath', { pace: 1.1 })],
    airHeavy: m('ANVIL', 'dread.quake', { pace: 1.05 }), dash: m('RIGHT OF WAY', 'dread.charge'), rise: m('STOMP', 'dread.stomp', { rise: 0, step: 0 }), dive: 'BUILDING COLLAPSE',
  },
  /** A blade as long as a bridge, once from each side. */
  cleave: {
    title: 'TITAN BLADE', fall: FALL, reach: 1.05,
    light: [m('BROADSIDE CUT', 'dread.swath'), m('COUNTERSWEEP', 'dread.counter'), m('HEADSMAN', 'dread.fell', { blows: [arc(-1.5, 1, 1.1)] })],
    heavy: [m('HORIZON', 'dread.swath', { wave: true, pace: 0.85 }), m('GREAT WHEEL', 'dread.carousel'), m('PARTING THE SEA', 'dread.fell', { wave: true, pace: 0.85, blows: [arc(-1.5, 1, 1.25)] })],
    air: [m('LONG SHADOW', 'dread.swath', { pace: 1.1 }), m('RETURN SHADOW', 'dread.counter', { pace: 1.1 })],
    airHeavy: m('ECLIPSE', 'dread.carousel', { pace: 1.1 }), dash: m('GATECRASH', 'dread.charge'), rise: m('STOMP', 'dread.stomp', { rise: 0, step: 0 }), dive: 'FALLING TOWER',
  },
  /** Gets hold, and stays in. */
  saw: {
    title: 'GREAT SAW', fall: FALL,
    light: [m('FIRST CUT', 'dread.fell', { quirk: 'grind' }), m('CROSS GRAIN', 'dread.counter', { quirk: 'grind' }), m('SHIPBREAKER', 'dread.rip')],
    heavy: [m('RIPSAW', 'dread.rip', { pace: 0.92 }), m('ROUND SAW', 'dread.carousel', { quirk: 'grind' }), m('STRIP MINE', 'dread.heave', { quirk: 'grind', wave: true })],
    air: [m('OVERHANG', 'dread.fell', { quirk: 'grind', pace: 1.1 }), m('OFFCUT', 'dread.swath', { quirk: 'grind', pace: 1.1 })],
    airHeavy: m('LUMBER FALL', 'dread.rip', { pace: 1.1 }), dash: m('SAW LINE', 'dread.charge', { quirk: 'grind' }), rise: m('STOMP', 'dread.stomp', { rise: 0, step: 0 }), dive: 'CLEAR FELL',
  },
  /** Straight ahead, behind something thick. */
  ram: {
    title: 'SIEGE RAM', fall: FALL,
    light: [m('KNOCK', 'dread.drive'), m('KNOCK AGAIN', 'dread.jab'), m('OPEN UP', 'dread.pile')],
    heavy: [m('BATTERING RAM', 'dread.drive', { quirk: 'ram', pace: 0.85, step: 26 }), m('SIEGEWORKS', 'dread.pile', { quirk: 'ram' }), m('DROP THE GATE', 'dread.quake')],
    air: [m('BREACH', 'dread.drive', { pace: 1.1 }), m('PRY', 'dread.heave', { pace: 1.1 })],
    airHeavy: m('KEYSTONE', 'dread.pile', { quirk: 'ram', pace: 1.1 }), dash: m('SHIELD WALL', 'dread.charge', { step: 26 }), rise: m('STOMP', 'dread.stomp', { rise: 0, step: 0 }), dive: 'PORTCULLIS',
  },
  /** Two fists, each as big as a mech. */
  crush: {
    title: 'IRON FISTS', fall: FALL,
    light: [m('LEFT', 'dread.jab'), m('RIGHT', 'dread.cross'), m('HAYMAKER', 'dread.haymaker'), m('HAMMER FISTS', 'dread.hammers')],
    heavy: [m('WIND-UP', 'dread.haymaker', { pace: 0.85, blows: [arc(-0.1, 1, 1.15)], step: 24 }), m('UPPERCUT', 'dread.uppercut'), m('TWO HOUSES', 'dread.hammers', { blows: [slam(1.2)] }), m('DEMOLITION', 'dread.hammers', { wave: true, pace: 0.9 })],
    air: [m('FALLING FIST', 'dread.cross', { pace: 1.1 }), m('BACKHAND', 'dread.haymaker', { pace: 1.1 })],
    airHeavy: m('BOTH HANDS', 'dread.hammers', { pace: 1.1 }), dash: m('SHOULDER', 'dread.charge'), rise: m('STOMP', 'dread.stomp', { rise: 0, step: 0 }), dive: 'CANNONBALL',
  },
};

/** The parts, each with a temper of its own. It reads like the table in `blades.ts`, which takes it in. */
export const ARMOURY: Record<string, Pick<Blade, 'title' | 'say'> & Partial<Blade>> = {
  'weapon.maul': { title: 'SIEGE MAUL', say: 'very slow, very strong stagger, breaks the ground', pace: 0.92, shock: 2.2, crit: 1.3, wave: { name: 'FAULT LINE', way: 'quake', load: 7, big: 1.15 } },
  'weapon.anchor': {
    title: 'ANCHOR', say: 'slow, very long reach, wide sweeps', pace: 0.86, reach: 1.22, shock: 1.8, wave: { name: 'DROP ANCHOR', way: 'ring', load: 7.5, big: 1.15 },
    moves: {
      light: [m('CAST OFF', 'dread.swath'), m('HAUL IN', 'dread.counter'), m('LET GO', 'dread.quake')],
      heavy: [m('GROUND TACKLE', 'dread.heave', { pace: 0.9 }), m('CAPSTAN', 'dread.carousel', { pace: 0.95 }), m('SEABED', 'dread.quake', { blows: [slam(1.25)], wave: true })], dive: 'ALL HANDS DOWN',
    },
  },
  'weapon.cleaver': { title: 'TITAN CLEAVER', say: 'slow, long reach, sends waves', pace: 0.95, reach: 1.08, shock: 1.3, crit: 1.7, wave: { name: 'HARBOR WAVE', way: 'cuts', load: 7, big: 1.4, fast: 0.75 } },
  'weapon.chainblade': { title: 'CHAINBLADE', say: 'every hit cuts several times, wounds keep burning', pace: 0.9, reach: 0.98, worth: 1.04, shock: 0.9, burn: 2, wave: { name: 'FLYING TEETH', way: 'cuts', load: 7, n: 5, fan: 0.12, big: 0.7, fast: 0.9 } },
  'weapon.pile-driver': {
    title: 'PILE DRIVER', say: 'short reach, heavy hits count as weak spots', pace: 0.94, reach: 0.92, shock: 2, crit: 2, wave: { name: 'DEEP FOUNDATION', way: 'lance', load: 7, big: 1.7 },
    moves: { light: [m('SET', 'dread.jab'), m('DRIVE', 'dread.drive'), m('PILE ON', 'dread.pile')], heavy: [m('BEDROCK', 'dread.drive', { quirk: 'ram', pace: 0.8, step: 24, blows: [thrust(1.2)] }), m('THREE STOREYS DOWN', 'dread.pile', { quirk: 'ram', blows: [thrust(0.95), thrust(0.95), big(thrust(1.15), 2)] }), m('FOOTING', 'dread.quake', { quirk: 'blast' })] },
  },
  'weapon.pavise': {
    title: 'PAVISE', say: 'shield and ram in one, strong stagger', pace: 1, reach: 0.9, worth: 0.94, shock: 2.4, crit: 1.3, wave: { name: 'MOVING WALL', way: 'cuts', load: 6.5, big: 1.6, fast: 0.6, tilt: 0 },
    moves: { light: [m('SHOVE', 'dread.jab', { blows: [thrust(0.95)] }), m('SWAT', 'dread.counter'), m('PLANT', 'dread.hammers')], heavy: [m('BULLDOZE', 'dread.charge', { step: 26 }), m('REVOLVING GATE', 'dread.carousel'), m('LOWER THE WALL', 'dread.quake')], dash: m('WALL COMES TO YOU', 'dread.drive', { step: 26, pace: 1.1 }) },
  },
  'battery.knuckles': { title: 'GIANT KNUCKLES', say: 'the fastest of them, short reach, strong stagger', pace: 1.06, reach: 1.05, shock: 1.9, crit: 1.6, wave: { name: 'PRESSURE WAVE', way: 'shell', load: 6, big: 1.2 } },
};

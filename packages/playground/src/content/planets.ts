import type { Livery, Slot } from '#engine';
import { cities, type City, type CityId } from './cities.ts';
import type { Hazard } from './hazards.ts';
import { sectors } from './sectors.ts';
import { colony, farm, mine, nest, port, ruin, wild, type Flora } from './sites.ts';

/**
 * Where the war is: four galaxies, and in each of them a handful of worlds. Every world is a battle of its own that goes
 * on whether or not anybody is there. `game/globe.ts` turns what is written here into land.
 */

export const SITES = ['city', 'town', 'farm', 'port', 'mine', 'ruin', 'nest', 'wild'] as const;
export type SiteKind = (typeof SITES)[number];

/** A place on a planet where the kaiju may land. Its map has the landing pad in the middle. */
export interface Site {
  id: string;
  name: string;
  kind: SiteKind;
  /** Latitude and longitude, in degrees. */
  at: readonly [lat: number, lon: number];
  city: City;
  /** What bare ground looks like here: level, on a hill, and where it is too steep for anything to grow. */
  soil: readonly [level: Slot, hill: Slot, steep: Slot];
  /** Share of the windows with a light behind them. */
  lit: number;
  /** Paint of the houses. */
  town: Livery;
  flora: Flora;
}

export interface Moon { size: number; far: number; /** Degrees above the equator, and where it starts. */ tilt: number; at: number; /** Seconds for one round. */ round: number; color: string }

export interface Air {
  /** Sky straight up, sky at the horizon, and the glow around the sun and along the edge of the night. */
  zenith: string;
  haze: string;
  glow: string;
  /** How much of it there is: 0 is a vacuum, 1 is Earth, more is soup. */
  thick: number;
  /** Metres to its upper edge. */
  high: number;
  /** Share of the sky with clouds in it, and their colour. */
  clouds: number;
  cloud: string;
  /** How far one can see on the ground. */
  sight: number;
}

/** The shape of the wild land between the sites. Heights in metres. */
export interface Terrain {
  /** Below 0 there is more land than sea, above it less. -1 is a world without any water. */
  sea: number;
  /** Continents, and the hills on them. */
  relief: number;
  hills: number;
  mountains: number;
  dunes?: number;
  /** Rounded into steps this high. */
  mesas?: number;
  craters?: number;
  canyons?: number;
  /** Share of the plains that is under the plough, from one horizon to the other. */
  farmed?: number;
}

export interface Planet {
  id: string;
  name: string;
  jp: string;
  galaxy: string;
  /** Where it is in its galaxy: distance from the middle, 0..1, and the angle in degrees. */
  orbit: readonly [far: number, angle: number];
  blurb: string;
  /** Metres from the middle to sea level. */
  radius: number;
  /** Compared to Earth. */
  gravity: number;
  /** 1..10: how many kaiju its worst wave brings, and with it which waves are fought here. 0 starts at the first wave and goes all the way. */
  threat: number;
  terrain: Terrain;
  /** What covers the wild land: at the shore, on the plains where it is wet and where it is dry, high up, and on cliffs. */
  cover: { shore: Slot; wet: Slot; dry: Slot; high: Slot; steep: Slot };
  /** Snow lies above this height, and closer to the poles than this latitude. */
  snow?: number;
  pole?: number;
  flora: Flora;
  /** Plants for each hundred metres of wild land, where it is wet. */
  growth: number;
  /** What fills the seas. */
  liquid: 'water' | 'lava' | 'acid' | 'ice';
  ground: Livery;
  air: Air;
  stars: number;
  aurora: number;
  /** Seconds from noon to noon. 0 always shows the same face to its sun. */
  day: number;
  sun: { color: string; low: string; size: number };
  moons: readonly Moon[];
  ring?: { inner: number; outer: number; color: string; tilt: number };
  hazards: readonly Hazard[];
  sites: readonly Site[];
}

type Paint = Partial<Record<Slot, string>>;
const livery = (glow: string, shadow: string, paint: Paint): Livery => ({ colors: { dark: '#141318', glow, energy: glow, light: '#ffc56e', heat: '#ff7a35', hazard: '#b5492c', steel: '#7f8791', ...paint }, pattern: 'none', patternAmount: 0, circuit: 0, wear: 0.15, grime: 0.4, shadow });

export interface Galaxy {
  id: string;
  name: string;
  jp: string;
  kind: 'spiral' | 'barred' | 'cloud' | 'ring';
  /** Middle, on the map of the universe. */
  at: readonly [number, number, number];
  /** How it lies: degrees around X and Z. */
  tilt: readonly [number, number];
  size: number;
  core: string;
  arms: string;
}

export const galaxies: readonly Galaxy[] = [
  { id: 'milkyway', name: 'MILKY WAY', jp: '銀河系', kind: 'spiral', at: [-46, -4, 14], tilt: [22, -10], size: 34, core: '#ffe2b0', arms: '#7fa8ff' },
  { id: 'andromeda', name: 'ANDROMEDA', jp: '鎖骨銀河', kind: 'barred', at: [40, 10, -14], tilt: [34, 24], size: 38, core: '#ffc890', arms: '#ff8fb0' },
  { id: 'magellan', name: 'MAGELLAN CLOUD', jp: '大暗雲', kind: 'cloud', at: [6, -26, 36], tilt: [-14, 8], size: 24, core: '#b8ffe0', arms: '#5fd8c0' },
  { id: 'hoag', name: "HOAG'S RING", jp: '環状銀河', kind: 'ring', at: [-8, 30, -52], tilt: [52, -18], size: 32, core: '#ffb0a0', arms: '#a070ff' },
];

/** Paint of the eight cities of Earth, from when each of them was a map of its own. */
const earth = (id: CityId, lat: number, lon: number): Site => { const s = sectors.find((x) => x.id === id)!; return { id, name: s.name, kind: 'city', at: [lat, lon], city: cities[id], soil: s.soil, lit: s.lit, town: s.town, flora: s.city.parks?.some((p) => p.palms) ? 'palm' : 'tree' }; };

/** Paint for the houses of a world. */
const walls = (glow: string, shadow: string, paint: Paint) => livery(glow, shadow, { primary: '#7c7f8c', secondary: '#3c4254', tertiary: '#97938c', white: '#c8c4c0', trim: '#4f6e46', frame: '#2b2d38', joint: '#6c6e7a', gold: '#b0935a', glass: '#22304a', ...paint });

type Kind = { kind: SiteKind; city: City; soil?: Site['soil']; lit?: number; flora?: Flora };
/** Fills in what most places of a world have in common. */
const settle = (soil: Site['soil'], flora: Flora, town: Livery, list: readonly (readonly [id: string, name: string, lat: number, lon: number, what: Kind])[]): Site[] =>
  list.map(([id, name, lat, lon, k]) => ({ id, name, at: [lat, lon], town, flora, lit: 0.3, ...k, soil: k.soil ?? soil }));

const TOWNS = {
  terra: walls('#ffd27a', '#1d2048', { primary: '#9a5a44', tertiary: '#b9a88a', white: '#d6cdbd', trim: '#557a48', hazard: '#b0402c' }),
  verdance: walls('#d8ff7a', '#1c2a3c', { primary: '#b0543c', secondary: '#5a3a34', tertiary: '#c8b48a', white: '#e4dcc4', trim: '#5c9a44', hazard: '#c2482e', gold: '#d8b04a' }),
  ares: walls('#ffb05a', '#3a1430', { primary: '#a8624a', secondary: '#5c3438', tertiary: '#c89878', white: '#e0c8b0', trim: '#6a8a5a', frame: '#3a2a30', joint: '#8a665a', glass: '#2c4858', energy: '#5fe0ff' }),
  calypso: walls('#7affea', '#102a4c', { primary: '#5a8a9a', secondary: '#2c4a62', tertiary: '#c0b89a', white: '#e8ece4', trim: '#3f9a7a', gold: '#e0c078', hazard: '#e0603c' }),
  selene: walls('#a8c8ff', '#14142c', { primary: '#8a8e98', secondary: '#44485a', tertiary: '#a4a4a4', white: '#dcdce0', trim: '#5a7a70', gold: '#d0a040', hazard: '#d06a30' }),
  glacia: walls('#9ae8ff', '#1a2a58', { primary: '#7a90a8', secondary: '#3a4c6c', tertiary: '#a8b4bc', white: '#e8f0f4', trim: '#4a7a7c', hazard: '#c84a34' }),
  cinder: walls('#ff8a3a', '#2a0c1c', { primary: '#5a4a4c', secondary: '#2c2228', tertiary: '#7a6460', white: '#a89a94', trim: '#5a5438', frame: '#1e191e', joint: '#4c4244', hazard: '#d8481c' }),
  kowloon: walls('#ff4fc0', '#120a34', { primary: '#5c6076', secondary: '#2a2c44', tertiary: '#86809a', white: '#aaa8bc', trim: '#3a6a5a', frame: '#1c1c2c', joint: '#4a4c62', energy: '#4fe8ff', heat: '#ffb03a', hazard: '#d83a5a' }),
  demeter: walls('#ffe07a', '#2c1c40', { primary: '#c08a4a', secondary: '#6a4a3c', tertiary: '#d8c08a', white: '#f0e4c4', trim: '#8aa83c', hazard: '#c85a34' }),
  mycel: walls('#c88aff', '#1c1040', { primary: '#7a5a8a', secondary: '#3c2c52', tertiary: '#a88aa0', white: '#d8c8dc', trim: '#8a4ac0', hazard: '#d05a8a' }),
  brimstone: walls('#e8ff4a', '#242410', { primary: '#7c7a4a', secondary: '#44422c', tertiary: '#a09a60', white: '#cfcaa0', trim: '#8a9a30', hazard: '#c87a2c' }),
  shard: walls('#7ad0ff', '#1a1450', { primary: '#6a7ab0', secondary: '#343c70', tertiary: '#94a0c8', white: '#d0dcf4', trim: '#5a90c0', hazard: '#a85ae0' }),
  ossuary: walls('#ffc08a', '#2a1a30', { primary: '#8c7a70', secondary: '#4c4048', tertiary: '#b0a08c', white: '#dcd0bc', trim: '#6a6a48', hazard: '#8a3c34' }),
  nyx: walls('#6affc8', '#080a2c', { primary: '#4a5272', secondary: '#20243e', tertiary: '#6c7290', white: '#98a0c0', trim: '#2c6a6a', energy: '#a86aff', hazard: '#8a3a7a' }),
  tempest: walls('#a0b8ff', '#141830', { primary: '#5c6678', secondary: '#2e3646', tertiary: '#828a98', white: '#b4bcc8', trim: '#46705e', hazard: '#c89a30' }),
  nest: walls('#ff3a6a', '#200418', { primary: '#6a3448', secondary: '#341420', tertiary: '#8c5460', white: '#c8a09c', trim: '#a02c50', hazard: '#d83050' }),
};

const worlds: readonly Planet[] = [
  {
    id: 'terra', name: 'TERRA', jp: '地球', galaxy: 'milkyway', orbit: [0.62, 40], radius: 1500, gravity: 1, threat: 0, blurb: 'Home. The first kaiju came ashore here, and they have not stopped coming.',
    terrain: { sea: 0.06, relief: 30, hills: 11, mountains: 92, farmed: 0.12 }, cover: { shore: 'gold', wet: 'trim', dry: 'tertiary', high: 'secondary', steep: 'secondary' }, snow: 74, pole: 66, flora: 'tree', growth: 5, liquid: 'water',
    ground: livery('#ffcf7a', '#1b1a4a', { primary: '#77716a', secondary: '#55504f', tertiary: '#94865c', trim: '#4d7042', gold: '#c6a873', frame: '#33353f', joint: '#928a7e', white: '#dfe2e6', glass: '#1f4f78' }),
    air: { zenith: '#2f62b4', haze: '#a9c4d8', glow: '#ff9a5a', thick: 1, high: 300, clouds: 0.46, cloud: '#f2f0ee', sight: 1 }, stars: 0.9, aurora: 0.25, day: 900, sun: { color: '#fff4d0', low: '#ff9a50', size: 0.075 },
    moons: [{ size: 520, far: 9200, tilt: 14, at: 70, round: 2400, color: '#b8b4ac' }], hazards: ['bolts', 'meteors'],
    sites: [
      earth('tokyo', 36, 140), earth('newyork', 41, -74), earth('paris', 44, 6), earth('sanfrancisco', 38, -122), earth('hongkong', 12, 108), earth('london', 60, -34), earth('rio', -23, -43), earth('cairo', 18, 32),
      ...settle(['tertiary', 'trim', 'secondary'], 'tree', TOWNS.terra, [
        ['prairie', 'CORN BELT', 14, -98, { kind: 'farm', city: farm('prairie', { look: 'pivot', silos: 5 }), lit: 0.3 }],
        ['mekong', 'MEKONG PADDIES', -14, 88, { kind: 'farm', city: farm('mekong', { look: 'paddy', silos: 1 }), flora: 'palm', lit: 0.2 }],
        ['steppe', 'WHEAT STEPPE', 62, 72, { kind: 'farm', city: farm('steppe', { look: 'rows', silos: 3 }), lit: 0.2 }],
        ['outback', 'RED OUTBACK', -34, 134, { kind: 'mine', city: mine('outback'), soil: ['gold', 'tertiary', 'secondary'], flora: 'dead', lit: 0.4 }],
        ['amazon', 'AMAZON', -12, -74, { kind: 'wild', city: wild('amazon', { trees: 240, river: true, relief: 3 }), lit: 0 }],
        ['antarctica', 'MCMURDO', -78, 10, { kind: 'town', city: colony('mcmurdo', { style: 'frontier', size: 0.55 }), soil: ['white', 'white', 'secondary'], flora: 'dead', lit: 0.7 }],
      ]),
    ],
  },
  {
    id: 'selene', name: 'SELENE', jp: '月詠', galaxy: 'milkyway', orbit: [0.86, 75], radius: 980, gravity: 0.55, threat: 1, blurb: 'A moon without air. Everybody jumps higher here, and nothing burns up on its way down.',
    terrain: { sea: -1, relief: 14, hills: 9, mountains: 40, craters: 1 }, cover: { shore: 'primary', wet: 'primary', dry: 'joint', high: 'white', steep: 'secondary' }, flora: 'none', growth: 0, liquid: 'water',
    ground: livery('#a8c8ff', '#14142c', { primary: '#7a7a80', secondary: '#4a4a54', tertiary: '#8c8a86', trim: '#6a6a70', gold: '#9c9890', frame: '#34343c', joint: '#8e8e94', white: '#b8b8bc', glass: '#26324a' }),
    air: { zenith: '#000000', haze: '#000000', glow: '#000000', thick: 0, high: 60, clouds: 0, cloud: '#ffffff', sight: 3 }, stars: 1, aurora: 0, day: 1500, sun: { color: '#ffffff', low: '#fff4e0', size: 0.06 },
    moons: [{ size: 1700, far: 9800, tilt: -8, at: 200, round: 0, color: '#4a86c8' }], hazards: ['meteors', 'flare'],
    sites: settle(['primary', 'joint', 'secondary'], 'none', TOWNS.selene, [
      ['armstrong', 'ARMSTRONG BASE', 8, 20, { kind: 'city', city: colony('armstrong', { style: 'dome', size: 0.8 }), lit: 0.6 }], ['tycho', 'TYCHO MINE', -40, -10, { kind: 'mine', city: mine('tycho'), lit: 0.5 }], ['tranquility', 'SEA OF TRANQUILITY', 20, 110, { kind: 'wild', city: wild('tranquility', { rocks: 60, relief: 3 }), lit: 0 }],
      ['farside', 'FARSIDE ARRAY', -6, 178, { kind: 'town', city: colony('farside', { style: 'dome', size: 0.5, dishes: 5 }), lit: 0.6 }], ['hydroponics', 'HYDROPONICS', 52, -90, { kind: 'farm', city: farm('hydroponics', { look: 'glass', silos: 3 }), lit: 0.8 }], ['copernicus', 'COPERNICUS PIT', -28, -130, { kind: 'mine', city: mine('copernicus'), lit: 0.5 }],
    ]),
  },
  {
    id: 'verdance', name: 'VERDANCE', jp: '豊穣', galaxy: 'milkyway', orbit: [0.45, 160], radius: 1450, gravity: 0.95, threat: 2, blurb: 'Fields from one pole to the other. It feeds four hundred million people, and everything that eats them.',
    terrain: { sea: -0.12, relief: 16, hills: 7, mountains: 24, farmed: 0.8 }, cover: { shore: 'gold', wet: 'trim', dry: 'gold', high: 'tertiary', steep: 'secondary' }, pole: 80, flora: 'tree', growth: 4, liquid: 'water',
    ground: livery('#d8ff7a', '#1c2a3c', { primary: '#8a7c58', secondary: '#6a5a4a', tertiary: '#8c6a40', trim: '#6a9a3c', gold: '#d2b252', frame: '#4a443c', joint: '#a89a78', white: '#ece8d8', glass: '#2c6a84' }),
    air: { zenith: '#4a92c8', haze: '#cfe0c0', glow: '#ffc86a', thick: 0.95, high: 280, clouds: 0.38, cloud: '#fbf6e6', sight: 1.15 }, stars: 0.7, aurora: 0, day: 780, sun: { color: '#fff2b0', low: '#ffb04a', size: 0.085 },
    moons: [{ size: 360, far: 7000, tilt: 24, at: 20, round: 1500, color: '#c8b890' }, { size: 220, far: 5600, tilt: -12, at: 160, round: 900, color: '#a8c0b0' }], hazards: ['bolts', 'spores'],
    sites: settle(['tertiary', 'trim', 'secondary'], 'tree', TOWNS.verdance, [
      ['breadbasket', 'BREADBASKET', 6, 10, { kind: 'farm', city: farm('breadbasket', { look: 'pivot', silos: 7 }) }], ['harvestmoon', 'HARVEST MOON', 32, 70, { kind: 'farm', city: farm('harvestmoon', { look: 'rows', silos: 4 }) }], ['orchard', 'THOUSAND ORCHARDS', -24, 60, { kind: 'farm', city: farm('orchard', { look: 'orchard', silos: 2 }) }],
      ['greenhouse', 'GLASSHOUSES', 40, -60, { kind: 'farm', city: farm('greenhouse', { look: 'glass', silos: 3 }), lit: 0.7 }], ['terraces', 'RICE TERRACES', -40, -20, { kind: 'farm', city: farm('terraces', { look: 'paddy', silos: 1 }) }], ['cooperative', 'THE COOPERATIVE', -4, -100, { kind: 'town', city: colony('cooperative', { style: 'frontier', size: 0.7 }) }],
      ['grainport', 'GRAIN PORT', 10, 150, { kind: 'port', city: port('grainport', { silos: 5 }) }], ['sunflower', 'SUNFLOWER SEA', -46, 150, { kind: 'farm', city: farm('sunflower', { look: 'rows', silos: 2 }) }], ['pasture', 'LONG PASTURE', 62, 160, { kind: 'wild', city: wild('pasture', { trees: 60, relief: 2 }) }],
    ]),
  },
  {
    id: 'ares', name: 'ARES', jp: '火星', galaxy: 'milkyway', orbit: [0.28, 290], radius: 1250, gravity: 0.7, threat: 3, blurb: 'Red mesas, thin air, and storms that sand the paint off a mech.',
    terrain: { sea: -1, relief: 24, hills: 8, mountains: 50, mesas: 15, craters: 0.5, canyons: 26 }, cover: { shore: 'gold', wet: 'tertiary', dry: 'gold', high: 'secondary', steep: 'secondary' }, pole: 72, flora: 'cactus', growth: 0.5, liquid: 'water',
    ground: livery('#ffb05a', '#3a1430', { primary: '#a8684a', secondary: '#7a3c34', tertiary: '#b4623c', trim: '#6a7a48', gold: '#cc8850', frame: '#4c3434', joint: '#a07a68', white: '#ecd8cc', glass: '#3a5a6a' }),
    air: { zenith: '#8a5a50', haze: '#d89a70', glow: '#7ab8e8', thick: 0.6, high: 200, clouds: 0.14, cloud: '#e8c0a0', sight: 1.1 }, stars: 1, aurora: 0, day: 960, sun: { color: '#fff0e0', low: '#a8d0ff', size: 0.055 },
    moons: [{ size: 190, far: 4200, tilt: 8, at: 0, round: 420, color: '#8a7468' }, { size: 130, far: 5800, tilt: -16, at: 140, round: 1100, color: '#a08c7c' }], hazards: ['sand', 'meteors'],
    sites: settle(['tertiary', 'gold', 'secondary'], 'cactus', TOWNS.ares, [
      ['olympus', 'OLYMPUS CITY', 14, 0, { kind: 'city', city: colony('olympus', { style: 'dome', size: 1 }), lit: 0.45 }], ['marineris', 'MARINERIS', -12, 70, { kind: 'mine', city: mine('marineris'), lit: 0.4 }], ['elysium', 'ELYSIUM FARMS', 30, 130, { kind: 'farm', city: farm('elysium', { look: 'glass', silos: 4 }), lit: 0.7 }],
      ['hellas', 'HELLAS RUINS', -44, 160, { kind: 'ruin', city: ruin('hellas'), lit: 0.03 }], ['tharsis', 'THARSIS WORKS', -26, -80, { kind: 'mine', city: mine('tharsis'), lit: 0.4 }], ['badlands', 'THE BADLANDS', 44, -110, { kind: 'wild', city: wild('badlands', { rocks: 70, relief: 4, bones: 14 }), lit: 0 }], ['redrock', 'REDROCK', -8, -150, { kind: 'town', city: colony('redrock', { style: 'frontier', size: 0.6 }) }],
    ]),
  },
  {
    id: 'calypso', name: 'CALYPSO', jp: '海神', galaxy: 'milkyway', orbit: [0.95, 215], radius: 1550, gravity: 1.05, threat: 4, blurb: 'One ocean with a few islands in it. The kaiju walk here on the bottom of the sea.',
    terrain: { sea: 0.52, relief: 26, hills: 12, mountains: 52 }, cover: { shore: 'gold', wet: 'trim', dry: 'gold', high: 'secondary', steep: 'secondary' }, flora: 'palm', growth: 6, liquid: 'water',
    ground: livery('#7affea', '#102a4c', { primary: '#8a8674', secondary: '#4c5a5c', tertiary: '#9c8a64', trim: '#3a8a5a', gold: '#ead09a', frame: '#3a424c', joint: '#a4a898', white: '#f0f4ec', glass: '#12708c' }),
    air: { zenith: '#1a78b8', haze: '#a0e0dc', glow: '#ff8a7a', thick: 1.1, high: 320, clouds: 0.58, cloud: '#ffffff', sight: 1.1 }, stars: 0.8, aurora: 0, day: 840, sun: { color: '#fffbe0', low: '#ff8f6a', size: 0.08 },
    moons: [{ size: 760, far: 10500, tilt: 18, at: 250, round: 3000, color: '#d8c8b0' }], hazards: ['bolts', 'gale'],
    sites: settle(['gold', 'trim', 'secondary'], 'palm', TOWNS.calypso, [
      ['atoll', 'ATOLL CITY', 4, 0, { kind: 'port', city: port('atoll', { style: 'glass', silos: 0 }), lit: 0.4 }], ['lagoon', 'THE LAGOON', 24, 60, { kind: 'port', city: port('lagoon', { silos: 2 }), lit: 0.3 }], ['leeward', 'LEEWARD', -30, 40, { kind: 'town', city: colony('leeward', { style: 'frontier', size: 0.55 }) }], ['seaweed', 'KELP FARMS', -8, 110, { kind: 'farm', city: farm('seaweed', { look: 'paddy', silos: 2 }) }],
      ['windward', 'WINDWARD', 40, 160, { kind: 'wild', city: wild('windward', { trees: 150, relief: 4 }) }], ['trident', 'TRIDENT YARDS', -22, -160, { kind: 'port', city: port('trident', { silos: 6 }), lit: 0.5 }], ['drowned', 'DROWNED CITY', 16, -110, { kind: 'ruin', city: ruin('drowned', { drowned: true }), lit: 0.02 }], ['palmcove', 'PALM COVE', -46, -70, { kind: 'wild', city: wild('palmcove', { trees: 180, relief: 2.5 }) }],
    ]),
  },
  {
    id: 'demeter', name: 'DEMETER', jp: '稲穂', galaxy: 'andromeda', orbit: [0.55, 30], radius: 1700, gravity: 1.1, threat: 3, blurb: 'A ringed giant among the farm worlds. Its combines are bigger than most ships.',
    terrain: { sea: -0.2, relief: 20, hills: 8, mountains: 34, farmed: 0.6 }, cover: { shore: 'tertiary', wet: 'gold', dry: 'tertiary', high: 'secondary', steep: 'secondary' }, flora: 'tree', growth: 2.5, liquid: 'water',
    ground: livery('#ffe07a', '#2c1c40', { primary: '#9c8660', secondary: '#745444', tertiary: '#a8743c', trim: '#a0a83a', gold: '#e6bc4c', frame: '#4c403c', joint: '#b09c78', white: '#f4ead0', glass: '#4a6a8a' }),
    air: { zenith: '#7a6ab0', haze: '#f0cf9a', glow: '#ff8a50', thick: 1, high: 320, clouds: 0.3, cloud: '#ffe8c8', sight: 1.2 }, stars: 0.9, aurora: 0, day: 1080, sun: { color: '#ffe8a0', low: '#ff8a40', size: 0.12 },
    moons: [{ size: 300, far: 6800, tilt: 4, at: 90, round: 1300, color: '#c8a888' }], ring: { inner: 1.5, outer: 2.35, color: '#e0c49a', tilt: 18 }, hazards: ['sand', 'bolts'],
    sites: settle(['tertiary', 'gold', 'secondary'], 'tree', TOWNS.demeter, [
      ['goldenmile', 'GOLDEN MILE', 10, 20, { kind: 'farm', city: farm('goldenmile', { look: 'rows', silos: 6, crop: 'gold' }) }], ['wheelfields', 'WHEELFIELDS', 34, 80, { kind: 'farm', city: farm('wheelfields', { look: 'pivot', silos: 6, crop: 'gold' }) }], ['vineyard', 'THE VINEYARDS', -28, 60, { kind: 'farm', city: farm('vineyard', { look: 'orchard', silos: 1 }) }], ['cropton', 'CROPTON', -10, 130, { kind: 'town', city: colony('cropton', { style: 'frontier', size: 0.75 }) }],
      ['millworks', 'MILLWORKS', 48, 160, { kind: 'farm', city: farm('millworks', { look: 'rows', silos: 3, mills: 6 }) }], ['persephone', 'PERSEPHONE', 6, -90, { kind: 'city', city: colony('persephone', { style: 'deco', size: 0.95 }) }], ['saltpan', 'SALT PAN', -44, -120, { kind: 'mine', city: mine('saltpan'), soil: ['white', 'white', 'secondary'] }], ['longgrass', 'LONG GRASS', -52, 170, { kind: 'wild', city: wild('longgrass', { trees: 40, relief: 2.5 }) }], ['stubble', 'BURNT STUBBLE', 28, -150, { kind: 'ruin', city: ruin('stubble'), lit: 0.03 }],
    ]),
  },
  {
    id: 'glacia', name: 'GLACIA', jp: '氷雪', galaxy: 'andromeda', orbit: [0.82, 110], radius: 1400, gravity: 0.9, threat: 4, blurb: 'The seas froze solid ten thousand years ago. Something is moving under the ice.',
    terrain: { sea: 0.12, relief: 26, hills: 10, mountains: 110 }, cover: { shore: 'primary', wet: 'white', dry: 'gold', high: 'white', steep: 'secondary' }, flora: 'pine', growth: 3, liquid: 'ice',
    ground: livery('#9ae8ff', '#1a2a58', { primary: '#a4b4c4', secondary: '#4c6080', tertiary: '#8c98a8', trim: '#5a7c80', gold: '#c8d4dc', frame: '#3c4658', joint: '#a8b8c8', white: '#e4eef6', glass: '#6aa8cc' }),
    air: { zenith: '#3a6aa0', haze: '#d4e8f4', glow: '#ffb0c8', thick: 0.95, high: 260, clouds: 0.5, cloud: '#eaf4fc', sight: 0.85 }, stars: 1, aurora: 1, day: 720, sun: { color: '#fff8f0', low: '#ffb0b8', size: 0.06 },
    moons: [{ size: 420, far: 7600, tilt: 30, at: 45, round: 1700, color: '#a8c4e0' }], hazards: ['blizzard', 'meteors'],
    sites: settle(['white', 'white', 'secondary'], 'pine', TOWNS.glacia, [
      ['frosthold', 'FROSTHOLD', 0, 20, { kind: 'city', city: colony('frosthold', { style: 'deco', size: 0.9 }), lit: 0.6 }], ['icebreaker', 'ICEBREAKER BAY', 28, 80, { kind: 'port', city: port('icebreaker', { silos: 4 }), lit: 0.5 }], ['taiga', 'BLACK TAIGA', -30, 70, { kind: 'wild', city: wild('taiga', { trees: 220, relief: 4 }), lit: 0 }], ['corewell', 'COREWELL', -10, 150, { kind: 'mine', city: mine('corewell'), lit: 0.6 }],
      ['geothermal', 'GEOTHERMAL FARMS', 36, -150, { kind: 'farm', city: farm('geothermal', { look: 'glass', silos: 3 }), lit: 0.9 }], ['whiteout', 'WHITEOUT', -46, -100, { kind: 'town', city: colony('whiteout', { style: 'frontier', size: 0.55 }), lit: 0.7 }], ['mammoth', 'MAMMOTH GRAVES', 14, -80, { kind: 'wild', city: wild('mammoth', { bones: 40, rocks: 20, relief: 3 }), lit: 0 }],
    ]),
  },
  {
    id: 'cinder', name: 'CINDER', jp: '焔獄', galaxy: 'andromeda', orbit: [0.2, 200], radius: 1200, gravity: 1.15, threat: 5, blurb: 'Seas of lava under a sky of ash. The mines pay well, for as long as anybody is left to be paid.',
    terrain: { sea: 0.02, relief: 26, hills: 12, mountains: 120, canyons: 10 }, cover: { shore: 'frame', wet: 'secondary', dry: 'primary', high: 'frame', steep: 'frame' }, flora: 'dead', growth: 0.6, liquid: 'lava',
    ground: livery('#ff8a3a', '#2a0c1c', { primary: '#4c4246', secondary: '#38292e', tertiary: '#5c463c', trim: '#544838', gold: '#7a5a44', frame: '#241c20', joint: '#5c5254', white: '#8c8280', glass: '#ff5a1c', heat: '#ff7a2a' }),
    air: { zenith: '#2c1418', haze: '#a8482c', glow: '#ff7a30', thick: 1.3, high: 260, clouds: 0.6, cloud: '#4a3434', sight: 0.75 }, stars: 0.3, aurora: 0, day: 660, sun: { color: '#ffb070', low: '#ff5030', size: 0.11 },
    moons: [{ size: 260, far: 4600, tilt: 10, at: 300, round: 700, color: '#6a4a44' }], hazards: ['ash', 'flare'],
    sites: settle(['primary', 'secondary', 'frame'], 'dead', TOWNS.cinder, [
      ['forge', 'THE FORGE', 10, 0, { kind: 'mine', city: mine('forge'), lit: 0.6 }], ['obsidian', 'OBSIDIAN CITY', -20, 80, { kind: 'city', city: colony('obsidian', { style: 'deco', size: 0.95 }), lit: 0.5 }], ['ashfall', 'ASHFALL', 34, 130, { kind: 'ruin', city: ruin('ashfall'), lit: 0.03 }], ['caldera', 'THE CALDERA', -40, -150, { kind: 'wild', city: wild('caldera', { vents: 40, rocks: 40, relief: 4, pit: true }), lit: 0 }],
      ['smelter', 'SMELTER NINE', 24, -90, { kind: 'mine', city: mine('smelter'), lit: 0.6 }], ['emberport', 'EMBER PORT', -14, -60, { kind: 'port', city: port('emberport', { silos: 6 }), lit: 0.5 }],
    ]),
  },
  {
    id: 'kowloon', name: 'KOWLOON PRIME', jp: '九龍', galaxy: 'andromeda', orbit: [0.92, 285], radius: 1350, gravity: 1, threat: 6, blurb: 'Nobody has seen the ground in centuries. Ninety billion people, and no way to evacuate one of them.',
    terrain: { sea: -0.3, relief: 10, hills: 5, mountains: 12 }, cover: { shore: 'joint', wet: 'frame', dry: 'joint', high: 'primary', steep: 'secondary' }, flora: 'none', growth: 0, liquid: 'acid',
    ground: livery('#ff4fc0', '#120a34', { primary: '#4a4c5e', secondary: '#30304a', tertiary: '#5c5868', trim: '#34584a', gold: '#7a7080', frame: '#20202e', joint: '#565870', white: '#9a98b0', glass: '#3a7a4a' }),
    air: { zenith: '#120c2c', haze: '#6a3a6e', glow: '#ff5a90', thick: 1.35, high: 280, clouds: 0.55, cloud: '#5a4a72', sight: 0.8 }, stars: 0.15, aurora: 0, day: 600, sun: { color: '#ffc8d8', low: '#ff6a9a', size: 0.09 },
    moons: [{ size: 340, far: 6400, tilt: -20, at: 120, round: 1200, color: '#8a88a8' }], hazards: ['acid', 'bolts'],
    sites: settle(['joint', 'primary', 'secondary'], 'none', TOWNS.kowloon, [
      ['stack', 'THE STACK', 6, 0, { kind: 'city', city: colony('stack', { style: 'neon', size: 1.05 }), lit: 0.6 }], ['nightmarket', 'NIGHT MARKET', 30, 60, { kind: 'city', city: colony('nightmarket', { style: 'neon', size: 1 }), lit: 0.65 }], ['spires', 'SPIRE DISTRICT', -28, 50, { kind: 'city', city: colony('spires', { style: 'glass', size: 1.05 }), lit: 0.55 }], ['undercity', 'UNDERCITY', -6, 110, { kind: 'city', city: colony('undercity', { style: 'slum', size: 1 }), lit: 0.4 }],
      ['arcology', 'ARCOLOGY ZERO', 40, 150, { kind: 'city', city: colony('arcology', { style: 'glass', size: 0.95 }), lit: 0.6 }], ['drydock', 'DRYDOCK', -36, 170, { kind: 'port', city: port('drydock', { silos: 4, style: 'neon' }), lit: 0.6 }], ['sector12', 'SECTOR TWELVE', 12, -140, { kind: 'city', city: colony('sector12', { style: 'neon', size: 1 }), lit: 0.6 }], ['vats', 'PROTEIN VATS', -30, -90, { kind: 'farm', city: farm('vats', { look: 'glass', silos: 8 }), lit: 0.9 }], ['quarantine', 'QUARANTINE ZONE', 34, -70, { kind: 'ruin', city: ruin('quarantine'), lit: 0.05 }],
    ]),
  },
  {
    id: 'mycel', name: 'MYCEL', jp: '菌界', galaxy: 'magellan', orbit: [0.5, 60], radius: 1300, gravity: 0.8, threat: 5, blurb: 'One fungus the size of a planet. It does not mind the kaiju. It is not sure about you.',
    terrain: { sea: 0.05, relief: 24, hills: 14, mountains: 36 }, cover: { shore: 'tertiary', wet: 'trim', dry: 'primary', high: 'primary', steep: 'secondary' }, flora: 'shroom', growth: 6, liquid: 'water',
    ground: livery('#c88aff', '#1c1040', { primary: '#6a5470', secondary: '#403450', tertiary: '#7c5a68', trim: '#7a4490', gold: '#b88a9c', frame: '#2c2438', joint: '#7c6a84', white: '#d8c8dc', glass: '#2c7a7a' }),
    air: { zenith: '#2a3a6a', haze: '#b880b0', glow: '#ffb06a', thick: 1.15, high: 280, clouds: 0.34, cloud: '#e0c8e8', sight: 0.8 }, stars: 0.6, aurora: 0.3, day: 700, sun: { color: '#ffe0c0', low: '#ff8a9a', size: 0.08 },
    moons: [{ size: 300, far: 5800, tilt: 12, at: 10, round: 1000, color: '#b89ac8' }, { size: 440, far: 8800, tilt: -24, at: 200, round: 2100, color: '#8ab0a8' }], hazards: ['spores', 'acid'],
    sites: settle(['primary', 'trim', 'secondary'], 'shroom', TOWNS.mycel, [
      ['capwood', 'CAPWOOD', 10, 10, { kind: 'wild', city: wild('capwood', { trees: 200, relief: 4, shrooms: 26 }), lit: 0 }], ['sporeton', 'SPORETON', -18, 80, { kind: 'town', city: colony('sporeton', { style: 'slum', size: 0.7 }), lit: 0.5 }], ['cellar', 'THE CELLARS', 34, 100, { kind: 'farm', city: farm('cellar', { look: 'rows', silos: 2, crop: 'trim' }) }], ['rootgate', 'ROOTGATE', -40, 170, { kind: 'nest', city: nest('rootgate') }],
      ['gillmarsh', 'GILL MARSH', 20, -150, { kind: 'wild', city: wild('gillmarsh', { trees: 120, river: true, shrooms: 18, relief: 2.5 }), lit: 0 }], ['labyrinth', 'FIELD LAB 6', -10, -80, { kind: 'city', city: colony('labyrinth', { style: 'dome', size: 0.8 }), lit: 0.5 }],
    ]),
  },
  {
    id: 'shard', name: 'SHARD', jp: '晶星', galaxy: 'magellan', orbit: [0.78, 190], radius: 1100, gravity: 0.6, threat: 6, blurb: 'Crystal down to the core. It rings when something heavy walks on it.',
    terrain: { sea: -1, relief: 26, hills: 10, mountains: 90, mesas: 11 }, cover: { shore: 'primary', wet: 'primary', dry: 'joint', high: 'white', steep: 'steel' }, flora: 'crystal', growth: 3.5, liquid: 'water',
    ground: livery('#7ad0ff', '#1a1450', { primary: '#5a6a9c', secondary: '#38407a', tertiary: '#6a709c', trim: '#4a80b0', gold: '#8a90c0', frame: '#2a2c54', joint: '#7484b8', white: '#c4d4f4', glass: '#2a4a8a', steel: '#8a6ac8' }),
    air: { zenith: '#141a54', haze: '#7a8ae0', glow: '#e08aff', thick: 0.7, high: 220, clouds: 0.18, cloud: '#c8d4ff', sight: 1.2 }, stars: 1, aurora: 0.8, day: 640, sun: { color: '#f0f4ff', low: '#c090ff', size: 0.05 },
    moons: [{ size: 200, far: 3900, tilt: 0, at: 0, round: 500, color: '#a0b8ff' }, { size: 260, far: 5000, tilt: 22, at: 120, round: 800, color: '#d0a0ff' }, { size: 170, far: 6200, tilt: -30, at: 240, round: 1300, color: '#90e0f0' }], ring: { inner: 1.45, outer: 1.8, color: '#9ab4ff', tilt: -34 }, hazards: ['bolts', 'meteors'],
    sites: settle(['primary', 'joint', 'secondary'], 'crystal', TOWNS.shard, [
      ['prism', 'PRISM', 4, 20, { kind: 'city', city: colony('prism', { style: 'glass', size: 0.9 }), lit: 0.5 }], ['geode', 'THE GEODE', -30, 90, { kind: 'wild', city: wild('geode', { crystals: 80, relief: 3, pit: true }), lit: 0 }], ['resonance', 'RESONANCE MINE', 30, 140, { kind: 'mine', city: mine('resonance'), lit: 0.5 }], ['facets', 'THOUSAND FACETS', -12, -140, { kind: 'wild', city: wild('facets', { crystals: 60, rocks: 30, relief: 4 }), lit: 0 }], ['choir', 'CHOIR STATION', 22, -60, { kind: 'town', city: colony('choir', { style: 'dome', size: 0.55, dishes: 4 }), lit: 0.6 }],
    ]),
  },
  {
    id: 'brimstone', name: 'BRIMSTONE', jp: '硫黄', galaxy: 'magellan', orbit: [0.32, 310], radius: 1280, gravity: 1.05, threat: 7, blurb: 'Yellow seas that eat through a hull in minutes, and rain made out of the same thing.',
    terrain: { sea: 0.16, relief: 24, hills: 12, mountains: 60, craters: 0.35 }, cover: { shore: 'white', wet: 'gold', dry: 'tertiary', high: 'secondary', steep: 'secondary' }, flora: 'coral', growth: 2, liquid: 'acid',
    ground: livery('#e8ff4a', '#242410', { primary: '#8c8450', secondary: '#54502e', tertiary: '#a08c40', trim: '#84903a', gold: '#c4b044', frame: '#3a3826', joint: '#9a946c', white: '#e0d894', glass: '#a4c820' }),
    air: { zenith: '#5a6a30', haze: '#d8cc6a', glow: '#ffa03a', thick: 1.35, high: 300, clouds: 0.62, cloud: '#d8d080', sight: 0.75 }, stars: 0.2, aurora: 0, day: 820, sun: { color: '#fff4a0', low: '#ffa030', size: 0.09 },
    moons: [{ size: 380, far: 7000, tilt: 16, at: 80, round: 1500, color: '#a8a068' }], hazards: ['acid', 'ash'],
    sites: settle(['tertiary', 'gold', 'secondary'], 'coral', TOWNS.brimstone, [
      ['refinery', 'THE REFINERY', 8, 0, { kind: 'mine', city: mine('refinery'), lit: 0.6 }], ['vitriol', 'VITRIOL CITY', -24, 70, { kind: 'city', city: colony('vitriol', { style: 'dome', size: 0.9 }), lit: 0.45 }], ['corrosion', 'CORROSION BAY', 30, 110, { kind: 'port', city: port('corrosion', { silos: 6 }), lit: 0.4 }], ['fumaroles', 'FUMAROLES', -36, 170, { kind: 'wild', city: wild('fumaroles', { vents: 50, rocks: 20, relief: 3 }), lit: 0 }], ['etched', 'THE ETCHED CITY', 14, -120, { kind: 'ruin', city: ruin('etched'), lit: 0.03 }], ['sulfurworks', 'SULFUR WORKS', -14, -60, { kind: 'mine', city: mine('sulfurworks'), lit: 0.5 }],
    ]),
  },
  {
    id: 'ossuary', name: 'OSSUARY', jp: '骸原', galaxy: 'magellan', orbit: [0.95, 20], radius: 1420, gravity: 0.95, threat: 8, blurb: 'Where kaiju go to die. The ones that are left have eaten all the others.',
    terrain: { sea: -1, relief: 20, hills: 6, mountains: 44, dunes: 9 }, cover: { shore: 'gold', wet: 'gold', dry: 'tertiary', high: 'white', steep: 'secondary' }, flora: 'dead', growth: 0.5, liquid: 'water',
    ground: livery('#ffc08a', '#2a1a30', { primary: '#a08c78', secondary: '#685448', tertiary: '#b49c7c', trim: '#7c7454', gold: '#d0b48c', frame: '#443a3c', joint: '#a4947f', white: '#ece0c8', glass: '#4a5a6a' }),
    air: { zenith: '#5a4a5c', haze: '#d8b490', glow: '#ff7a4a', thick: 0.85, high: 240, clouds: 0.12, cloud: '#e8d0b0', sight: 1 }, stars: 0.8, aurora: 0, day: 880, sun: { color: '#ffe0c0', low: '#ff6a3a', size: 0.14 },
    moons: [{ size: 620, far: 8600, tilt: -10, at: 330, round: 2600, color: '#d0b8a0' }], hazards: ['sand', 'flare'],
    sites: settle(['gold', 'tertiary', 'secondary'], 'dead', TOWNS.ossuary, [
      ['ribcage', 'THE RIBCAGE', 6, 10, { kind: 'wild', city: wild('ribcage', { bones: 60, rocks: 20, relief: 3 }), lit: 0 }], ['necropolis', 'NECROPOLIS', -26, 60, { kind: 'ruin', city: ruin('necropolis'), lit: 0.04 }], ['scavenger', 'SCAVENGER CAMP', 30, 90, { kind: 'town', city: colony('scavenger', { style: 'slum', size: 0.6 }), lit: 0.4 }], ['skullpass', 'SKULL PASS', -10, 160, { kind: 'wild', city: wild('skullpass', { bones: 34, rocks: 50, relief: 4.5 }), lit: 0 }], ['marrow', 'MARROW PITS', 24, -140, { kind: 'mine', city: mine('marrow'), lit: 0.3 }], ['lastcity', 'THE LAST CITY', -20, -80, { kind: 'ruin', city: ruin('lastcity'), lit: 0.05 }],
    ]),
  },
  {
    id: 'nyx', name: 'NYX', jp: '夜姫', galaxy: 'hoag', orbit: [0.9, 70], radius: 1380, gravity: 0.85, threat: 8, blurb: 'It never turns. One half burns, the other has never seen the sun, and people live along the line between them.',
    terrain: { sea: 0, relief: 24, hills: 10, mountains: 84 }, cover: { shore: 'primary', wet: 'trim', dry: 'primary', high: 'secondary', steep: 'frame' }, flora: 'crystal', growth: 2.5, liquid: 'water',
    ground: livery('#6affc8', '#080a2c', { primary: '#3e4668', secondary: '#282c4c', tertiary: '#4c4a68', trim: '#2c6468', gold: '#6a6a90', frame: '#1c1e36', joint: '#565c80', white: '#a0a8cc', glass: '#143a5c' }),
    air: { zenith: '#080a28', haze: '#3a4a8a', glow: '#a05aff', thick: 0.8, high: 260, clouds: 0.26, cloud: '#6a74a8', sight: 0.95 }, stars: 1, aurora: 1, day: 0, sun: { color: '#e0c8ff', low: '#8a5aff', size: 0.16 },
    moons: [{ size: 480, far: 8000, tilt: 26, at: 60, round: 1900, color: '#7a80b0' }, { size: 240, far: 5200, tilt: -18, at: 220, round: 900, color: '#6ab8a8' }], hazards: ['flare', 'bolts'],
    sites: settle(['primary', 'trim', 'secondary'], 'crystal', TOWNS.nyx, [
      ['terminator', 'TERMINATOR CITY', 4, 86, { kind: 'city', city: colony('terminator', { style: 'glass', size: 1 }), lit: 0.7 }], ['duskline', 'DUSKLINE', 36, 92, { kind: 'town', city: colony('duskline', { style: 'deco', size: 0.65 }), lit: 0.7 }], ['lanterns', 'LANTERN FIELDS', -32, 80, { kind: 'farm', city: farm('lanterns', { look: 'glass', silos: 2 }), lit: 1 }], ['blackglass', 'BLACKGLASS', 10, 170, { kind: 'wild', city: wild('blackglass', { crystals: 60, rocks: 30, relief: 4 }), lit: 0 }], ['noonscar', 'NOONSCAR', -8, 10, { kind: 'ruin', city: ruin('noonscar'), lit: 0.02 }], ['umbra', 'UMBRA GATE', -20, -96, { kind: 'nest', city: nest('umbra') }],
    ]),
  },
  {
    id: 'tempest', name: 'TEMPEST', jp: '嵐王', galaxy: 'hoag', orbit: [0.86, 190], radius: 1600, gravity: 1.2, threat: 9, blurb: 'The storm has a name, and it is older than the colony. Do not fly high for long.',
    terrain: { sea: 0.3, relief: 28, hills: 13, mountains: 96 }, cover: { shore: 'tertiary', wet: 'trim', dry: 'primary', high: 'secondary', steep: 'secondary' }, flora: 'pine', growth: 4, liquid: 'water',
    ground: livery('#a0b8ff', '#141830', { primary: '#5c6470', secondary: '#3a404c', tertiary: '#6a6258', trim: '#3c6450', gold: '#8c8674', frame: '#282c36', joint: '#70788a', white: '#b8c0cc', glass: '#20465c' }),
    air: { zenith: '#1c2438', haze: '#6a7c94', glow: '#c0b0ff', thick: 1.4, high: 340, clouds: 0.86, cloud: '#566074', sight: 0.7 }, stars: 0.3, aurora: 0.2, day: 540, sun: { color: '#e8f0ff', low: '#a8a0ff', size: 0.05 },
    moons: [{ size: 420, far: 7800, tilt: 20, at: 180, round: 1600, color: '#7c88a0' }], hazards: ['bolts', 'gale'],
    sites: settle(['primary', 'trim', 'secondary'], 'pine', TOWNS.tempest, [
      ['stormwatch', 'STORMWATCH', 8, 0, { kind: 'city', city: colony('stormwatch', { style: 'deco', size: 0.95, dishes: 2 }), lit: 0.6 }], ['breakwater', 'BREAKWATER', -20, 70, { kind: 'port', city: port('breakwater', { silos: 4 }), lit: 0.5 }], ['conductor', 'THE CONDUCTORS', 34, 100, { kind: 'mine', city: mine('conductor'), lit: 0.6 }], ['thunderwood', 'THUNDERWOOD', -40, 150, { kind: 'wild', city: wild('thunderwood', { trees: 200, relief: 4 }), lit: 0 }], ['cyclone', 'CYCLONE ALLEY', 16, -150, { kind: 'farm', city: farm('cyclone', { look: 'rows', silos: 2, mills: 8 }) }], ['shipwreck', 'SHIPWRECK SHORE', -12, -90, { kind: 'ruin', city: ruin('shipwreck', { drowned: true }), lit: 0.03 }],
    ]),
  },
  {
    id: 'thenest', name: 'THE NEST', jp: '母胎', galaxy: 'hoag', orbit: [0.12, 320], radius: 1180, gravity: 1, threat: 10, blurb: 'This is where they come from. Nobody who has landed here has filed a second report.',
    terrain: { sea: 0.08, relief: 28, hills: 16, mountains: 70, canyons: 12 }, cover: { shore: 'tertiary', wet: 'primary', dry: 'tertiary', high: 'white', steep: 'secondary' }, flora: 'coral', growth: 5, liquid: 'acid',
    ground: livery('#ff3a6a', '#200418', { primary: '#64303c', secondary: '#3c1824', tertiary: '#7c4448', trim: '#8c2c48', gold: '#a86a64', frame: '#280e18', joint: '#6c4048', white: '#c89c94', glass: '#b81c3c' }),
    air: { zenith: '#2c0618', haze: '#a03a4a', glow: '#ff6a4a', thick: 1.3, high: 240, clouds: 0.42, cloud: '#7a2c3c', sight: 0.75 }, stars: 0.5, aurora: 0.5, day: 620, sun: { color: '#ff9a8a', low: '#ff2a4a', size: 0.18 },
    moons: [{ size: 340, far: 5400, tilt: -6, at: 40, round: 800, color: '#8a4a54' }, { size: 190, far: 4000, tilt: 28, at: 210, round: 520, color: '#a86a6a' }], hazards: ['spores', 'acid', 'meteors'],
    sites: settle(['primary', 'tertiary', 'secondary'], 'coral', TOWNS.nest, [
      ['cradle', 'THE CRADLE', 0, 0, { kind: 'nest', city: nest('cradle') }], ['throat', 'THE THROAT', 24, 90, { kind: 'nest', city: nest('throat') }], ['expedition', 'LAST EXPEDITION', -22, 70, { kind: 'ruin', city: ruin('expedition'), lit: 0.06 }], ['broodfield', 'BROODFIELD', -30, 170, { kind: 'wild', city: wild('broodfield', { crystals: 40, bones: 30, relief: 4 }), lit: 0 }], ['spine', 'THE SPINE', 14, -110, { kind: 'nest', city: nest('spine') }],
    ]),
  },
];

/** Where there are no seas, nothing flows either. */
export const planets: readonly Planet[] = worlds.map((p) => p.terrain.sea > -1 ? p : { ...p, sites: p.sites.map((s) => ({ ...s, city: { ...s.city, rivers: [], lakes: [], boats: 0 } })) });

export const planetOf = (id: string): Planet => planets.find((p) => p.id === id) ?? planets[0]!;
export const HOME = planets[0]!.id;

/** The waves that are fought on a world: ten for each step of its threat, and all of them at home. */
export const wavesOf = ({ threat }: Pick<Planet, 'threat'>): readonly [first: number, last: number] => (threat ? [threat * 10 - 9, threat * 10] : [1, 100]);
/** How bad it is right now, 1..10. */
export const threatAt = (p: Pick<Planet, 'threat'>, wave: number) => p.threat || Math.max(1, Math.min(10, Math.ceil(wave / 10)));
export const DREAD = ['', 'QUIET', 'GUARDED', 'ELEVATED', 'SERIOUS', 'HIGH', 'SEVERE', 'CRITICAL', 'EXTREME', 'HOPELESS', 'EXTINCTION'] as const;

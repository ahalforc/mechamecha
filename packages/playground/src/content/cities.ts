/**
 * The eight real cities of Earth, each squeezed into a circle of 210 units. Coasts, rivers, hills, the way the
 * streets run and where the landmarks stand follow the map. Distances are shortened and what everybody knows is too big.
 *
 * Places are written as on a map: [east, north], in units, with the landing pad at [0, 0]. Bearings are in degrees, 0 is
 * north and 90 is east. `game/plan.ts` turns this into land, streets and houses.
 */
export type Spot = readonly [east: number, north: number];
export type Area = readonly Spot[];

export const STYLES = ['glass', 'office', 'deco', 'brick', 'mansard', 'house', 'slab', 'neon', 'shack', 'flat', 'terrace'] as const;
export type Style = (typeof STYLES)[number];

export interface District {
  area: Area;
  /** Bearing of its streets. */
  turn: number;
  /** One building plot: across the street grid, along it. */
  lot: readonly [across: number, along: number];
  /** Plots between two streets, and the width of those streets. */
  run: readonly [across: number, along: number];
  street: readonly [across: number, along: number];
  style: readonly Style[];
  height: readonly [low: number, high: number];
  /** Taller toward this spot. */
  peak?: readonly [at: Spot, reach: number, height: number];
  /** Share of the plots that are built on. */
  fill?: number;
}

export interface Landmark {
  part: string;
  at: Spot;
  /** Bearing it faces. */
  turn?: number;
  params?: Record<string, number | string | boolean>;
  /** Half its width and half its depth where it is solid. Without it, one can walk and shoot through. */
  solid?: readonly [number, number];
  /** Room it keeps free around itself. */
  gap?: number;
  /** Stands above the water instead of on its bed. */
  afloat?: boolean;
  hp?: number;
}

/** Something that is grown: `rows` of crops, a circle that a sprinkler `pivot` goes around in, an `orchard`, or a `paddy` under water. */
export interface Field { at: Spot; size: readonly [across: number, along: number]; turn: number; look: 'rows' | 'pivot' | 'orchard' | 'paddy'; crop: 'trim' | 'gold' | 'tertiary' }

export interface City {
  /** Everything outside of these is sea. Without any, everything is land. */
  land?: readonly Area[];
  rivers?: readonly { path: Area; width: number }[];
  lakes?: readonly Area[];
  islands?: readonly Area[];
  /** Hills and ridges: how far they reach to each side of a line, and how high they are. `steep` ones have a flat top. */
  hills?: readonly { path: Area; reach: number; height: number; steep?: boolean }[];
  /** Above this height lies snow. */
  snow?: number;
  /** How bumpy the ground is. */
  relief: number;
  /** Height of the mountains around it, 0..1. */
  rim: number;
  avenues?: readonly { path: Area; width: number }[];
  parks?: readonly { area: Area; trees: number; palms?: boolean }[];
  sand?: readonly Area[];
  districts: readonly District[];
  landmarks: readonly Landmark[];
  boats?: number;
  fields?: readonly Field[];
  /** What lies around in the open. Left out, it is what a city has: a few rocks, bones and crystals. */
  scatter?: Partial<Record<'rock' | 'ribs' | 'crystal' | 'shroom' | 'vent', number>>;
  /** Wild plants, wherever nothing else is. */
  woods?: number;
  /** Share of the houses that are rubble already. */
  ruined?: number;
  /** The ground may go below the level of the sea without filling up. */
  pit?: boolean;
}

/** A box on the map: west, south, east, north. */
const box = (w: number, s: number, e: number, n: number): Area => [[w, s], [e, s], [e, n], [w, n]];
/** A round thing on the map. */
const round = (e: number, n: number, r: number, k = 1, sides = 12): Area => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2; return [e + Math.sin(a) * r, n + Math.cos(a) * r * k] as const; });
/** Turns spots around the pad, so that Manhattan can be written down upright. */
const tilt = (degrees: number, spots: Area): Area => { const a = (degrees * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return spots.map(([e, n]) => [e * c + n * s, n * c - e * s] as const); };
const far = 400;

/** The bay in the south-east, the Sumida in the east, the palace with its moat in the middle and Fuji far behind Shinjuku. */
const tokyo: City = {
  land: [[[-far, far], [far, far], [far, -40], [150, -62], [128, -92], [84, -98], [62, -78], [44, -104], [30, -150], [-6, -186], [-30, -far], [-far, -far]], [[74, -128], [112, -122], [104, -158], [70, -156]]],
  rivers: [{ path: [[60, 260], [84, 150], [98, 92], [78, 30], [66, -30], [70, -92]], width: 19 }, { path: [[200, 240], [176, 120], [160, 20], [166, -80]], width: 15 }],
  hills: [{ path: [[-252, -30]], reach: 92, height: 96 }, { path: [[-80, -40], [-60, 0]], reach: 60, height: 5 }],
  relief: 1.1, rim: 0.12, snow: 50,
  avenues: [
    { path: [[-38, -8], [-90, 8], [-150, 34], [-250, 60]], width: 13 }, { path: [[0, -36], [-18, -90], [-40, -150], [-60, -260]], width: 13 }, { path: [[34, 10], [92, 14], [170, 18], [260, 22]], width: 12 }, { path: [[14, 34], [46, 80], [62, 130], [70, 240]], width: 12 },
    { path: [[-40, 92], [-112, 76], [-122, 20], [-118, -44], [-84, -92], [-40, -108]], width: 10 },
  ],
  parks: [{ area: [[-78, 12], [-42, 14], [-40, 62], [-66, 74], [-88, 52]], trees: 16 }, { area: round(-150, -20, 20), trees: 8 }, { area: round(34, 118, 13), trees: 5 }],
  lakes: [[[-90, 6], [-82, 6], [-94, 52], [-68, 80], [-36, 66], [-37, 58], [-68, 72], [-86, 50]]],
  districts: [
    { area: [[-180, 14], [-122, 14], [-122, 84], [-180, 84]], turn: 8, lot: [14, 14], run: [1, 1], street: [10, 10], style: ['glass', 'office', 'glass'], height: [26, 52], peak: [[-150, 48], 40, 14], fill: 0.9 },
    { area: [[-172, -88], [-96, -88], [-96, -30], [-172, -30]], turn: 34, lot: [9, 9], run: [2, 2], street: [8, 8], style: ['neon', 'neon', 'office'], height: [11, 26], fill: 0.86 },
    { area: [[2, -76], [62, -76], [62, 40], [30, 40]], turn: 24, lot: [11, 11], run: [2, 1], street: [9, 8], style: ['office', 'glass', 'neon'], height: [15, 34], peak: [[36, 0], 50, 16], fill: 0.92 },
    { area: [[2, 40], [80, 40], [90, 150], [10, 150]], turn: 12, lot: [9, 9], run: [2, 2], street: [8, 8], style: ['neon', 'office', 'flat'], height: [9, 21], fill: 0.85 },
    { area: [[-90, -190], [30, -190], [30, -40], [-90, -40]], turn: -18, lot: [10, 10], run: [2, 2], street: [9, 8], style: ['office', 'glass', 'house'], height: [9, 30], fill: 0.82 },
    { area: [[86, -90], [far, -90], [far, far], [86, far]], turn: 2, lot: [9, 9], run: [3, 2], street: [9, 9], style: ['flat', 'office', 'house'], height: [6, 15], fill: 0.72 },
    { area: [[-far, 84], [80, 84], [80, far], [-far, far]], turn: -14, lot: [9, 9], run: [3, 2], street: [8, 8], style: ['house', 'flat', 'office'], height: [5, 14], fill: 0.72 },
    { area: [[-far, -far], [-90, -far], [-90, 84], [-far, 84]], turn: 28, lot: [9, 9], run: [3, 2], street: [8, 8], style: ['house', 'flat'], height: [5, 12], fill: 0.66 },
    { area: [[74, -156], [110, -156], [110, -122], [74, -122]], turn: 60, lot: [12, 12], run: [1, 1], street: [9, 9], style: ['glass', 'office'], height: [10, 24], fill: 0.8 },
  ],
  landmarks: [
    { part: 'lattice', at: [-26, -72], turn: 20, params: { height: 58, width: 19, look: 'tokyo' }, solid: [6, 6], gap: 15, hp: 3600 },
    { part: 'skytree', at: [128, 92], params: { height: 88 }, solid: [5, 5], gap: 13, hp: 4200 },
    { part: 'pagoda', at: [66, 96], turn: 180, params: { height: 22, tiers: 5 }, solid: [4, 4], gap: 11, hp: 1500 },
    { part: 'temple', at: [48, 104], turn: 180, params: { width: 17 }, solid: [8, 5], gap: 11, hp: 1500 },
    { part: 'temple', at: [-62, 36], turn: 120, params: { width: 20 }, solid: [9, 6], gap: 13, hp: 1700 },
    { part: 'bridge', at: [70, -110], turn: 40, params: { length: 74, height: 27, look: 'white' }, afloat: true },
    { part: 'tocho', at: [-160, 34], turn: 98, params: { height: 58 }, solid: [10, 5], gap: 14, hp: 3600 },
  ],
  boats: 8,
};

/** Upright on paper, with its avenues going straight up. The real one leans 29 degrees to the east. */
const up = 29, m = (...spots: Area) => tilt(up, spots);
const newYork: City = {
  land: [m([-50, 330], [44, 330], [40, 60], [52, 10], [48, -70], [36, -120], [16, -168], [-10, -182], [-34, -160], [-48, -100], [-52, 0]), m([-108, far], [-104, 0], [-112, -120], [-150, -200], [-far, -260], [-far, far]), m([76, far], [84, 60], [86, -60], [66, -120], [70, -170], [100, -230], [160, -far], [far, -far], [far, far])],
  islands: [round(-86, -172, 12), m([60, 40], [66, 40], [66, 110], [60, 110])],
  relief: 0.7, rim: 0,
  avenues: [
    { path: m([-46, 200], [-40, 80], [-18, 20], [-2, -36], [2, -110], [2, -176]), width: 11 }, { path: m([-60, 0], [50, 0]), width: 10 }, { path: m([-54, -86], [50, -86]), width: 10 }, { path: m([84, 44], [140, 40], [300, 20]), width: 11 }, { path: m([70, -124], [110, -150], [190, -190]), width: 11 },
  ],
  parks: [{ area: m([-17, 66], [17, 66], [17, 176], [-17, 176]), trees: 26 }, { area: m([-20, -174], [10, -178], [12, -162], [-22, -160]), trees: 4 }, { area: m([118, -128], [146, -128], [146, -96], [118, -96]), trees: 6 }],
  lakes: [m([-10, 128], [9, 128], [11, 148], [-9, 150])],
  districts: [
    { area: m([-52, -36], [54, -36], [52, 62], [-54, 62]), turn: up, lot: [12, 10], run: [2, 1], street: [9, 8], style: ['deco', 'glass', 'office', 'deco'], height: [24, 50], peak: [tilt(up, [[8, 14]])[0]!, 60, 16], fill: 0.95 },
    { area: m([-54, -112], [52, -112], [52, -36], [-54, -36]), turn: up, lot: [10, 10], run: [2, 2], street: [9, 8], style: ['brick', 'brick', 'office'], height: [8, 20], fill: 0.92 },
    { area: m([-46, -180], [40, -180], [48, -112], [-52, -112]), turn: up - 8, lot: [11, 11], run: [2, 1], street: [8, 8], style: ['glass', 'deco', 'glass'], height: [26, 56], fill: 0.96 },
    { area: m([-56, 62], [-17, 62], [-17, 330], [-56, 330]), turn: up, lot: [10, 11], run: [3, 1], street: [9, 8], style: ['deco', 'brick'], height: [12, 25], fill: 0.95 },
    { area: m([17, 62], [54, 62], [54, 330], [17, 330]), turn: up, lot: [10, 11], run: [3, 1], street: [9, 8], style: ['deco', 'office', 'brick'], height: [13, 28], fill: 0.95 },
    { area: m([80, -far], [far, -far], [far, far], [80, far]), turn: up + 22, lot: [9, 9], run: [2, 3], street: [9, 9], style: ['brick', 'house', 'brick'], height: [6, 13], fill: 0.74 },
    { area: m([-far, -260], [-106, -260], [-106, far], [-far, far]), turn: up - 6, lot: [10, 10], run: [2, 2], street: [9, 9], style: ['brick', 'office', 'glass'], height: [7, 22], fill: 0.7 },
  ],
  landmarks: [
    { part: 'spire', at: m([10, -20])[0]!, turn: up, params: { height: 78, width: 17, look: 'empire' }, solid: [8.5, 7], gap: 13, hp: 4600 },
    { part: 'spire', at: m([34, 14])[0]!, turn: up, params: { height: 66, width: 12, look: 'chrysler' }, solid: [6, 6], gap: 11, hp: 3800 },
    { part: 'freedom', at: m([-26, -138])[0]!, turn: up, params: { height: 82, width: 15 }, solid: [7.5, 7.5], gap: 13, hp: 4600 },
    { part: 'statue', at: [-86, -172], turn: 150, params: { height: 25, look: 'liberty' }, solid: [3, 3], gap: 9, hp: 2200 },
    { part: 'bridge', at: m([56, -122])[0]!, turn: up + 100, params: { length: 62, height: 24, look: 'stone' }, afloat: true },
    { part: 'bridge', at: m([66, 22])[0]!, turn: up + 90, params: { length: 60, height: 26, look: 'steel' }, afloat: true },
  ],
  boats: 12,
};

/** The Seine comes in from the south-east, passes the island with Notre-Dame and leaves around the Eiffel Tower. Montmartre is the hill in the north. */
const paris: City = {
  rivers: [{ path: [[250, -200], [172, -124], [132, -86], [96, -72], [56, -56], [0, -50], [-64, -38], [-116, -22], [-148, -46], [-172, -112], [-196, -170], [-260, -210]], width: 19 }],
  islands: [[[98, -80], [112, -73], [138, -88], [130, -98], [110, -88]]],
  hills: [{ path: [[84, 134]], reach: 54, height: 24 }, { path: [[120, -150]], reach: 60, height: 7 }, { path: [[190, 70]], reach: 60, height: 10 }],
  relief: 0.6, rim: 0.1,
  avenues: [
    { path: [[-34, 12], [-106, 52], [-190, 98], [-300, 158]], width: 16 }, { path: [[34, -14], [80, -30], [150, -52], [260, -70]], width: 12 }, { path: [[104, -60], [100, 20], [96, 100], [100, 260]], width: 12 }, { path: [[-90, 62], [-30, 62], [60, 58], [100, 52], [180, 20]], width: 12 },
    { path: [[8, -38], [-2, -110], [6, -148], [-10, -260]], width: 12 }, { path: [[-92, -66], [-52, -104], [4, -140], [80, -130], [160, -150]], width: 11 }, { path: [[126, -60], [150, 10], [190, 120]], width: 11 },
    ...[20, 75, 150, 205, 250, 330].map((a) => ({ path: [[-106, 52], [-106 + Math.sin((a * Math.PI) / 180) * 74, 52 + Math.cos((a * Math.PI) / 180) * 74]] as const, width: 10 })),
  ],
  parks: [{ area: [[-94, -66], [-60, -98], [-72, -112], [-106, -80]], trees: 10 }, { area: [[40, -26], [72, -36], [68, -48], [38, -40]], trees: 5 }, { area: round(52, -108, 16), trees: 9 }, { area: [[-220, 20], [-176, 10], [-176, 88], [-220, 96]], trees: 14 }],
  districts: [
    { area: [[-far, 56], [96, 56], [96, far], [-far, far]], turn: 24, lot: [12, 9], run: [2, 2], street: [9, 8], style: ['mansard'], height: [9, 13], fill: 0.9 },
    { area: [[-96, -30], [96, -50], [96, 56], [-96, 56]], turn: -18, lot: [12, 9], run: [2, 2], street: [9, 8], style: ['mansard'], height: [10, 13], fill: 0.95 },
    { area: [[96, -80], [far, -190], [far, far], [96, far]], turn: 8, lot: [12, 9], run: [2, 2], street: [8, 8], style: ['mansard', 'mansard', 'flat'], height: [8, 13], fill: 0.84 },
    { area: [[-150, -40], [0, -60], [0, -far], [-190, -far]], turn: 42, lot: [12, 9], run: [2, 2], street: [9, 8], style: ['mansard'], height: [9, 13], fill: 0.88 },
    { area: [[0, -60], [100, -80], [far, -210], [far, -far], [0, -far]], turn: 12, lot: [11, 9], run: [2, 2], street: [8, 8], style: ['mansard', 'mansard', 'terrace'], height: [8, 13], fill: 0.86 },
    { area: [[-far, -200], [-196, -140], [-176, -60], [-150, -20], [-150, 56], [-far, 56]], turn: -30, lot: [11, 10], run: [2, 2], street: [9, 9], style: ['mansard', 'office'], height: [8, 15], fill: 0.7 },
    { area: [[-270, 130], [-200, 96], [-180, 140], [-250, 180]], turn: 62, lot: [14, 14], run: [1, 1], street: [9, 9], style: ['glass'], height: [26, 46], fill: 0.95 },
  ],
  landmarks: [
    { part: 'lattice', at: [-104, -62], turn: 135, params: { height: 74, width: 30, look: 'eiffel' }, solid: [5, 5], gap: 20, hp: 5000 },
    { part: 'arch', at: [-106, 52], turn: 118, params: { height: 17, width: 16 }, solid: [8, 4], gap: 16, hp: 2600 },
    { part: 'cathedral', at: [118, -83], turn: 290, params: { height: 23 }, solid: [6, 9], gap: 13, hp: 2400 },
    { part: 'pyramid', at: [58, -34], turn: 20, params: { height: 7, width: 10, look: 'glass' }, solid: [4, 4], gap: 11, hp: 500 },
    { part: 'dome', at: [84, 134], turn: 180, params: { width: 15, height: 24, towers: 4, look: 'white' }, solid: [7, 8], gap: 14, hp: 2400 },
    { part: 'dome', at: [-40, -80], turn: 0, params: { width: 15, height: 26, towers: 0, look: 'gold' }, solid: [7, 7], gap: 14, hp: 2400 },
    { part: 'spire', at: [14, -152], turn: 20, params: { height: 50, width: 9, look: 'plain' }, solid: [5, 5], gap: 9, hp: 2000 },
  ],
  boats: 6,
};

/** A tip of land between the ocean, the strait and the bay. Market Street cuts it in two, and the streets on either side do not agree. */
const sanFrancisco: City = {
  land: [[[-168, -far], [-160, -40], [-156, 60], [-140, 104], [-104, 138], [-84, 146], [-40, 136], [20, 144], [78, 146], [112, 118], [130, 78], [138, 20], [126, -20], [150, -60], [142, -120], [170, -200], [170, -far]], [[-far, 226], [-130, 218], [-88, 222], [-40, 236], [0, 300], [0, far], [-far, far]], [[250, -far], [240, 40], [230, 200], [250, far], [far, far], [far, -far]]],
  islands: [round(36, 186, 13, 0.7), round(184, 92, 11)],
  hills: [{ path: [[-56, -62], [-40, -42]], reach: 56, height: 40 }, { path: [[52, 82]], reach: 38, height: 15 }, { path: [[-6, 98], [18, 96]], reach: 36, height: 13 }, { path: [[96, 124]], reach: 21, height: 13 }, { path: [[60, -70]], reach: 34, height: 12 }, { path: [[40, -160], [100, -190]], reach: 60, height: 26 }, { path: [[-150, 272], [-20, 290]], reach: 62, height: 46 }],
  relief: 1.4, rim: 0.1,
  avenues: [
    { path: [[122, 90], [60, 36], [22, -4], [-22, -40]], width: 14 }, { path: [[-14, 34], [-14, 138]], width: 12 }, { path: [[-150, 30], [-60, 32], [-30, 26]], width: 11 }, { path: [[116, 112], [136, 76], [140, 24]], width: 12 }, { path: [[34, -22], [44, -90], [40, -200]], width: 11 }, { path: [[-84, 140], [-70, 100], [-14, 104]], width: 10 },
  ],
  parks: [{ area: box(-154, -8, -66, 16), trees: 22 }, { area: [[-138, 100], [-84, 96], [-70, 128], [-100, 136]], trees: 12 }],
  sand: [[[-172, -210], [-150, -200], [-150, 70], [-166, 70]]],
  districts: [
    { area: [[34, 40], [130, 100], [110, 126], [30, 126]], turn: -9, lot: [10, 10], run: [2, 1], street: [8, 8], style: ['glass', 'office', 'deco'], height: [16, 40], peak: [[92, 84], 42, 18], fill: 0.94 },
    { area: [[24, -4], [126, 86], [140, 20], [126, -24], [40, -50]], turn: 45, lot: [11, 11], run: [2, 2], street: [10, 10], style: ['brick', 'glass', 'office'], height: [8, 28], peak: [[104, 54], 50, 16], fill: 0.85 },
    { area: [[-156, 26], [34, 34], [30, 142], [-100, 134], [-140, 100]], turn: -9, lot: [8, 8], run: [2, 3], street: [8, 8], style: ['house', 'house', 'house', 'brick'], height: [6, 10], fill: 0.9 },
    { area: [[-162, -far], [-66, -far], [-66, -10], [-160, -10]], turn: -4, lot: [8, 8], run: [2, 4], street: [8, 8], style: ['house'], height: [5, 8], fill: 0.86 },
    { area: [[-66, -far], [170, -far], [140, -60], [40, -50], [20, -8], [-66, -8]], turn: 6, lot: [8, 8], run: [2, 3], street: [9, 8], style: ['house', 'house', 'brick'], height: [5, 10], fill: 0.78 },
    { area: [[236, -far], [far, -far], [far, far], [236, far]], turn: -16, lot: [10, 10], run: [2, 2], street: [9, 9], style: ['house', 'office'], height: [6, 14], fill: 0.6 },
  ],
  landmarks: [
    { part: 'bridge', at: [-93, 182], turn: -5, params: { length: 108, height: 46, look: 'red' }, afloat: true },
    { part: 'bridge', at: [184, 78], turn: 80, params: { length: 104, height: 34, look: 'steel' }, afloat: true },
    { part: 'pyramid', at: [84, 102], turn: 10, params: { height: 60, width: 14, look: 'tower' }, solid: [5, 5], gap: 10, hp: 3600 },
    { part: 'gherkin', at: [104, 72], params: { height: 62, width: 14, look: 'straight' }, solid: [5.5, 5.5], gap: 10, hp: 3800 },
    { part: 'lattice', at: [-62, -54], turn: 30, params: { height: 36, width: 9, look: 'sutro' }, solid: [3, 3], gap: 12, hp: 2200 },
    { part: 'gherkin', at: [96, 124], params: { height: 15, width: 5, look: 'coit' }, solid: [2, 2], gap: 8, hp: 900 },
    { part: 'dome', at: [16, 46], turn: 90, params: { width: 17, height: 21, towers: 0, look: 'gold' }, solid: [9, 6], gap: 13, hp: 2200 },
  ],
  boats: 14,
};

/** Kowloon in the north, the island in the south, the harbour between them. Every flat piece of ground is built on, and mountains stand behind. */
const hongKong: City = {
  land: [[[-far, far], [-far, 90], [-130, 74], [-92, 40], [-70, -22], [-48, -46], [-8, -52], [34, -52], [62, -30], [88, 6], [104, 8], [160, -44], [170, -36], [124, 26], [160, 40], [far, 0], [far, far]], [[-far, -far], [-far, -100], [-120, -104], [-40, -112], [30, -118], [90, -100], [150, -92], [220, -100], [far, -80], [far, -far]]],
  hills: [{ path: [[-150, -196], [-60, -204], [20, -198], [110, -190], [220, -200]], reach: 62, height: 62 }, { path: [[-40, -196]], reach: 46, height: 26 }, { path: [[-200, 214], [-60, 222], [60, 216], [200, 200]], reach: 70, height: 56 }, { path: [[60, 200]], reach: 26, height: 26, steep: true }, { path: [[-150, 120]], reach: 46, height: 20 }],
  relief: 1, rim: 0.5,
  avenues: [{ path: [[0, 34], [-6, 90], [-2, 190]], width: 12 }, { path: [[34, 0], [90, 40], [190, 80]], width: 12 }, { path: [[-120, -116], [-40, -124], [40, -128], [120, -110], [220, -112]], width: 11 }, { path: [[-34, 0], [-66, 40], [-120, 90], [-240, 120]], width: 12 }],
  parks: [{ area: round(-30, 42, 14), trees: 9 }, { area: [[60, -132], [92, -126], [92, -112], [60, -116]], trees: 5 }],
  districts: [
    { area: [[-140, 60], [-74, -40], [0, -56], [0, 120], [-140, 120]], turn: -6, lot: [9, 10], run: [2, 1], street: [8, 8], style: ['slab', 'neon', 'slab', 'office'], height: [15, 34], fill: 0.95 },
    { area: [[0, -56], [66, -40], [110, 20], [110, 120], [0, 120]], turn: 20, lot: [9, 10], run: [2, 1], street: [8, 8], style: ['slab', 'neon', 'office'], height: [14, 32], fill: 0.95 },
    { area: [[-far, 120], [far, 120], [far, 186], [-far, 186]], turn: 4, lot: [10, 10], run: [2, 1], street: [9, 9], style: ['slab'], height: [24, 40], fill: 0.85 },
    { area: [[110, 20], [far, -20], [far, 120], [110, 120]], turn: 34, lot: [10, 10], run: [2, 1], street: [9, 9], style: ['slab', 'flat'], height: [18, 36], fill: 0.82 },
    { area: [[-120, -160], [60, -160], [60, -112], [-120, -104]], turn: 82, lot: [11, 10], run: [1, 2], street: [8, 8], style: ['glass', 'glass', 'office'], height: [28, 56], peak: [[-10, -124], 50, 12], fill: 0.95 },
    { area: [[60, -160], [far, -150], [far, -84], [92, -96]], turn: 96, lot: [10, 10], run: [1, 2], street: [8, 8], style: ['slab', 'office', 'glass'], height: [20, 42], fill: 0.88 },
    { area: [[-far, -160], [-120, -160], [-120, -104], [-far, -98]], turn: 78, lot: [10, 10], run: [1, 2], street: [8, 8], style: ['slab'], height: [20, 40], fill: 0.85 },
  ],
  landmarks: [
    { part: 'freedom', at: [-58, -24], turn: 10, params: { height: 88, width: 16 }, solid: [8, 8], gap: 13, hp: 4800 },
    { part: 'gherkin', at: [-34, -120], params: { height: 76, width: 14, look: 'straight' }, solid: [5.5, 5.5], gap: 11, hp: 4400 },
    { part: 'facet', at: [14, -132], turn: 45, params: { height: 66, width: 13 }, solid: [6.5, 6.5], gap: 11, hp: 4000 },
    { part: 'wheel', at: [-8, -112], turn: 80, params: { size: 11 }, gap: 9, hp: 900 },
    { part: 'clock', at: [20, -44], turn: 180, params: { height: 14, look: 'brick' }, solid: [2, 2], gap: 8, hp: 900 },
  ],
  boats: 20,
};

/** The Thames winds through from Westminster to Tower Bridge. Low brick in all directions, and glass only in the City. */
const london: City = {
  rivers: [{ path: [[-270, -150], [-190, -170], [-110, -146], [-50, -156], [-8, -128], [2, -86], [24, -56], [72, -40], [120, -44], [170, -58], [210, -40], [270, -60]], width: 20 }],
  hills: [{ path: [[-50, 220], [40, 226]], reach: 74, height: 17 }, { path: [[110, -200]], reach: 70, height: 9 }],
  relief: 0.7, rim: 0.1,
  avenues: [
    { path: [[-36, -4], [-104, -10], [-210, -8], [-300, -20]], width: 12 }, { path: [[34, 8], [90, 14], [170, 28], [280, 50]], width: 12 }, { path: [[-20, -34], [-26, -80], [-60, -110], [-160, -120]], width: 11 }, { path: [[4, 36], [-4, 110], [10, 240]], width: 12 }, { path: [[118, -44], [128, 20], [140, 130], [150, 250]], width: 11 }, { path: [[118, -52], [104, -110], [90, -250]], width: 11 }, { path: [[24, -66], [80, -100], [170, -120], [280, -150]], width: 10 },
  ],
  parks: [{ area: [[-196, -66], [-112, -60], [-108, -18], [-190, -16]], trees: 22 }, { area: round(-110, 116, 30), trees: 14 }, { area: [[-92, -86], [-34, -82], [-34, -68], [-92, -66]], trees: 7 }],
  lakes: [[[-170, -48], [-134, -44], [-132, -38], [-168, -40]]],
  districts: [
    { area: [[108, -30], [200, -36], [200, 66], [108, 66]], turn: 14, lot: [12, 11], run: [2, 1], street: [8, 8], style: ['glass', 'glass', 'office', 'terrace'], height: [15, 36], peak: [[150, 14], 40, 18], fill: 0.92 },
    { area: [[-100, -100], [108, -40], [108, 66], [-100, 66]], turn: -12, lot: [10, 9], run: [2, 2], street: [8, 8], style: ['terrace', 'terrace', 'mansard', 'office'], height: [8, 14], fill: 0.92 },
    { area: [[-far, -140], [-100, -140], [-100, far], [-far, far]], turn: 20, lot: [9, 9], run: [3, 2], street: [8, 8], style: ['terrace', 'house'], height: [6, 10], fill: 0.78 },
    { area: [[-100, 66], [far, 66], [far, far], [-100, far]], turn: 6, lot: [9, 9], run: [3, 2], street: [8, 8], style: ['terrace', 'brick', 'terrace'], height: [6, 11], fill: 0.78 },
    { area: [[-20, -84], [30, -62], [far, -70], [far, -far], [-20, -far]], turn: 28, lot: [9, 9], run: [3, 2], street: [8, 8], style: ['terrace', 'brick', 'flat'], height: [6, 12], fill: 0.78 },
    { area: [[-far, -far], [-20, -far], [-20, -160], [-far, -160]], turn: -20, lot: [9, 9], run: [3, 2], street: [8, 8], style: ['terrace', 'house'], height: [6, 10], fill: 0.74 },
    { area: [[200, -30], [far, -50], [far, 20], [200, 20]], turn: 0, lot: [13, 13], run: [1, 1], street: [9, 9], style: ['glass'], height: [30, 48], fill: 0.95 },
  ],
  landmarks: [
    { part: 'clock', at: [-18, -88], turn: 90, params: { height: 33, look: 'gothic' }, solid: [2.6, 2.6], gap: 8, hp: 2000 },
    { part: 'palace', at: [-20, -112], turn: 90, params: { width: 30 }, solid: [15, 4.5], gap: 17, hp: 2400 },
    { part: 'wheel', at: [22, -84], turn: 100, params: { size: 17 }, gap: 12, hp: 1100 },
    { part: 'dome', at: [84, -6], turn: 270, params: { width: 17, height: 32, towers: 2, look: 'white' }, solid: [8, 10], gap: 15, hp: 2800 },
    { part: 'pyramid', at: [124, -76], turn: 20, params: { height: 70, width: 17, look: 'shard' }, solid: [6.5, 6.5], gap: 13, hp: 4200 },
    { part: 'gherkin', at: [158, 18], params: { height: 42, width: 14, look: 'gherkin' }, solid: [6, 6], gap: 11, hp: 3000 },
    { part: 'towerbridge', at: [170, -58], turn: 8, params: { length: 40, height: 26 }, afloat: true },
    { part: 'palace', at: [-84, -98], turn: 90, params: { width: 24 }, solid: [12, 4], gap: 15, hp: 2000 },
  ],
  boats: 6,
};

/** Steep green rocks right behind the beach. The statue looks east over the bay, and the poor live where it is too steep to build. */
const rio: City = {
  land: [[[-far, far], [80, far], [96, 170], [78, 110], [62, 64], [52, 20], [60, -4], [96, 6], [128, -8], [124, -34], [88, -40], [70, -62], [66, -96], [40, -130], [0, -158], [-80, -166], [-170, -160], [-far, -170]], [[220, far], [210, 100], [226, 0], [250, -80], [far, -100], [far, far]]],
  lakes: [round(-54, -112, 24, 0.8)],
  hills: [{ path: [[-86, -26]], reach: 64, height: 74 }, { path: [[110, -18]], reach: 21, height: 46, steep: true }, { path: [[80, -20]], reach: 14, height: 18, steep: true }, { path: [[-190, -80], [-150, -10], [-200, 60]], reach: 62, height: 58 }, { path: [[-130, -120]], reach: 24, height: 44, steep: true }, { path: [[10, -92]], reach: 28, height: 24 }, { path: [[-30, 74]], reach: 36, height: 17 }, { path: [[250, 60], [260, -40]], reach: 60, height: 40 }],
  relief: 1, rim: 0.35,
  avenues: [{ path: [[34, 10], [44, 60], [60, 110], [70, 180]], width: 13 }, { path: [[36, -20], [58, -66], [54, -96], [32, -124], [-6, -148], [-90, -156], [-170, -150]], width: 12 }, { path: [[4, 36], [0, 120], [-60, 150], [-190, 160]], width: 12 }],
  parks: [{ area: [[-96, -96], [-82, -90], [-78, -132], [-94, -136]], trees: 9, palms: true }, { area: [[46, 22], [58, 24], [72, 84], [62, 88]], trees: 12, palms: true }],
  sand: [[[72, -60], [60, -66], [58, -94], [34, -122], [-4, -146], [-84, -156], [-170, -150], [-170, -168], [-80, -172], [4, -164], [46, -134], [74, -98], [78, -64]]],
  districts: [
    { area: [[4, 90], [80, 90], [96, 200], [4, 200]], turn: 14, lot: [11, 11], run: [2, 1], street: [9, 8], style: ['glass', 'office', 'office'], height: [16, 40], peak: [[50, 140], 50, 10], fill: 0.92 },
    { area: [[-60, -170], [70, -170], [70, -44], [-24, -60]], turn: 38, lot: [10, 10], run: [2, 1], street: [8, 8], style: ['flat', 'office', 'flat'], height: [12, 19], fill: 0.92 },
    { area: [[-34, -44], [60, -44], [60, 90], [-34, 90]], turn: 10, lot: [10, 10], run: [2, 2], street: [9, 8], style: ['flat', 'office', 'house'], height: [9, 20], fill: 0.85 },
    { area: [[-60, -60], [-26, -60], [-26, 40], [-60, 40]], turn: 30, lot: [6.5, 6.5], run: [4, 4], street: [6, 6], style: ['shack'], height: [5, 8], fill: 0.9 },
    { area: [[-60, 40], [4, 40], [4, 110], [-60, 110]], turn: -20, lot: [6.5, 6.5], run: [4, 4], street: [6, 6], style: ['shack'], height: [5, 8], fill: 0.8 },
    { area: [[-far, 80], [-60, 80], [4, 110], [4, far], [-far, far]], turn: -8, lot: [9, 9], run: [2, 3], street: [9, 8], style: ['house', 'flat', 'shack'], height: [5, 12], fill: 0.76 },
    { area: [[-170, -164], [-60, -164], [-60, -130], [-170, -124]], turn: 88, lot: [10, 10], run: [2, 1], street: [8, 8], style: ['flat', 'office'], height: [12, 20], fill: 0.88 },
    { area: [[214, 60], [far, 60], [far, far], [214, far]], turn: 20, lot: [10, 10], run: [2, 2], street: [9, 9], style: ['flat', 'office'], height: [8, 20], fill: 0.7 },
  ],
  landmarks: [
    { part: 'statue', at: [-86, -26], turn: 95, params: { height: 22, look: 'christ' }, solid: [2.4, 2.4], gap: 11, hp: 2600 },
    { part: 'stadium', at: [-104, 128], params: { size: 19 }, solid: [15, 15], gap: 23, hp: 3200 },
    { part: 'dome', at: [30, 116], turn: 180, params: { width: 14, height: 18, towers: 2, look: 'white' }, solid: [6, 7], gap: 12, hp: 1800 },
    { part: 'pyramid', at: [18, 148], turn: 0, params: { height: 27, width: 20, look: 'steps' }, solid: [7, 7], gap: 14, hp: 2600 },
  ],
  boats: 16,
};

/** The Nile in the east with its island, the desert in the west, and where they meet, the pyramids. */
const cairo: City = {
  rivers: [{ path: [[86, 270], [74, 150], [82, 70], [84, 0], [72, -80], [84, -160], [80, -270]], width: 32 }],
  islands: [[[76, 6], [90, 8], [92, 60], [84, 84], [74, 62]]],
  hills: [{ path: [[-150, -150], [-100, -86]], reach: 66, height: 7, steep: true }, { path: [[180, -46]], reach: 46, height: 16, steep: true }, { path: [[-230, 0], [-240, 120]], reach: 70, height: 26 }, { path: [[230, -120], [250, 20]], reach: 60, height: 30 }],
  relief: 1.6, rim: 0.3,
  avenues: [{ path: [[-20, -30], [-64, -70], [-82, -56]], width: 12 }, { path: [[34, 6], [84, 32], [128, 24], [200, 0]], width: 13 }, { path: [[-34, 10], [-120, 30], [-250, 60]], width: 12 }, { path: [[54, 200], [48, 80], [54, 0], [44, -90], [52, -220]], width: 11 }, { path: [[116, 210], [114, 60], [112, -60], [118, -210]], width: 11 }],
  parks: [{ area: [[76, 34], [90, 36], [90, 58], [76, 58]], trees: 6, palms: true }, { area: [[58, -40], [66, -40], [64, -130], [56, -130]], trees: 9, palms: true }, { area: [[56, 60], [62, 60], [62, 180], [54, 180]], trees: 9, palms: true }],
  sand: [[[-far, -far], [-10, -far], [-30, -150], [-46, -70], [-90, -30], [-130, 40], [-150, far], [-far, far]], [[210, -far], [far, -far], [far, far], [230, far], [216, 0]]],
  districts: [
    { area: [[-34, -66], [54, -66], [54, 120], [-90, 120], [-84, -10]], turn: 12, lot: [9, 9], run: [2, 2], street: [8, 7], style: ['flat'], height: [7, 14], fill: 0.92 },
    { area: [[-22, -far], [54, -far], [54, -66], [-30, -66]], turn: -8, lot: [9, 9], run: [2, 2], street: [8, 7], style: ['flat'], height: [6, 12], fill: 0.84 },
    { area: [[-140, 120], [60, 120], [60, far], [-150, far]], turn: 24, lot: [9, 9], run: [2, 2], street: [8, 8], style: ['flat'], height: [6, 11], fill: 0.74 },
    { area: [[100, -20], [176, -20], [176, 120], [100, 120]], turn: 6, lot: [11, 10], run: [2, 1], street: [9, 8], style: ['office', 'mansard', 'flat'], height: [10, 24], fill: 0.88 },
    { area: [[100, -far], [208, -far], [208, -76], [140, -20], [100, -20]], turn: 32, lot: [8, 8], run: [3, 2], street: [7, 7], style: ['flat'], height: [5, 10], fill: 0.86 },
    { area: [[100, 120], [214, 120], [230, far], [100, far]], turn: -10, lot: [9, 9], run: [2, 2], street: [8, 8], style: ['flat', 'office'], height: [7, 15], fill: 0.76 },
    { area: [[176, 0], [214, 0], [214, 120], [176, 120]], turn: 6, lot: [9, 9], run: [2, 2], street: [8, 8], style: ['flat'], height: [6, 11], fill: 0.8 },
  ],
  landmarks: [
    { part: 'pyramid', at: [-104, -78], turn: 0, params: { height: 46, width: 72, look: 'stone' }, solid: [23, 23], gap: 40, hp: 9000 },
    { part: 'pyramid', at: [-152, -128], turn: 0, params: { height: 44, width: 66, look: 'capped' }, solid: [21, 21], gap: 36, hp: 9000 },
    { part: 'pyramid', at: [-192, -172], turn: 0, params: { height: 22, width: 34, look: 'stone' }, solid: [11, 11], gap: 20, hp: 5000 },
    { part: 'sphinx', at: [-52, -98], turn: 90, params: { size: 14 }, solid: [4, 9], gap: 14, hp: 2600 },
    { part: 'gherkin', at: [83, 26], params: { height: 42, width: 6, look: 'lotus' }, solid: [2.6, 2.6], gap: 8, hp: 1800 },
    { part: 'dome', at: [180, -46], turn: 300, params: { width: 20, height: 24, towers: 2, look: 'mosque' }, solid: [9, 9], gap: 17, hp: 2800 },
    { part: 'dome', at: [132, 44], turn: 220, params: { width: 13, height: 16, towers: 1, look: 'mosque' }, solid: [6, 6], gap: 12, hp: 1700 },
    { part: 'dome', at: [-8, 78], turn: 130, params: { width: 11, height: 14, towers: 1, look: 'mosque' }, solid: [5, 5], gap: 10, hp: 1500 },
  ],
  boats: 7,
};

export const cities = { tokyo, newyork: newYork, paris, sanfrancisco: sanFrancisco, hongkong: hongKong, london, rio, cairo } satisfies Record<string, City>;
export type CityId = keyof typeof cities;

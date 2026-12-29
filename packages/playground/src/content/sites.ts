import { seeded } from '#engine';
import type { Area, City, District, Field, Landmark, Spot, Style } from './cities.ts';

/**
 * Places that nobody has drawn a map of. Each is made up from its name, the same every time: colonies, farms, mines,
 * harbours, ruins, nests and wilderness. They are written in the same terms as the cities, see `content/cities.ts`.
 */

/** What grows here. */
export type Flora = 'tree' | 'palm' | 'pine' | 'dead' | 'cactus' | 'shroom' | 'crystal' | 'coral' | 'none';

const { sin, cos, PI, sqrt, hypot, floor } = Math;
const RAD = PI / 180, far = 400;
const at = (bearing: number, r: number): Spot => [sin(bearing * RAD) * r, cos(bearing * RAD) * r];
/** The land between two bearings and two distances. */
const wedge = (from: number, to: number, near: number, wide: number): Area => {
  const n = Math.max(2, Math.ceil((to - from) / 14)), arc = (r: number) => Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, r));
  return [...arc(near), ...arc(wide).reverse()];
};
const ring = (r: number, sides = 20): Area => Array.from({ length: sides + 1 }, (_, i) => at((i * 360) / sides, r));
/** A patch with an uneven edge. */
const blob = (rng: () => number, [e, n]: Spot, r: number, sides = 11): Area => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * PI * 2, k = r * (0.72 + rng() * 0.5); return [e + sin(a) * k, n + cos(a) * k] as const; });
const dice = (seed: string) => {
  const rng = seeded(`site ${seed}`);
  return { rng, span: (a: number, b: number) => a + (b - a) * rng(), pick: <T,>(list: readonly T[]): T => list[floor(rng() * list.length)]! };
};

export type Look = 'dome' | 'frontier' | 'neon' | 'glass' | 'deco' | 'slum';
interface Theme { styles: readonly (readonly Style[])[]; tall: readonly [number, number]; low: readonly [number, number]; lot: number; run: readonly [number, number]; fill: number; marks: readonly ((k: number) => Omit<Landmark, 'at'>)[] }

const tower = (part: string, height: number, width: number, params: Record<string, string | number> = {}): Omit<Landmark, 'at'> => ({ part, params: { height, width, ...params }, solid: [width * 0.42, width * 0.42], gap: width * 0.85, hp: 1200 + height * 40 });
const habitat = (k: number): Omit<Landmark, 'at'> => { const size = 11 + k * 7; return { part: 'habitat', params: { size }, solid: [size * 0.7, size * 0.7], gap: size + 4, hp: 1800 }; };
const tank = (k: number): Omit<Landmark, 'at'> => { const size = 5 + k * 3; return { part: 'tank', params: { size, height: 7 + k * 5 }, solid: [size * 0.8, size * 0.8], gap: size + 2, hp: 700 }; };
const silo = (k: number): Omit<Landmark, 'at'> => { const height = 13 + k * 8; return { part: 'silo', params: { height, count: 2 + floor(k * 3) }, solid: [4, 4], gap: 8, hp: 800 }; };
const dish = (k: number): Omit<Landmark, 'at'> => { const size = 7 + k * 6; return { part: 'dish', turn: k * 360, params: { size }, solid: [size * 0.3, size * 0.3], gap: size + 1, hp: 900 }; };
const turbine = (k: number): Omit<Landmark, 'at'> => ({ part: 'turbine', turn: 40 + k * 30, params: { height: 26 + k * 12 }, solid: [0.8, 0.8], gap: 6, hp: 700 });

const THEMES: Record<Look, Theme> = {
  dome: { styles: [['office', 'flat'], ['flat', 'slab'], ['flat', 'house']], tall: [8, 20], low: [4, 9], lot: 10, run: [2, 1], fill: 0.74, marks: [habitat, habitat, habitat, (k) => tower('gherkin', 30 + k * 16, 10, { look: 'gherkin' }), habitat, tank, dish] },
  frontier: { styles: [['brick', 'house', 'flat'], ['house', 'shack'], ['house', 'shack']], tall: [6, 13], low: [4, 7], lot: 9, run: [2, 2], fill: 0.62, marks: [tank, silo, () => tower('clock', 14, 5, { look: 'brick' }), turbine, tank] },
  neon: { styles: [['neon', 'glass', 'slab'], ['slab', 'neon', 'neon'], ['slab', 'flat', 'neon']], tall: [24, 54], low: [15, 32], lot: 10, run: [2, 1], fill: 0.95, marks: [(k) => tower('facet', 64 + k * 24, 14), (k) => tower('freedom', 78 + k * 18, 16), (k) => tower('gherkin', 58 + k * 20, 13, { look: 'straight' }), (k) => tower('pyramid', 60 + k * 16, 17, { look: 'shard' }), () => ({ part: 'tocho', params: { height: 58 }, solid: [10, 5], gap: 14, hp: 3600 })] },
  glass: { styles: [['glass'], ['glass', 'office'], ['office', 'flat', 'slab']], tall: [30, 62], low: [12, 26], lot: 12, run: [1, 1], fill: 0.88, marks: [(k) => tower('pyramid', 74 + k * 16, 18, { look: 'shard' }), (k) => tower('facet', 66 + k * 20, 14), (k) => tower('gherkin', 48 + k * 20, 14, { look: 'gherkin' }), (k) => tower('spire', 56 + k * 20, 11, { look: 'plain' }), habitat] },
  deco: { styles: [['deco', 'office'], ['deco', 'brick'], ['brick', 'terrace', 'house']], tall: [18, 40], low: [8, 17], lot: 11, run: [2, 1], fill: 0.86, marks: [(k) => tower('spire', 54 + k * 22, 12, { look: 'plain' }), () => ({ part: 'dome', params: { width: 16, height: 25, towers: 4, look: 'white' }, solid: [7, 8], gap: 14, hp: 2600 }), () => tower('clock', 28, 5, { look: 'gothic' }), () => ({ part: 'arch', params: { height: 17, width: 16 }, solid: [8, 4], gap: 15, hp: 2600 })] },
  slum: { styles: [['shack', 'slab', 'neon'], ['shack', 'flat'], ['shack']], tall: [9, 24], low: [5, 9], lot: 6.8, run: [4, 3], fill: 0.88, marks: [tank, (k) => tower('lattice', 38 + k * 18, 9, { look: 'sutro' }), tank, silo] },
};

/** A town on a new world: rings of streets around the landing pad, with avenues that lead out of it. */
export function colony(seed: string, o: { style: Look; size: number; dishes?: number }): City {
  const { rng, span, pick } = dice(seed), t = THEMES[o.style], R = 250 * o.size, spokes = 5 + floor(rng() * 3), start = rng() * 360, step = 360 / spokes, bearing = (i: number) => start + i * step;
  const inner = Math.max(84, R * 0.42), rings = [38, inner, Math.max(inner + 46, R * 0.78), Math.max(inner + 80, R * 1.25)] as const, districts: District[] = [], landmarks: Landmark[] = [], parks: { area: Area; trees: number; palms?: boolean }[] = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i < spokes; i++) {
    const [from, to] = [bearing(i), bearing(i + 1)], mid = (from + to) / 2, green = k > 0 && rng() < 0.12;
    if (green) { parks.push({ area: blob(rng, at(mid, (rings[k]! + rings[k + 1]!) / 2), 24), trees: 14 }); }
    const tall = k === 0 ? t.tall : k === 1 ? [(t.tall[0] + t.low[0]) / 2, (t.tall[1] + t.low[1]) / 2] as const : t.low;
    districts.push({ area: wedge(from, to, rings[k]!, rings[k + 1]!), turn: mid + (rng() < 0.3 ? 45 : 0), lot: [t.lot, t.lot], run: t.run, street: [8.5, 8], style: t.styles[k]!, height: tall, fill: t.fill * (k === 2 ? 0.75 : 1) });
  }
  // One thing to remember in each quarter of the town, on a crossing of a ring and the middle between two avenues.
  const marks = Math.min(spokes, 3 + floor(o.size * 4));
  for (let i = 0; i < marks; i++) landmarks.push({ at: at(bearing(i) + step * span(0.4, 0.6), i % 2 ? inner * span(0.78, 0.94) : span(rings[1] + 22, rings[2] - 4)), turn: rng() * 360, ...t.marks[i % t.marks.length]!(rng()) });
  for (let i = 0; i < (o.dishes ?? 0); i++) landmarks.push({ at: at(start + i * 27 + 8, span(150, 195)), ...dish(rng()) });
  const river = o.style !== 'dome' && rng() < 0.4, bend = start + step / 2;
  return {
    relief: span(0.8, 1.8), rim: span(0.05, 0.3), districts, landmarks, parks,
    ...(river ? { rivers: [{ path: [at(bend - 62, 330), at(bend - 40, 150), at(bend, 104), at(bend + 44, 160), at(bend + 70, 330)], width: span(14, 24) }], boats: 6 } : {}),
    avenues: [...Array.from({ length: spokes }, (_, i) => ({ path: [at(bearing(i), 34), at(bearing(i) + span(-4, 4), R * 0.7), at(bearing(i) + span(-8, 8), Math.max(R * 1.15, 200))], width: 12 })), { path: ring(rings[1]), width: 11 }, { path: ring(rings[2], 26), width: 10 }],
    hills: [{ path: [at(rng() * 360, 290)], reach: 70, height: span(14, 40) }],
    scatter: { rock: 26, ribs: 5, crystal: 12 }, ...(pick([0, 1]) ? {} : { woods: 40 }),
  };
}

/** Land that is worked with machines: fields to the horizon, a few barns, and roads as straight as a ruler. */
export function farm(seed: string, o: { look: Field['look'] | 'glass'; silos: number; crop?: Field['crop']; mills?: number }): City {
  const { rng, span, pick } = dice(seed), turn = span(-40, 40), a = turn * RAD, tilt = (e: number, n: number): Spot => [e * cos(a) + n * sin(a), n * cos(a) - e * sin(a)];
  const pivot = o.look === 'pivot', [w, d] = pivot ? [96, 96] : o.look === 'orchard' ? [74, 64] : [88, 66], crop = o.crop ?? (o.look === 'paddy' ? 'trim' : undefined), fields: Field[] = [], landmarks: Landmark[] = [], districts: District[] = [], yards: Spot[] = [];
  const cells: { e: number; n: number }[] = [];
  for (let i = -3; i <= 3; i++) for (let j = -4; j <= 4; j++) { const e = i * w, n = (j + (i & 1) * (pivot ? 0.5 : 0)) * d; if (hypot(e, n) < 330 && hypot(e, n) > (pivot ? 80 : 66)) cells.push({ e, n }); }
  // Three farmyards, not too close to each other.
  for (let i = 0; i < 3; i++) { const near = cells.filter(({ e, n }) => hypot(e, n) < 200 && yards.every((y) => hypot(y[0] - e, y[1] - n) > 130)), c = near[floor(rng() * near.length)]; if (c) { yards.push([c.e, c.n]); cells.splice(cells.indexOf(c), 1); } }
  let silos = o.silos;
  yards.forEach(([e, n], i) => {
    const barn = span(0.2, 1);
    landmarks.push({ part: 'barn', at: tilt(e - 16, n + 6), turn: turn + pick([0, 90]), params: { size: 11 + barn * 5 }, solid: [4.5 + barn * 2, 7 + barn * 3], gap: 14, hp: 900 });
    for (let k = 0; k < Math.ceil(silos / (3 - i)); k++) landmarks.push({ at: tilt(e + 6 + k * 13, n - 14 + (k % 2) * 6), ...silo(rng()) });
    silos -= Math.ceil(silos / (3 - i));
    if (i === 0) landmarks.push({ at: tilt(e + 24, n + 20), ...tank(rng()) });
    districts.push({ area: ([[-38, 14], [36, 14], [36, 32], [-38, 32]] as const).map(([x, y]) => tilt(e + x, n + y)), turn, lot: [9, 9], run: [2, 1], street: [6, 5], style: ['house', 'shack'], height: [4, 7], fill: 0.62 });
  });
  for (const { e, n } of cells) {
    if (o.look === 'glass' && rng() < 0.62) { for (const s of [-1, 0, 1]) landmarks.push({ part: 'greenhouse', at: tilt(e + s * 25, n), turn, params: { length: 46, height: 5 }, solid: [8, 23], gap: 12, hp: 420 }); continue; }
    const look = o.look === 'glass' ? 'rows' : rng() < 0.16 ? pick(['rows', 'orchard'] as const) : o.look;
    fields.push({ at: tilt(e, n), size: look === 'pivot' ? [86, 86] : [w - 8, d - 8], turn, look, crop: crop ?? pick(['trim', 'gold', 'trim', 'tertiary'] as const) });
  }
  for (let i = 0; i < (o.mills ?? 2); i++) landmarks.push({ at: at(i * (360 / (o.mills ?? 2)) + span(0, 30), span(95, 190)), ...(o.mills ? turbine(rng()) : { part: 'windmill', turn: turn + 180, params: { height: 14 }, solid: [2.4, 2.4], gap: 7, hp: 600 }) });
  const long = 340, lane = (e: number): Area => [tilt(e, -long), tilt(e, 0), tilt(e, long)];
  return {
    relief: 0.55, rim: 0.05, districts, landmarks, fields,
    avenues: [{ path: lane(-w / 2), width: 7 }, { path: lane(w * 1.5), width: 6 }, { path: [tilt(-long, d / 2), tilt(0, d / 2), tilt(long, d / 2)], width: 7 }],
    ...(o.look === 'paddy' ? { rivers: [{ path: [at(turn + 80, 330), at(turn + 70, 190), at(turn + 110, 150), at(turn + 170, 330)], width: 16 }], boats: 4 } : {}),
    hills: o.look === 'paddy' ? [{ path: [at(turn + 200, 250), at(turn + 260, 260)], reach: 110, height: 30 }] : [],
    scatter: { rock: 6, ribs: 3, crystal: 8 }, woods: 30,
  };
}

/** Holes in the ground, and what digs them. */
export function mine(seed: string): City {
  const { rng, span } = dice(seed), start = rng() * 360, pits = [0, 1, 2].map((i) => ({ p: at(start + i * 120 + span(-20, 20), span(128, 160)), r: span(48, 66), deep: span(16, 30) })), landmarks: Landmark[] = [];
  for (const { p: [e, n], r } of pits) for (let i = 0; i < 3; i++) { const [x, y] = at(rng() * 360, r + 13); landmarks.push({ part: i ? 'derrick' : 'crane', at: [e + x, n + y], turn: rng() * 360, params: { height: i ? span(20, 32) : span(28, 38) }, solid: i ? [2.6, 2.6] : [1.6, 1.6], gap: 9, hp: 1100 }); }
  for (let i = 0; i < 6; i++) landmarks.push({ at: at(start + 60 + (i % 3) * 120 + span(-16, 16), i < 3 ? span(62, 84) : span(100, 170)), ...(i % 2 ? tank(rng()) : silo(rng())) });
  return {
    relief: 2.2, rim: span(0.2, 0.45), pit: true, landmarks,
    // One step after the other, down to where the money is.
    hills: pits.flatMap(({ p, r, deep }) => [1, 0.72, 0.46].map((k) => ({ path: [p], reach: r * k, height: -deep / 3, steep: true }))),
    districts: [0, 1, 2].map((i) => ({ area: wedge(start + 36 + i * 120, start + 84 + i * 120, 44, 118), turn: start + 60 + i * 120, lot: [10, 11] as const, run: [2, 1] as const, street: [10, 9] as const, style: ['office', 'shack', 'brick'] as const, height: [4, 11] as const, fill: 0.5 })),
    avenues: [...pits.map(({ p }) => ({ path: [at(Math.atan2(p[0], p[1]) / RAD, 34), [p[0] * 0.58, p[1] * 0.58] as Spot], width: 13 })), { path: ring(98), width: 11 }, { path: [at(start + 60, 34), at(start + 60, 330)], width: 12 }],
    scatter: { rock: 60, ribs: 4, crystal: 24 },
  };
}

/** A coast with quays, cranes and tanks, and something offshore. */
export function port(seed: string, o: { silos: number; style?: Look }): City {
  const { rng, span } = dice(seed), sea = rng() * 360, a = sea * RAD, tilt = (e: number, n: number): Spot => [e * cos(a) + n * sin(a), n * cos(a) - e * sin(a)], t = THEMES[o.style ?? 'frontier'], landmarks: Landmark[] = [];
  // North on this map is the sea, until all of it is turned.
  const shore: Area = [[-far, -far], [-far, 40], [-230, 66], [-150, 58], [-120, 92], [-70, 96], [-66, 54], [-20, 52], [-16, 118], [16, 118], [20, 52], [64, 54], [70, 100], [118, 96], [140, 60], [220, 74], [far, 30], [far, -far]].map(([e, n]) => tilt(e!, n!));
  for (const [i, e] of [-108, -84, 84, 106].entries()) landmarks.push({ part: 'crane', at: tilt(e, 82), turn: sea + (i % 2) * 180, params: { height: span(30, 38) }, solid: [1.6, 1.6], gap: 8, hp: 1200 });
  for (let i = 0; i < o.silos; i++) landmarks.push({ at: tilt(-190 + (i % 4) * 26, 30 - floor(i / 4) * 26), ...tank(rng()) });
  for (let i = 0; i < 3; i++) landmarks.push({ at: tilt(span(-60, 60) + (i - 1) * 90, span(-70, -130)), turn: rng() * 360, ...t.marks[i % t.marks.length]!(rng()) });
  landmarks.push({ part: 'gherkin', at: tilt(0, 108), params: { height: 19, width: 5, look: 'coit' }, solid: [2, 2], gap: 7, hp: 900 });
  const isles = [tilt(-170, 170), tilt(60, 210), tilt(210, 150)], area = (w: number, s: number, e: number, n: number): Area => [[w, s], [e, s], [e, n], [w, n]].map(([x, y]) => tilt(x!, y!));
  return {
    land: [shore, ...isles.map((p) => blob(rng, p, span(26, 44)))], relief: 1.2, rim: 0.12, landmarks, boats: 22,
    hills: [...isles.map((p) => ({ path: [p], reach: 34, height: span(6, 16) })), { path: [tilt(-170, -250), tilt(130, -270)], reach: 90, height: span(24, 52) }],
    districts: [
      { area: area(-230, -36, -36, 50), turn: sea, lot: [14, 12], run: [1, 2], street: [10, 9], style: ['brick', 'office'], height: [6, 13], fill: 0.72 }, { area: area(36, -36, 230, 50), turn: sea, lot: [13, 12], run: [1, 2], street: [10, 9], style: ['brick', 'flat'], height: [6, 12], fill: 0.72 },
      { area: area(-210, -230, 210, -36), turn: sea + 8, lot: [t.lot, t.lot], run: t.run, street: [9, 8], style: t.styles[1]!, height: t.low, peak: [tilt(0, -100), 90, t.tall[1] * 0.5], fill: t.fill },
    ],
    avenues: [{ path: [tilt(-300, 44), tilt(-140, 44), tilt(0, 44), tilt(140, 44), tilt(300, 40)], width: 12 }, { path: [tilt(0, 34), tilt(0, 112)], width: 10 }, { path: [tilt(0, -34), tilt(6, -160), tilt(-10, -330)], width: 13 }],
    parks: [{ area: blob(rng, tilt(120, -90), 22), trees: 12 }], sand: [[[-far, 40], [-230, 66], [-150, 58], [-150, 40], [-far, 12]].map(([e, n]) => tilt(e!, n!))], scatter: { rock: 14, ribs: 4, crystal: 10 },
  };
}

/** Somebody lost here. */
export function ruin(seed: string, o: { drowned?: boolean } = {}): City {
  const { rng, span, pick } = dice(seed), was = colony(seed, { style: pick(['deco', 'glass', 'neon'] as const), size: 0.95 });
  const pools = o.drowned ? [0, 1, 2, 3].map((i) => blob(rng, at(i * 90 + span(0, 50), span(90, 200)), span(34, 58))) : [];
  return { ...was, relief: 2.4, ruined: 0.58, lakes: pools, parks: [], hills: [...(was.hills ?? []), { path: [at(rng() * 360, span(110, 160))], reach: 46, height: 11 }], districts: was.districts.map((d) => ({ ...d, height: [d.height[0] * 0.6, d.height[1] * 0.66] as const, fill: 0.72 })), scatter: { rock: 40, ribs: 16, crystal: 46 }, woods: 60, boats: o.drowned ? 5 : 0 };
}

/** Where they breed. */
export function nest(seed: string): City {
  const { rng, span } = dice(seed), start = rng() * 360, landmarks: Landmark[] = [];
  for (let i = 0; i < 17; i++) { const k = rng(), height = 16 + k * 34; landmarks.push({ part: 'spike', at: at(start + i * 137.5, 56 + 38 * sqrt(i)), turn: rng() * 360, params: { height, lean: span(0.1, 0.7) }, solid: [height * 0.09, height * 0.09], gap: 8, hp: 900 + height * 30 }); }
  for (let i = 0; i < 5; i++) { const size = span(4, 7); landmarks.push({ part: 'pod', at: at(start + 40 + i * 72, span(66, 150)), turn: rng() * 360, params: { size }, solid: [size * 0.8, size * 0.8], gap: size + 5, hp: 900 }); }
  return {
    relief: 3.4, rim: 0.55, pit: true, districts: [], landmarks, hills: [{ path: [at(start, 170), at(start + 70, 190)], reach: 60, height: 34 }, { path: [at(start + 190, 130)], reach: 54, height: -16 }, { path: [at(start + 250, 180)], reach: 60, height: 26 }],
    scatter: { rock: 30, ribs: 34, crystal: 60, vent: 16 }, woods: 160,
  };
}

/** Nothing but the land. */
export function wild(seed: string, o: { trees?: number; rocks?: number; bones?: number; crystals?: number; shrooms?: number; vents?: number; relief: number; river?: boolean; pit?: boolean }): City {
  const { rng, span } = dice(seed), start = rng() * 360, ridge = (b: number) => ({ path: [at(b, span(120, 170)), at(b + span(24, 50), span(150, 220))], reach: span(40, 66), height: span(12, 36) });
  return {
    relief: o.relief, rim: span(0.15, 0.5), districts: [], landmarks: [], ...(o.pit ? { pit: true } : {}),
    hills: [ridge(start), ridge(start + 130), ridge(start + 230), ...(o.pit ? [{ path: [at(start + 180, 120)], reach: 74, height: -20 }] : [])],
    ...(o.river ? { rivers: [{ path: [at(start + 20, 340), at(start + 40, 170), at(start + 80, 96), at(start + 130, 150), at(start + 170, 340)], width: span(18, 28) }] } : {}),
    scatter: { rock: o.rocks ?? 24, ribs: o.bones ?? 5, crystal: o.crystals ?? 10, shroom: o.shrooms ?? 0, vent: o.vents ?? 0 }, woods: (o.trees ?? 0) * 3,
  };
}

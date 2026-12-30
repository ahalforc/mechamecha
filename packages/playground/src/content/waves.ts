import type { Craft } from '../roster.ts';
import type { Species } from './wildlife.ts';

type Id = Species['id'];
/** How many machines of each kind are on the field when a wave starts. */
export type Crew = Record<Craft, number>;
export const crewOf = (crafts: readonly Craft[]): Crew => { const c: Crew = { mecha: 0, dreadmech: 0, animech: 0, exo: 0, dreadnought: 0, swarm: 0 }; for (const x of crafts) c[x]++; return c; };
/** Two monsters for each kind of machine, a small one and a big one: what one costs, and the wave it first shows up in. */
const PREY: Record<Craft, readonly (readonly [id: Id, cost: number, from: number])[]> = {
  exo: [['flicker', 1.7, 1], ['wraith', 1.8, 2]],
  mecha: [['scarab', 3, 1], ['brute', 9, 4]],
  animech: [['jackal', 1.8, 1], ['razorback', 9, 4]],
  dreadnought: [['spitter', 2, 1], ['rampart', 13, 4]],
  swarm: [['skitter', 1, 1], ['hive', 4.5, 3]],
  dreadmech: [['cairn', 4, 1], ['menhir', 13, 4]],
};
const CRAFTS = Object.keys(PREY) as Craft[];
/** Share of a wave that is there for the machines on the field. The rest is a bit of everything. */
const SUITED = 0.46;
export interface Wave {
  n: number;
  /** How many kaiju that nobody has met before. Every fifth wave has some, and one more after every ten waves. */
  kaiju: number;
  /** One of the two big ones from the old days, halfway between two kaiju. */
  heavy: Id | null;
  list: Id[];
  /** How many may be out at the same time. */
  crowd: number;
}

/** More players meet more monsters, but not so many more that a newcomer drowns. */
export const crewFactor = (players: number) => 1 + (Math.max(1, players) - 1) * 0.45;
/** A big one has to last for all of them, so it gets almost as much more as there are players. */
export const bossFactor = (players: number) => 1 + (Math.max(1, players) - 1) * 0.75;

/** The most kaiju at once. Whoever brings down that many starts over at the first wave. */
export const MOST_KAIJU = 10, LAST_WAVE = MOST_KAIJU * 10;
export const isKaijuWave = (n: number) => n > 0 && n % 5 === 0;
/** Waves until the next kaiju, 0 for a wave that has one. */
export const wavesToKaiju = (n: number) => (5 - (n % 5)) % 5;
/** Kaiju in wave `n`: one up to wave 10, two up to wave 20, and so on. */
export const kaijuIn = (n: number) => (isKaijuWave(n) ? Math.min(MOST_KAIJU, Math.ceil(n / 10)) : 0);
export const waveAfter = (n: number) => (n >= LAST_WAVE ? 1 : n + 1);
/** Integrity of each one in a pack, compared to one that comes alone. Ten of them take about two and a half times as long as one, not ten times. */
export const packShare = (pack: number) => pack ** -0.6;
/** How many of a pack may attack at the same time. The others circle and wait. */
export const packBites = (pack: number, players: number) => Math.min(pack, 1 + Math.floor(pack / 4) + Math.ceil(players / 2));

export function waveOf(n: number, crew: Crew): Wave {
  const list: Id[] = [], players = CRAFTS.reduce((sum, c) => sum + crew[c], 0), k = Math.min(4, crewFactor(players)), size = Math.min(n, 15) + Math.min(45, Math.max(0, n - 15)) * 0.25;
  const add = (id: Id, count: number) => { for (let i = 0; i < Math.round(count); i++) list.push(id); };
  const kaiju = kaijuIn(n), heavy: Id | null = n > 5 && n % 5 === 3 ? (n % 10 === 3 ? 'wyrm' : 'colossus') : null;
  // A big one gets company: enough to be a nuisance.
  const budget = (kaiju ? (3 + size * 0.7) * packShare(kaiju) : heavy ? 6 + size * 0.7 : 11 + (size - 1) * 4.8) * k;
  // Of what suits nobody here one class sits out each time. Six kinds of guest at once would leave no room for a big one.
  const absent = CRAFTS.filter((c) => !crew[c]), away = absent.length > 3 ? absent[(n + Math.floor(n / 5)) % absent.length] : null, guests = CRAFTS.length - (away ? 1 : 0);
  for (const [nth, c] of CRAFTS.entries()) {
    if (c === away) continue;
    const here = crew[c] > 0, share = players ? (1 - SUITED) / guests + (SUITED * crew[c]) / players : 1 / guests, open = PREY[c].filter(([, , from]) => n >= from && (!(kaiju || heavy) || from < 4));
    // The small one of each pair comes along whenever somebody is there who is made for it. From the fourth wave the big one does, too.
    if (here) open.forEach(([id, cost], i) => add(id, Math.max(!i || !kaiju ? 1 : 0, (budget * share) / open.length / cost)));
    // Of what suits nobody here there is one kind at a time, the big one if there is room for it.
    else { const one = open[(n + nth) % open.length]!, [id, cost] = budget * share >= one[1] ? one : open[0]!; add(id, (budget * share) / cost); }
  }
  if (!list.length) add('skitter', 2);
  // Mixed, the same way every time.
  const mixed = list.map((id, i) => ({ id, k: (i * 0.618034) % 1 })).sort((a, b) => a.k - b.k).map((x) => x.id);
  return { n, kaiju, heavy, list: heavy ? [heavy, ...mixed] : mixed, crowd: Math.min(30, Math.round((7 + size) * Math.sqrt(k)) + kaiju) };
}

/** Monsters get tougher from wave to wave. The battle never ends, so this has to flatten out. */
export const toughness = (n: number) => 1 + (Math.min(n, 15) - 1) * 0.05 + Math.max(0, n - 15) * 0.012;
/** The same for how much they hurt. */
export const ferocity = (n: number) => 1 + (Math.min(n, 15) - 1) * 0.025 + Math.max(0, n - 15) * 0.004;

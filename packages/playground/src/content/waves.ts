import type { Species } from './wildlife.ts';

type Id = Species['id'];
/** Who is on the field when a wave starts. Everything that flies counts as a ship. */
export interface Crew { mechs: number; ships: number }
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

export function waveOf(n: number, { mechs, ships }: Crew): Wave {
  const list: Id[] = [], players = mechs + ships, k = Math.min(4, crewFactor(players)), size = Math.min(n, 15) + Math.min(45, Math.max(0, n - 15)) * 0.25;
  /** What has to bite cannot reach a ship. So ships draw what flies and what shoots, and mechs the rest. */
  const air = players ? ships / players : 0.3, ground = 1 - air * 0.75, sky = 1 + air * 0.5;
  const add = (id: Id, count: number) => { for (let i = 0; i < Math.floor(count + 1e-9); i++) list.push(id); };
  const kaiju = kaijuIn(n), heavy: Id | null = n > 5 && n % 5 === 3 ? (n % 10 === 3 ? 'wyrm' : 'colossus') : null;
  if (kaiju || heavy) {
    // Company for the big one: enough to be a nuisance.
    const few = kaiju ? packShare(kaiju) : 1;
    add('skitter', (1 + size * 0.3) * k * ground * few);
    add('wraith', (n > 5 ? 1 + size * 0.15 : 1) * k * sky * few);
    if (heavy) add('spitter', 2 * k);
  } else {
    add('skitter', (5 + size * 1.1) * k * ground);
    add('spitter', n < 2 ? 0 : (1 + size * 0.4) * k);
    add('wraith', n < 2 ? air * 4 : (1 + (size - 2) * 0.6) * k * sky);
    // Rounding must not take the only one from a lone mech among ships.
    add('brute', n < 4 ? 0 : Math.max(mechs ? 1 : 0, (1 + (size - 4) * 0.25) * k * ground));
  }
  if (!list.length) add('wraith', 3);
  // Mixed, the same way every time.
  const mixed = list.map((id, i) => ({ id, k: (i * 0.618034) % 1 })).sort((a, b) => a.k - b.k).map((x) => x.id);
  return { n, kaiju, heavy, list: heavy ? [heavy, ...mixed] : mixed, crowd: Math.min(30, Math.round((7 + size) * Math.sqrt(k)) + kaiju) };
}

/** Monsters get tougher from wave to wave. The battle never ends, so this has to flatten out. */
export const toughness = (n: number) => 1 + (Math.min(n, 15) - 1) * 0.05 + Math.max(0, n - 15) * 0.012;
/** The same for how much they hurt. */
export const ferocity = (n: number) => 1 + (Math.min(n, 15) - 1) * 0.025 + Math.max(0, n - 15) * 0.004;

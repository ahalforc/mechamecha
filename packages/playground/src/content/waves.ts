import type { Species } from './wildlife.ts';

type Id = Species['id'];
/** Who is on the field when a wave starts. */
export interface Crew { mechs: number; ships: number }
export interface Wave {
  n: number;
  /** Every fifth wave brings a kaiju that nobody has met before. */
  kaiju: boolean;
  /** One of the two big ones from the old days, halfway between two kaiju. */
  heavy: Id | null;
  list: Id[];
  /** How many may be out at the same time. */
  crowd: number;
}

/** More players meet more monsters, but not so many more that a newcomer drowns. */
export const crewFactor = (players: number) => 1 + (Math.max(1, players) - 1) * 0.45;

export const isKaijuWave = (n: number) => n > 0 && n % 5 === 0;
/** Waves until the next kaiju, 0 for a wave that has one. */
export const wavesToKaiju = (n: number) => (5 - (n % 5)) % 5;

export function waveOf(n: number, { mechs, ships }: Crew): Wave {
  const list: Id[] = [], players = mechs + ships, k = Math.min(4, crewFactor(players)), size = Math.min(n, 15) + Math.max(0, n - 15) * 0.25;
  /** What has to bite cannot reach a ship. So ships draw what flies and what shoots, and mechs the rest. */
  const air = players ? ships / players : 0.3, ground = 1 - air * 0.75, sky = 1 + air * 0.5;
  const add = (id: Id, count: number) => { for (let i = 0; i < Math.floor(count + 1e-9); i++) list.push(id); };
  const kaiju = isKaijuWave(n), heavy: Id | null = n > 5 && n % 5 === 3 ? (n % 10 === 3 ? 'wyrm' : 'colossus') : null;
  if (kaiju || heavy) {
    // Company for the big one: enough to be a nuisance.
    add('skitter', (1 + size * 0.3) * k * ground);
    add('wraith', (n > 5 ? 1 + size * 0.15 : 1) * k * sky);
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
  return { n, kaiju, heavy, list: heavy ? [heavy, ...mixed] : mixed, crowd: Math.min(30, Math.round((7 + size) * Math.sqrt(k))) };
}

/** Monsters get tougher from wave to wave. The battle never ends, so this has to flatten out. */
export const toughness = (n: number) => 1 + (Math.min(n, 15) - 1) * 0.06 + Math.max(0, n - 15) * 0.012;
/** The same for how much they hurt. */
export const ferocity = (n: number) => 1 + (Math.min(n, 15) - 1) * 0.025 + Math.max(0, n - 15) * 0.004;

import type { Craft } from '../roster.ts';
import type { Species } from './wildlife.ts';

type Id = Species['id'];
export interface Wave { n: number; boss: Id | null; list: Id[]; /** How many may be out at the same time. */ crowd: number }

/** Every fifth wave is a boss, the two take turns. A ship meets the wyrm first, since that one comes up to it. */
export function waveOf(n: number, craft: Craft): Wave {
  const ship = craft === 'dreadnought', list: Id[] = [], add = (id: Id, count: number) => { for (let i = 0; i < Math.floor(count); i++) list.push(id); };
  const boss: Id | null = n % 5 ? null : (n % 10 === 5) === ship ? 'wyrm' : 'colossus';
  if (ship) {
    // Nothing that has to bite can reach a ship, so it gets what flies and what shoots.
    if (boss) { list.push(boss); add('wraith', 1 + n * 0.4); if (n > 10) add('spitter', 3); } else { add('wraith', 4 + n * 1.2); add('spitter', n < 2 ? 0 : 1 + n * 0.8); }
  } else if (boss) { list.push(boss); add('skitter', 2 + n * 0.4); if (n > 5) add('wraith', n * 0.25); if (n > 10) add('brute', 1); }
  else {
    add('skitter', 5 + n * 1.3);
    add('spitter', n < 2 ? 0 : 1 + n * 0.45);
    add('wraith', n < 3 ? 0 : 1 + (n - 2) * 0.7);
    add('brute', n < 4 ? 0 : 1 + (n - 4) * 0.3);
  }
  // The boss comes first and the rest is mixed, the same way every time.
  const rest = boss ? list.slice(1) : list, mixed = rest.map((id, i) => ({ id, k: (i * 0.618034) % 1 })).sort((a, b) => a.k - b.k).map((x) => x.id);
  return { n, boss, list: boss ? [boss, ...mixed] : mixed, crowd: ship ? Math.min(16, 7 + n) : Math.min(16, 7 + n) };
}

/** Monsters get tougher from wave to wave. */
export const toughness = (n: number) => 1 + (n - 1) * 0.07;

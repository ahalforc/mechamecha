import { PartRegistry, resolve, type Livery, type PartDef } from '#engine';
import { brute } from '../monsters/brute.ts';
import { colossus } from '../monsters/colossus.ts';
import { skitter } from '../monsters/skitter.ts';
import { spitter } from '../monsters/spitter.ts';
import { wraith } from '../monsters/wraith.ts';
import { wyrm } from '../monsters/wyrm.ts';

/** A ball that can be hit. It rides on the joint `on`, `at` is measured from there. A `weak` one takes double. */
export interface HitBall { on: string; at: readonly [number, number, number]; r: number; weak?: boolean }

/** What the rules need to know about anything that fights the players. */
export interface Kind {
  id: string;
  name: string;
  jp: string;
  hp: number;
  speed: number;
  /** Room it takes up on the ground. */
  radius: number;
  /** Height of its middle, where homing shots go. */
  middle: number;
  score: number;
  /** Chance of leaving a repair cell behind. */
  drop: number;
  flies?: boolean;
  boss?: boolean;
  /** How hard it is to push around. */
  mass: number;
}

/** A monster with a model of its own. The kaiju are not in here, see `kaiju.ts`. */
export interface Species extends Kind {
  id: 'skitter' | 'spitter' | 'wraith' | 'brute' | 'colossus' | 'wyrm';
  part: PartDef;
  livery: Livery;
  hits: readonly HitBall[];
}

const hide = (primary: string, secondary: string, tertiary: string, white: string, glow: string, shadow: string): Livery => ({
  colors: { primary, secondary, tertiary, white, trim: white, frame: secondary, joint: secondary, steel: white, dark: '#0f0c14', gold: tertiary, glass: '#101018', glow, energy: glow, heat: glow, hazard: glow, light: glow },
  pattern: 'none', patternAmount: 0, circuit: 0, wear: 0.3, grime: 0.4, shadow,
});

export const wildlife: readonly Species[] = [
  {
    id: 'skitter', name: 'SKITTER', jp: '走虫', part: skitter, livery: hide('#4a3a6e', '#231b33', '#7d4a86', '#d8cfc0', '#ff4fa0', '#120a30'),
    hp: 70, speed: 15, radius: 1.5, middle: 1.6, score: 50, drop: 0.07, mass: 1, hits: [{ on: 'pitch', at: [0, 0.2, 0.1], r: 1.5 }],
  },
  {
    id: 'spitter', name: 'SPITTER', jp: '吐酸', part: spitter, livery: hide('#4d6340', '#28331f', '#8a8a48', '#dcd6b8', '#b4ff3c', '#0c2038'),
    hp: 190, speed: 5, radius: 2.2, middle: 2.6, score: 120, drop: 0.16, mass: 4, hits: [{ on: 'pitch', at: [0, 0.2, -0.2], r: 1.9 }, { on: 'aim', at: [0, 0, 1], r: 0.9 }],
  },
  {
    id: 'wraith', name: 'WRAITH', jp: '影鱏', part: wraith, livery: hide('#2f4a78', '#161f38', '#4f7ba0', '#cfe0e6', '#4fd8ff', '#0a0c34'),
    hp: 120, speed: 22, radius: 2.4, middle: 0, score: 100, drop: 0.12, flies: true, mass: 1.5, hits: [{ on: 'pitch', at: [0, 0, 0.2], r: 2.0 }],
  },
  {
    id: 'brute', name: 'BRUTE', jp: '剛獣', part: brute, livery: hide('#7a4038', '#33211f', '#a86f4a', '#e0d2b6', '#ff8a2c', '#1c0c34'),
    hp: 1100, speed: 9, radius: 3.4, middle: 5, score: 600, drop: 0.8, mass: 18,
    hits: [{ on: 'pitch', at: [0, 1.8, 0.4], r: 2.7 }, { on: 'head', at: [0, 0, 0.4], r: 1.1, weak: true }, { on: 'elbowL', at: [0, -1.9, 0], r: 1.3 }, { on: 'elbowR', at: [0, -1.9, 0], r: 1.3 }],
  },
  {
    id: 'colossus', name: 'COLOSSUS', jp: '巨神獣', part: colossus, livery: hide('#3a4654', '#1b2128', '#6a6250', '#d9d2ba', '#38e0ff', '#0c0e32'),
    hp: 9000, speed: 6, radius: 7, middle: 14, score: 8000, drop: 1, boss: true, mass: 400,
    hits: [{ on: 'pitch', at: [0, 1, 0.4], r: 4.4 }, { on: 'pitch', at: [0, 6, 1.6], r: 4.4 }, { on: 'pitch', at: [0, 5.1, 5], r: 1.8, weak: true }, { on: 'head', at: [0, 0.2, 1], r: 2.4, weak: true }, { on: 'kneeL', at: [0, -1.4, 0], r: 2.2 }, { on: 'kneeR', at: [0, -1.4, 0], r: 2.2 }, { on: 't2', at: [0, 0, -1], r: 2 }],
  },
  {
    id: 'wyrm', name: 'WYRM', jp: '天竜', part: wyrm, livery: hide('#8a2f3a', '#2b1822', '#c08a48', '#efe2c4', '#ffd24a', '#200c3c'),
    hp: 8000, speed: 24, radius: 5, middle: 0, score: 9000, drop: 1, flies: true, boss: true, mass: 300,
    hits: [{ on: 'head', at: [0, 0.2, 1.6], r: 2.5, weak: true }, ...[0, 2, 4, 6, 8, 10, 12, 14].map((i) => ({ on: `t${i}`, at: [0, 0, -1.6] as const, r: 2.3 - i * 0.07 }))],
  },
];

export const species = Object.fromEntries(wildlife.map((s) => [s.id, s])) as Record<Species['id'], Species>;

const registry = new PartRegistry();
for (const s of wildlife) registry.add(s.part);
/** Everything it takes to build one. */
export const modelOf = (s: Species) => ({ registry, root: resolve(registry, { part: s.part.id }) });

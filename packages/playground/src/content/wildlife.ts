import { PartRegistry, resolve, type Livery, type PartDef } from '#engine';
import { brute } from '../monsters/brute.ts';
import { cairn } from '../monsters/cairn.ts';
import { colossus } from '../monsters/colossus.ts';
import { flicker } from '../monsters/flicker.ts';
import { hive } from '../monsters/hive.ts';
import { jackal } from '../monsters/jackal.ts';
import { menhir } from '../monsters/menhir.ts';
import { rampart } from '../monsters/rampart.ts';
import { razorback } from '../monsters/razorback.ts';
import { scarab } from '../monsters/scarab.ts';
import { skitter } from '../monsters/skitter.ts';
import { spitter } from '../monsters/spitter.ts';
import { wraith } from '../monsters/wraith.ts';
import { wyrm } from '../monsters/wyrm.ts';
import type { TraitId } from './matchups.ts';

/** A ball that can be hit. It rides on the joint `on`, `at` is measured from there. A `weak` one takes double. */
export interface HitBall { on: string; at: readonly [number, number, number]; r: number; weak?: boolean }

/** What the rules need to know about anything that fights the players. */
export interface Kind {
  id: string;
  name: string;
  jp: string;
  /** Its class: which machine is made for it, and which ones are not. See `matchups.ts`. */
  trait: TraitId;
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
  id: 'skitter' | 'spitter' | 'wraith' | 'brute' | 'colossus' | 'wyrm' | 'flicker' | 'scarab' | 'rampart' | 'hive' | 'jackal' | 'razorback' | 'cairn' | 'menhir';
  /** For the field guide: what it does. */
  say: string;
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
    trait: 'cluster', say: 'Attacks in packs. Jumps at close range.',
    hp: 80, speed: 15, radius: 1.5, middle: 1.6, score: 50, drop: 0.07, mass: 1, hits: [{ on: 'pitch', at: [0, 0.2, 0.1], r: 1.5 }],
  },
  {
    id: 'spitter', name: 'SPITTER', jp: '吐酸', part: spitter, livery: hide('#4d6340', '#28331f', '#8a8a48', '#dcd6b8', '#b4ff3c', '#0c2038'),
    trait: 'fortress', say: 'Lobs acid from long range. A ring on the ground shows where it lands.',
    hp: 240, speed: 5, radius: 2.2, middle: 2.6, score: 120, drop: 0.16, mass: 4, hits: [{ on: 'pitch', at: [0, 0.2, -0.2], r: 1.9 }, { on: 'aim', at: [0, 0, 1], r: 0.9 }],
  },
  {
    id: 'wraith', name: 'WRAITH', jp: '影鱏', part: wraith, livery: hide('#2f4a78', '#161f38', '#4f7ba0', '#cfe0e6', '#4fd8ff', '#0a0c34'),
    trait: 'nimble', say: 'Circles overhead and dives with three quick shots.',
    hp: 120, speed: 22, radius: 2.4, middle: 0, score: 100, drop: 0.12, flies: true, mass: 1.5, hits: [{ on: 'pitch', at: [0, 0, 0.2], r: 2.0 }],
  },
  {
    id: 'brute', name: 'BRUTE', jp: '剛獣', part: brute, livery: hide('#7a4038', '#33211f', '#a86f4a', '#e0d2b6', '#ff8a2c', '#1c0c34'),
    trait: 'armored', say: 'Slams, charges and throws rocks. The head takes double damage.',
    hp: 1250, speed: 9, radius: 3.4, middle: 5, score: 600, drop: 0.8, mass: 18,
    hits: [{ on: 'pitch', at: [0, 1.8, 0.4], r: 2.7 }, { on: 'head', at: [0, 0, 0.4], r: 1.1, weak: true }, { on: 'elbowL', at: [0, -1.9, 0], r: 1.3 }, { on: 'elbowR', at: [0, -1.9, 0], r: 1.3 }],
  },
  {
    id: 'colossus', name: 'COLOSSUS', jp: '巨神獣', part: colossus, livery: hide('#3a4654', '#1b2128', '#6a6250', '#d9d2ba', '#38e0ff', '#0c0e32'),
    trait: 'fortress', say: 'Boss. Stomps, breathes fire and hatches skitters.',
    hp: 9000, speed: 6, radius: 7, middle: 14, score: 8000, drop: 1, boss: true, mass: 400,
    hits: [{ on: 'pitch', at: [0, 1, 0.4], r: 4.4 }, { on: 'pitch', at: [0, 6, 1.6], r: 4.4 }, { on: 'pitch', at: [0, 5.1, 5], r: 1.8, weak: true }, { on: 'head', at: [0, 0.2, 1], r: 2.4, weak: true }, { on: 'kneeL', at: [0, -1.4, 0], r: 2.2 }, { on: 'kneeR', at: [0, -1.4, 0], r: 2.2 }, { on: 't2', at: [0, 0, -1], r: 2 }],
  },
  {
    id: 'wyrm', name: 'WYRM', jp: '天竜', part: wyrm, livery: hide('#8a2f3a', '#2b1822', '#c08a48', '#efe2c4', '#ffd24a', '#200c3c'),
    trait: 'cluster', say: 'Boss. A long body in many segments. Dives head first.',
    hp: 8000, speed: 24, radius: 5, middle: 0, score: 9000, drop: 1, flies: true, boss: true, mass: 300,
    hits: [{ on: 'head', at: [0, 0.2, 1.6], r: 2.5, weak: true }, ...[0, 2, 4, 6, 8, 10, 12, 14].map((i) => ({ on: `t${i}`, at: [0, 0, -1.6] as const, r: 2.3 - i * 0.07 }))],
  },
  {
    id: 'flicker', name: 'FLICKER', jp: '閃蜻', part: flicker, livery: hide('#2c6a70', '#14282e', '#4fa79a', '#d6efe6', '#7dfff0', '#08202c'),
    trait: 'nimble', say: 'Hovers close, dodges sideways and stings.',
    hp: 110, speed: 30, radius: 1.3, middle: 0, score: 110, drop: 0.12, flies: true, mass: 0.8, hits: [{ on: 'pitch', at: [0, 0.05, 0.2], r: 1.0 }],
  },
  {
    id: 'scarab', name: 'SCARAB', jp: '甲虫', part: scarab, livery: hide('#8a6a2c', '#2e2416', '#c79a48', '#efe0bc', '#ffd05a', '#1c1430'),
    trait: 'armored', say: 'Charges with its ram and knocks you back.',
    hp: 430, speed: 7.5, radius: 2.6, middle: 2.3, score: 260, drop: 0.3, mass: 10, hits: [{ on: 'pitch', at: [0, 0.2, -0.4], r: 2.0 }, { on: 'head', at: [0, 0.2, 1.0], r: 1.5 }],
  },
  {
    id: 'rampart', name: 'RAMPART', jp: '城亀', part: rampart, livery: hide('#5a5f52', '#262a26', '#8c8468', '#dcd8c2', '#ff6a4a', '#10122c'),
    trait: 'fortress', say: 'Does not move. Shells targets from across the map.',
    hp: 2200, speed: 2.6, radius: 6, middle: 5, score: 1100, drop: 1, mass: 60,
    hits: [{ on: 'pitch', at: [0, 0.4, 1.8], r: 3.9 }, { on: 'pitch', at: [0, 0.4, -2.2], r: 3.9 }, { on: 'barrel', at: [0, 0, 2.2], r: 1.7, weak: true }, { on: 'head', at: [0, 0, 1], r: 1.4 }],
  },
  {
    id: 'hive', name: 'HIVE', jp: '蜂巣', part: hive, livery: hide('#6a3f78', '#2a1a34', '#a0609a', '#ecd8e6', '#d98bff', '#160a30'),
    trait: 'cluster', say: 'Drifts toward you and releases a ring of homing spores.',
    hp: 480, speed: 8, radius: 3, middle: -0.4, score: 280, drop: 0.35, flies: true, mass: 7,
    hits: [{ on: 'pitch', at: [0, 0.4, 0], r: 1.4 }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ on: `pod${i}`, at: [0, -1.7, 1] as const, r: 0.95 }))],
  },
  {
    id: 'jackal', name: 'JACKAL', jp: '奔狗', part: jackal, livery: hide('#6d6a62', '#24221f', '#9a8f7a', '#e6dcc4', '#a8f05a', '#10141c'),
    trait: 'feral', say: 'Runs in packs, circles behind you and leaps.',
    hp: 190, speed: 25, radius: 1.8, middle: 2.2, score: 130, drop: 0.14, mass: 2, hits: [{ on: 'pitch', at: [0, 0.1, 0.7], r: 1.5 }, { on: 'pitch', at: [0, 0.1, -1.2], r: 1.1 }, { on: 'head', at: [0, 0.1, 0.8], r: 0.8, weak: true }],
  },
  {
    id: 'razorback', name: 'RAZORBACK', jp: '剃刀猪', part: razorback, livery: hide('#4f5a3c', '#23241c', '#8f7a4a', '#ece0c2', '#c8ff4a', '#141a1c'),
    trait: 'feral', say: 'Charges three times in a row, then rests. The glowing rear takes double damage.',
    hp: 1150, speed: 13, radius: 3.6, middle: 4, score: 620, drop: 0.8, mass: 20,
    hits: [{ on: 'pitch', at: [0, 0.4, 1.2], r: 2.5 }, { on: 'pitch', at: [0, 0.1, -1.5], r: 1.9 }, { on: 'pitch', at: [0, 0.35, -3.3], r: 1.3, weak: true }, { on: 'head', at: [0, 0.1, 1.2], r: 1.4 }],
  },
  {
    id: 'cairn', name: 'CAIRN', jp: '石塚', part: cairn, livery: hide('#7f867a', '#3b403d', '#5d7a52', '#cfd6c4', '#7dffb4', '#0e1a20'),
    trait: 'massive', say: 'Hops closer, throws the stones that circle it, and lands on whoever is near.',
    hp: 720, speed: 7, radius: 2.4, middle: 2.6, score: 300, drop: 0.32, mass: 16, hits: [{ on: 'pitch', at: [0, -0.4, 0], r: 1.9 }, { on: 'pitch', at: [0, 1.6, 0], r: 1.6 }, { on: 'head', at: [0, 0.3, 0.2], r: 1.0, weak: true }],
  },
  {
    id: 'menhir', name: 'MENHIR', jp: '立石', part: menhir, livery: hide('#6d7480', '#33373f', '#6f8260', '#d5dccf', '#7fe0ff', '#0d1424'),
    trait: 'massive', say: 'Falls over on whoever is in front of it and pushes spikes out of the ground far away. The crack in its back takes double damage.',
    hp: 2900, speed: 5, radius: 4.4, middle: 6.5, score: 1250, drop: 1, mass: 90,
    hits: [{ on: 'pitch', at: [0, 2.2, 0], r: 2.6 }, { on: 'pitch', at: [0, 5.6, 0.2], r: 2.8 }, { on: 'pitch', at: [0, 9.4, 0.2], r: 2.8 }, { on: 'pitch', at: [0, 7.2, -2.0], r: 1.5, weak: true }],
  },
];

export const species = Object.fromEntries(wildlife.map((s) => [s.id, s])) as Record<Species['id'], Species>;

const registry = new PartRegistry();
for (const s of wildlife) registry.add(s.part);
/** Everything it takes to build one. */
export const modelOf = (s: Species) => ({ registry, root: resolve(registry, { part: s.part.id }) });

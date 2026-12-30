import * as THREE from 'three';
import { PATTERNS, PartRegistry, cleanBlueprint, decodeBlueprint, missingParts, randomUnit, seeded, type Blueprint, type Livery } from '#engine';
import { liveries as mechaLiveries } from './models/mecha/content/liveries.ts';
import { presets as mechaPresets } from './models/mecha/content/presets.ts';
import { liveries as giantLiveries } from './models/dreadmech/content/liveries.ts';
import { presets as giantPresets } from './models/dreadmech/content/presets.ts';
import { liveries as beastLiveries } from './models/animech/content/liveries.ts';
import { presets as beastPresets } from './models/animech/content/presets.ts';
import { liveries as shipLiveries } from './models/dreadnought/content/liveries.ts';
import { presets as shipPresets } from './models/dreadnought/content/presets.ts';
import { liveries as exoLiveries } from './models/exo/content/liveries.ts';
import { presets as exoPresets } from './models/exo/content/presets.ts';
import { liveries as swarmLiveries } from './models/swarm/content/liveries.ts';
import { presets as swarmPresets } from './models/swarm/content/presets.ts';

/** The things you can pilot. */
export const CRAFTS = ['mecha', 'dreadmech', 'animech', 'exo', 'dreadnought', 'swarm'] as const;
export type Craft = (typeof CRAFTS)[number];
/** Size on the field compared to the size in the editor. A person is 0.62 tall out there, and an exo twice as much. A dreadmech is as tall as a kaiju, and a ship is as long as a street. */
export const SIZE: Record<Craft, number> = { mecha: 1, dreadmech: 3, animech: 1, exo: 0.15, dreadnought: 2, swarm: 1 };

export interface Catalogue {
  craft: Craft;
  registry: PartRegistry;
  /** Kind of the part everything else hangs from. Tells the sorts of blueprint apart. */
  rootKind: string;
  presets: readonly Blueprint[];
  liveries: readonly { name: string; livery: Livery }[];
}

/** Part ids repeat between the catalogues (both have a `wing.delta`), so each keeps its own registry. */
export const catalogues: Record<Craft, Catalogue> = {
  mecha: {
    craft: 'mecha', rootKind: 'torso', presets: mechaPresets, liveries: mechaLiveries,
    registry: PartRegistry.fromModules(import.meta.glob('./models/mecha/parts/**/*.ts', { eager: true })),
  },
  dreadmech: {
    craft: 'dreadmech', rootKind: 'chassis', presets: giantPresets, liveries: giantLiveries,
    registry: PartRegistry.fromModules(import.meta.glob('./models/dreadmech/parts/**/*.ts', { eager: true })),
  },
  animech: {
    craft: 'animech', rootKind: 'beast', presets: beastPresets, liveries: beastLiveries,
    registry: PartRegistry.fromModules(import.meta.glob('./models/animech/parts/**/*.ts', { eager: true })),
  },
  exo: {
    craft: 'exo', rootKind: 'suit', presets: exoPresets, liveries: exoLiveries,
    registry: PartRegistry.fromModules(import.meta.glob('./models/exo/parts/**/*.ts', { eager: true })),
  },
  dreadnought: {
    craft: 'dreadnought', rootKind: 'hull', presets: shipPresets, liveries: shipLiveries,
    registry: PartRegistry.fromModules(import.meta.glob('./models/dreadnought/parts/**/*.ts', { eager: true })),
  },
  swarm: {
    craft: 'swarm', rootKind: 'core', presets: swarmPresets, liveries: swarmLiveries,
    registry: PartRegistry.fromModules(import.meta.glob('./models/swarm/parts/**/*.ts', { eager: true })),
  },
};

/** Which catalogue a blueprint was made with, or null if none knows its root part. */
export function craftOf(bp: Blueprint): Craft | null {
  for (const c of Object.values(catalogues)) if (c.registry.get(bp.root.part)?.kind === c.rootKind) return c.craft;
  return null;
}

export interface Imported { craft: Craft; bp: Blueprint; missing: string[] }

/** Reads what the editors give out: a SHARE link, the code inside one, or exported JSON. */
export async function readBuild(text: string): Promise<Imported> {
  const t = text.trim(), code = /#u=([\w-]+)/.exec(t)?.[1];
  let bp: Blueprint;
  try {
    bp = t.startsWith('{') ? cleanBlueprint(JSON.parse(t)) : await decodeBlueprint(code ?? t);
  } catch {
    throw new Error('This is not a build. Paste a SHARE link or EXPORT JSON from one of the editors.');
  }
  const craft = craftOf(bp);
  if (!craft) throw new Error(`Unknown part "${bp.root.part}".`);
  return { craft, bp, missing: missingParts(catalogues[craft].registry, bp.root) };
}

/** Paint nobody has used before: one of the liveries, moved around the colour wheel. */
export function randomLivery(craft: Craft, rng: () => number = Math.random): Livery {
  const { liveries } = catalogues[craft], from = liveries[Math.floor(rng() * liveries.length)]!.livery, turn = rng(), light = rng(), c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
  const colors = Object.fromEntries(Object.entries(from.colors).map(([slot, hex]) => {
    // Lights turn by another amount than the plates, so that they stand out from them.
    const by = ['glow', 'energy', 'heat', 'light'].includes(slot) ? light : ['primary', 'secondary', 'tertiary', 'trim'].includes(slot) ? turn : 0;
    c.set(hex).getHSL(hsl); c.setHSL((hsl.h + by) % 1, hsl.s, hsl.l);
    return [slot, `#${c.getHexString()}`];
  }));
  return { ...from, colors, pattern: rng() < 0.45 ? 'none' : PATTERNS[Math.floor(rng() * PATTERNS.length)]!, patternAmount: 0.25 + rng() * 0.6, wear: rng() * 0.7, grime: rng() * 0.6, circuit: rng() };
}
export const randomParts = (craft: Craft, seed = Math.random().toString(36).slice(2, 8)) => randomUnit(catalogues[craft].registry, catalogues[craft].rootKind, seed);

/** Rolls a unit nobody has built before. */
export function randomBuild(craft: Craft, seed = Math.random().toString(36).slice(2, 8)): Blueprint {
  const c = catalogues[craft], rng = seeded(seed);
  return {
    v: 1, name: `X-${seed.toUpperCase()}`, number: String(Math.floor(rng() * 99)).padStart(2, '0'), emblem: 'delta', pose: '',
    livery: randomLivery(craft, rng), root: randomUnit(c.registry, c.rootKind, seed),
  };
}

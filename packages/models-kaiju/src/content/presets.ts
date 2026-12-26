import type { Blueprint, BlueprintNode } from '#engine';
import { liveries } from './liveries.ts';

export const livery = (name: string) => {
  const found = liveries.find((l) => l.name === name);
  if (!found) throw new Error(`presets.ts: there is no livery called "${name}"`);
  return found.livery;
};

type Slots = Record<string, BlueprintNode | string | null>;
/** Shorthand: a bare id is a part with default sliders. */
const node = (n: BlueprintNode | string | null): BlueprintNode | null => (typeof n === 'string' ? { part: n } : n);
const slots = (s: Slots) => Object.fromEntries(Object.entries(s).map(([k, n]) => [k, node(n)]));
/** The same parts on both sides: `sides({ wing: 'wing.bat' })` fills wing.L and wing.R. */
const sides = (s: Slots) => Object.fromEntries(Object.entries(s).flatMap(([k, n]) => [[`${k}.L`, node(n)], [`${k}.R`, node(n)]]));
/** The same plates all the way down the back. */
const back = (n: BlueprintNode | string | null) => ({ dorsal1: node(n), dorsal2: node(n), dorsal3: node(n) });
const part = (id: string, children: Slots = {}, params?: BlueprintNode['params']): BlueprintNode => ({ part: id, ...(params ? { params } : {}), children: slots(children) });
const kaiju = (number: string, name: string, paint: string, emblem: string, pose: string, root: BlueprintNode): Blueprint =>
  ({ v: 1, name, number, emblem, pose, livery: livery(paint), root });

/** Factory builds, shown in the HANGAR. The first one is what a new visitor sees. */
export const presets: Blueprint[] = [
  kaiju('01', 'GORATHOR', 'HARBOUR NIGHT', 'serpent', 'loom', part('body.titan')),

  kaiju('02', 'YAMAGIRAS', 'CALDERA', 'skull', 'grapple', part('body.primal', { core: 'core.furnace', ...back('dorsal.vents') }, { shoulders: 1.15 })),

  kaiju('03', 'OLD KUMOBARU', 'VERDIGRIS', 'hex', 'loom', part('body.carapace', {
    ...sides({ arm: part('arm.pincer', {}, { size: 1.35 }) }), dorsal1: 'dorsal.vents', dorsal2: 'dorsal.crystal', dorsal3: 'dorsal.vents',
  })),

  kaiju('04', 'SHIOMOTH', 'DROWNED BELL', 'eclipse', 'roar', part('body.abyssal', { ...sides({ wing: 'wing.manta' }), tail: null })),

  kaiju('05', 'HAKUDRAH, THE WITNESS', 'CHALK SAINT', 'eclipse', 'loom', part('body.umbral', sides({ wing: 'wing.bone' }), { mantle: 1.2 })),

  kaiju('06', 'ANGURAX', 'RED TIDE', 'wings', 'aloft', part('body.wyvern', { ...back('dorsal.blades') }, { neck: 7 })),

  kaiju('07', 'QUEEN BARAMOTH', 'WASP HYMN', 'star', 'aloft', part('body.titan', {
    head: part('head.beetle', sides({ horn: 'horn.feeler' }), { prong: 0.5, fork: false }), ...sides({ wing: part('wing.moth', {}, { size: 1.25 }), arm: 'arm.sickle', leg: 'leg.raptor' }), tail: 'tail.stinger', core: 'core.hive', ...back('dorsal.brood'),
  }, { bulk: 0.85, neck: 1.6 })),

  kaiju('08', 'TETSUGANE', 'RIVER MOSS', 'cross', 'march', part('body.titan', {
    head: part('head.ape', sides({ horn: 'horn.antler' })), ...sides({ arm: 'arm.fist' }), tail: 'tail.mace', core: 'core.geode', ...back('dorsal.crystal'),
  }, { bulk: 1.15, bands: false })),

  kaiju('09', 'NUEZILLAH', 'ORCHID ROT', 'serpent', 'exhale', part('body.primal', {
    head: part('head.angler', {}, { gape: 1.4 }), 'arm.L': 'arm.tentacle', 'arm.R': 'arm.mortar', ...sides({ leg: 'leg.webbed' }), tail: 'tail.eel', core: 'core.eye', ...back('dorsal.sail'),
  }, { hunch: 10 })),

  kaiju('10', 'OKUKETH', 'WHITE WINTER', 'delta', 'lash', part('body.titan', {
    head: part('head.beak', sides({ horn: 'horn.crystal' })), ...sides({ arm: 'arm.reaver', leg: 'leg.raptor' }), tail: part('tail.shards', {}, { length: 22 }), core: 'core.void', ...back('dorsal.crystal'),
  }, { neck: 5.5, lean: 40 })),
];

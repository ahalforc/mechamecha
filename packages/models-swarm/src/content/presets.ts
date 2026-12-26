import type { Blueprint, BlueprintNode, Livery } from '#engine';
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
/** The same parts on both sides: `sides({ fab: 'fab.hive' })` fills fab.L and fab.R. */
const sides = (s: Slots) => Object.fromEntries(Object.entries(s).flatMap(([k, n]) => [[`${k}.L`, node(n)], [`${k}.R`, node(n)]]));
const swarm = (number: string, name: string, paint: string | Livery, emblem: string, root: BlueprintNode, pose = 'hover'): Blueprint =>
  ({ v: 1, name, number, emblem, pose, livery: typeof paint === 'string' ? livery(paint) : paint, root });

/** Factory builds, shown in the HANGAR. The first one is what a new visitor sees. */
export const presets: Blueprint[] = [
  swarm('09', 'YELLOW JACKET', 'WASP', 'wings', { part: 'core.queen', children: {
    ...slots({ mind: 'mind.antennae', drive: 'drive.jets', emitter: 'emitter.spear', halo: null, flight1: 'drone.hornet', flight2: 'drone.stinger', flight3: 'drone.stinger' }),
    ...sides({ fab: 'fab.hive', vane: 'vane.feeler' }),
  } }),

  swarm('40', 'FORTY WITNESSES', 'PALE CHOIR', 'eclipse', { part: 'core.obelisk', children: {
    ...slots({ mind: 'mind.crown', drive: 'drive.ring', emitter: 'emitter.gate', halo: 'halo.plates', flight1: { part: 'drone.mirror', params: { count: 10 } }, flight2: 'drone.arc', flight3: 'drone.arc' }),
    ...sides({ fab: 'fab.printer', vane: 'vane.sail' }),
  } }),

  swarm('02', 'KNIFE DRAWER', 'COLD SOLDER', 'delta', { part: 'core.seed', params: { length: 6.4 }, children: {
    ...slots({ mind: 'mind.antennae', drive: { part: 'drive.ion', params: { nozzles: 4 } }, emitter: 'emitter.spear', halo: 'halo.gyro', flight1: { part: 'drone.lancer', params: { count: 14 } }, flight2: 'drone.lancer', flight3: 'drone.mantis' }),
    ...sides({ fab: 'fab.printer', vane: { part: 'vane.blade', params: { span: 3 } } }),
  } }),

  swarm('77', 'PORCH LIGHT', 'NIGHT SOIL', 'star', { part: 'core.lantern', children: {
    ...slots({ mind: 'mind.crown', drive: 'drive.ring', emitter: 'emitter.nova', halo: null, flight1: { part: 'drone.moth', params: { count: 15 } }, flight2: 'drone.moth', flight3: 'drone.arc' }),
    ...sides({ fab: 'fab.pods', vane: 'vane.sail' }),
  } }),

  swarm('13', 'RED TIDE', 'REEF', 'serpent', { part: 'core.nautilus', children: {
    ...slots({ mind: 'mind.eye', drive: 'drive.jets', emitter: 'emitter.gate', halo: null, flight1: 'drone.hornet', flight2: 'drone.moth', flight3: 'drone.mirror' }),
    ...sides({ fab: 'fab.pods', vane: 'vane.feeler' }),
  } }),

  swarm('55', 'GAVEL', 'ORDNANCE', 'hex', { part: 'core.seed', params: { girth: 1.9, length: 5 }, children: {
    ...slots({ mind: 'mind.crown', drive: 'drive.ion', emitter: { part: 'emitter.hammer', params: { width: 1.2, weights: 4 } }, halo: 'halo.petals', flight1: { part: 'drone.mantis', params: { count: 11 } }, flight2: 'drone.hornet', flight3: 'drone.mirror' }),
    ...sides({ fab: 'fab.printer', vane: 'vane.blade' }),
  } }),

  swarm('31', 'BAD BLOOD', 'BLOOD TICK', 'skull', { part: 'core.queen', params: { abdomen: 4.8, girth: 1.5 }, children: {
    ...slots({ mind: 'mind.eye', drive: 'drive.jets', emitter: 'emitter.nova', halo: null, flight1: { part: 'drone.mantis', params: { count: 12 } }, flight2: { part: 'drone.mantis', params: { count: 10 } }, flight3: 'drone.hornet' }),
    ...sides({ fab: 'fab.hive', vane: 'vane.feeler' }),
  } }),

  swarm('00', 'OSSUARY', 'BONE ORCHARD', 'cross', { part: 'core.obelisk', params: { height: 7.6 }, children: {
    ...slots({ mind: 'mind.eye', drive: 'drive.ring', emitter: 'emitter.hammer', halo: { part: 'halo.plates', params: { count: 11, height: 2.2 } }, flight1: { part: 'drone.lancer', params: { count: 13 } }, flight2: 'drone.lancer', flight3: 'drone.mirror' }),
    ...sides({ fab: 'fab.pods', vane: 'vane.sail' }),
  } }),
];

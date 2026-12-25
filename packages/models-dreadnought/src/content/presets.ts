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
/** The same parts on both sides: `sides({ wing: 'wing.delta' })` fills wing.L and wing.R. */
const sides = (s: Slots) => Object.fromEntries(Object.entries(s).flatMap(([k, n]) => [[`${k}.L`, node(n)], [`${k}.R`, node(n)]]));
/** A factory livery with a few colours of its own. */
const repaint = (name: string, colors: Livery['colors']): Livery => ({ ...livery(name), colors: { ...livery(name).colors, ...colors } });
const ship = (number: string, name: string, paint: string | Livery, emblem: string, root: BlueprintNode, pose = 'cruise'): Blueprint =>
  ({ v: 1, name, number, emblem, pose, livery: typeof paint === 'string' ? livery(paint) : paint, root });

/** Factory builds, shown in the HANGAR. The first one is what a new visitor sees. */
export const presets: Blueprint[] = [
  ship('01', 'BABEL', repaint('TARTARUS BLUE', { tertiary: '#8f9bb4' }), 'cross', { part: 'hull.leviathan', children: {
    ...slots({ bridge: { part: 'bridge.pagoda', params: { decks: 5, width: 1.15 } }, spinal: { part: 'prow.lance', params: { length: 6, coils: 8, bore: 1.1 } }, reactor: 'reactor.tokamak', mast: 'mast.radar', engine: 'engine.quad', ventral: 'battery.rail', keel: 'keel.gondola', escort: 'escort.fighters' }),
    ...sides({ aft: 'battery.triple', sponson: 'sponson.nacelle', wing: 'wing.delta', flak1: 'flak.vulcan', flak3: 'flak.laser' }),
  } }),

  ship('07', 'SEVENTH SACRAMENT', 'BLOOD MOON', 'cross', { part: 'hull.cathedral', children: {
    ...slots({ prow: 'prow.cross', bridge: 'bridge.spires', reactor: 'reactor.sun', mast: 'mast.belfry', engine: 'engine.ring', ventral: 'battery.prism', keel: { part: 'keel.city', params: { depth: 5.4, towers: 12 } }, escort: 'escort.mirrors' }),
    ...sides({ fore: 'battery.organ', aft: 'battery.organ', silo: 'silo.icbm', flak1: 'flak.laser', flak2: 'flak.pompom', flak3: 'flak.laser', wing: 'wing.blades', arm: null }),
  } }),

  ship('66', 'HUNGRY SAINT', 'ABYSSAL', 'serpent', { part: 'hull.manta', params: { span: 17, curl: 2.2, horns: 4, ribs: 8, tail: 10 }, children: {
    ...slots({ prow: 'prow.maw', bridge: 'bridge.eye', reactor: 'reactor.singularity', mast: null, engine: 'engine.bio', ventral: 'battery.beam', escort: 'escort.bits' }),
    ...sides({ fore: 'battery.plasma', aft: 'battery.plasma', silo: 'silo.hive', flak1: 'flak.laser', flak2: 'flak.laser', flak3: 'flak.laser', wing: 'wing.membrane', arm: { part: 'arm.tentacle', params: { length: 7, segments: 16, girth: 1.3 } } }),
  } }),

  ship('44', 'LAST ARGUMENT', 'IRON CROSS', 'skull', { part: 'hull.battleship', params: { length: 32, beam: 1.2, sheer: 2, rake: 4.4, steps: 1.15, third: true, casemates: 6 }, children: {
    ...slots({ prow: null, bridge: 'bridge.pagoda', mid1: 'battery.siege', mid2: 'battery.siege', engine: 'engine.stacks', keel: { part: 'keel.gondola', params: { length: 6 } }, escort: 'escort.fighters' }),
    ...sides({ fore: 'battery.siege', aft: 'battery.siege', side: 'battery.triple', sponson: { part: 'sponson.outrigger', params: { length: 12 } }, wing: { part: 'wing.xfoil', params: { span: 4.6 } } }),
  } }),

  ship('88', 'UNION DUES', 'CONTRACTOR', 'hex', { part: 'hull.hauler', children: {
    ...slots({ prow: 'prow.drill', bridge: 'bridge.tower', reactor: 'reactor.furnace', mast: 'mast.radar', engine: 'engine.stacks', ventral: 'battery.launcher', escort: 'escort.tugs' }),
    ...sides({ fore: 'battery.rotary', aft: 'battery.siege', silo: 'silo.mines', flak1: 'flak.pompom', flak2: 'flak.vulcan', flak3: 'flak.pompom', arm: { part: 'arm.crane', params: { boom: 2.8, jib: 2.8, girth: 1.3 }, children: { tool: { part: 'tool.saw', params: { radius: 1 } } } } }),
  } }),

  ship('12', 'LONG SUNDAY', 'ORBITAL WHITE', 'eclipse', { part: 'hull.ark', params: { radius: 6.4, width: 2.6, spokes: 6, spine: 6, city: 1.3 }, children: {
    ...slots({ bridge: 'bridge.dome', reactor: 'reactor.tokamak', mast: 'mast.spire', engine: 'engine.cluster', keel: 'keel.spine', escort: 'escort.squadron' }),
    ...sides({ fore: 'battery.beam', aft: 'battery.beam', wing: 'wing.panels', sponson: 'sponson.tanks' }),
  } }),

  ship('21', 'HORNET MOTHER', 'ARCTIC SPLINTER', 'wings', { part: 'hull.carrier', params: { length: 30, deck: 1.15, parked: 16, lifts: 3 }, children: {
    ...slots({ bridge: 'bridge.twin', reactor: 'reactor.helix', mast: 'mast.radar', engine: 'engine.slit', keel: 'keel.bay', escort: 'escort.fighters' }),
    ...sides({ fore: 'battery.rail', aft: 'battery.rail', wing: 'wing.delta', sponson: 'sponson.hangar', flak1: 'flak.vulcan', flak2: 'flak.vulcan', flak3: 'flak.vulcan' }),
  } }),

  ship('33', 'JADE GUILLOTINE', 'JADE EMPEROR', 'delta', { part: 'hull.hammerhead', params: { span: 14, horns: 3.4, sweep: 2.4, neck: 8.5 }, children: {
    ...slots({ prow: 'prow.fork', bridge: 'bridge.bunker', reactor: 'reactor.crystal', mast: 'mast.banners', engine: 'engine.bell', keel: 'keel.ram', escort: null }),
    ...sides({ fore: 'battery.beam', aft: 'battery.mortar', wing: 'wing.sail' }),
  } }, 'flank'),

  ship('99', 'DEBT COLLECTOR', 'RUST BELT', 'skull', { part: 'hull.leviathan', params: { prongs: 11, gap: 1.6, citadel: 11, beam: 1.25, ribs: 8, clutter: 1 }, children: {
    ...slots({ prow: { part: 'prow.skull', params: { neck: 0 } }, spinal: null, bridge: 'bridge.bunker', reactor: 'reactor.furnace', mast: 'mast.pylon', engine: 'engine.cluster', ventral: 'battery.launcher', escort: 'escort.mines' }),
    ...sides({ fore: 'battery.mortar', aft: 'battery.rotary', sponson: 'sponson.gallery', wing: null, silo: 'silo.torpedo', arm: { part: 'arm.grappler', children: { tool: { part: 'tool.claw' } } } }),
  } }),
];

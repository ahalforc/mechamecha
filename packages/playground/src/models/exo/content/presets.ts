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
/** The same parts on both sides: `sides({ wing: 'wing.dart' })` fills wing.L and wing.R. */
const sides = (s: Slots) => Object.fromEntries(Object.entries(s).flatMap(([k, n]) => [[`${k}.L`, node(n)], [`${k}.R`, node(n)]]));
const part = (id: string, children: Slots = {}, params?: BlueprintNode['params']): BlueprintNode => ({ part: id, ...(params ? { params } : {}), children: slots(children) });
/** The six floating mounts, from the top down, the same on both sides. */
const guns = (high: string | null, side: string | null = null, low: string | null = null) => sides({ mount1: high, mount2: side, mount3: low });
const exo = (number: string, name: string, paint: string, emblem: string, pose: string, root: BlueprintNode): Blueprint =>
  ({ v: 1, name, number, emblem, pose, livery: livery(paint), root });

/** Factory builds, shown in the HANGAR. The first one is what a new visitor sees. None of them draws more than its core gives. */
export const presets: Blueprint[] = [
  exo('01', 'SAINT MERIDIAN', 'PEARL AND GOLD', 'wings', 'hover', part('suit.archon', {
    core: 'core.reliquary', back: part('pack.spine', sides({ wing: 'wing.seraphic' })), ...guns('gun.votive', 'gun.choir'),
    'arm.L': 'arm.archon', 'arm.R': part('arm.archon', { hand: 'melee.rapier' }),
  })),

  exo('66', 'LORD OF THE NINTH GATE', 'BLACK GATE', 'skull', 'standby', part('suit.warden', {
    core: 'core.binary', back: 'cape.regal', ...guns('gun.culverin', 'gun.votive', null),
    'arm.L': 'arm.warden', 'arm.R': part('arm.warden', { hand: 'melee.greatsword' }),
  })),

  exo('13', 'WHITE COLLAR', 'WINTER GRAVE', 'serpent', 'standby', part('suit.moroi', {
    core: 'core.heart', back: 'cape.wolf', ...guns('gun.votive', 'gun.arbalest'),
    'arm.L': 'arm.moroi', 'arm.R': part('arm.moroi', { hand: 'melee.longsword' }),
  })),

  exo('03', 'SIR ROLAND DECIMAL', 'TOURNEY', 'cross', 'standby', part('suit.templar', {
    core: 'core.reliquary', back: part('pack.twin', sides({ wing: null })), ...guns('gun.quiver', 'gun.hailer', 'gun.needle'),
    'arm.L': 'arm.templar', 'arm.R': part('arm.templar', { hand: 'melee.longsword' }),
  })),

  exo('24', 'HERALD OF AUTUMN', 'VERDIGRIS', 'delta', 'hover', part('suit.gryphon', {
    core: 'core.reliquary', back: part('pack.spine', sides({ wing: 'wing.pinion' })), ...guns('gun.arbalest', 'gun.aegis', 'gun.needle'),
    'arm.L': 'arm.gryphon', 'arm.R': part('arm.gryphon', { hand: 'melee.glaive' }),
  })),

  exo('00', 'NULL OWL', 'RESIN', 'eclipse', 'hover', part('suit.strix', {
    core: 'core.prism', back: part('pack.vane', sides({ wing: 'wing.dart' })), ...guns('gun.hailer', 'gun.votive'),
    'arm.L': part('arm.strix', { hand: 'melee.dagger' }), 'arm.R': part('arm.strix', { hand: 'melee.dagger' }),
  })),

  exo('77', 'ALL SAINTS BATTERY', 'SUNDAY BLUE', 'star', 'standby', part('suit.templar', {
    helm: 'helm.archon', core: 'core.eclipse', back: part('pack.spine', sides({ wing: 'wing.mantlet' })), ...guns('gun.culverin', 'gun.choir', 'gun.bell'),
    'arm.L': 'arm.templar', 'arm.R': part('arm.templar', { hand: 'melee.mace' }),
  })),

  exo('09', 'MAYFLY DUEL', 'ROSE WINDOW', 'wings', 'hover', part('suit.archon', {
    helm: part('helm.strix', sides({ horn: 'horn.fin' })), core: 'core.ember', back: part('pack.vane', sides({ wing: 'wing.mayfly' })), ...guns('gun.votive', 'gun.needle'),
    'arm.L': 'arm.archon', 'arm.R': part('arm.archon', { hand: 'melee.katana' }),
    belt: part('belt.strix', { ...sides({ leg: 'leg.archon', tasset: 'tasset.vernier' }), front: 'cloth.sash' }),
  })),

  exo('41', 'THE LONG FAST', 'ASH WEDNESDAY', 'serpent', 'standby', part('suit.moroi', {
    helm: part('helm.warden', { ...sides({ horn: null }), plume: 'plume.braid' }), core: 'core.binary', back: part('pack.vane', sides({ wing: 'wing.ember' })), ...guns('gun.lantern', 'gun.bell', null),
    'arm.L': 'arm.moroi', 'arm.R': part('arm.moroi', { hand: 'melee.scythe' }),
    belt: part('belt.moroi', { ...sides({ leg: 'leg.moroi', tasset: 'tasset.lames' }), rear: 'cloth.tatters' }),
  })),

  exo('88', 'BRIMSTONE COURIER', 'SULPHUR', 'delta', 'hover', part('suit.strix', {
    helm: part('helm.gryphon', { ...sides({ horn: 'horn.pinion' }), plume: 'plume.mohawk' }), core: 'core.prism', back: part('pack.spine', sides({ wing: 'wing.ember' })), ...guns('gun.quiver', 'gun.hailer'),
    'arm.L': part('arm.strix', { hand: 'melee.katar' }), 'arm.R': part('arm.strix', { hand: 'melee.katar' }),
    belt: part('belt.strix', sides({ leg: 'leg.gryphon', tasset: 'tasset.vernier' })),
  })),
];

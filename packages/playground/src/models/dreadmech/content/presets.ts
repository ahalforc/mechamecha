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
/** The same parts on both sides: `sides({ turret: 'turret.flak' })` fills turret.L and turret.R. */
const sides = (s: Slots) => Object.fromEntries(Object.entries(s).flatMap(([k, n]) => [[`${k}.L`, node(n)], [`${k}.R`, node(n)]]));
const part = (id: string, children: Slots = {}, params?: BlueprintNode['params']): BlueprintNode => ({ part: id, ...(params ? { params } : {}), children: slots(children) });
const dread = (number: string, name: string, paint: string, emblem: string, pose: string, root: BlueprintNode): Blueprint =>
  ({ v: 1, name, number, emblem, pose, livery: livery(paint), root });

/** Factory builds, shown in the HANGAR. The first one is what a new visitor sees. */
export const presets: Blueprint[] = [
  dread('01', 'GOLDEN STEVEDORE', 'HARBOUR YELLOW', 'star', 'watch', part('chassis.titan', {
    'arm.L': part('arm.titan', { battery: 'battery.knuckles' }), 'arm.R': part('arm.titan', { battery: 'battery.knuckles' }), ...sides({ turret: 'turret.mortar' }),
    waist: part('pelvis.titan', sides({ leg: 'leg.titan', skirt: 'skirt.plates' })),
  })),
  dread('48', 'BLACK RAMPART', 'BLACK SLATE', 'hex', 'wall', part('chassis.bulwark', {
    'arm.L': part('arm.bulwark', { hand: 'weapon.pavise' }), 'arm.R': part('arm.bulwark', { battery: 'battery.gatehouse', hand: 'weapon.howitzer' }),
    waist: part('pelvis.bulwark', sides({ leg: part('leg.bulwark', { knee: 'knee.block' }) })),
  })),
  dread('09', 'WHITE PALADIN', 'SIGNAL ORANGE', 'delta', 'raise', part('chassis.paladin', {
    'arm.L': part('arm.paladin', { battery: 'battery.rockets' }), 'arm.R': part('arm.paladin', { hand: 'weapon.cleaver' }),
    waist: part('pelvis.paladin', sides({ leg: 'leg.paladin', skirt: 'skirt.tanks' })),
  })),
  dread('77', 'THE OLD FORT', 'OLD FORTRESS', 'skull', 'broadside', part('chassis.citadel', {
    'turret.L': 'turret.triple', 'turret.R': 'turret.flak', 'arm.R': 'arm.broadside', 'arm.L': part('arm.citadel', { battery: 'battery.gatehouse' }),
    waist: part('pelvis.citadel', sides({ leg: part('leg.citadel', { knee: 'knee.lamp' }), skirt: 'skirt.keep' })),
  })),
  dread('12', 'DEMOLITION SUNDAY', 'RUST QUEEN', 'cross', 'raise', part('chassis.titan', {
    'arm.L': part('arm.titan', { battery: 'battery.buckler' }), 'arm.R': part('arm.titan', { hand: 'weapon.maul' }), 'turret.L': 'turret.flak',
    waist: part('pelvis.titan', sides({ leg: part('leg.titan', { knee: 'knee.spur' }), skirt: 'skirt.plates' })),
  }, { collar: 1.3 })),
  dread('33', 'SEA WOLF', 'NORTH SEA', 'wings', 'broadside', part('chassis.citadel', {
    ...sides({ turret: 'turret.triple' }), back: 'back.stacks',
    'arm.L': part('arm.bulwark', { shoulder: part('shoulder.citadel', { gun: 'turret.flak' }), hand: 'weapon.rotary' }), 'arm.R': part('arm.bulwark', { shoulder: part('shoulder.citadel', { gun: 'turret.flak' }), hand: 'weapon.howitzer' }),
    waist: part('pelvis.citadel', sides({ leg: 'leg.titan', skirt: 'skirt.keep' })),
  }, { walls: 0.4 })),
  dread('05', 'KINGS CHAMPION', 'ROYAL GUARD', 'eclipse', 'wall', part('chassis.paladin', {
    back: part('back.fin', {}, { count: 3, height: 3.4 }), 'arm.L': part('arm.paladin', { hand: part('weapon.pavise', {}, { height: 0.9, wing: false }) }), 'arm.R': part('arm.paladin', { shoulder: 'shoulder.paladin', hand: part('weapon.pile-driver', {}, { length: 3 }) }),
    waist: part('pelvis.paladin', sides({ leg: part('leg.paladin', { knee: 'knee.spur' }), skirt: 'skirt.plates' })),
  })),
  dread('60', 'SAWMILL', 'PINE BATTALION', 'serpent', 'advance', part('chassis.bulwark', {
    back: 'back.stacks', ...sides({ turret: part('turret.flak', {}, { size: 1.2 }) }),
    'arm.L': part('arm.titan', { shoulder: 'shoulder.bulwark', battery: 'battery.gatehouse' }), 'arm.R': part('arm.titan', { shoulder: 'shoulder.bulwark', hand: 'weapon.chainblade' }),
    waist: part('pelvis.bulwark', sides({ leg: part('leg.bulwark', { knee: 'knee.block' }), skirt: 'skirt.plates' })),
  }, { boxes: 0.7 })),
  dread('21', 'LONG WINTER', 'ICE SHELF', 'delta', 'broadside', part('chassis.paladin', {
    bridge: 'bridge.bulwark', back: 'back.boosters', ...sides({ turret: 'turret.railgun' }),
    'arm.L': part('arm.paladin', { battery: 'battery.buckler' }), 'arm.R': part('arm.paladin', { hand: 'weapon.sunlance' }),
    waist: part('pelvis.paladin', sides({ leg: part('leg.paladin', { knee: 'knee.lamp' }), skirt: 'skirt.tanks' })),
  })),
  dread('88', 'GARRISON SEVEN', 'DESERT GARRISON', 'star', 'broadside', part('chassis.bulwark', {
    bridge: 'bridge.citadel', back: 'back.drydock', ...sides({ turret: 'turret.silo' }),
    'arm.L': part('arm.citadel', { shoulder: 'shoulder.citadel', hand: 'weapon.rotary' }), 'arm.R': part('arm.citadel', { shoulder: 'shoulder.citadel', hand: 'weapon.rotary' }),
    waist: part('pelvis.titan', sides({ leg: 'leg.citadel', skirt: 'skirt.keep' })),
  })),
  dread('40', 'ANCHOR MARY', 'MIDNIGHT FREIGHT', 'skull', 'raise', part('chassis.citadel', {
    back: 'back.drydock', 'turret.L': 'turret.flak', 'turret.R': 'turret.mortar',
    'arm.L': part('arm.titan', { battery: 'battery.rockets' }), 'arm.R': part('arm.titan', { hand: 'weapon.anchor' }),
    waist: part('pelvis.titan', sides({ leg: part('leg.titan', { knee: 'knee.spur' }), skirt: 'skirt.tanks' })),
  }, { dome: 1.3 })),
  dread('00', 'TWO TOWERS', 'BLACK SLATE', 'eclipse', 'watch', part('chassis.titan', {
    bridge: 'bridge.citadel', reactor: 'reactor.ring', back: 'back.boosters', ...sides({ turret: 'turret.silo' }), 'arm.L': 'arm.broadside', 'arm.R': 'arm.broadside',
    waist: part('pelvis.citadel', sides({ leg: 'leg.citadel' })),
  }, { chest: 1.15 })),
];

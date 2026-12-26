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
/** The same parts on both sides: `sides({ mount: 'mount.radar' })` fills mount.L and mount.R. */
const sides = (s: Slots) => Object.fromEntries(Object.entries(s).flatMap(([k, n]) => [[`${k}.L`, node(n)], [`${k}.R`, node(n)]]));
const part = (id: string, children: Slots = {}, params?: BlueprintNode['params']): BlueprintNode => ({ part: id, ...(params ? { params } : {}), children: slots(children) });
/** Hand-set joint angles on top of the pose, like dragging in PUPPET mode. */
const bent = (joints: Record<string, number>, n: BlueprintNode): BlueprintNode => ({ ...n, joints });
const mech = (number: string, name: string, paint: string, emblem: string, pose: string, root: BlueprintNode): Blueprint =>
  ({ v: 1, name, number, emblem, pose, livery: livery(paint), root });

/** Factory builds, shown in the HANGAR. The first one is what a new visitor sees. */
export const presets: Blueprint[] = [
  mech('07', 'AZOTH SERAPH', 'SERAPH', 'delta', 'descend', part('torso.seraph', { 'arm.R': part('arm.seraph', { hand: 'weapon.longsword' }) })),

  mech('13', 'KUROGANE', 'CRIMSON OATH', 'skull', 'standby', part('torso.oni', {
    head: 'head.oni', core: 'core.tomoe', back: 'backpack.banner',
    'arm.L': part('arm.oni', { pauldron: 'pauldron.oni', forearm: null }), 'arm.R': part('arm.oni', { pauldron: 'pauldron.oni', hand: 'weapon.katana' }),
    waist: part('pelvis.oni', sides({ leg: part('leg.oni', { knee: 'knee.spike', calf: 'calf.fins' }), hip: 'hip.katana' })),
  })),

  mech('31', 'WALL OF DORTMUND', 'ARSENAL', 'hex', 'standby', part('torso.bastion', {
    head: 'head.bastion', core: 'core.furnace', back: 'backpack.booster',
    'mount.L': 'mount.long-cannon', 'mount.R': 'mount.missile-rack',
    'arm.L': part('arm.bastion', { pauldron: 'pauldron.bastion', hand: 'weapon.tower-shield' }),
    'arm.R': part('arm.bastion', { pauldron: 'pauldron.missile', hand: 'weapon.rotary-cannon' }),
    waist: part('pelvis.bastion', sides({ leg: part('leg.bastion', { knee: 'knee.shield', calf: 'calf.tank' }), hip: 'hip.bastion' })),
  }, { chest: 1.2 })),

  mech('00', 'HOLLOW SAINT', 'IVORY ROOK', 'eclipse', 'crucible', part('torso.aperture', {
    head: part('head.saint', {}, { halo: 1.3, crown: 1.2 }), core: 'core.black-hole', back: 'backpack.halo',
    'arm.L': part('arm.seraph', { pauldron: 'pauldron.binder' }), 'arm.R': bent({ wristTwist: 90 }, part('arm.seraph', { pauldron: 'pauldron.binder', hand: 'weapon.trident' })),
    waist: part('pelvis.hover', {}, { fans: '6' }),
  }, { ring: 1.15, crown: 7 })),

  mech('66', 'OSSIARCH', 'VIOLET ENGINE', 'serpent', 'descend', part('torso.relic', {
    head: 'head.relic', core: 'core.heart', back: part('backpack.relic', sides({ wing: 'wing.dragon' })),
    'arm.L': part('arm.relic', { pauldron: 'pauldron.relic', forearm: 'forearm.talons' }), 'arm.R': part('arm.relic', { pauldron: 'pauldron.relic', hand: bent({ bladeHinge: -4, headRoll: 78 }, part('weapon.scythe')) }),
    waist: part('pelvis.seraph', { ...sides({ leg: part('leg.relic', { knee: 'knee.spike', calf: 'calf.fins' }) }), tail: 'tail.whip' }),
  })),

  mech('84', 'SCRAP CATHEDRAL', 'HAZARD WORKS', 'star', 'standby', part('torso.vulture', {
    head: 'head.vulture', core: 'core.turbine', back: 'backpack.reactor', 'mount.L': 'mount.radar', 'mount.R': 'mount.rotary',
    'arm.L': part('arm.vulture', { pauldron: 'pauldron.turbine', forearm: 'forearm.grapple' }), 'arm.R': part('arm.vulture', { pauldron: 'pauldron.mantle', hand: 'weapon.chainsaw' }),
    waist: part('pelvis.seraph', { ...sides({ leg: part('leg.vulture', { knee: 'knee.lamp', calf: 'calf.roller' }) }), 'hip.L': 'hip.drum', 'hip.R': 'hip.missiles', tail: 'tail.cables' }),
  })),

  mech('08', 'EIGHTFOLD ARACHNE', 'NIGHT RAID', 'skull', 'standby', part('torso.oni', {
    head: part('head.oni', {}, { horn: 1.5 }), core: 'core.trinity', back: null,
    // Upper arms raised, lower arms wide: four weapons that clear four legs.
    'arm.L': bent({ shoulderRoll: 50, shoulderPitch: -50, elbow: -60, wristTwist: 60 }, part('arm.oni', { hand: 'weapon.katana' })), 'arm.R': bent({ shoulderRoll: 34, shoulderPitch: -30, elbow: -70 }, part('arm.oni', { hand: 'weapon.kanabo' })),
    'arm2.L': bent({ shoulderRoll: 58 }, part('arm.oni', { pauldron: null, hand: 'weapon.katana' })), 'arm2.R': bent({ shoulderRoll: 58 }, part('arm.oni', { pauldron: null, hand: 'weapon.katana' })),
    waist: part('pelvis.quad', { ...sides({ leg: 'leg.oni', rearleg: 'leg.oni' }), tail: 'tail.scorpion' }, { span: 1.25, splay: 24, turn: 48 }),
  })),

  mech('55', 'LANDSHIP GRETEL', 'DEEP SIX', 'wings', 'aim', part('torso.bastion', {
    head: 'head.dome', core: 'core.honeycomb', back: part('backpack.arsenal', sides({ mount: 'mount.missile-rack' })), ...sides({ mount: 'mount.railgun' }),
    'arm.L': part('arm.cannon', {}, { barrel: 'rotary' }), 'arm.R': part('arm.cannon', {}, { barrel: 'howitzer', length: 1.5 }),
    waist: part('pelvis.treads', {}, { dozer: true, guards: 'schurzen', length: 1.15 }),
  })),

  mech('02', 'MOTHWING ORACLE', 'GHOST SIGNAL', 'wings', 'descend', part('torso.seraph', {
    head: 'head.hero', core: 'core.crystal', back: part('backpack.seraph', sides({ wing: 'wing.butterfly' })),
    'arm.L': part('arm.seraph', { hand: 'weapon.energy-bow' }), 'arm.R': part('arm.seraph', { forearm: 'forearm.folding-blade' }),
    waist: part('pelvis.seraph', sides({ leg: part('leg.thruster', { knee: 'knee.shield' }), hip: 'hip.booster' })),
  })),

  mech('40', 'PALE COIL', 'ASHEN PILGRIM', 'serpent', 'standby', part('torso.relic', {
    head: part('head.relic', sides({ crest: 'crest.antler' }), { horns: 1.4 }), core: 'core.heart', back: 'backpack.relic',
    'arm.L': 'arm.relic', 'arm.R': part('arm.relic', { hand: 'weapon.whipblade' }),
    waist: part('pelvis.naga', {}, { rear: 1.2, coil: 1.15, turns: 1.6 }),
  }, { ribs: 6, gape: 0.5, spines: 1.2 })),

  mech('16', 'FENRISULFR', 'MOONLIT WOLF', 'eclipse', 'standby', part('torso.fenrir', {
    'arm.L': part('arm.fenrir', { forearm: null }), 'arm.R': part('arm.fenrir', { forearm: part('forearm.tonfa', {}, { length: 4 }) }),
    waist: part('pelvis.fenrir', sides({ leg: 'leg.fenrir' })),
  })),

  mech('27', 'NOCTURNE', 'HIGH ALTITUDE', 'wings', 'descend', part('torso.fenrir', {
    head: part('head.fenrir', {}, { beak: 1.8, crest: 1.7, face: 'sealed', gem: false }), core: 'core.orb', back: part('backpack.fenrir', sides({ wing: part('wing.binders', {}, { length: 4.2, count: 2, fan: 14, seams: false }) })),
    'arm.L': part('arm.fenrir', { forearm: null }), 'arm.R': part('arm.fenrir', { forearm: null, hand: bent({ bladeHinge: -4, headRoll: 72 }, part('weapon.war-scythe', {}, { haft: 4.4, reach: 4.2 })) }),
    waist: part('pelvis.fenrir', sides({ leg: part('leg.fenrir', {}, { foot: 'stiletto', wings: 0.4 }) }), { tails: 1.5 }),
  })),

  mech('44', 'OLD GOLIATH', 'FIELD DEPOT', 'hex', 'standby', part('torso.goliath', {
    back: 'backpack.booster',
    'arm.L': 'arm.goliath', 'arm.R': part('arm.goliath', { forearm: 'forearm.gauntlet' }),
    waist: part('pelvis.goliath', sides({ leg: 'leg.goliath' })),
  })),

  mech('21', 'GREENHOUSE', 'CLEAN ROOM', 'cross', 'standby', part('torso.canopy', {
    ...sides({ mount: 'mount.missile-rack' }), back: 'backpack.booster', core: null,
    'arm.L': part('arm.goliath', { pauldron: 'pauldron.turbine', hand: null }, { slab: 'skeleton' }), 'arm.R': part('arm.goliath', { pauldron: 'pauldron.turbine', hand: 'weapon.greatsword' }, { slab: 'skeleton' }),
    waist: part('pelvis.goliath', sides({ leg: part('leg.goliath', { knee: 'knee.lamp' }, { disc: 0.6 }) })),
  })),

  mech('03', 'PALE SIGNAL', 'PORCELAIN', 'delta', 'descend', part('torso.wraith', {
    'arm.L': 'arm.wraith', 'arm.R': part('arm.wraith', { hand: 'weapon.gunblade' }), back: null,
    waist: part('pelvis.wraith', sides({ leg: 'leg.wraith' })),
  })),

  mech('99', 'RED HARVEST', 'OPEN FURNACE', 'skull', 'standby', part('torso.ravager', {
    'arm.L': 'arm.ravager', 'arm.R': part('arm.ravager', { forearm: 'forearm.reaper' }),
    waist: part('pelvis.ravager', sides({ leg: 'leg.ravager' })),
  })),
];

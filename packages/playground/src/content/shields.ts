import type { Craft } from '../roster.ts';

/**
 * What a machine can hold up against a hit. The parts it carries decide which sort of shield it gets and how much that
 * takes. A machine without any such part still has an emergency field, which is small and gone in a moment.
 */
export type ShieldId = 'wall' | 'field' | 'mirror' | 'spare';

export interface ShieldKind {
  name: string;
  say: string;
  /** Share of a hit that it stops. */
  cut: number;
  /** How far to each side of the aim it reaches, in radians. */
  arc: number;
  /** Seconds that a full one lasts if nothing hits it. */
  hold: number;
  /** Seconds to load an empty one, before the reactor has its say. */
  load: number;
  /** Share of what it stopped that goes back to where it came from. */
  back: number;
}

export const SHIELDS: Record<ShieldId, ShieldKind> = {
  wall: { name: 'STEEL WALL', say: 'blocks 95% from the front, nothing from behind', cut: 0.95, arc: 1.35, hold: 9, load: 9, back: 0 },
  field: { name: 'FIELD', say: 'blocks 80% from every side', cut: 0.8, arc: Math.PI, hold: 5, load: 7.5, back: 0 },
  mirror: { name: 'MIRROR', say: 'blocks 68% from every side and reflects half of it', cut: 0.68, arc: Math.PI, hold: 4, load: 9, back: 0.5 },
  spare: { name: 'EMERGENCY FIELD', say: 'blocks 55% for up to 2 s. Every build has it. Add a shield part for a stronger one', cut: 0.55, arc: Math.PI, hold: 2, load: 10, back: 0 },
};

/** Parts that make a shield, and what each of them is worth. 1 is as much as a single part can do. */
const MAKERS: Record<Craft, Record<string, readonly [Exclude<ShieldId, 'spare'>, number]>> = {
  mecha: {
    'weapon.tower-shield': ['wall', 1], 'forearm.beam-shield': ['field', 0.7], 'forearm.buckler': ['mirror', 0.55], 'knee.shield': ['wall', 0.12],
    'pauldron.bastion': ['wall', 0.2], 'pauldron.boulder': ['wall', 0.24], 'wing.elytra': ['wall', 0.25], 'pauldron.binder': ['field', 0.2],
  },
  dreadmech: {
    'weapon.pavise': ['wall', 1], 'battery.buckler': ['wall', 0.5], 'shoulder.bulwark': ['wall', 0.2], 'shoulder.citadel': ['wall', 0.15], 'knee.block': ['wall', 0.1], 'skirt.plates': ['wall', 0.12],
    'reactor.ring': ['field', 0.4], 'back.fin': ['field', 0.15],
  },
  animech: { 'pod.barrier': ['field', 0.8], 'pack.howdah': ['wall', 0.3], 'head.triceratops': ['wall', 0.4], 'pack.plates': ['wall', 0.25], 'head.rhino': ['wall', 0.12] },
  exo: {
    'gun.aegis': ['field', 0.8], 'wing.mantlet': ['wall', 0.4], 'pauldron.warden': ['wall', 0.2], 'arm.warden': ['wall', 0.15], 'tasset.lames': ['wall', 0.1], 'tasset.plate': ['wall', 0.1], 'cape.regal': ['field', 0.3],
  },
  dreadnought: { 'prow.aegis': ['field', 1], 'escort.mirrors': ['mirror', 0.8], 'mast.pylon': ['field', 0.5], 'flak.aegis': ['field', 0.2] },
  swarm: { 'drone.mirror': ['mirror', 0.8], 'halo.plates': ['wall', 0.6], 'halo.petals': ['wall', 0.5], 'halo.gyro': ['field', 0.3], 'mind.crown': ['field', 0.35], 'drone.moth': ['field', 0.3], 'drive.ring': ['field', 0.2], 'emitter.nova': ['field', 0.2] },
};
/** What a part is worth for a shield, for the workshop. */
export const makes = (craft: Craft, part: string) => MAKERS[craft][part] ?? null;

export interface Shield extends ShieldKind {
  id: ShieldId;
  /** Damage it can stop before it breaks. */
  most: number;
  /** Parts that hold it up, each once. */
  parts: readonly string[];
}

/** The shield of a build: the sort that most of its shield parts are for, as strong as all of them together. */
export function shieldOf(craft: Craft, parts: readonly string[], hp: number, output = 0): Shield {
  const worth: Record<ShieldId, number> = { wall: 0, field: 0, mirror: 0, spare: 0.01 }, used = new Set<string>();
  for (const p of parts) { const m = MAKERS[craft][p]; if (m) { worth[m[0]] += m[1]; used.add(p); } }
  const id = (Object.keys(worth) as ShieldId[]).reduce((a, b) => (worth[b] > worth[a] ? b : a)), sum = worth.wall + worth.field + worth.mirror, kind = SHIELDS[id];
  // Two small shields are better than one, but ten are not ten times as good.
  const most = Math.round(hp * (0.14 + 0.46 * (1 - Math.exp(-1.3 * sum))));
  return { ...kind, id, most, parts: [...used], load: kind.load / (1 + Math.min(0.35, Math.max(0, output) / 1200)) };
}

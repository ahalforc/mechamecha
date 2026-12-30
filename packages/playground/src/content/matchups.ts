import type { Craft } from '../roster.ts';

/**
 * Every monster belongs to one of six classes, and every class has one kind of machine that is made for it. `power` is
 * what a hit does, `grip` how easy it is to land one: it scales the size of what counts as a hit, and how well aim
 * assist and homing shots hold on. Mechs hit harder than exos, but a nimble target is half as big to them.
 */
export type TraitId = 'nimble' | 'armored' | 'fortress' | 'cluster' | 'feral' | 'massive';

export interface Trait {
  name: string;
  /** The machine that is made for it. */
  hunter: Craft;
  say: string;
  /** For the HUD and the field guide. */
  color: string;
  power: Record<Craft, number>;
  grip: Record<Craft, number>;
}

const EVEN: Record<Craft, number> = { mecha: 1, dreadmech: 1, animech: 1, exo: 1, dreadnought: 1, swarm: 1 };

export const TRAITS: Record<TraitId, Trait> = {
  nimble: {
    name: 'NIMBLE', hunter: 'exo', color: '#5fe0ff', say: 'Small and fast. Dodges slow shots and is hard for homing shots to follow.',
    power: { exo: 1.35, mecha: 0.95, dreadmech: 0.6, animech: 1, dreadnought: 0.7, swarm: 0.9 }, grip: { exo: 1.35, mecha: 0.5, dreadmech: 0.35, animech: 0.8, dreadnought: 0.4, swarm: 0.8 },
  },
  armored: {
    name: 'ARMORED', hunter: 'mecha', color: '#ffb04a', say: 'Heavy armor. Light guns do about half damage.',
    power: { mecha: 1.5, dreadmech: 1, animech: 0.9, exo: 0.55, dreadnought: 0.95, swarm: 0.5 }, grip: EVEN,
  },
  fortress: {
    name: 'FORTRESS', hunter: 'dreadnought', color: '#ff7a5c', say: 'Long-range artillery behind heavy walls. Ship guns do the most damage.',
    power: { dreadnought: 1.7, mecha: 0.65, dreadmech: 0.95, animech: 0.7, exo: 0.45, swarm: 0.5 }, grip: EVEN,
  },
  cluster: {
    name: 'CLUSTER', hunter: 'swarm', color: '#c58bff', say: 'Groups of small targets. Drones do the most damage, big guns the least.',
    power: { swarm: 1.6, exo: 0.85, mecha: 0.6, dreadmech: 0.5, animech: 0.8, dreadnought: 0.45 }, grip: EVEN,
  },
  feral: {
    name: 'FERAL', hunter: 'animech', color: '#a8f05a', say: 'Runs, circles and charges. Only another animal keeps up with it.',
    power: { animech: 1.5, mecha: 0.95, dreadmech: 0.7, exo: 0.8, dreadnought: 0.55, swarm: 0.75 }, grip: EVEN,
  },
  massive: {
    name: 'MASSIVE', hunter: 'dreadmech', color: '#7fd0a0', say: 'Living rock. Small hits bounce off, so bring something that breaks mountains.',
    power: { dreadmech: 1.5, dreadnought: 0.95, mecha: 0.8, animech: 0.75, exo: 0.5, swarm: 0.45 }, grip: EVEN,
  },
};

/** What the rules need to know about a target. Training dummies have no class. */
interface Target { trait?: TraitId; boss?: boolean }

/** Everybody has to be able to fight a boss, so its class counts for half. */
const ease = (v: number, boss: boolean | undefined) => (boss ? 1 + (v - 1) * 0.5 : v);
export const powerOn = (t: Target, craft: Craft) => (t.trait ? ease(TRAITS[t.trait].power[craft], t.boss) : 1);
/** Nothing the size of a house is hard to hit. */
export const gripOn = (t: Target, craft: Craft) => (t.trait && !t.boss ? TRAITS[t.trait].grip[craft] : 1);

export type Verdict = 'strong' | 'even' | 'poor';
/** How a machine does against a target, in one word. */
export const verdictOn = (t: Target, craft: Craft): Verdict => { const v = powerOn(t, craft) * gripOn(t, craft); return v >= 1.2 ? 'strong' : v <= 0.76 ? 'poor' : 'even'; };
/** The class that a machine is made for. */
export const preyOf = (craft: Craft) => (Object.keys(TRAITS) as TraitId[]).find((id) => TRAITS[id].hunter === craft)!;

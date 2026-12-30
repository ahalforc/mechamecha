import { describe, expect, it } from 'vitest';
import { resolve, totalStats } from '#engine';
import { hullOf } from '../src/game/hull.ts';
import { MIGHT, loosen, tune } from '../src/game/pilot.ts';
import { formationOf, wayOf } from '../src/game/swarm.ts';
import { catalogues, type Craft } from '../src/roster.ts';

const { registry, presets } = catalogues.swarm;
const numbers = (craft: Craft) => { const c = catalogues[craft]; return c.presets.map((bp) => tune(craft, totalStats(c.registry, resolve(c.registry, loosen(bp.root))))); };
const middle = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

describe('swarms', () => {
  it('have drones that fight in different ways', () => {
    expect(new Set(registry.fitting(['drone']).map((p) => wayOf(p.tags)))).toEqual(new Set(['gun', 'lance', 'saw', 'guard']));
    expect(wayOf(['machine'])).toBe('gun');
  });

  it('have an emitter for every formation, and a factory build that shows it', () => {
    const all = ['spear', 'gate', 'nova', 'hammer'];
    expect(new Set(registry.fitting(['emitter']).map((p) => formationOf(p.tags)))).toEqual(new Set(all));
    const shown = presets.map((bp) => JSON.stringify(bp.root)).flatMap((s) => registry.fitting(['emitter']).filter((p) => s.includes(`"${p.id}"`)).map((p) => formationOf(p.tags)));
    // The one that the cores come with does not have to be named in a build.
    expect(new Set(['spear', ...shown])).toEqual(new Set(all));
  });

  it('are only hit in the core, whether it lies or stands', () => {
    for (const [low, high] of [[[-3, -2, -5], [3, 2, 5]], [[-2, -6, -2], [2, 6, 2]]] as const) for (const { at, r } of hullOf('swarm', low, high)) {
      expect(r).toBeLessThanOrEqual(2.1);
      expect(at.y - r).toBeGreaterThanOrEqual(low[1] - 0.6); expect(at.y + r).toBeLessThanOrEqual(high[1] + 0.6);
      expect(at.z - r).toBeGreaterThanOrEqual(low[2] - 0.6); expect(at.z + r).toBeLessThanOrEqual(high[2] + 0.6);
    }
  });
});

describe('balance', () => {
  const [mecha, exo, ship, swarm] = (['mecha', 'exo', 'dreadnought', 'swarm'] as const).map(numbers) as [ReturnType<typeof numbers>, ReturnType<typeof numbers>, ReturnType<typeof numbers>, ReturnType<typeof numbers>];

  it('every kind of machine hurts about the same, counting half of it as blade for those that have hands', () => {
    const both = (c: typeof exo, might: number) => middle(c.map((t) => t.damage)) * (1 + might) / 2, all = [both(mecha, MIGHT.mecha), both(exo, MIGHT.exo), both(ship, 1), both(swarm, 1)];
    expect(Math.max(...all) / Math.min(...all)).toBeLessThan(1.6);
  });

  it('no dreadnought is far ahead of the others', () => { const d = ship.map((t) => t.damage); expect(Math.max(...d) / Math.min(...d)).toBeLessThan(1.6); });

  it('a core is vulnerable: nowhere near a dreadnought, and faster', () => {
    expect(Math.max(...swarm.map((t) => t.hp))).toBeLessThan(Math.min(...ship.map((t) => t.hp)) / 1.8);
    expect(middle(swarm.map((t) => t.speed))).toBeGreaterThan(middle(ship.map((t) => t.speed)));
  });
});

import { describe, expect, it } from 'vitest';
import { PartRegistry } from '#engine';

/**
 * What parts promise each other. A part that breaks one of these still builds, but
 * nothing fits it, or the poses cannot move it.
 */
const registry = PartRegistry.fromModules(import.meta.glob('../src/parts/**/*.ts', { eager: true }));
registry.strict = true;
const ROOT = 'core';
const sockets = registry.all().flatMap((p) => registry.template(p.id).sockets.map((s) => ({ part: p.id, ...s.def })));
const kinds = new Set(registry.kinds());

describe('contracts', () => {
  it('every socket accepts a kind that exists', () => {
    expect(sockets.flatMap((s) => s.accepts.filter((k) => !kinds.has(k)).map((k) => `${s.part}, socket ${s.id}: there is no kind "${k}"`))).toEqual([]);
  });

  it('every kind fits somewhere', () => {
    expect([...kinds].filter((k) => k !== ROOT && !sockets.some((s) => s.accepts.includes(k))).map((k) => `nothing has a socket for "${k}"`)).toEqual([]);
  });

  it('every part belongs to a style family', () => {
    // Families are the tags of the root parts. The randomiser matches parts by them.
    const families = new Set(registry.fitting([ROOT]).flatMap((p) => p.tags ?? []));
    expect(registry.all().filter((p) => !p.tags?.some((t) => families.has(t))).map((p) => `${p.id} needs one of the tags ${[...families].join(', ')}`)).toEqual([]);
  });

  // Swapping cores keeps the swarm because every core offers the same sockets.
  const both = (id: string) => [`${id}.L`, `${id}.R`];
  const standard = ['mind', 'drive', 'emitter', 'halo', 'flight1', 'flight2', 'flight3', ...['fab', 'vane'].flatMap(both)];
  it.each(registry.fitting([ROOT]).map((p) => p.id))('%s offers the standard sockets', (id) => {
    const have = registry.template(id).sockets.map((s) => s.def.id);
    expect(standard.filter((c) => !have.includes(c)), 'missing sockets').toEqual([]);
  });

  // The game takes hold of every drone by this joint and flies it by itself. See `drones/_flight.ts`.
  it.each(registry.fitting(['drone']).map((p) => p.id))('%s has drones that can leave the core', (id) => {
    const { bones, fx } = registry.template(id), drones = bones.flatMap((b, i) => (/^drone\d+$/.test(b.name) ? [i] : []));
    expect(drones.length).toBeGreaterThanOrEqual(4);
    const owner = (i: number): number => (i < 0 || drones.includes(i) ? i : owner(bones[i]!.parent));
    expect(bones.filter((b, i) => b.geometry && owner(i) < 0).map((b) => b.name), 'geometry that belongs to no drone').toEqual([]);
    expect(fx.filter((f) => f.def.kind === 'muzzle' && owner(f.bone) < 0)).toEqual([]);
    expect(new Set(fx.filter((f) => f.def.kind === 'muzzle').map((f) => f.def.shot)).size, 'one way of attacking').toBeLessThanOrEqual(1);
    expect(registry.get(id)!.tags!.filter((t) => ['gun', 'lance', 'saw', 'guard'].includes(t)), 'what it does in a fight').toHaveLength(1);
  });

  it.each(registry.fitting(['emitter']).map((p) => p.id))('%s says which formation it calls', (id) => {
    expect(registry.get(id)!.tags!.filter((t) => ['spear', 'gate', 'nova', 'hammer'].includes(t))).toHaveLength(1);
  });
});

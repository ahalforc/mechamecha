import { describe, expect, it } from 'vitest';
import { PartRegistry } from '#engine';

/**
 * What parts promise each other. A part that breaks one of these still builds, but
 * nothing fits it, or the poses cannot move it.
 */
const registry = PartRegistry.fromModules(import.meta.glob('../src/parts/**/*.ts', { eager: true }));
registry.strict = true;
const ROOT = 'beast';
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

  it('limbs have the joints that poses move', () => {
    const channels: Record<string, string[]> = {
      foreleg: ['forePitch', 'foreRoll', 'foreKnee', 'foreAnkle'],
      hindleg: ['hipPitch', 'hipRoll', 'knee', 'ankle'],
      arm: ['shoulderPitch', 'shoulderRoll', 'elbow'],
      wing: ['wingSweep', 'flap', 'wingFold', 'wingTip'],
      head: ['headPitch', 'headRoll', 'jaw'],
      tail: ['tailLift', 'tail0', 'tail1'],
    };
    expect(registry.all().flatMap((p) => {
      const have = registry.template(p.id).bones.map((b) => b.joint?.channel);
      return (channels[p.kind] ?? []).filter((c) => !have.includes(c)).map((c) => `${p.id} has no "${c}" joint`);
    })).toEqual([]);
  });
});

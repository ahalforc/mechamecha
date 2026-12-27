import { describe, expect, it } from 'vitest';
import { encodeBlueprint, renderProblems, resolve, totalStats, walk, type Blueprint } from '#engine';
import type { ShotKind } from '../src/engine/model/builder.ts';
import { batteryOf } from '../src/game/arsenal.ts';
import { loosen, tune } from '../src/game/pilot.ts';
import { catalogues, craftOf, randomBuild, readBuild, type Craft } from '../src/roster.ts';

const crafts = Object.values(catalogues);
for (const c of crafts) c.registry.strict = true; // a part that fails to build fails its test instead of turning into a crate

/** Batteries that a build has guns for. */
const batteries = (craft: Craft, bp: Blueprint) => {
  const { registry } = catalogues[craft];
  return new Set([...walk(resolve(registry, loosen(bp.root)))].flatMap((n) => registry.template(n.node.part, n.node.params).fx
    .filter((f) => f.def.kind === 'muzzle').map((f) => batteryOf(f.def.shot as ShotKind, registry.get(n.node.part)!.kind, craft === 'dreadnought'))));
};

describe.each(crafts.flatMap((c) => c.presets.map((bp) => [c.craft, bp.name, bp] as const)))('%s %s', (craft, _, bp) => {
  const { registry } = catalogues[craft];

  it('is recognised and complete', async () => {
    expect(craftOf(bp)).toBe(craft);
    const back = await readBuild(`http://localhost/#u=${await encodeBlueprint(bp)}`);
    expect(back).toMatchObject({ craft, missing: [], bp: { name: bp.name } });
    expect((await readBuild(JSON.stringify(bp))).craft).toBe(craft);
  });

  it('can be flown and can fight', () => {
    const t = tune(craft, totalStats(registry, resolve(registry, loosen(bp.root))));
    for (const [k, v] of Object.entries(t)) if (k !== 'heft') expect(v, k).toBeGreaterThan(0);
    expect(t.heft).toBeGreaterThanOrEqual(0); expect(t.heft).toBeLessThanOrEqual(1);
    expect(batteries(craft, bp).size).toBeGreaterThan(0);
  });
});

describe('builds', () => {
  it('random ones resolve and are armed', () => {
    for (const { craft } of crafts) for (let i = 0; i < 12; i++) {
      const bp = randomBuild(craft, `t${i}`);
      expect(craftOf(bp)).toBe(craft);
      expect(batteries(craft, bp).size, `${craft} t${i}`).toBeGreaterThan(0);
    }
  });

  it('says what is wrong with things that are not builds', async () => {
    await expect(readBuild('garbage!!')).rejects.toThrow('not a build');
    await expect(readBuild(JSON.stringify({ v: 1, name: 'x', root: { part: 'nope' } }))).rejects.toThrow('"nope"');
  });

  it('keep hand-set joints, except those that walking and aiming need', () => {
    expect(loosen({ part: 'a', joints: { knee: 20, elbow: 30 }, children: { x: { part: 'b', joints: { waistYaw: 5 } } } }))
      .toEqual({ part: 'a', joints: { elbow: 30 }, children: { x: { part: 'b' } } });
  });

  it('all catalogues loaded without problems', () => { expect([...crafts.flatMap((c) => c.registry.problems), ...renderProblems]).toEqual([]); });
});

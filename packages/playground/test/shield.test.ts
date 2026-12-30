import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { walk, resolve } from '#engine';
import { SHIELDS, makes, shieldOf } from '../src/content/shields.ts';
import { PARRY, Shield } from '../src/game/shield.ts';
import { CRAFTS, catalogues, type Craft } from '../src/roster.ts';

const partsOf = (craft: Craft, n: number) => { const { registry, presets } = catalogues[craft]; return [...walk(resolve(registry, presets[n]!.root))].map((x) => x.node.part); };
/** Just enough of a machine to hold a shield up. */
const holder = (parts: string[], craft: Craft = 'mecha') => new Shield({ craft, tuning: { hp: 1000 }, stats: { output: 0 }, actor: { unit: { instances: parts.map((id) => ({ def: { id } })) }, yaw: 0 }, center: (v: THREE.Vector3) => v.set(0, 5, 0) } as never);
const front = new THREE.Vector3(0, 5, 50), back = new THREE.Vector3(0, 5, -50), run = (s: Shield, seconds: number, held: boolean) => { for (let t = 0; t < seconds; t += 0.025) s.update(0.025, held); };

describe('shields', () => {
  it('come from the parts of a build, and every class has parts for them', () => {
    for (const craft of CRAFTS) {
      const { registry, presets } = catalogues[craft], known = registry.all().filter((p) => makes(craft, p.id));
      expect(known.length, craft).toBeGreaterThan(2);
      for (const p of registry.all()) if (registry.does(p.id).includes('shield')) expect(makes(craft, p.id), `${craft} ${p.id} shows a shield`).not.toBeNull();
      const kinds = presets.map((_, n) => shieldOf(craft, partsOf(craft, n), 1000));
      expect(new Set(kinds.map((k) => k.id)).size, `${craft} factory builds`).toBeGreaterThan(1);
      for (const k of kinds) { expect(k.most).toBeGreaterThan(130); expect(k.most).toBeLessThan(600); }
    }
  }, 30_000); // every part of every class

  it('are named after the part that does most, and more parts take more', () => {
    const none = shieldOf('mecha', [], 1000), tower = shieldOf('mecha', ['weapon.tower-shield'], 1000), more = shieldOf('mecha', ['weapon.tower-shield', 'knee.shield', 'knee.shield'], 1000);
    expect(none.id).toBe('spare'); expect(tower.id).toBe('wall'); expect(tower.most).toBeGreaterThan(none.most * 2); expect(more.most).toBeGreaterThan(tower.most);
    expect(shieldOf('mecha', ['forearm.buckler'], 1000).id).toBe('mirror'); expect(shieldOf('mecha', ['forearm.beam-shield'], 1000, 400).load).toBeLessThan(SHIELDS.field.load);
  });

  it('stop hits while they are up, run down, break, and load again', () => {
    const s = holder(['forearm.beam-shield']);
    expect(s.block(100, front, front).left).toBe(100);
    run(s, PARRY + 0.1, true);
    const { left, stopped } = s.block(100, back, front); expect(left).toBeCloseTo(20); expect(stopped).toBeCloseTo(80);
    expect(s.block(1e4, front, front).broke).toBe(true); expect(s.up).toBe(false);
    run(s, 1.5, true); expect(s.up, 'a broken one stays down').toBe(false);
    run(s, 4, false); expect(s.broken).toBe(false); run(s, 6, false); expect(s.charge).toBe(1);
    run(s, s.spec.hold + 0.2, true); expect(s.broken, 'held for too long').toBe(true);
  });

  it('that go up at the last moment stop everything for free', () => {
    const s = holder(['weapon.tower-shield']);
    s.update(0.05, true);
    const hit = s.block(500, front, front); expect(hit.parried).toBe(true); expect(hit.left).toBe(0); expect(s.charge).toBeGreaterThan(0.98);
    expect(holder([]).block(10, front, front).parried).toBe(false);
  });

  it('made of steel only cover the front', () => {
    const s = holder(['weapon.tower-shield']);
    run(s, 1, true); expect(s.block(100, back, front).left).toBe(100); expect(s.block(100, front, front).left).toBeCloseTo(5);
  });
});

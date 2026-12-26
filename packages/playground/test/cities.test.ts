import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cities } from '../src/content/cities.ts';
import { sectors } from '../src/content/sectors.ts';
import { WATER } from '../src/game/plan.ts';
import type { View } from '../src/game/view.ts';
import { FIELD, World } from '../src/game/world.ts';
import { Paths } from '../src/server/paths.ts';

const on = (id: string, seed = 'x', view: View | null = null) => { const w = new World(view); w.build({ sector: id, seed: `${id}-${seed}-1` }); return w; };

describe('cities', () => {
  it('each have a place in the cycle', () => { expect(sectors.map((s) => s.id).sort()).toEqual(Object.keys(cities).sort()); });

  it.each(sectors.map((s) => s.id))('%s: is full of houses that stand where houses can', (id) => {
    const w = on(id), { plan } = w;
    expect(plan.plots.length).toBeGreaterThan(110); expect(plan.plots.length).toBeLessThan(700);
    for (const p of plan.plots) {
      expect(Math.hypot(p.x, p.z), 'clear of the landing pad').toBeGreaterThan(FIELD.room);
      if (plan.wet) expect(plan.shore(p.x, p.z), 'on dry land').toBeGreaterThan(2);
      expect(p.h, 'taller than a person').toBeGreaterThan(4); expect([p.x, p.y, p.z, p.w, p.d].every(Number.isFinite)).toBe(true);
    }
    // Nobody lives in the same place as somebody else.
    for (const p of plan.plots) expect(plan.plots.filter((q) => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < Math.min(p.w, p.d) * 0.5).length).toBe(0);
    for (const p of w.props) expect([p.x, p.z, p.top, p.base].every(Number.isFinite)).toBe(true);
    expect(w.height(0, 0)).toBeCloseTo(0, 0);
  });

  it.each(sectors.map((s) => s.id))('%s: is the same on the server and on a page', (id) => {
    const view = { scene: new THREE.Scene(), town: new THREE.MeshBasicMaterial(), setFog() {}, setGround() {} } as unknown as View;
    const a = on(id), b = on(id, 'x', view), brief = (w: World) => w.props.map((p) => [p.n, p.x, p.z, p.r, p.hp, p.base]);
    expect(brief(b)).toEqual(brief(a));
    // Every house comes down by itself, and leaves the rest of its street alone.
    const house = b.props.find((p) => p.part)!, mesh = house.part!.mesh, before = mesh.geometry.getAttribute('position').count;
    b.topple(house, 1, 0);
    expect(house.mesh).not.toBeNull(); expect(mesh.geometry.getAttribute('position').count).toBe(before);
    b.update(20);
    expect(house.mesh!.visible).toBe(false);
  });

  it('are wet where the map says so', () => {
    for (const [id, x, z] of [['sanfrancisco', 100, 180], ['hongkong', -20, -80], ['newyork', 36, 89], ['rio', -140, -110], ['cairo', -76, -70]] as const) expect(on(id).height(x, z), id).toBeLessThan(WATER);
    expect(on('cairo').height(104, -78)).toBeGreaterThan(WATER);
  });
});

describe('houses', () => {
  const w = on('newyork'), o = w.props.find((p) => p.half[0] > 3 && p.hp < 1e6)!, axis = new THREE.Vector3(o.c, 0, -o.s);
  it('are as solid as they look, whichever way they are turned', () => {
    const wall = new THREE.Vector3(o.x, 0, o.z).addScaledVector(axis, o.half[0] - 0.1), street = wall.clone().addScaledVector(axis, 0.5);
    expect(w.gap(o, wall.x, wall.z)).toBeCloseTo(-0.1); expect(w.gap(o, street.x, street.z)).toBeCloseTo(0.4);
    const p = wall.clone().setY(o.base + 1);
    expect(w.collide(p, 1.5)).not.toBeNull(); expect(w.gap(o, p.x, p.z)).toBeGreaterThan(1.4);
  });
  it('can be stood on', () => { expect(w.floor(o.x, o.z, o.top + 3)).toBe(o.top); expect(w.floor(o.x, o.z, o.base + 1)).toBeLessThan(o.top); });
});

describe('streets', () => {
  it.each(sectors.map((s) => s.id))('%s: lead a small monster from anywhere to the pad', (id) => {
    const w = on(id), paths = new Paths(w), prey = { id: 1, pos: new THREE.Vector3(0, 0, 0) };
    let lost = 0, walks = 0;
    for (let k = 0; k < 40; k++) {
      const a = k * 2.4, r = 60 + ((k * 37) % 120), p = new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r);
      if (w.near(p.x, p.z).some((o) => w.gap(o, p.x, p.z) < 2)) continue;
      walks++;
      let t = 0;
      for (; t < 60 && Math.hypot(p.x, p.z) > 12; t += 0.05) {
        const d = Math.hypot(p.x, p.z), [x, z] = paths.toward(p, prey, t + k * 100) ?? [-p.x / d, -p.z / d];
        p.x += x * 0.6; p.z += z * 0.6; p.y = w.height(p.x, p.z);
        w.collide(p, 1.2);
      }
      if (t >= 60) lost++;
    }
    expect(walks).toBeGreaterThan(5); expect(lost).toBeLessThanOrEqual(walks * 0.05);
  });
});

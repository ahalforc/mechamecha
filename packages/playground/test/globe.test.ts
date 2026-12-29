import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SLOTS } from '#engine';
import { HAZARDS } from '../src/content/hazards.ts';
import { DREAD, HOME, SITES, galaxies, planets, threatAt, wavesOf } from '../src/content/planets.ts';
import { BLEND, FIELD, Globe } from '../src/game/globe.ts';
import { BED } from '../src/game/plan.ts';

const globes = planets.map((p) => new Globe(p));
/** Directions spread evenly over a ball. */
const around = (n: number) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * i + 1) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y); return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); });

describe('the worlds', () => {
  it('are spread over several galaxies, and every one of them has a home', () => {
    expect(galaxies.length).toBeGreaterThanOrEqual(3);
    for (const g of galaxies) expect(planets.filter((p) => p.galaxy === g.id).length, g.name).toBeGreaterThanOrEqual(3);
    for (const p of planets) expect(galaxies.some((g) => g.id === p.galaxy), p.name).toBe(true);
    expect(new Set(planets.map((p) => p.id)).size).toBe(planets.length);
    expect(planets[0]!.id).toBe(HOME);
  });

  it('are different: with cities and without, with farms, with and without air', () => {
    const has = (kind: (typeof SITES)[number]) => planets.filter((p) => p.sites.some((s) => s.kind === kind));
    for (const k of SITES) expect(has(k).length, k).toBeGreaterThan(0);
    expect(planets.some((p) => !p.sites.some((s) => s.kind === 'city'))).toBe(true);
    expect(planets.some((p) => p.sites.filter((s) => s.kind === 'farm').length >= 4)).toBe(true);
    expect(planets.some((p) => p.air.thick === 0)).toBe(true);
    expect(new Set(planets.flatMap((p) => p.hazards))).toEqual(new Set(Object.keys(HAZARDS)));
  });

  it('get harder, and every step of the ladder is there', () => {
    for (let t = 1; t <= 10; t++) expect(planets.some((p) => p.threat === t), `threat ${t}`).toBe(true);
    for (const p of planets) { const [a, b] = wavesOf(p); expect(b).toBeGreaterThan(a); expect((b - a + 1) % 10).toBe(0); expect(DREAD[threatAt(p, a)]).toBeTruthy(); }
    expect(wavesOf({ threat: 3 })).toEqual([21, 30]);
  });

  it.each(planets.map((p, i) => [p.name, i] as const))('%s has room for each of its sites', (_, i) => {
    const g = globes[i]!, all = g.charts.slice(0, g.sites.length);
    expect(new Set(g.sites.map((s) => s.id)).size).toBe(g.sites.length);
    all.forEach((a, n) => all.forEach((b, m) => { if (m > n) expect(a.arc(a.up, b.up), `${g.sites[n]!.name} and ${g.sites[m]!.name}`).toBeGreaterThan(BLEND[0] * 2); }));
  });

  it('have a map close to every spot', () => { for (const g of globes) for (const n of around(400)) expect(g.toSite(n, g.nearest(n)) / g.radius, g.planet.name).toBeLessThan(0.95); });

  it.each(planets.map((p, i) => [p.name, i] as const))('%s has land without holes or cliffs in the wrong place', (_, i) => {
    const g = globes[i]!, slots = new Set<number>();
    let sea = 0, top = 0;
    const all = around(3000);
    for (const n of all) {
      const h = g.wild(n);
      expect(Number.isFinite(h)).toBe(true);
      if (g.wet) expect(h).toBeGreaterThanOrEqual(BED);
      expect(h).toBeLessThan(g.radius * 0.16); expect(h).toBeGreaterThan(-90);
      top = Math.max(top, h); if (g.wet && h < -0.85) sea++;
      const s = g.cover(n, h, 0.9, 0.5); slots.add(s); expect(SLOTS[s]).toBeTruthy();
    }
    expect(top).toBeGreaterThan(9);
    expect(slots.size).toBeGreaterThanOrEqual(2);
    // The share of the sea is what makes one world an archipelago and the other a desert.
    if (g.planet.id === 'calypso') expect(sea / all.length).toBeGreaterThan(0.6);
    if (g.planet.id === 'terra') { expect(sea / all.length).toBeGreaterThan(0.3); expect(sea / all.length).toBeLessThan(0.75); }
    if (!g.wet) expect(sea).toBe(0);
  });

  it('joins the plan of a site to the wild around it without a step', () => {
    const g = globes[0]!, step = 1.5;
    for (const i of [0, 7, 9]) for (let a = 0; a < 6.2; a += 0.7) for (let r = FIELD.radius; r < BLEND[1] + 30; r += step) {
      const h = (k: number) => g.heightAt(i, Math.sin(a) * k, Math.cos(a) * k);
      expect(Math.abs(h(r) - h(r + step)), `${g.sites[i]!.name} at ${r.toFixed()}`).toBeLessThan(9);
    }
  });

  it('is the same land on whichever map it is looked up', () => {
    const g = globes[0]!;
    for (const n of around(40)) { const i = g.nearest(n), q = g.charts[i]!.toMap(n.clone().multiplyScalar(g.radius)); expect(g.heightAt(i, q.x, q.z)).toBeCloseTo(g.height(n), 6); }
  });
});

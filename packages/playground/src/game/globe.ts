import * as THREE from 'three';
import { SLOTS, seeded, type Slot } from '#engine';
import type { Planet, Site } from '../content/planets.ts';
import { noise3D } from './noise.ts';
import { BED, Plan, SKYLINE, WATER } from './plan.ts';
import { Chart, place } from './sphere.ts';

/**
 * The land of a whole planet. Around each site it is what the plan of that site says, and everywhere else it is made of
 * noise. The server and every page work it out on their own and come to the same hills.
 */
type V = THREE.Vector3;
const { min, max, abs, floor, cos, sin, sqrt, exp, PI } = Math;
const clamp = (v: number, a: number, b: number) => min(b, max(a, v));
const ease = (t: number) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };

/** How the middle of a site is laid out: the field that the kaiju keep to, and the room that the landing pad needs. */
export const FIELD = { radius: 210, cell: 4.6, pad: 1.7, room: 34 };
/** From here on the plan of a site gives way to the wild, and here it has no say any more. */
export const BLEND = [SKYLINE + 4, 440] as const;

const number = (text: string) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 8; };
const index = (s: Slot) => SLOTS.indexOf(s);

export class Globe {
  readonly radius: number;
  /** One map for each site, and a few more so that nowhere is far from the middle of one. */
  readonly charts: readonly Chart[];
  private plans: (Plan | undefined)[];
  private noise;
  private pits: { at: V; r: number; deep: number; near: number }[] = [];
  private readonly touch: number;
  private readonly slots;

  constructor(readonly planet: Planet) {
    const R = (this.radius = planet.radius), rng = seeded(`craters ${planet.id}`);
    const charts = planet.sites.map((s) => new Chart(R, place(...s.at)));
    // Maps of the empty land in between, where the last ones are furthest away.
    for (let i = 0; i < 60; i++) { const y = 1 - (2 * i + 1) / 60, a = i * 2.39996, k = sqrt(1 - y * y), n = new THREE.Vector3(cos(a) * k, y, sin(a) * k); if (charts.every((c) => c.up.dot(n) < 0.8)) charts.push(new Chart(R, n)); }
    this.charts = charts;
    this.plans = planet.sites.map(() => undefined);
    this.noise = noise3D(`globe ${planet.id}`);
    this.touch = cos(BLEND[1] / R);
    const { craters = 0 } = planet.terrain;
    for (let i = 0; i < craters * 90; i++) {
      const y = rng() * 2 - 1, a = rng() * PI * 2, k = sqrt(1 - y * y), r = 22 + 150 * rng() ** 3;
      this.pits.push({ at: new THREE.Vector3(cos(a) * k, y, sin(a) * k), r, deep: 4 + r * 0.13, near: cos(min(PI, (r * 1.6) / R)) });
    }
    const { shore, wet, dry, high, steep } = planet.cover;
    this.slots = { shore: index(shore), wet: index(wet), dry: index(dry), high: index(high), steep: index(steep), white: index('white'), crops: (['trim', 'gold', 'tertiary', 'trim', 'gold', 'primary'] as const).map(index), soils: planet.sites.map((s) => s.soil.map(index)) };
  }

  get sites(): readonly Site[] { return this.planet.sites; }
  /** Whether there is any sea. */
  get wet() { return this.planet.terrain.sea > -1; }

  /** Works out a site the first time that somebody asks for it. That takes a moment for a big city. */
  plan(i: number): Plan { return (this.plans[i] ??= new Plan(this.sites[i]!.city, number(`${this.planet.id} ${this.sites[i]!.id}`), FIELD.radius, FIELD.room)); }
  planned(i: number) { return !!this.plans[i]; }

  /** The map whose middle is closest to a direction. `sites` leaves out those without one. */
  nearest(n: V, sites = false) { let best = 0, most = -2; for (let i = 0; i < (sites ? this.sites.length : this.charts.length); i++) { const d = this.charts[i]!.up.dot(n); if (d > most) { most = d; best = i; } } return best; }
  /** Metres over the ground to a site. */
  toSite(n: V, i: number) { return this.charts[i]!.arc(this.charts[i]!.up, n); }

  /** The land as it was before anybody came. */
  wild(n: V) {
    const { noise: f, radius: R, planet: { terrain: { sea, relief, hills, mountains, dunes = 0, mesas = 0, canyons = 0 } } } = this, x = n.x * R, y = n.y * R, z = n.z * R;
    const c = f(x / 640, y / 640, z / 640) * 1.25 + f(x / 270 + 9, y / 270, z / 270) * 0.5 + f(x / 120, y / 120 + 5, z / 120) * 0.2, land = sea > -1 ? c - sea * 0.62 + 0.03 : 1;
    if (land < 0) return max(BED, 0.15 + land * 34);
    const k = ease(land / 0.22);
    let h = 0.15 + relief * (sea > -1 ? land / (land + 0.5) : 0.5 + c * 0.7);
    h += hills * k * (f(x / 92 + 3, y / 92, z / 92) + 0.4 * f(x / 38, y / 38, z / 38 + 7));
    const mask = ease((f(x / 460 + 50, y / 460, z / 460) + 0.02) / 0.34) * k;
    if (mask > 0) { const a = 1 - abs(f(x / 190, y / 190 + 31, z / 190)) * 1.7, b = 1 - abs(f(x / 74, y / 74, z / 74 + 17)) * 1.7; h += mask * mountains * (0.72 * a * abs(a) + 0.28 * a * b); }
    if (dunes) { const w = f(x / 150, y / 150, z / 150 + 3) * 5, s = 1 - abs(sin((x + y * 0.6 + z * 0.3) / 26 + w)); h += dunes * s * s * (0.5 + 0.5 * f(x / 300, y / 300 + 8, z / 300)) * (1 - mask); }
    for (const { at, r, deep, near } of this.pits) {
      const d = at.x * n.x + at.y * n.y + at.z * n.z;
      if (d < near) continue;
      const t = (Math.acos(min(1, d)) * R) / r, rim = (t - 1) / 0.17;
      h += (t < 1 ? (t * t - 1) * deep : 0) * (1 - 0.25 * ease((0.3 - t) / 0.2)) + exp(-rim * rim) * deep * 0.34;
    }
    if (mesas && h > 0) { const q = h / mesas, s = floor(q); h = (s + ease((q - s - 0.36) / 0.24)) * mesas + (q - s) * 0.7; }
    if (canyons) h -= canyons * k * (1 - ease(abs(f(x / 360 + 90, y / 360, z / 360)) / 0.055));
    return sea > -1 ? max(h, land < 0.03 ? -0.2 : 0.1) : h;
  }

  /** How high the ground is above the level of the sea, in the direction `n` from the middle. */
  height(n: V) { const h = this.shape(n); return this.planet.liquid === 'ice' ? max(h, WATER) : h; }
  private shape(n: V) {
    let h = NaN;
    for (let i = 0; i < this.sites.length; i++) {
      const c = this.charts[i]!;
      if (c.up.dot(n) < this.touch) continue;
      const q = c.toMap(at.copy(n).multiplyScalar(this.radius), at), w = 1 - ease((Math.hypot(q.x, q.z) - BLEND[0]) / (BLEND[1] - BLEND[0]));
      if (w >= 1) return this.plan(i).height(q.x, q.z);
      if (w > 0) { if (Number.isNaN(h)) h = this.wild(n); h += (this.plan(i).height(q.x, q.z) - h) * w; }
    }
    return Number.isNaN(h) ? this.wild(n) : h;
  }
  /** The same for a spot on the map of a site. */
  heightAt(i: number, x: number, z: number) {
    if (i >= this.sites.length || x * x + z * z >= BLEND[0] ** 2) return this.height(this.charts[i]!.dir(x, z, spot));
    const h = this.plan(i).height(x, z);
    return this.planet.liquid === 'ice' ? max(h, WATER) : h;
  }
  /** Is there water over the ground here, if it is low enough? A pit that somebody has dug stays dry. */
  floods(n: V) { return this.wet && !this.sites.some((s, i) => s.city.pit && this.charts[i]!.up.dot(n) > this.touch && this.toSite(n, i) < BLEND[0]); }
  floodsAt(i: number, x: number, z: number) { return this.wet && !(this.sites[i]?.city.pit && x * x + z * z < BLEND[0] ** 2); }

  /** How damp the ground is, -1..1. Forests and deserts follow from that. */
  damp(n: V) { const R = this.radius, f = this.noise; return f(n.x * R / 330 + 200, n.y * R / 330, n.z * R / 330) + 0.35 * f(n.x * R / 80, n.y * R / 80 + 60, n.z * R / 80); }

  /** Colour of a piece of land: a slot of the ground's paint. `flat` is 1 where it is level, and `r` is a dice for ragged edges. */
  cover(n: V, h: number, flat: number, r: number): number {
    const { slots, planet } = this, i = this.nearest(n, true), far = this.toSite(n, i);
    if (far < BLEND[0] + (BLEND[1] - BLEND[0]) * r) {
      const [level, hill, steep] = slots.soils[i]!, { snow } = this.sites[i]!.city;
      return snow && h > snow + (r - 0.5) * 9 ? slots.white : flat < 0.5 && abs(h) > 3 ? steep! : h > 5 ? hill! : level!;
    }
    if ((planet.snow !== undefined && h > planet.snow + (r - 0.5) * 16) || (planet.pole !== undefined && abs(Math.asin(clamp(n.y, -1, 1))) * (180 / PI) > planet.pole + (r - 0.5) * 5)) return slots.white;
    if (flat < 0.66) return slots.steep;
    if (this.wet && h < 1.1 + r) return slots.shore;
    if (h > planet.terrain.mountains * 0.42 + 12 + r * 8) return slots.high;
    const damp = this.damp(n), { farmed = 0 } = planet.terrain;
    // Square after square, as far as a combine gets in a day.
    if (farmed && flat > 0.93 && h < 26 && abs(damp) < farmed * 1.1) {
      const k = this.radius / 74, x = floor(n.x * k), y = floor(n.y * k), z = floor(n.z * k), d = Math.imul(x * 73 + y * 179 + z * 283 + 7, 2654435761) >>> 0;
      if (d % 100 < 88) return slots.crops[(d >>> 9) % slots.crops.length]!;
    }
    return damp + (r - 0.5) * 0.24 > -0.04 ? slots.wet : slots.dry;
  }
}
const at = new THREE.Vector3(), spot = new THREE.Vector3();
export { WATER };

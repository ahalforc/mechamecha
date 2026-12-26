import * as THREE from 'three';
import type { Livery } from '../assembly/types.ts';
import { SLOTS, type Slot } from '../model/slots.ts';

/**
 * Colour lives in ramps: eight hand-tuned-looking steps per material slot, from ink
 * to specular. Shading only ever picks a step, which keeps the result looking like
 * a limited pixel-art palette instead of a posterised 3D render.
 */
export const RAMP_STEPS = 8;
/** The G-buffer keeps `slot + 16 * row` in a half float, which counts in whole numbers up to 2048. More rows than this would blur together. */
export const MAX_ROWS = 128;

type Lab = [number, number, number];

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToLab(hex: string): Lab {
  const n = parseInt(hex.slice(1), 16);
  const r = toLin(((n >> 16) & 255) / 255), g = toLin(((n >> 8) & 255) / 255), b = toLin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function labToRgb([L, a, b]: Lab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return rgb.map((c) => Math.min(1, Math.max(0, toSrgb(Math.max(0, c))))) as [number, number, number];
}

const mix = (a: Lab, b: Lab, t: number): Lab => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Matte ramp: shadows sink toward the shadow hue, highlights bleach toward a cool white. */
export function hullRamp(hex: string, shadow: string): [number, number, number][] {
  const base = hexToLab(hex);
  const sh = hexToLab(shadow);
  const down = [0.17, 0.33, 0.52, 0.76];
  // Dark paint keeps some light in its shadows, or it would vanish into the black backdrop. Ink stays reserved for outlines.
  const lift = [0.13, 0.19, 0.25, 0.32], dim = Math.min(1, base[0] / 0.42);
  const pull = [0.72, 0.55, 0.36, 0.16];
  const out: Lab[] = [];
  for (let i = 0; i < 4; i++) {
    const L = Math.max(lift[i]! * dim, base[0] * down[i]!);
    const k = L / Math.max(0.2, base[0]);
    const own: Lab = [L, base[1] * (0.35 + 0.65 * k), base[2] * (0.35 + 0.65 * k)];
    const tint: Lab = [L, sh[1] * 0.75, sh[2] * 0.75];
    out.push(mix(own, tint, pull[i]!));
  }
  out.push(base);
  const white: Lab = [0.985, -0.012, -0.012];
  for (const t of [0.28, 0.58, 0.94]) out.push(mix(base, white, t));
  return out.map(labToRgb);
}

/** Emissive ramp: saturated fringe to white-hot core. */
export function glowRamp(hex: string): [number, number, number][] {
  const base = hexToLab(hex);
  const white: Lab = [1, 0, 0];
  const out: Lab[] = [0.28, 0.45, 0.68, 0.88].map((k) => [base[0] * k, base[1] * Math.min(1, k * 1.25), base[2] * Math.min(1, k * 1.25)] as Lab);
  out.push(base, mix(base, white, 0.3), mix(base, white, 0.6), mix(base, white, 0.92));
  return out.map(labToRgb);
}

const EMISSIVE = new Set<Slot>(['glow', 'energy', 'heat', 'light']);

/** Colours for slots a livery does not mention. */
export const DEFAULT_COLORS: Record<Slot, string> = {
  primary: '#7f9c94', secondary: '#1d2b4f', tertiary: '#b9a48c', trim: '#dfe6df', frame: '#3a3f4a', joint: '#7b7f86',
  steel: '#a9b4c2', dark: '#15161c', gold: '#c9a052', glass: '#2b3f55', glow: '#22f0a0', energy: '#5dffc9',
  heat: '#ff9a3c', hazard: '#e0572f', white: '#e8e6dd', light: '#ffd58a',
};

/** Texture holding every ramp: x = step, y = row * 16 + slot. Row 0 is the unit livery. */
export class PaletteTexture {
  readonly texture: THREE.DataTexture;
  private data = new Uint8Array(RAMP_STEPS * SLOTS.length * MAX_ROWS * 4);
  private hex: string[][] = [];
  private rows = 1;

  constructor() {
    this.texture = new THREE.DataTexture(this.data, RAMP_STEPS, SLOTS.length * MAX_ROWS, THREE.RGBAFormat);
    this.texture.magFilter = this.texture.minFilter = THREE.NearestFilter;
    this.texture.colorSpace = THREE.NoColorSpace;
  }

  /** Clears per-part rows and writes the unit livery to row 0. */
  begin(livery: Livery) {
    this.rows = 1;
    this.write(0, livery.colors, livery.shadow);
  }

  /** Allocates a row for a part with its own colours. */
  addRow(livery: Livery, paint: Partial<Record<string, string>>): number {
    if (this.rows >= MAX_ROWS) return 0;
    this.write(this.rows, { ...livery.colors, ...(paint as Record<string, string>) }, livery.shadow);
    return this.rows++;
  }

  /** Writes one row by its number, for a scene that hands out the rows itself. */
  setRow(row: number, livery: Livery, paint: Partial<Record<string, string>> = {}) {
    this.write(row, { ...livery.colors, ...(paint as Record<string, string>) }, livery.shadow);
  }

  private write(row: number, colors: Record<string, string>, shadow: string) {
    this.hex[row] = SLOTS.map((s) => colors[s] ?? DEFAULT_COLORS[s]);
    SLOTS.forEach((slot, i) => {
      const hex = this.hex[row]![i]!;
      const ramp = EMISSIVE.has(slot) ? glowRamp(hex) : hullRamp(hex, shadow);
      ramp.forEach((c, step) => {
        const o = ((row * SLOTS.length + i) * RAMP_STEPS + step) * 4;
        this.data[o] = Math.round(c[0] * 255);
        this.data[o + 1] = Math.round(c[1] * 255);
        this.data[o + 2] = Math.round(c[2] * 255);
        this.data[o + 3] = 255;
      });
    });
    this.texture.needsUpdate = true;
  }

  /** Display-space colour of a slot, for effects and UI accents. */
  color(slot: Slot, row = 0, target = new THREE.Vector3()) {
    const n = parseInt((this.hex[row] ?? this.hex[0])![SLOTS.indexOf(slot)]!.slice(1), 16);
    return target.set(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }
}

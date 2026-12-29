import * as THREE from 'three';
import { DECALS, seeded, type Decal } from '../model/builder.ts';

/** World units covered by one repeat of the panel texture. */
export const PANEL_UNITS = 8;
const SIZE = 512;

/**
 * Tileable surface detail, sampled in real units so density is constant everywhere.
 * R: panel seams. G: tone per panel. B: circuit traces. A: rivets and small marks.
 */
export function makePanelTexture(seed = 'panels'): THREE.DataTexture {
  const rng = seeded(seed);
  const data = new Uint8Array(SIZE * SIZE * 4);
  const put = (x: number, y: number, ch: number, v: number) => {
    const i = (((y % SIZE) + SIZE) % SIZE) * SIZE * 4 + (((x % SIZE) + SIZE) % SIZE) * 4 + ch;
    if (v > data[i]!) data[i] = v;
  };
  const fill = (x: number, y: number, w: number, h: number, ch: number, v: number) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) data[((y + j) % SIZE) * SIZE * 4 + ((x + i) % SIZE) * 4 + ch] = v;
  };
  const line = (x: number, y: number, w: number, h: number, ch: number, v = 255) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, ch, v);
  };

  // Panels: recursive splits, uneven on purpose, some with dog-leg corners.
  const split = (x: number, y: number, w: number, h: number, depth: number) => {
    const min = 26;
    const stop = depth > 2 && (rng() < 0.16 || (w < min * 2 && h < min * 2));
    if (stop || depth > 8) {
      fill(x, y, w, h, 1, 60 + Math.floor(rng() * 136));
      line(x, y, w, 2, 0);
      line(x, y, 2, h, 0);
      if (w > 40 && h > 40 && rng() < 0.55) {
        const nw = 10 + Math.floor(rng() * w * 0.35), nh = 8 + Math.floor(rng() * h * 0.35);
        const left = rng() < 0.5, low = rng() < 0.5;
        const nx = left ? x : x + w - nw, ny = low ? y : y + h - nh;
        fill(nx, ny, nw, nh, 1, 50 + Math.floor(rng() * 150));
        line(nx, low ? ny + nh : ny, nw, 2, 0);
        line(left ? nx + nw : nx, ny, 2, nh, 0);
      }
      if (rng() < 0.4) for (const [cx, cy] of [[7, 7], [w - 8, 7], [7, h - 8], [w - 8, h - 8]] as const) line(x + cx, y + cy, 2, 2, 3);
      if (rng() < 0.22 && w > 34) {
        const n = 3 + Math.floor(rng() * 3), vx = x + 10 + Math.floor(rng() * (w - 30)), vy = y + 8 + Math.floor(rng() * Math.max(1, h - 26));
        for (let i = 0; i < n; i++) line(vx, vy + i * 4, 14, 2, 0, 200);
      }
      return;
    }
    const vertical = w > h * 1.15 ? true : h > w * 1.15 ? false : rng() < 0.5;
    const t = 0.28 + rng() * 0.44;
    if (vertical) {
      const k = Math.max(12, Math.floor(w * t));
      split(x, y, k, h, depth + 1);
      split(x + k, y, w - k, h, depth + 1);
    } else {
      const k = Math.max(12, Math.floor(h * t));
      split(x, y, w, k, depth + 1);
      split(x, y + k, w, h - k, depth + 1);
    }
  };
  split(0, 0, SIZE, SIZE, 0);

  // Circuit traces: long runs along V with 45 degree jogs, ending in square pads.
  for (let n = 0; n < 17; n++) {
    let x = Math.floor((n + rng() * 0.8) * (SIZE / 17)), y = Math.floor(rng() * SIZE);
    const legs = 3 + Math.floor(rng() * 5);
    line(x - 3, y - 3, 8, 8, 2);
    for (let l = 0; l < legs; l++) {
      const run = 24 + Math.floor(rng() * 90);
      line(x, y, 3, run, 2);
      y += run;
      const dir = rng() < 0.5 ? -1 : 1;
      const jog = 6 + Math.floor(rng() * 14);
      for (let k = 0; k < jog; k++) line(x + k * dir, y + k, 3, 3, 2);
      x += jog * dir;
      y += jog;
      if (rng() < 0.3) {
        const r2 = 14 + Math.floor(rng() * 30);
        line(Math.min(x, x + r2 * dir), y, r2, 3, 2);
        x += r2 * dir;
      }
    }
    line(x - 2, y - 2, 7, 7, 2);
  }

  const t = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Emblems a unit can wear. Drawn on a 32x32 grid so they stay crisp at sprite size. */
export const EMBLEMS: Record<string, (c: CanvasRenderingContext2D) => void> = {
  serpent: (c) => { c.lineWidth = 4; c.beginPath(); c.moveTo(6, 26); c.bezierCurveTo(30, 28, 2, 12, 16, 12); c.bezierCurveTo(30, 12, 26, 2, 12, 6); c.stroke(); c.fillRect(8, 3, 7, 6); },
  star: (c) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 6 : 15; c.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); } c.fill(); },
  delta: (c) => { c.beginPath(); c.moveTo(16, 2); c.lineTo(30, 29); c.lineTo(16, 21); c.lineTo(2, 29); c.fill(); },
  eclipse: (c) => { c.beginPath(); c.arc(16, 16, 14, 0, 7); c.arc(20, 12, 10, 0, 7, true); c.fill(); },
  cross: (c) => { c.fillRect(12, 2, 8, 28); c.fillRect(2, 9, 28, 8); },
  skull: (c) => { c.beginPath(); c.arc(16, 13, 11, 0, 7); c.fill(); c.fillRect(10, 20, 12, 9); c.clearRect(9, 11, 5, 6); c.clearRect(18, 11, 5, 6); c.clearRect(13, 25, 2, 5); c.clearRect(17, 25, 2, 5); },
  wings: (c) => { for (let i = 0; i < 4; i++) { c.fillRect(1 + i * 2, 7 + i * 5, 12 - i * 2, 3); c.fillRect(19, 7 + i * 5, 12 - i * 2, 3); } c.fillRect(14, 4, 4, 25); },
  hex: (c) => { c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i * Math.PI) / 3; c.lineTo(16 + Math.cos(a) * 13, 16 + Math.sin(a) * 13); } c.stroke(); c.fillRect(13, 13, 6, 6); },
};

const COLS = 4, ROWS = 2, CELL = 128;

/** Atlas of stencils. Redrawn when the unit's number, name or emblem changes. */
export class DecalAtlas {
  readonly texture: THREE.Texture;
  private canvas: HTMLCanvasElement | null = null;

  constructor() {
    if (typeof document === 'undefined') { this.texture = new THREE.Texture(); return; }
    this.canvas = document.createElement('canvas');
    this.canvas.width = COLS * CELL;
    this.canvas.height = ROWS * CELL;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.colorSpace = THREE.NoColorSpace;
    this.draw('07', 'UNIT', 'delta');
  }

  draw(number: string, name: string, emblem: string) {
    const c = this.canvas?.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, COLS * CELL, ROWS * CELL);
    const cell = (kind: Decal, fn: () => void) => {
      const i = DECALS.indexOf(kind);
      c.save();
      c.beginPath();
      c.rect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL);
      c.clip();
      c.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL);
      c.fillStyle = c.strokeStyle = '#fff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      fn();
      c.restore();
    };
    const text = (s: string, font: string, h: number) => {
      c.font = font;
      const w = Math.max(1, c.measureText(s).width);
      c.translate(64, 66);
      c.scale(Math.min(3, 122 / w), h);
      c.fillText(s, 0, 0);
    };
    cell('number', () => text(number || '00', '900 96px Impact, "Arial Black", sans-serif', 1.3));
    cell('name', () => text((name || 'UNIT').toUpperCase(), '900 40px "Arial Black", Impact, sans-serif', 2.6));
    cell('emblem', () => { c.scale(4, 4); (Object.hasOwn(EMBLEMS, emblem) ? EMBLEMS[emblem]! : EMBLEMS.delta!)(c); });
    cell('warning', () => { c.lineWidth = 12; c.beginPath(); c.moveTo(64, 14); c.lineTo(118, 112); c.lineTo(10, 112); c.closePath(); c.stroke(); c.fillRect(58, 48, 12, 34); c.fillRect(58, 90, 12, 11); });
    cell('stripes', () => { for (let i = -2; i < 6; i++) { c.beginPath(); c.moveTo(i * 32, 128); c.lineTo(i * 32 + 18, 128); c.lineTo(i * 32 + 82, 0); c.lineTo(i * 32 + 64, 0); c.fill(); } });
    cell('arrow', () => { c.beginPath(); c.moveTo(64, 8); c.lineTo(116, 64); c.lineTo(84, 64); c.lineTo(84, 120); c.lineTo(44, 120); c.lineTo(44, 64); c.lineTo(12, 64); c.fill(); });
    cell('code', () => { const r = seeded(number + name); for (let y = 0; y < 4; y++) for (let x = 6; x < 120;) { const w = 4 + Math.floor(r() * 16); c.fillRect(x, 14 + y * 28, w, 14); x += w + 6; } });
    cell('kanji', () => text('機動', '900 64px "Hiragino Kaku Gothic StdN", "Yu Gothic", "Noto Sans JP", sans-serif', 1.8));
    this.texture.needsUpdate = true;
  }
}

export const DECAL_GRID = [COLS, ROWS] as const;

import type { PartBuilder, Slot, Solid, V2, V3 } from '#engine';

const DEG = Math.PI / 180;

/**
 * Curved shutter: a slice of a hollow sphere `width` degrees wide, running from latitude
 * `from` to `to`, centred on +Z. Bottom is -90, top is +90.
 */
export function shutter(b: PartBuilder, R: number, thick: number, width: number, from: number, to: number, o: Parameters<PartBuilder['solid']>[1] = {}, steps = 8) {
  const out: Solid = { p: [], uv: [] };
  const at = (r: number, lat: number, lon: number): V3 => [Math.cos(lat) * Math.sin(lon) * r, Math.sin(lat) * r, Math.cos(lat) * Math.cos(lon) * r];
  const quad = (a: V3, c: V3, d: V3, e: V3, u: V2, v: V2) => {
    out.p.push(...a, ...c, ...d, ...a, ...d, ...e);
    out.uv.push(u[0], u[1], v[0], u[1], v[0], v[1], u[0], u[1], v[0], v[1], u[0], v[1]);
  };
  const cols = 3, w = (width * DEG) / 2, r1 = R - thick;
  for (let i = 0; i < steps; i++) {
    const a = (from + ((to - from) * i) / steps) * DEG, c = (from + ((to - from) * (i + 1)) / steps) * DEG;
    for (let j = 0; j < cols; j++) {
      const l = -w + (2 * w * j) / cols, m = -w + (2 * w * (j + 1)) / cols;
      quad(at(R, a, l), at(R, a, m), at(R, c, m), at(R, c, l), [l * R, a * R], [m * R, c * R]);
      quad(at(r1, a, m), at(r1, a, l), at(r1, c, l), at(r1, c, m), [l * R, a * R], [m * R, c * R]);
    }
    quad(at(r1, a, -w), at(R, a, -w), at(R, c, -w), at(r1, c, -w), [0, a * R], [thick, c * R]);
    quad(at(R, a, w), at(r1, a, w), at(r1, c, w), at(R, c, w), [0, a * R], [thick, c * R]);
  }
  for (const [lat, flip] of [[from * DEG, 1], [to * DEG, -1]] as const) for (let j = 0; j < cols; j++) {
    const l = -w + (2 * w * j) / cols, m = -w + (2 * w * (j + 1)) / cols, [p, q] = flip > 0 ? [l, m] : [m, l];
    quad(at(r1, lat, p), at(r1, lat, q), at(R, lat, q), at(R, lat, p), [l * R, 0], [m * R, thick]);
  }
  return b.solid(out, { crease: 40, ...o });
}

/** Faceted crystal along +Y. Every facet gets its own brightness, so it sparkles even when it glows. */
export function gem(b: PartBuilder, r: number, h: number, sides: number, mat: Slot, o: { base?: number; shoulder?: number; bias?: number } = {}) {
  const base = o.base ?? 0.5, sh = o.shoulder ?? 0.72;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, c = ((i + 1) / sides) * Math.PI * 2;
    const tri: V2[] = [[0, 0], [Math.cos(a), Math.sin(a)], [Math.cos(c), Math.sin(c)]];
    const lean = Math.sin(a + 0.9) * 1.5 + (i % 2 ? 0.7 : -0.5);
    b.loft(tri, [[0, r * base, r * base], [h * sh, r, r], [h, r * 0.06, r * 0.06]], { mat, bias: (o.bias ?? 0) + lean, crease: 0, panel: 0 });
  }
}

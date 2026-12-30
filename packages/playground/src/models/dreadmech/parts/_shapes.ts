import type { Opt, PartBuilder, Slot, V2, V3 } from '#engine';
import { PROFILE, windows } from '#engine';
import type { Style } from '../content/swings.ts';

/**
 * What makes something look big is what is small next to it. Ladders, railings and lit windows are here, and there should be
 * a few on every part. A deckhand is 0.2 units tall, a door 0.24.
 */

/** Block of cast armour: chamfered all around and narrower at both ends. */
export function slab(b: PartBuilder, [w, h, d]: V3, o: Opt & { cut?: number; top?: number; low?: number } = {}) {
  const e = o.cut ?? Math.min(h * 0.22, 0.16), top = o.top ?? 0.84, low = o.low ?? 0.84;
  return b.loft(PROFILE.plate, [[-h / 2, w * low, d * low], [-h / 2 + e, w, d], [h / 2 - e, w, d], [h / 2, w * top, d * top]], o);
}

/** Rungs between two rails, standing up along +Y and facing +Z. */
export function ladder(b: PartBuilder, h: number, o: Opt = {}) {
  const n = Math.max(2, Math.round(h / 0.11));
  b.group(o, () => {
    for (const x of [-0.055, 0.055]) b.box([0.014, h, 0.03], { at: [x, h / 2, 0.02], mat: o.mat ?? 'joint', bevel: 0, panel: 0 });
    for (let i = 0; i < n; i++) b.box([0.1, 0.014, 0.014], { at: [0, ((i + 0.5) * h) / n, 0.03], mat: o.mat ?? 'joint', bevel: 0, panel: 0 });
  });
}

/** Railing along a line of points. People work up here. */
export function rail(b: PartBuilder, pts: readonly V3[], o: Opt & { h?: number } = {}) {
  const h = o.h ?? 0.13, mat = o.mat ?? 'joint';
  b.group(o, () => {
    for (const y of [h, h * 0.55]) b.tube(pts.map(([x, py, z]): V3 => [x, py + y, z]), 0.009, { mat, seg: 4, smooth: false, panel: 0 });
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i]!, q = pts[i + 1]!, l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.max(1, Math.round(l / 0.2));
      for (let k = i ? 1 : 0; k <= n; k++) b.box([0.015, h, 0.015], { at: [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n + h / 2, p[2] + ((q[2] - p[2]) * k) / n], mat, bevel: 0, panel: 0 });
    }
  });
}

/** A row of lit windows in a dark band. Faces +Z. */
export function ports(b: PartBuilder, w: number, n: number, o: Opt & { h?: number; lit?: number } = {}) {
  const h = o.h ?? 0.09;
  b.group(o, () => {
    b.box([w, h * 1.5, 0.03], { mat: 'dark', bevel: 0.008, panel: 0 });
    windows(b, [w * 0.94, h * 1.7], n, 1, { at: [0, 0, 0.022], lit: o.lit ?? 0.8 });
  });
}

/** A line of paint along an edge, or a lit seam. Faces +Z. */
export const line = (b: PartBuilder, from: V2, to: V2, z: number, o: Opt & { w?: number } = {}) => {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  return b.box([Math.hypot(dx, dy), o.w ?? 0.035, 0.03], { bevel: 0.004, panel: 0, mat: 'trim', ...o, at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, z], rot: [0, 0, (Math.atan2(dy, dx) * 180) / Math.PI] });
};

/** Handle for the fist, from z0 to z1, with bands around it. */
export function haft(b: PartBuilder, z0: number, z1: number, r = 0.1, o: { mat?: Slot; band?: Slot; n?: number } = {}) {
  const len = z1 - z0, n = o.n ?? Math.max(3, Math.round(len / 0.4));
  b.cyl(r, len, { axis: 'z', at: [0, 0, (z0 + z1) / 2], mat: o.mat ?? 'frame', seg: 10, panel: 0 });
  b.group({ at: [0, 0, (z0 + z1) / 2] }, () => b.row(n, [0, 0, (len * 0.92) / n], () => b.cyl(r * 1.22, 0.07, { axis: 'z', mat: o.band ?? 'joint', seg: 10, bevel: 0.015, panel: 0 })));
}

/** Makes FIRE swing this weapon. `tip` is how far it reaches along +Z from the fist, `style` the moves it is swung with. */
export const slash = (b: PartBuilder, tip: number, style: Style, color: Slot = 'heat') => b.muzzle({ at: [0, 0, 0.8], shot: 'slash', len: tip - 0.8, rate: 1.1, color, style });

/** Handle of a gun that hangs under the fist: the bar, a post to the front and a rail below. */
export function cradle(b: PartBuilder, drop = 0.5) {
  haft(b, -0.5, 0.55, 0.09, { band: 'joint', n: 3 });
  b.prism([[-0.62, 0.1], [-0.42, 0.1], [-0.36, -drop + 0.05], [-0.5, -drop - 0.08], [-0.72, -drop]], 0.2, { axis: 'x', mat: 'frame', bevel: 0.03, panel: 0 });
  b.prism([[-0.5, -drop + 0.08], [0.72, -drop + 0.08], [0.72, 0.1], [0.5, 0.1], [0.46, -drop - 0.08], [-0.5, -drop - 0.08]], 0.18, { axis: 'x', mat: 'frame', bevel: 0.025, panel: 0 });
}

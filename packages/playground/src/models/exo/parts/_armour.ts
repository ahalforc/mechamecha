import { type Opt, type PartBuilder, type Slot, squircle, type V2 } from '#engine';
import { type ShellOpts, shell } from './_shapes.ts';

/**
 * What all suits share: where the body bends, the dark layer that is worn underneath, and plates with a rolled edge.
 * An exo has the proportions of a person, a bit over seven heads tall, and stands about 8.5 units high in the editor.
 */
export const FRAME = { neck: 1.04, shoulder: 0.62, waist: -1.3, hip: [0.47, -0.56], thigh: 1.95, shin: 2, up: 1.32, fore: 1.28 } as const;

/** A curved plate with a rolled edge along the bottom, which follows the dip of the plate. */
export function lame(b: PartBuilder, r0: number, r1: number, y0: number, y1: number, o: Opt & ShellOpts & { edge?: Slot; rim?: number } = {}) {
  const { edge = 'gold', rim = 0.07, ...rest } = o, dip = o.dip ?? 0, r = r1 + ((r0 - r1) * rim) / (y0 - y1);
  shell(b, r0, r1, y0, y1, rest);
  const { belly: _b, bias: _i, ...plain } = rest;
  shell(b, r + 0.016, r1 + 0.018, y1 + rim - Math.abs(dip), y1 - 0.02, { ...plain, peak: -dip, t: (o.t ?? 0.06) + 0.03, mat: edge, panel: 0 });
}

/** The layer underneath: ribbed, dark, and tight enough to show how the wearer is built. */
export function undersuit(b: PartBuilder, w: number, wy: number, o: { ribs?: number; mat?: Slot; rib?: Slot } = {}) {
  const soft = squircle(2.3, 18), mat = o.mat ?? 'dark';
  b.loft(soft, [[wy - 0.1, 0.8, 0.56], [wy + 0.26, 0.74, 0.52], [-0.52, 0.98 * w, 0.66, 0, 0.02], [-0.1, 1.32 * w, 0.8, 0, 0.02], [0.35, 1.6 * w, 0.84, 0, -0.02], [0.74, 1.4 * w, 0.68, 0, -0.06], [0.98, 0.56, 0.46, 0, -0.05]], { mat, crease: 60, panel: 0 });
  const n = o.ribs ?? 4;
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1), y = wy + 0.12 + t * (-0.5 - wy);
    shell(b, 0.39 + t * 0.07, 0.4 + t * 0.07, y + 0.07, y - 0.05, { arc: 200, squash: 0.74, t: 0.05, mat: o.rib ?? 'joint', panel: 0 });
  }
  b.cyl(0.19, 0.34, { at: [0, 1.06, -0.04], mat: 'joint', seg: 12, panel: 0 });
  b.row(3, [0, 0.09, 0], () => b.torus(0.195, 0.026, { at: [0, 1.06, -0.04], mat: 'dark', seg: 14, tube: 4, panel: 0 }));
  b.mirror(() => b.cyl(0.27, 0.3, { axis: 'x', at: [0.92 * w, FRAME.shoulder, -0.02], mat: 'joint', seg: 16, bevel: 0.05, panel: 0 }));
}

/** Floating mounting points, from the top down. A bigger spread leaves room for bulky shoulders. */
const MOUNTS = [['mount1', [1.75, 1.95, -0.75], 'Floating mount, high'], ['mount2', [2.75, 0.55, -0.55], 'Floating mount, side'], ['mount3', [2.2, -1.25, -0.95], 'Floating mount, low']] as const;

/** Every suit has the same sockets, so anything fits anywhere. The defaults are what the family wears. */
export function fittings(b: PartBuilder, w: number, wy: number, o: { family: string; core?: string; coreAt?: readonly [number, number, number]; back?: string | null; guns?: readonly (string | null)[]; spread?: number }) {
  b.socket('helm', { at: [0, FRAME.neck + 0.04, -0.02], accepts: 'helm', label: 'Helm', default: `helm.${o.family}` });
  b.socket('core', { at: o.coreAt ?? [0, 0.3, 0.7], accepts: 'core', label: 'Core', default: o.core ?? 'core.ember', optional: false });
  b.mirror((s) => b.socket(`arm.${s}`, { at: [1.08 * w, FRAME.shoulder, -0.02], accepts: 'arm', label: `Arm ${s}`, default: `arm.${o.family}` }));
  b.socket('back', { at: [0, 0.4, -0.5], accepts: ['pack', 'cape'], label: 'Back', default: o.back ?? null, trails: true });
  b.socket('belt', { at: [0, wy, 0], accepts: 'belt', label: 'Belt', default: `belt.${o.family}`, optional: false });
  MOUNTS.forEach(([id, [x, y, z], label], i) => b.mirror((s) => {
    // Held close at ease, and further out when things get serious.
    b.joint(`${id}${s}`, { at: [x * (o.spread ?? 1), y, z], slide: [0.8, 0.35 - i * 0.3, 0.2], min: -0.5, max: 2, rest: 0, deploy: 0.35, sway: [0.06, 0.13, i * 0.31], label: `Drift ${i + 1}${s}`, hidden: true }, () => {
      b.socket(`${id}.${s}`, { accepts: 'gun', label: `${label} ${s}`, group: 'mounts', default: o.guns?.[i] ?? null });
    });
  }));
}

/** Outline of a strip of cloth with folds in it, seen from the edge. */
const fold = (folds: number, thick: number): V2[] => {
  const n = Math.max(6, Math.round(folds * 6)), z = (i: number) => 0.5 * Math.cos((i / n) * folds * Math.PI * 2);
  return [...Array.from({ length: n + 1 }, (_, i): V2 => [i / n - 0.5, z(i) - thick]), ...Array.from({ length: n + 1 }, (_, i): V2 => [0.5 - i / n, z(n - i) + thick])];
};

export interface Drape {
  /** Width at the top and at the hem. */
  w: number;
  hem?: number;
  len: number;
  n?: number;
  /** How many folds run down it, and how deep they are. */
  folds?: number;
  deep?: number;
  mat?: Slot;
  /** Colour of a band along both edges, and how wide it is. */
  trim?: Slot;
  band?: number;
  end?: 'straight' | 'point' | 'torn' | 'tails';
  /** Limits of the swing. Negative is forward. */
  min?: number;
  max?: number;
  rest?: number;
  /** How much further each piece swings than the one above. */
  gain?: number;
  /** Amount of flutter, in degrees. */
  flutter?: number;
  /** Something drawn on one of the pieces. */
  mark?: (i: number, w: number, h: number) => void;
}

/**
 * Hanging cloth: a chain of pieces that swing one after the other. The first joint is called `channel` and leads the rest,
 * so a pose or a game moves the whole length with one number.
 */
export function drape(b: PartBuilder, channel: string, o: Drape) {
  const n = o.n ?? 5, h = o.len / n, folds = o.folds ?? 2, deep = o.deep ?? 0.12, mat = o.mat ?? 'tertiary', hem = o.hem ?? o.w, thick = 0.022 / deep;
  const outline = fold(folds, thick), end = o.end ?? 'straight', flat: V2[] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const width = (t: number) => o.w + (hem - o.w) * t;
  const piece = (i: number) => {
    const a = width(i / n), c = width((i + 1) / n), last = i === n - 1, d0 = deep * (0.5 + (0.5 * i) / n), d1 = deep * (0.5 + (0.5 * (i + 1)) / n);
    const tip = last && end === 'point' ? 0.12 : 1;
    if (last && end === 'torn') {
      b.loft(outline, [[0.04, a, d0], [-h * 0.5, (a + c) / 2, d1]], { mat, crease: 70, panel: 0 });
      const teeth = Math.max(3, Math.round(c / 0.34));
      for (let k = 0; k < teeth; k++) {
        const x = ((k + 0.5) / teeth - 0.5) * c, s = c / teeth / 2, l = h * (0.7 + 0.8 * b.rng());
        b.prism([[x - s, -h * 0.42], [x + s, -h * 0.42], [x + s * 0.7, -h * 0.42 - l * 0.6], [x + s * b.rand(-0.5, 0.5), -h * 0.42 - l], [x - s * 0.8, -h * 0.42 - l * 0.5]], 0.04, { at: [0, 0, Math.cos((x / c + 0.5) * folds * Math.PI * 2) * d1 * 0.5], mat, bevel: 0, panel: 0 });
      }
    } else if (last && end === 'tails') b.mirror(() => b.prism([[0, 0.04], [a / 2, 0.04], [c / 2, -h * 1.25], [c * 0.34, -h * 1.1], [0, -h * 0.35]], 0.05, { mat, bevel: 0, panel: 0 }));
    else b.loft(outline, [[0.04, a, d0], [-h - (last ? 0 : 0.04), c * tip, d1 * (tip < 1 ? 0.3 : 1)]], { mat, crease: 70, panel: 0 });
    if (o.trim && !(last && end !== 'straight')) {
      const w = o.band ?? 0.07;
      b.mirror(() => b.loft(flat, [[0.03, w, d0 + 0.07, a / 2 - w * 0.4], [-h - 0.02, w, d1 + 0.07, c / 2 - w * 0.4]], { mat: o.trim!, panel: 0 }));
      if (last) b.box([c, w, d1 + 0.07], { at: [0, -h, 0], mat: o.trim, bevel: 0, panel: 0 });
    }
    o.mark?.(i, (a + c) / 2, h);
  };
  const flutter = o.flutter ?? 1.6;
  const hang = (i: number) => {
    const at: readonly [number, number, number] = [0, i ? -h : 0, 0], sway = [flutter * (0.6 + i * 0.35), 0.21, -i * 0.13] as const;
    const joint = i ? { at, axis: 'x' as const, min: -70, max: 70, follow: [channel, o.gain ?? 0.16] as [string, number], sway, hidden: true } : { axis: 'x' as const, min: o.min ?? -80, max: o.max ?? 95, rest: o.rest ?? 0, sway, label: 'Cloth swing' };
    b.joint(i ? `${channel}${i}` : channel, joint as Parameters<PartBuilder['joint']>[1], () => { piece(i); if (i < n - 1) hang(i + 1); });
  };
  hang(0);
}

/** A tuft of feathers, fur or hair that grows out of a curve, each strand a little different. */
export function tuft(b: PartBuilder, roots: readonly (readonly [x: number, y: number, z: number])[], to: (t: number, i: number) => readonly [number, number, number], o: { r?: number; mat?: Slot; alt?: Slot; every?: number } = {}) {
  roots.forEach((p, i) => {
    const t = roots.length > 1 ? i / (roots.length - 1) : 0.5, d = to(t, i), r = (o.r ?? 0.06) * b.rand(0.8, 1.2), mid: readonly [number, number, number] = [p[0] + d[0] * 0.55, p[1] + d[1] * 0.62 + 0.04, p[2] + d[2] * 0.5];
    b.tube([p, mid, [p[0] + d[0], p[1] + d[1], p[2] + d[2]]], r, { mat: o.alt && i % (o.every ?? 3) === 0 ? o.alt : (o.mat ?? 'white'), seg: 4, steps: 2, panel: 0, bias: b.rand(-0.5, 0.5) });
  });
}

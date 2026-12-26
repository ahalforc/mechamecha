import { bolts, type JointOpt, type PartBuilder, type Slot, type V3 } from '#engine';

/**
 * Arms are modelled hanging along -Y inside a yaw joint whose plane faces the bow.
 * Negative hinge angles swing a segment forward, positive ones swing it aft. Rest yaws turn that plane across the usual
 * camera, so the pose reads from the bow quarter.
 */

/** Side plate, bracket and slewing ring. Everything in `fn` turns with `armYaw`. */
export function sideMount(b: PartBuilder, o: { size?: number; out?: number; yaw?: number; deploy?: number; mat?: Slot }, fn: () => void) {
  const k = o.size ?? 1, x = o.out ?? 0.62;
  b.box([0.34, 1.05 * k, 1.35 * k], { at: [0.02, 0, 0], mat: 'frame', bevel: 0.07, panel: 1 });
  bolts(b, [[-0.52 * k, 0.38 * k], [0.52 * k, 0.38 * k], [-0.52 * k, -0.38 * k], [0.52 * k, -0.38 * k]], 0.06, { at: [0.2, 0, 0], rot: [0, 90, 0], mat: 'gold' });
  b.prism([[0.05, -0.34 * k], [x, -0.22 * k], [x + 0.34 * k, -0.16 * k], [x + 0.34 * k, 0.16 * k], [x, 0.24 * k], [0.05, 0.42 * k]], 0.72 * k, { mat: o.mat ?? 'primary', bevel: 0.07, panel: 1 });
  b.cyl(0.36 * k, 0.5 * k, { at: [x, 0, 0], mat: 'joint', seg: 14, bevel: 0.04, panel: 0 });
  const yaw: JointOpt = { at: [x, -0.24 * k, 0], axis: 'y', min: -40, max: 170, rest: o.yaw ?? 26, sway: [1.2, 0.05, 0.1], label: 'Slew' };
  if (o.deploy !== undefined) yaw.deploy = o.deploy;
  b.joint('armYaw', yaw, () => { b.cyl(0.32 * k, 0.2 * k, { at: [0, -0.02, 0], mat: 'gold', seg: 14, bevel: 0.03, panel: 0 }); fn(); });
}

/** Hinge around X on one of the standard arm channels. */
export function hinge(b: PartBuilder, channel: 'armShoulder' | 'armElbow' | 'armWrist', at: V3, range: { min: number; max: number; rest: number; deploy?: number; sway?: readonly [number, number, number?] }, fn: () => void) {
  b.joint(channel, { at, axis: 'x', label: channel.slice(3), ...range }, fn);
}

/** Four-chord lattice girder along -Y, tapering from half-width `a` to `c`. */
export function truss(b: PartBuilder, L: number, a: number, c: number, bays: number, o: { chord?: Slot; brace?: Slot; r?: number } = {}) {
  const r = o.r ?? 0.05, w = (t: number) => a + (c - a) * t;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) b.tube([[sx * a, 0, sz * a], [sx * c, -L, sz * c]], r, { mat: o.chord ?? 'primary', smooth: false, seg: 5, panel: 0 });
  for (let i = 0; i < bays; i++) {
    const p = w(i / bays), q = w((i + 1) / bays), y0 = (-L * i) / bays, y1 = (-L * (i + 1)) / bays, s = i % 2 ? 1 : -1;
    b.radial(4, () => b.tube([[s * p, y0, p], [-s * q, y1, q]], r * 0.6, { mat: o.brace ?? 'steel', smooth: false, seg: 4, panel: 0 }));
    b.radial(4, () => b.box([q * 2, r * 1.3, r * 1.1], { at: [0, y1, q], mat: 'frame', bevel: 0, panel: 0 }));
  }
}

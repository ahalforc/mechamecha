import type { JointOpt, PartBuilder, V3 } from '#engine';

/** Barbette plus traverse joint. Everything built in `fn` turns with the turret. */
export function turntable(b: PartBuilder, r: number, fn: () => void, lugs = 10) {
  b.cyl(r, 0.22, { at: [0, 0.08, 0], mat: 'frame', seg: 18, bevel: 0.04, panel: 0 });
  b.radial(lugs, () => b.box([0.1, 0.1, 0.12], { at: [0, 0.12, r], mat: 'joint', bevel: 0, panel: 0 }));
  b.joint('traverse', { axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Traverse' }, () => {
    b.cyl(r * 0.86, 0.14, { at: [0, 0.24, 0], mat: 'joint', seg: 18, panel: 0 });
    fn();
  });
}

/** Trunnion joint. Negative angles raise the guns. */
export function trunnion(b: PartBuilder, at: V3, o: JointOpt, fn: () => void) {
  b.joint('elevation', { at, axis: 'x', min: -70, max: 6, rest: -3, deploy: -10, aim: 'pitch', label: 'Elevation', ...o }, fn);
}

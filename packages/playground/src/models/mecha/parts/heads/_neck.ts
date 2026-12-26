import type { PartBuilder } from '#engine';

/** Standard neck: yaw then pitch, both able to track, with a socketed post below. */
export function neck(b: PartBuilder, size: number, fn: () => void, o: { r?: number; yaw?: number; pitch?: number; post?: boolean } = {}) {
  const r = o.r ?? 0.17;
  b.joint('neckYaw', { axis: 'y', min: -(o.yaw ?? 70), max: o.yaw ?? 70, label: 'Head turn', aim: 'yaw' }, () => {
    b.joint('neckPitch', { axis: 'x', min: -(o.pitch ?? 35), max: o.pitch ?? 35, label: 'Head nod', aim: 'pitch' }, () => {
      b.group({ scale: size }, () => {
        if (o.post ?? true) {
          b.cyl(r, 0.36, { at: [0, 0.02, -0.04], mat: 'frame', panel: 0 });
          b.torus(r * 1.12, 0.035, { at: [0, 0.09, -0.04], mat: 'joint', tube: 5, seg: 14, panel: 0 });
        }
        fn();
      });
    });
  });
}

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

/** What a helm can carry: something on each temple, and something along the crown or behind it. */
export function crown(b: PartBuilder, o: { horn?: string | null; hornAt?: readonly [number, number, number]; plume?: string | null; plumeAt?: readonly [number, number, number] } = {}) {
  b.mirror((s) => b.socket(`horn.${s}`, { at: o.hornAt ?? [0.38, 0.7, -0.04], accepts: 'horn', label: `Horn ${s}`, default: o.horn ?? null }));
  b.socket('plume', { at: o.plumeAt ?? [0, 1.08, -0.08], accepts: 'plume', label: 'Crest', default: o.plume ?? null });
}

import type { PartBuilder, Slot } from '#engine';

/**
 * Shared articulated hand. Origin at the wrist, fingers pointing down, palm facing
 * the body. Adds the `grip` channel and the `hand` socket, so every arm that uses it
 * can hold every weapon. `claw` gives long talons, `block` thick fingers and a knuckle slab.
 */
export function hand(b: PartBuilder, o: { size?: number; claw?: boolean; block?: boolean; plate?: Slot; default?: string | null } = {}) {
  const k = o.size ?? 1, claw = o.claw ?? false, fat = o.block ? 1.3 : 1;
  b.group({ scale: k }, () => {
    b.joint('wristTwist', { axis: 'y', min: -90, max: 90, label: 'Wrist twist' }, () => {
      b.joint('wrist', { axis: 'x', min: -70, max: 70, label: 'Wrist bend' }, () => {
        b.sphere(0.13, { mat: 'joint', panel: 0, seg: 10, rows: 6 });
        b.box([0.2, 0.36, 0.4], { at: [0, -0.24, 0.02], mat: 'frame', bevel: 0.05, taper: [0.9, 0.7], panel: 0 });
        b.box([0.1, 0.3, 0.4], { at: [0.11, -0.22, 0.02], mat: o.plate ?? 'primary', bevel: 0.04, taper: [0.8, 0.75], panel: 0 });
        if (o.block) b.prism([[0.24, 0.0], [0.3, -0.1], [0.27, -0.3], [-0.23, -0.3], [-0.26, -0.1], [-0.2, 0.0]], 0.13, { axis: 'x', at: [0.15, -0.18, 0], mat: 'tertiary', bevel: 0.03, panel: 0 });
        b.joint('grip', { axis: 'z', min: -10, max: 100, rest: 62, label: 'Finger curl' }, () => {});
        const L = claw ? 0.24 : 0.17;
        for (let i = 0; i < 4; i++) {
          const z = 0.17 - i * 0.105, s = i === 3 ? 0.82 : 1;
          // Fingers curl inward, toward -X.
          b.joint(`f${i}a`, { at: [0.05, -0.42, z], axis: [0, 0, -1], min: -100, max: 100, follow: ['grip', 1], hidden: true }, () => {
            b.box([0.09 * fat, L * s, 0.085 * (o.block ? 1.12 : 1)], { at: [0, (-L * s) / 2, 0], mat: 'joint', bevel: 0.02, panel: 0 });
            b.joint(`f${i}b`, { at: [0, -L * s, 0], axis: [0, 0, -1], min: -100, max: 110, follow: ['grip', 1.15], hidden: true }, () => {
              if (claw) b.blade([[-0.36 * s, 0, 0.01, 0.01], [-0.18, -0.03, 0.05, 0.06], [0.02, -0.05, 0.05, 0.08]], { mat: 'steel', panel: 0 });
              else b.box([0.08 * fat, 0.18 * s, 0.075 * fat], { at: [0, -0.08 * s, 0], mat: 'steel', bevel: 0.02, taper: [1.1, 1.1], panel: 0 });
            });
          });
        }
        b.joint('thumb', { at: [-0.03, -0.18, 0.22], axis: [0, 0.3, -1], min: -100, max: 100, follow: ['grip', 0.5], hidden: true }, () => {
          b.box([0.09, 0.22, 0.09], { at: [0, -0.1, 0.03], rot: [-18, 0, 0], mat: 'joint', bevel: 0.02, panel: 0 });
          b.box([0.075, 0.14, 0.075], { at: [-0.02, -0.25, 0.05], rot: [6, 0, -14], mat: 'steel', bevel: 0.02, panel: 0 });
        });
        b.joint('weaponPitch', { at: [-0.07, -0.47, 0], axis: 'x', min: -100, max: 100, label: 'Weapon angle' }, () => {
          b.socket('hand', { accepts: 'weapon', label: 'Hand weapon', handed: true, default: o.default ?? null, scale: 1 / k });
        });
      });
    });
  });
}

import { bolts, choice, definePart, range, toggle, type PartBuilder, type V2 } from '#engine';
import { grip } from './_kit.ts';

/**
 * Keeps whatever `fn` builds upright however the arm swings. Poses address joints by channel name,
 * so joints named after the arm's own channels receive the same angles and turn them back.
 */
function gimbal(b: PartBuilder, fn: () => void) {
  b.joint('weaponPitch', { axis: [-1, 0, 0], min: -180, max: 180, hidden: true }, () =>
    b.joint('elbow', { axis: [-1, 0, 0], min: -180, max: 180, hidden: true }, () =>
      b.joint('shoulderPitch', { axis: [-1, 0, 0], min: -200, max: 200, hidden: true }, () =>
        b.joint('tilt', { axis: 'x', min: -60, max: 60, label: 'Shield tilt' }, fn))));
}

export const towerShield = definePart({
  id: 'weapon.tower-shield',
  kind: 'weapon',
  name: 'BULWARK NINE',
  blurb: 'A gyro-levelled blast door with a handle. Side plates slide out in combat mode.',
  tags: ['bastion', 'shield'],
  stats: { mass: 14, armor: 46, mobility: -10 },
  params: {
    height: range('Height', 2.6, 5.4, 4),
    width: range('Width', 0.7, 1.5, 1),
    facing: range('Facing', 0, 90, 28, 1),
    shape: choice('Outline', ['coffin', 'kite', 'slab'], 'coffin'),
    slit: toggle('View slit', true),
    projector: toggle('Field projector', false),
  },
  build(b, p) {
    grip(b, -0.34, 0.34, { band: 'joint', n: 4 });
    gimbal(b, () => {
      const H = p.height, w = p.width;
      // Local frame of the plate: +Z is the outer face, the fist is behind the upper third.
      b.group({ rot: [0, p.facing, 0] }, () => b.group({ at: [0, 0, 0.42] }, () => {
        const top = H * 0.36, bot = -H * 0.64;
        // Inner frame, visible from behind: spine, ribs, arm bracket.
        b.box([0.2, H * 0.84, 0.14], { at: [0, (top + bot) / 2, 0.02], mat: 'joint', bevel: 0.03, panel: 0 });
        b.row(4, [0, H * 0.22, 0], (i) => b.box([[0.62, 1, 1.24, 1.1][i]! * w, 0.12, 0.12], { at: [0, (top + bot) / 2, 0.04], mat: 'frame', bevel: 0.03, panel: 0 }));
        b.mirror(() => b.box([0.1, 0.1, 0.42], { at: [0.26, 0, -0.18], rot: [0, 38, 0], mat: 'joint', bevel: 0.02, panel: 0 }));
        b.box([0.62, 0.5, 0.1], { at: [0, 0, -0.03], mat: 'dark', bevel: 0.03, panel: 0 });

        const half: V2[] = p.shape === 'kite'
          ? [[0, bot - 0.3], [0.34, bot * 0.62], [0.52, top * 0.3], [0.44, top], [0, top + 0.26]]
          : p.shape === 'slab' ? [[0, bot], [0.5, bot], [0.5, top], [0, top]]
            : [[0, bot], [0.3, bot + 0.02], [0.52, bot * 0.3], [0.52, top * 0.62], [0.32, top + 0.04], [0, top + 0.12]];
        const pts = half.map(([x, y]) => [x * w, y] as const);
        const centre: V2[] = [...pts, ...[...pts].reverse().filter(([x]) => x > 0.001).map(([x, y]) => [-x, y] as const)];
        // Centre slab, then a proud inner panel.
        b.prism(centre, 0.2, { at: [0, 0, 0.16], mat: 'primary', bevel: 0.05 });
        const inner = centre.map(([x, y]) => [x * 0.66, (y - (top + bot) / 2) * 0.76 + (top + bot) / 2 - H * 0.03] as const);
        b.prism(inner, 0.14, { at: [0, 0, 0.24], mat: 'secondary', bevel: 0.04 });
        b.decal('emblem', [0.6 * w, 0.6 * w], { at: [0, -H * 0.17, 0.32], mat: 'trim' });
        b.box([0.5 * w, 0.07, 0.05], { at: [0, -H * 0.36, 0.32], mat: 'hazard', bevel: 0.01, panel: 0 });
        b.box([0.36 * w, 0.07, 0.05], { at: [0, -H * 0.4, 0.32], mat: 'hazard', bevel: 0.01, panel: 0 });
        // Crown lip and ground spike.
        b.box([0.7 * w, 0.2, 0.34], { at: [0, top + 0.02, 0.2], taper: [0.7, 0.7], mat: 'gold', bevel: 0.05, panel: 0 });
        b.prism([[-0.3 * w, bot + 0.36], [0.3 * w, bot + 0.36], [0.2 * w, bot - 0.06], [0, bot - 0.34], [-0.2 * w, bot - 0.06]], 0.32, { at: [0, 0, 0.18], mat: 'steel', bevel: 0.06, panel: 0 });
        if (p.slit) {
          b.box([0.74 * w, 0.24, 0.16], { at: [0, top * 0.58, 0.28], mat: 'frame', bevel: 0.04, panel: 0 });
          b.box([0.62 * w, 0.1, 0.06], { at: [0, top * 0.58, 0.35], mat: 'dark', bevel: 0.01, panel: 0 });
          b.box([0.16 * w, 0.06, 0.04], { at: [0.12 * w, top * 0.58, 0.38], mat: 'glow', bevel: 0, panel: 0 });
        }
        bolts(b, [[-0.4 * w, top * 0.1], [0.4 * w, top * 0.1], [-0.36 * w, -H * 0.3], [0.36 * w, -H * 0.3]], 0.05, { at: [0, 0, 0.27], mat: 'steel' });
        // Angled side plates on slides.
        b.mirror((s) => {
          b.joint(`wing${s}`, { at: [0.46 * w, 0, 0.1], slide: [0.9, 0, -0.45], min: 0, max: 0.6, rest: 0, deploy: 0.3, label: `Side plate ${s}` }, () => {
            b.group({ rot: [0, 27, 0] }, () => {
              const f = p.shape === 'kite' ? 0.6 : 1;
              b.prism([[0, bot * 0.72 * f], [0.3 * w, bot * 0.5 * f], [0.46 * w, -H * 0.1], [0.44 * w, top * 0.5], [0.2 * w, top * 0.9], [0, top * 0.8]], 0.16, { mat: 'primary', bevel: 0.05 });
              b.prism([[0.2 * w, bot * 0.42 * f], [0.32 * w, bot * 0.3 * f], [0.4 * w, top * 0.3], [0.24 * w, top * 0.62]], 0.24, { mat: 'tertiary', bevel: 0.04, panel: 0 });
              b.box([0.3 * w, 0.1, 0.1], { at: [-0.1 * w, top * 0.3, -0.06], mat: 'joint', bevel: 0.02, panel: 0 });
              b.box([0.3 * w, 0.1, 0.1], { at: [-0.1 * w, bot * 0.22, -0.06], mat: 'joint', bevel: 0.02, panel: 0 });
            });
          });
        });
        if (p.projector) b.shield({ at: [0, -H * 0.14, 0.7 - 3.4], r: 3.6, arc: 36 });
      }));
    });
  },
});

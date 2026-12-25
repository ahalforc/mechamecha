import { definePart, range, toggle, type PartBuilder, type Slot } from '#engine';
import { orbit } from './_orbit.ts';

/** Mobile frame about 1.1 units tall, cruising with its legs trailing. */
function frame(b: PartBuilder, id: string, coat: Slot, leader: boolean, shield: boolean) {
  b.group({ rot: [24, 0, 0] }, () => {
    // Torso, waist, head.
    b.box([0.34, 0.2, 0.22], { at: [0, 0.14, 0], mat: coat, bevel: 0.03, panel: 0, taper: [1.15, 1] });
    b.box([0.14, 0.09, 0.06], { at: [0, 0.14, 0.12], mat: 'hazard', bevel: 0.01, panel: 0 });
    b.box([0.16, 0.12, 0.14], { at: [0, 0, 0], mat: 'frame', bevel: 0.02, panel: 0 });
    b.box([0.13, 0.13, 0.14], { at: [0, 0.32, 0.01], mat: 'white', bevel: 0.03, panel: 0 });
    b.box([0.1, 0.03, 0.03], { at: [0, 0.325, 0.085], mat: 'glow', bevel: 0, panel: 0 });
    b.mirror(() => b.prism([[0, 0.36], [0.03, 0.36], [leader ? 0.2 : 0.12, leader ? 0.56 : 0.46]], 0.02, { at: [0, 0, 0.07], mat: 'gold', bevel: 0, panel: 0 }));
    // Backpack with twin burners.
    b.box([0.26, 0.24, 0.14], { at: [0, 0.16, -0.17], mat: 'secondary', bevel: 0.03, panel: 0 });
    b.mirror(() => {
      b.cyl(0.055, 0.14, { r2: 0.035, at: [0.09, 0.02, -0.2], mat: 'joint', seg: 6, panel: 0 });
      b.flame({ at: [0.09, -0.04, -0.2], rot: [-68, 0, 0], r: 0.09, len: 0.9, always: true });
      b.prism([[0.08, 0.1], [0.14, 0.14], [0.36, 0.5], [0.22, 0.4]], 0.03, { at: [0, 0.06, -0.2], mat: coat, bevel: 0.01, panel: 0 });
      // Hips and legs trail behind, one knee bent.
      b.box([0.13, 0.13, 0.2], { at: [0.12, -0.08, 0.01], rot: [0, 0, 14], mat: coat, bevel: 0.02, panel: 0 });
      b.sphere(0.13, { at: [0.26, 0.2, 0], squash: [1, 0.9, 1], mat: coat, seg: 7, rows: 5, panel: 0 });
    });
    for (const [x, hip, knee] of [[0.1, 18, 22], [-0.1, -14, 58]] as const) b.group({ at: [x, -0.1, 0], rot: [hip, 0, x * 60] }, () => {
      b.box([0.1, 0.24, 0.12], { at: [0, -0.12, 0], mat: 'joint', bevel: 0.02, panel: 0 });
      b.group({ at: [0, -0.24, 0], rot: [knee, 0, 0] }, () => { b.box([0.13, 0.3, 0.16], { at: [0, -0.15, 0], mat: leader ? 'white' : 'primary', bias: 0.6, bevel: 0.03, panel: 0, taper: [0.7, 0.75] }); b.box([0.12, 0.07, 0.24], { at: [0, -0.31, 0.04], mat: coat, bevel: 0.02, panel: 0 }); });
    });
    // Left arm carries the shield, right arm levels the rifle.
    b.group({ at: [0.28, 0.12, 0], rot: [-28, 0, 16] }, () => {
      b.box([0.09, 0.3, 0.1], { at: [0, -0.14, 0], mat: 'joint', bevel: 0.02, panel: 0 });
      if (shield) b.prism([[-0.12, 0.2], [0.12, 0.2], [0.15, -0.1], [0, -0.42], [-0.15, -0.1]], 0.05, { at: [0.09, -0.18, 0.04], rot: [0, 76, 0], mat: coat, bevel: 0.015, panel: 0 });
    });
  });
  b.joint(`${id}rifle`, { at: [-0.29, 0.16, 0.06], axis: 'x', min: -60, max: 60, aim: 'pitch', rest: 0, sway: [3, 0.11, 0.2], hidden: true }, () => {
    b.box([0.09, 0.1, 0.32], { at: [0, -0.04, 0.14], mat: 'joint', bevel: 0.02, panel: 0 });
    b.box([0.07, 0.11, 0.56], { at: [0.02, -0.03, 0.44], mat: 'frame', bevel: 0.015, panel: 0 });
    b.cyl(0.026, 0.4, { axis: 'z', at: [0.02, -0.02, 0.86], mat: 'steel', seg: 5, panel: 0 });
    b.muzzle({ at: [0.02, -0.02, 1.08], shot: 'bolt', rate: 1.1, delay: 0.1 + b.rng() * 0.9, size: leader ? 0.9 : 0.6, color: 'glow' });
  });
}

export const squadron = definePart({
  id: 'escort.squadron',
  kind: 'escort',
  name: 'FRAME SQUADRON',
  blurb: 'Humanoid frames on overwatch. Up close they are nine metres tall. This is not up close.',
  tags: ['leviathan', 'naval', 'cathedral'],
  stats: { defense: 30, firepower: 34, crew: 6 },
  params: {
    frames: range('Frames', 1, 10, 6),
    radius: range('Station radius', 7.5, 12, 8.2, 0.1),
    size: range('Frame size', 0.7, 2.2, 1.5),
    speed: range('Orbit speed', -10, 10, 2.5, 0.5),
    shields: toggle('Shields', true),
  },
  build(b, p) {
    for (let i = 0; i < p.frames; i++) {
      const id = `m${i}`, leader = i === 0;
      orbit(b, { id, r: p.radius + (i % 3) * 0.7, z: [7, 0, 11, -5, 4, -9, 9, -2, 13, 2][i]!, phase: -72 + i * 141, speed: p.speed, upright: true, spread: 0.8, bob: 0.3, gap: 0.95 * p.size, show: [(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.85 * p.size, (i % 3) * 0.22, -Math.ceil(i / 2) * 0.7 * p.size] }, () => {
        b.joint(`${id}yaw`, { axis: 'y', min: -180, max: 180, aim: 'yaw', sway: [9, 0.05, i * 0.17], hidden: true }, () => b.group({ scale: p.size * (leader ? 1.15 : 1) }, () => frame(b, id, leader ? 'hazard' : i % 2 ? 'white' : 'trim', leader, p.shields)));
      });
    }
  },
});

import { definePart, range, strip } from '#engine';
import { grip, horn } from './_kit.ts';

export const fists = definePart({
  id: 'melee.cestus', kind: 'melee', name: 'CESTUS', blurb: 'A repulsor held in the fist. Everything it teaches, it teaches quickly.',
  tags: ['templar', 'warden', 'gryphon', 'blunt'], stats: { mass: 1, firepower: 20, armor: 2, mobility: 4 },
  params: { size: range('Size', 0.7, 1.5, 1), studs: range('Studs', 2, 5, 4, 1), claws: range('Claws', 0, 1.6, 0) },
  build(b, p) {
    const k = p.size;
    grip(b, -0.3, 0.3, { band: 'joint', n: 4 });
    // Knuckles lie over the fingers, on the outside of the fist and in front of it.
    b.group({ scale: k }, () => {
      b.prism([[-0.34, 0.1], [0.34, 0.1], [0.42, -0.1], [0.3, -0.24], [-0.3, -0.24], [-0.42, -0.1]], 0.36, { axis: 'x', at: [0.04, -0.12, 0], mat: 'primary', bevel: 0.07, panel: 0 });
      for (let i = 0; i < p.studs; i++) b.cyl(0.075, 0.18, { r2: 0.035, at: [0.04, -0.4, (i - (p.studs - 1) / 2) * 0.17], rot: [180, 0, 0], mat: 'gold', seg: 8, panel: 0 });
      b.mirror(() => strip(b, [0.42, 0.04], { at: [0.225, -0.12, 0], rot: [0, 90, 0], mat: 'heat' }));
      if (p.claws > 0.05) for (let i = 0; i < 3; i++) horn(b, [[0.12, -0.24, (i - 1) * 0.2, 0.05], [0.16, -0.24 - 0.5 * p.claws, (i - 1) * 0.22, 0.035], [0.06, -0.24 - p.claws, (i - 1) * 0.24, 0.005]], { mat: 'steel' });
    });
    b.muzzle({ at: [0, -0.2, 0], rot: [90, 0, 0], shot: 'slash', len: 0.9 * k + p.claws, rate: 2.2, color: 'heat', style: 'fist' });
  },
});

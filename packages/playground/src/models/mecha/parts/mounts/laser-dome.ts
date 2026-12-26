import { definePart, range, toggle } from '#engine';
import { sample } from '../weapons/_kit.ts';

export const laserDome = definePart({
  id: 'mount.laser-dome',
  kind: 'mount',
  name: 'NIGHT LIGHT',
  blurb: 'Rapid laser turret for point defence. Swats shells, birds and the occasional umbrella.',
  tags: ['bastion', 'seraph', 'gun'],
  stats: { mass: 3, firepower: 12, armor: 8, power: -8 },
  params: {
    size: range('Dome size', 0.6, 1.6, 1.15),
    height: range('Collar height', 0, 1.2, 0.5),
    eyes: range('Emitters', 1, 3, 1),
    cage: toggle('Roll cage', true),
  },
  build(b, p) {
    const R = 0.4 * p.size, y = 0.26 + p.height * 0.5;
    // Off centre, so the cage clears the head.
    b.group({ at: [0.24, 0, 0] }, () => {
      b.cyl(R * 1.15, 0.2, { at: [0, 0.06, 0], r2: R * 0.95, mat: 'secondary', seg: 8, bevel: 0.04, panel: 0 });
      b.cyl(R * 0.72, y, { at: [0, y / 2, 0], mat: 'joint', seg: 10, panel: 0 });
      for (const t of sample(1, (k) => k)) b.cyl(R * 0.86, 0.06, { at: [0, 0.2 + (y - 0.22) * t, 0], mat: 'frame', seg: 10, panel: 0 });
      b.joint('mountYaw', { at: [0, y, 0], axis: 'y', min: -180, max: 180, aim: 'yaw', sway: [38, 0.07, 0], label: 'Dome yaw' }, () => {
        b.cyl(R * 1.12, 0.16, { at: [0, 0.03, 0], mat: 'hazard', seg: 16, bevel: 0.04, panel: 0 });
        // Armoured shells either side of an open slot.
        b.mirror(() => {
          const shell = sample(6, (t) => [Math.max(0.01, Math.cos(t * Math.PI / 2) * R), 0.08 + Math.sin(t * Math.PI / 2) * R] as const);
          b.group({ at: [0.05 * p.size, 0, 0], scale: [0.96, 1, 1] }, () => {
            const half = [...Array.from({ length: 9 }, (_, i) => { const a = (-90 + i * 22.5) * Math.PI / 180; return [Math.cos(a) * 0.5, Math.sin(a) * 0.5] as const; })];
            b.loft(half, shell.map(([r, h]) => [h, r * 1.7 + 0.02, r * 2 + 0.02, 0.08 * p.size, 0] as const), { mat: 'white', panel: 0.6, crease: 40 });
          });
        });
        b.joint('elevation', { at: [0, 0.1 + R * 0.24, 0], axis: 'x', min: -70, max: 10, rest: -14, aim: 'pitch', sway: [9, 0.11, 0.3], label: 'Dome pitch' }, () => {
          b.cyl(R * 0.94, 0.17 * p.size, { axis: 'x', mat: 'dark', seg: 16, panel: 0 });
          for (let i = 0; i < p.eyes; i++) {
            b.group({ rot: [-i * 34, 0, 0] }, () => {
              b.cyl(0.11 * p.size, 0.3 * p.size, { axis: 'z', at: [0, 0, R * 0.98], mat: 'gold', seg: 10, bevel: 0.02, panel: 0 });
              b.sphere(0.085 * p.size, { at: [0, 0, R * 0.98 + 0.15 * p.size], mat: 'glow', seg: 8, rows: 5, panel: 0 });
              b.flare({ at: [0, 0, R + 0.24 * p.size], r: 0.2 * p.size });
              b.muzzle({ at: [0, 0, R + 0.3 * p.size], shot: 'bolt', rate: 7, delay: i * 0.05, size: 0.7, color: 'glow' });
            });
          }
        });
        if (p.cage) b.mirror(() => b.torus(R * 1.2, 0.035, { at: [R * 0.72, 0.1, 0], axis: 'x', arc: 180, start: 0, mat: 'joint', tube: 5, seg: 20, panel: 0 }));
      });
    });
  },
});

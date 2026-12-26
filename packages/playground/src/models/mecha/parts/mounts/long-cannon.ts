import { PROFILE, bolts, choice, definePart, hub, piston, range, vent } from '#engine';
import { swivel } from './_turret.ts';

export const longCannon = definePart({
  id: 'mount.long-cannon',
  kind: 'mount',
  name: 'TALL ORDER',
  blurb: 'Naval gun carried upright. Combat mode drops it over the shoulder.',
  tags: ['bastion', 'gun'],
  stats: { mass: 9, firepower: 40, mobility: -5 },
  params: {
    length: range('Barrel length', 1.4, 4.4, 2.9),
    bore: range('Bore', 0.7, 1.6, 1),
    barrels: range('Barrels', 1, 2, 1),
    brake: choice('Muzzle brake', ['slab', 'pepperpot', 'none'], 'slab'),
    stow: range('Stowed angle', 20, 105, 84, 1),
  },
  build(b, p) {
    const r = 0.11 * p.bore, L = p.length;
    swivel(b, 0.3, () => {
      // Fork that carries the trunnion.
      b.mirror(() => b.prism([[-0.34, -0.06], [-0.3, 0.46], [-0.08, 0.6], [0.14, 0.4], [0.26, -0.06]], 0.12, { axis: 'x', at: [0.33, 0, 0], mat: 'secondary', bevel: 0.03 }));
      b.joint('fold', { at: [0, 0.4, -0.1], axis: 'x', min: -110, max: 10, rest: -p.stow, deploy: 0, label: 'Barrel fold' }, () => {
        b.joint('elevation', { axis: 'x', min: -30, max: 18, aim: 'pitch', label: 'Elevation' }, () => {
          hub(b, 0.2, 0.74, { cap: 'secondary' });
          b.prism([[-0.62, -0.16], [-0.56, 0.24], [0.1, 0.32], [0.62, 0.22], [0.66, -0.14], [0.2, -0.26], [-0.4, -0.26]], 0.46, { axis: 'x', mat: 'primary', bevel: 0.08 });
          b.prism([[-0.4, 0.2], [-0.3, 0.4], [0.16, 0.42], [0.4, 0.2]], 0.26, { axis: 'x', mat: 'secondary', bevel: 0.04 });
          b.decal('number', [0.28, 0.28], { at: [0.232, 0.03, -0.3], rot: [0, 90, 0] });
          vent(b, [0.3, 0.24], { at: [0, 0.02, -0.6], rot: [0, 180, 0], slats: 3 });
          b.mirror(() => bolts(b, [[-0.46, 0.08], [-0.46, -0.1]], 0.045, { at: [0.23, 0, 0], rot: [0, 90, 0], mat: 'steel' }));
          const gap = p.barrels > 1 ? 0.17 * p.bore : 0;
          for (let i = 0; i < p.barrels; i++) {
            const x = p.barrels > 1 ? (i ? gap : -gap) : 0;
            b.joint(`recoil${i}`, { at: [x, 0.02, 0.6], slide: 'z', min: -0.8, max: 0.1, rest: 0, recoil: -0.5, hidden: true }, () => {
              b.cyl(r * 1.7, 0.5, { axis: 'z', at: [0, 0, 0.2], mat: 'secondary', seg: 10, bevel: 0.03, panel: 0 });
              b.cyl(r * 1.25, L * 0.45, { axis: 'z', at: [0, 0, 0.3 + L * 0.2], mat: 'joint', seg: 10, panel: 0 });
              b.cyl(r * 1.05, L, { axis: 'z', at: [0, 0, 0.3 + L * 0.5], r2: r * 0.85, mat: 'steel', seg: 10, panel: 0 });
              b.cyl(r * 1.5, 0.12, { axis: 'z', at: [0, 0, 0.3 + L * 0.44], mat: 'gold', seg: 10, bevel: 0.03, panel: 0 });
              const tip = 0.3 + L;
              if (p.brake === 'slab') {
                b.loft(PROFILE.plate, [[tip - 0.1, r * 2.4, r * 2.2], [tip, r * 4, r * 2.8], [tip + 0.3, r * 4, r * 2.8], [tip + 0.4, r * 3, r * 2.2]], { axis: 'z', mat: 'frame', panel: 0 });
                b.row(2, [0, 0, 0.16], () => b.box([r * 4.3, r * 1.5, 0.07], { at: [0, 0, tip + 0.15], mat: 'dark', bevel: 0, panel: 0 }));
                b.box([r * 4.2, r * 3, 0.06], { at: [0, 0, tip - 0.02], mat: 'hazard', bevel: 0.015, panel: 0 });
              }
              if (p.brake === 'pepperpot') {
                b.cyl(r * 1.7, 0.5, { axis: 'z', at: [0, 0, tip + 0.1], mat: 'frame', seg: 10, bevel: 0.03, panel: 0 });
                b.row(3, [0, 0, 0.14], () => b.cyl(r * 1.78, 0.05, { axis: 'z', at: [0, 0, tip + 0.1], mat: 'gold', seg: 10, panel: 0 }));
              }
              b.muzzle({ at: [0, 0, tip + 0.5], shot: 'shell', rate: 1.1, delay: i * 0.4, size: 2.2, color: 'heat' });
            });
          }
        });
      });
      b.mirror(() => piston(b, [0.2, -0.02, 0.24], [0.2, 0.32, 0.02], 0.05));
    }, { r: 0.3, yaw: 25 });
  },
});

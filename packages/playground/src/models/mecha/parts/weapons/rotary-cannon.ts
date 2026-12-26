import { definePart, range, toggle, vent } from '#engine';
import { grip, sample } from './_kit.ts';

export const rotaryCannon = definePart({
  id: 'weapon.rotary-cannon',
  kind: 'weapon',
  name: 'HAILMARY',
  blurb: 'Six barrels, one opinion. Carried by the top handle, fed from the hip drum.',
  tags: ['bastion', 'gun'],
  stats: { mass: 12, firepower: 48, heat: 20, mobility: -8 },
  params: {
    barrels: range('Barrels', 3, 8, 6),
    length: range('Barrel length', 1, 3.6, 2.2),
    bore: range('Bore', 0.7, 1.6, 1),
    drum: range('Ammo drum', 0.6, 1.5, 1),
    shroud: toggle('Heat shroud', true),
  },
  build(b, p) {
    const y0 = -0.52, L = p.length, R = 0.2 * p.bore, z0 = 1.12;
    // Top handle: the whole gun hangs below the fist.
    grip(b, -0.42, 0.42, { band: 'joint', n: 5 });
    b.prism([[-0.5, 0.08], [-0.36, 0.08], [-0.3, -0.34], [-0.66, -0.34]], 0.16, { axis: 'x', mat: 'frame', bevel: 0.03, panel: 0 });
    b.prism([[0.36, 0.08], [0.5, 0.08], [0.86, -0.3], [0.3, -0.34]], 0.16, { axis: 'x', mat: 'frame', bevel: 0.03, panel: 0 });
    b.box([0.09, 0.07, 0.3], { at: [0, 0.1, 0.42], mat: 'hazard', bevel: 0.02, panel: 0 });
    b.group({ at: [0, y0, 0] }, () => {
      b.prism([[-0.8, -0.2], [-0.8, 0.18], [0.7, 0.24], [0.86, 0.06], [0.8, -0.3], [-0.3, -0.36]], 0.5, { axis: 'x', mat: 'primary', bevel: 0.08 });
      b.mirror(() => b.prism([[-0.6, -0.08], [-0.5, 0.12], [0.5, 0.16], [0.6, -0.14], [-0.2, -0.24]], 0.07, { axis: 'x', at: [0.26, 0, 0], mat: 'secondary', bevel: 0.03 }));
      vent(b, [0.36, 0.22], { at: [0, 0.0, -0.8], rot: [0, 180, 0], slats: 3 });
      // Motor collar.
      b.cyl(R + 0.22, 0.4, { axis: 'z', at: [0, 0, 0.9], mat: 'secondary', seg: 12, bevel: 0.06 });
      b.cyl(R + 0.24, 0.1, { axis: 'z', at: [0, 0, 0.98], mat: 'hazard', seg: 12, bevel: 0.02, panel: 0 });
      // Drum and belt on the outer side.
      b.group({ at: [0.42, -0.42, -0.3], scale: p.drum }, () => {
        b.cyl(0.46, 0.44, { axis: 'x', mat: 'tertiary', seg: 14, bevel: 0.06 });
        b.cyl(0.3, 0.5, { axis: 'x', mat: 'frame', seg: 10, bevel: 0.04, panel: 0 });
        b.radial(5, () => b.box([0.52, 0.1, 0.1], { at: [0, 0.38, 0], mat: 'joint', bevel: 0.02, panel: 0 }), { axis: 'x' });
        b.decal('number', [0.34, 0.34], { at: [0.255, 0, 0], rot: [0, 90, 0] });
      });
      for (const t of sample(8, (k) => k)) {
        const a = Math.PI * (0.95 - t * 0.95);
        b.box([0.24, 0.09, 0.1], { at: [0.38 - 0.06 * t, -0.2 + Math.sin(a) * 0.26 - (1 - t) * 0.05, 0.22 - Math.cos(a) * 0.42 - 0.02], rot: [-60 + t * 120, 0, 0], mat: t % 0.25 ? 'gold' : 'steel', bevel: 0.015, panel: 0 });
      }
      b.joint('recoil', { slide: 'z', min: -0.3, max: 0.1, rest: 0, recoil: -0.09, hidden: true }, () => {
        b.joint('barrels', { at: [0, 0, z0], axis: 'z', fireSpin: 1500, label: 'Barrel cluster' }, () => {
          b.cyl(R * 0.5, L, { axis: 'z', at: [0, 0, L / 2], mat: 'dark', seg: 6, panel: 0 });
          b.radial(p.barrels, (i) => {
            const r = Math.min(0.085 * p.bore, (R * Math.PI * 0.9) / p.barrels);
            b.cyl(r, L, { axis: 'z', at: [0, R, L / 2], mat: i % 3 === 0 ? 'joint' : 'steel', seg: 6, panel: 0 });
            b.cyl(r * 1.35, 0.14, { axis: 'z', at: [0, R, L], mat: 'frame', seg: 6, panel: 0 });
          }, { axis: 'z' });
          for (const [t, m] of [[0.32, 'gold'], [0.68, 'joint'], [0.9, 'gold']] as const) b.cyl(R + 0.09 * p.bore, 0.09, { axis: 'z', at: [0, 0, L * t], mat: m, seg: 12, bevel: 0.02, panel: 0 });
        });
        for (let i = 0; i < 3; i++) b.muzzle({ at: [0, R, z0 + L + 0.15], shot: 'shell', rate: 7, delay: i * 0.048, size: 0.6, color: 'heat' });
      });
      if (p.shroud) b.group({ at: [0, 0, z0] }, () => b.radial(3, (i) => b.prism([[-0.02, R + 0.12], [0.12, R + 0.24], [L * 0.42, R + 0.2], [L * 0.52, R + 0.11]], 0.3, { axis: 'x', mat: i ? 'primary' : 'secondary', bevel: 0.03 }), { axis: 'z' }));
    });
  },
});

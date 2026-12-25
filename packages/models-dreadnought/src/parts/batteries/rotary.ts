import { definePart, hose, hub, range, toggle, vent } from '#engine';
import { trunnion, turntable } from './_mount.ts';

export const rotary = definePart({
  id: 'battery.rotary',
  kind: 'battery',
  name: 'MEATGRINDER 30',
  blurb: 'Barrels the size of tram cars, spun up by their own motor. Bring ammunition.',
  tags: ['industrial', 'naval'],
  stats: { mass: 20, firepower: 46, defense: 10, power: -6 },
  params: {
    barrels: range('Barrels', 3, 9, 6),
    length: range('Barrel length', 1, 3.6, 2.1),
    bore: range('Cluster size', 0.7, 1.5, 1),
    drum: range('Ammunition drum', 0.6, 1.6, 1),
    twin: toggle('Twin clusters', false),
  },
  build(b, p) {
    const R = 0.23 * p.bore, r = Math.min(0.09 * p.bore, (R * Math.sin(Math.PI / p.barrels)) * 0.92);
    const guns = p.twin ? [-1, 1] : [0], x = p.twin ? R * 1.75 + 0.06 : 0, w = (p.twin ? x * 2 : 0) + R * 3.4;
    turntable(b, 0.76, () => {
      b.box([w + 0.5, 0.2, 1.3], { at: [0, 0.36, -0.1], mat: 'primary', bevel: 0.05, panel: 1.4 });
      b.decal('stripes', [w + 0.3, 0.16], { at: [0, 0.37, 0.556], mat: 'hazard' });
      // Open yoke: two cheek plates hold the gun in the air.
      b.mirror(() => {
        b.prism([[-0.5, 0.4], [0.42, 0.4], [0.26, 0.98], [0.1, 1.2], [-0.16, 1.2], [-0.42, 0.9]], 0.14, { axis: 'x', at: [w / 2 + 0.12, 0, 0], mat: 'primary', bevel: 0.04, panel: 1.2 });
        hub(b, 0.17, 0.2, { at: [w / 2 + 0.14, 0.98, 0] });
        hose(b, [w / 2 + 0.05, 0.5, -0.5], [w / 2 - 0.05, 0.96, -0.5], [0.24, 0, -0.1], 0.05, 'joint');
      });
      trunnion(b, [0, 0.98, 0], { min: -72, max: 12, rest: -2, deploy: -8 }, () => {
        const D = 0.42 * p.drum;
        b.box([w * 0.92, 0.42, 0.62], { at: [0, 0.02, -0.22], mat: 'frame', bevel: 0.07, panel: 1.4 });
        // Drum magazine rides on the breech.
        b.cyl(D, w * 0.86, { axis: 'x', at: [0, 0.22 + D * 0.45, -0.62 - D * 0.4], mat: 'secondary', seg: 16, bevel: 0.05, panel: 0 });
        b.cyl(D * 1.06, w * 0.18, { axis: 'x', at: [0, 0.22 + D * 0.45, -0.62 - D * 0.4], mat: 'hazard', seg: 16, panel: 0 });
        b.mirror(() => b.cyl(D * 0.55, 0.06, { axis: 'x', at: [w * 0.44, 0.22 + D * 0.45, -0.62 - D * 0.4], mat: 'gold', seg: 10, panel: 0 }));
        vent(b, [w * 0.5, 0.2], { at: [0, 0.24, 0.02], rot: [-90, 0, 0], glow: 'heat', slats: 3 });
        for (const g of guns) {
          b.joint(`spin${g + 1}`, { at: [x * g, 0, 0.05], axis: 'z', fireSpin: 900 * (g || 1), hidden: true }, () => {
            const L = p.length;
            b.cyl(R * 1.42, 0.34, { axis: 'z', at: [0, 0, 0.12], mat: 'joint', seg: 14, bevel: 0.04, panel: 0 });
            b.cyl(R * 0.34, L * 0.86, { axis: 'z', at: [0, 0, L * 0.43 + 0.1], mat: 'dark', seg: 6, panel: 0 });
            b.radial(p.barrels, (i) => {
              b.pipe(r, r * 0.55, L, { axis: 'z', at: [0, R, L / 2 + 0.2], mat: 'steel', seg: 7, panel: 0, bias: i % 2 ? -0.5 : 0.3 });
              b.muzzle({ at: [0, R, L + 0.22], shot: 'shell', rate: 2.4, delay: i * 0.07, size: 0.75 * p.bore, color: 'heat' });
            }, { axis: 'z' });
            for (const k of [0.4, 0.7, 0.95]) b.cyl(R * 1.42, 0.09, { axis: 'z', at: [0, 0, 0.2 + L * k], mat: 'frame', seg: 14, bevel: 0.02, panel: 0 });
          });
        }
      });
    });
  },
});

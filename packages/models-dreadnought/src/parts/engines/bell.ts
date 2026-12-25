import { definePart, greeble, hose, piston, range, squircle, vent } from '#engine';

export const bell = definePart({
  id: 'engine.bell',
  kind: 'engine',
  name: 'BIG BERTHA',
  blurb: 'One bell. You could dock a frigate in it, once.',
  tags: ['leviathan', 'industrial', 'naval'],
  stats: { mass: 90, thrust: 340, power: -30 },
  params: { radius: range('Bell radius', 0.9, 2.8, 1.5), length: range('Bell length', 1.8, 6, 3), ribs: range('Cooling ribs', 10, 36, 22), pumps: range('Turbopumps', 2, 8, 5) },
  build(b, p) {
    const R = p.radius, L = p.length, r0 = 0.62;
    b.loft(squircle(4, 16), [[0.15, 3.0, 2.1], [-0.3, 3.1, 2.24], [-0.9, 2.4, 2.1]], { axis: 'z', mat: 'secondary', crease: 34, panel: 0.6 });
    b.cyl(1.25, 0.3, { axis: 'z', at: [0, 0, -0.9], seg: 20, mat: 'frame', bevel: 0.06, panel: 0 });
    b.mirror(() => { greeble(b, [0.9, 1.4], { at: [1.26, 0, -0.62], rot: [0, 150, 0], unit: 0.24, height: 0.24, density: 0.8 }); vent(b, [0.7, 0.3], { at: [0.95, 1.06, -0.34], rot: [-90, 0, 0], slats: 3 }); });
    b.joint('gimbalYaw', { at: [0, 0, -1.0], axis: 'y', min: -9, max: 9, sway: [1.6, 0.07, 0], label: 'Gimbal yaw' }, () => b.joint('gimbalPitch', { axis: 'x', min: -9, max: 9, sway: [1.4, 0.09, 0.3], label: 'Gimbal pitch' }, () => {
      b.sphere(0.8, { squash: [1, 1, 0.8], mat: 'joint', seg: 16, rows: 8, panel: 0 });
      // Bell contour, thick lipped, open at the back.
      const out = (t: number) => r0 + (R - r0) * Math.sin(t * Math.PI * 0.5) ** 0.8, n = 9, z = (t: number) => -0.45 - L * t;
      const outer = Array.from({ length: n }, (_, i) => [out(i / (n - 1)), z(i / (n - 1))] as const);
      b.lathe([[r0 * 1.15, -0.1], ...outer, [R * 0.93, z(1)], [out(0.5) * 0.86, z(0.5)], [r0 * 0.7, z(0.06)]], { axis: 'z', seg: 32, mat: 'joint', crease: 40, panel: 0 });
      b.radial(p.ribs, () => b.tube(outer.filter((_, i) => i % 2 === 0).map(([r, zz]) => [0, r + 0.01, zz] as const), 0.05, { mat: 'steel', smooth: false, seg: 4, panel: 0 }), { axis: 'z' });
      for (const [t, w] of [[0.2, 0.07], [0.46, 0.08], [0.72, 0.09], [0.97, 0.14]] as const) b.torus(out(t) + 0.03, w, { axis: 'z', at: [0, 0, z(t)], seg: 32, tube: 5, mat: t > 0.9 ? 'primary' : 'gold', panel: 0 });
      // Inside: stepped cooling rings, a vane cage and a pintle in front of a small hot throat.
      const inn = (t: number) => out(t) * 0.87;
      for (const t of [0.34, 0.5, 0.66, 0.82]) b.pipe(inn(t) + 0.03, inn(t) - 0.09, 0.1, { axis: 'z', at: [0, 0, z(t)], seg: 24, mat: 'joint', bias: -1, panel: 0 });
      for (const t of [0.42, 0.74]) b.torus(inn(t) - 0.02, 0.03, { axis: 'z', at: [0, 0, z(t)], seg: 24, tube: 3, mat: 'heat', bias: -1.2, panel: 0 });
      b.radial(8, () => b.box([0.07, inn(0.4) - 0.3, L * 0.16], { at: [0, (inn(0.4) + 0.3) / 2, z(0.38)], mat: 'steel', bias: -1, bevel: 0, panel: 0 }), { axis: 'z' });
      b.cyl(inn(0.2) * 0.7, 0.02, { axis: 'z', at: [0, 0, z(0.24)], seg: 18, mat: 'heat', panel: 0 });
      b.cyl(0.05, L * 0.3, { r2: 0.3, axis: 'z', at: [0, 0, z(0.36)], seg: 10, mat: 'dark', panel: 0 });
      b.flame({ at: [0, 0, z(0.45)], r: R * 0.42, len: R * 4.2 });
      b.radial(p.pumps, (i) => {
        b.cyl(0.24, 0.9, { axis: 'z', at: [0, r0 + 0.52, -0.55], seg: 10, bevel: 0.06, mat: i % 2 ? 'white' : 'primary', panel: 0 });
        b.cyl(0.15, 0.4, { axis: 'z', at: [0, r0 + 0.52, 0.0], seg: 8, mat: 'gold', panel: 0 });
        b.tube([[0, r0 + 0.52, -0.95], [0.2, r0 + 0.5, -1.2], [0.1, out(0.2) + 0.02, z(0.2)]], 0.08, { mat: 'joint', seg: 6, steps: 3, panel: 0 });
      }, { axis: 'z', start: 180 / p.pumps });
    }));
    b.mirror(() => { for (const y of [0.85, -0.85]) piston(b, [1.12, y, -0.6], [0.95, y * 0.75, -1.9], 0.1); hose(b, [1.4, 0.2, -0.5], [0.9, 0.1, -1.6], [0.5, 0.1, 0], 0.09); });
  },
});

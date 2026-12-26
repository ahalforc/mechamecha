import { definePart, greeble, hose, range } from '#engine';

export const tokamak = definePart({
  id: 'reactor.tokamak',
  kind: 'reactor',
  name: 'HALO TOKAMAK',
  blurb: 'A ring of caged lightning wearing a second ring that never stops walking.',
  tags: ['leviathan', 'industrial', 'naval'],
  stats: { mass: 38, output: 420, heat: 50 },
  params: {
    size: range('Ring size', 0.7, 1.6, 1),
    coils: range('Field coils', 6, 16, 10),
    segments: range('Walkers', 2, 6, 3),
    speed: range('Walker speed', 6, 90, 26, 1),
    tilt: range('Ring tilt', 0, 90, 18, 1),
  },
  build(b, p) {
    const R = 0.92 * p.size, t = 0.17 * p.size, y = R * 1.32 * Math.cos((p.tilt * Math.PI) / 180) + 0.42;
    b.box([1.5 * p.size, 0.34, 1.7 * p.size], { at: [0, 0.08, 0], mat: 'secondary', bevel: 0.08, panel: 1 });
    greeble(b, [1.2 * p.size, 0.42], { at: [0, 0.26, 0.55 * p.size], rot: [-90, 0, 0], unit: 0.16, height: 0.16, density: 0.8, lights: 0.2 });
    greeble(b, [1.2 * p.size, 0.42], { at: [0, 0.26, -0.55 * p.size], rot: [-90, 0, 0], unit: 0.16, height: 0.2, density: 0.8 });
    b.mirror(() => {
      // Cradle cheeks carry the ring by its waist.
      b.prism([[-0.4, 0.2], [0.4, 0.2], [0.16, y], [-0.16, y]], 0.16, { axis: 'x', at: [R + t * 1.9, 0, 0], mat: 'primary', bevel: 0.04, panel: 1 });
      b.prism([[R * 0.55, 0.2], [R + t * 2.3, 0.2], [R + t * 2.3, y * 0.6]], 0.3, { mat: 'secondary', bevel: 0.05, panel: 0 });
      b.cyl(0.15, 0.24, { axis: 'x', at: [R + t * 1.9, y, 0], mat: 'gold', seg: 10, bevel: 0.03, panel: 0 });
      hose(b, [R * 0.7, 0.2, 0.7 * p.size], [R + t, y * 0.7, 0.18], [0.3, 0.1, 0.3], 0.055, 'joint');
      hose(b, [R * 0.7, 0.2, -0.7 * p.size], [R + t, y * 0.7, -0.18], [0.3, 0.1, -0.3], 0.055, 'dark');
    });
    b.group({ at: [0, y, 0], rot: [-p.tilt, 0, 0] }, () => {
      b.torus(R, t * 0.6, { axis: 'z', seg: 36, tube: 6, mat: 'glow', bias: -1, crease: 80, panel: 0 });
      b.torus(R, t * 0.3, { axis: 'z', at: [0, 0, t * 0.42], seg: 36, tube: 4, mat: 'energy', crease: 80, panel: 0 });
      b.torus(R + t * 1.05, 0, { axis: 'z', seg: 40, band: [t * 0.34, t * 1.5], mat: 'frame', panel: 0 });
      b.torus(R - t * 1.02, 0, { axis: 'z', seg: 36, band: [t * 0.3, t * 1.7], mat: 'steel', panel: 0 });
      b.radial(p.coils, (i) => {
        b.torus(t * 1.22, 0, { axis: 'x', at: [0, R, 0], seg: 12, band: [t * 0.5, 0.13 * p.size], mat: i % 2 ? 'primary' : 'gold', panel: 0 });
      }, { axis: 'z', start: 180 / p.coils });
      b.joint('walk', { axis: 'z', spin: p.speed, hidden: true }, () => {
        const arc = (360 / p.segments) * 0.5;
        for (let i = 0; i < p.segments; i++) {
          const s = (i * 360) / p.segments;
          b.torus(R + t * 2.0, 0, { axis: 'z', start: s, arc, seg: 48, band: [t * 0.5, t * 2.5], mat: 'white', panel: 0 });
          b.torus(R + t * 2.32, 0, { axis: 'z', start: s + arc * 0.2, arc: arc * 0.6, seg: 48, band: [t * 0.3, t * 1.2], mat: 'hazard', panel: 0 });
        }
      });
      b.halo({ r: R - t * 1.9, w: 0.05, color: 'energy', dashes: 18, speed: 0.6 });
      b.orb({ r: R * 0.26, swirl: 2 });
      b.radial(4, () => b.cyl(0.05, R * 0.42, { r2: 0.015, at: [0, R * 0.6, 0], rot: [180, 0, 0], mat: 'steel', seg: 6, panel: 0 }), { axis: 'z', start: 45 });
    });
  },
});

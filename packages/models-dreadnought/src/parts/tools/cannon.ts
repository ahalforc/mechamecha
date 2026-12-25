import { definePart, greeble, range } from '#engine';

export const cannon = definePart({
  id: 'tool.cannon',
  kind: 'tool',
  name: 'BOARDING CANNON',
  blurb: 'For conversations that need to happen at two metres.',
  tags: ['naval', 'leviathan', 'industrial'],
  stats: { mass: 8, firepower: 26, power: -4 },
  params: {
    barrels: range('Barrels', 1, 4, 2),
    length: range('Length', 0.6, 2.4, 1.3),
    calibre: range('Calibre', 0.6, 1.6, 1),
  },
  build(b, p) {
    const r = 0.085 * p.calibre, L = p.length, w = p.barrels > 1 ? r * 3 + 0.02 : 0;
    b.cyl(0.18, 0.16, { at: [0, -0.06, 0], mat: 'joint', seg: 10, panel: 0 });
    b.box([w * 1.6 + 0.4, 0.56, w * 1.4 + 0.42], { at: [0, -0.38, 0], mat: 'primary', bevel: 0.06, panel: 1.2 });
    b.box([w * 1.6 + 0.46, 0.1, w * 1.4 + 0.48], { at: [0, -0.5, 0], mat: 'hazard', bevel: 0.02, panel: 0 });
    greeble(b, [0.28, 0.34], { at: [0, -0.36, -(w * 0.7 + 0.21)], rot: [0, 180, 0], unit: 0.1, height: 0.1, density: 0.9 });
    b.mirror(() => b.cyl(0.08, 0.36, { at: [w * 0.8 + 0.24, -0.34, 0], mat: 'gold', seg: 8, bevel: 0.02, panel: 0 }));
    b.radial(p.barrels, (i) => {
      const z = p.barrels > 1 ? w * (p.barrels === 2 ? 0.6 : 0.78) : 0;
      // The arm points down -Y, so recoil runs up +Y.
      b.joint(`recoil${i}`, { at: [0, -0.6, z], slide: 'y', min: 0, max: 0.4, recoil: 0.22, hidden: true }, () => {
        b.lathe([[r * 0.6, 0], [r * 1.4, 0], [r * 1.35, -L * 0.26], [r, -L * 0.3], [r * 0.92, -L * 0.82], [r * 1.5, -L * 0.84], [r * 1.5, -L], [r * 0.6, -L], [r * 0.55, -L * 0.8]], { seg: 9, mat: 'steel', panel: 0 });
        b.torus(r * 1.2, r * 0.2, { at: [0, -L * 0.46, 0], seg: 10, tube: 4, mat: 'joint', panel: 0 });
        b.cyl(r * 0.62, 0.02, { at: [0, -L * 0.93, 0], mat: 'dark', seg: 8, panel: 0 });
        b.muzzle({ at: [0, -L - 0.02, 0], rot: [90, 0, 0], shot: 'shell', rate: 2.2, delay: i * 0.18, size: 1.1 * p.calibre, color: 'heat' });
      });
    }, { start: 90 });
  },
});

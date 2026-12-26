import { definePart, range, toggle } from '#engine';

export const tokamak = definePart({
  id: 'core.tokamak',
  kind: 'core',
  name: 'SMALL SUN',
  blurb: 'Fusion doughnut, eight field coils, one very strict maintenance schedule.',
  tags: ['bastion', 'seraph'],
  stats: { mass: 3, output: 150, heat: 34 },
  params: {
    size: range('Size', 0.7, 1.7, 1),
    coils: range('Field coils', 4, 12, 8),
    fat: range('Ring girth', 0.6, 1.4, 1),
    column: toggle('Centre column', true),
  },
  build(b, p) {
    b.group({ scale: p.size, at: [0, 0, 0.08] }, () => {
      const R = 0.31, r = 0.085 * p.fat;
      b.cyl(R, 0.05, { axis: 'z', at: [0, 0, -0.06], mat: 'dark', seg: 14, panel: 0 });
      b.torus(R, r * 0.72, { axis: 'z', mat: 'energy', bias: -1.4, seg: 24, tube: 6, panel: 0 });
      // Coils alternate so the ring reads as a gear of light and metal.
      b.radial(p.coils, (i) => {
        const w = Math.min(0.15, (1.0 / p.coils) * 0.95);
        b.box([w, r * 2.9, r * 2.7], { at: [0, R, 0], mat: i % 2 ? 'gold' : 'white', bevel: 0.03, panel: 0 });
      }, { axis: 'z' });
      if (p.column) {
        b.cyl(0.11, 0.22, { axis: 'z', at: [0, 0, 0.03], mat: 'secondary', seg: 8, bevel: 0.03, panel: 0 });
        b.sphere(0.065, { at: [0, 0, 0.15], mat: 'glow', seg: 8, rows: 5, panel: 0 });
      }
      b.halo({ r: R, w: 0.05, at: [0, 0, r * 1.45], color: 'energy', dashes: p.coils, speed: 0.5 });
    });
  },
});

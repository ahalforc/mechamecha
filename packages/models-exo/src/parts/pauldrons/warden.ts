import { definePart, range, strip, toggle } from '#engine';

export const wardenPauldron = definePart({
  id: 'pauldron.warden', kind: 'pauldron', name: 'BASTION SHOULDER', blurb: 'Plate over plate over plate, each one upturned at the end like the roof of a temple.',
  tags: ['warden'], stats: { mass: 2, armor: 10, mobility: -1 },
  params: { size: range('Size', 0.7, 1.5, 1.05), layers: range('Layers', 2, 6, 4, 1), flare: range('Upturn', 0, 1.6, 0.9), lit: toggle('Lit seams', true) },
  build(b, p) {
    b.group({ scale: p.size, at: [0.02, 0.04, 0] }, () => {
      const n = p.layers;
      b.sphere(0.4, { squash: [1, 0.7, 1.1], at: [0.08, 0.02, 0], seg: 14, rows: 7, mat: 'frame', panel: 0 });
      // From the bottom up, so the top one covers the rest.
      for (let i = n - 1; i >= 0; i--) {
        const t = i / n, x = 0.72 + t * 0.2, y = 0.36 - i * 0.2, f = p.flare * (0.22 - t * 0.1);
        b.joint(`layer${i}`, { at: [0, y, 0], axis: 'z', min: -20, max: 40, rest: -20 * t, deploy: 6 - 12 * t, sway: [0.6, 0.27, i * 0.1], hidden: true }, () => {
          const cut = [[-0.18, 0.1], [0.24, 0.13], [x * 0.8, 0.02], [x + 0.04, 0.0 + f], [x * 0.9, -0.1], [x * 0.5, -0.12], [-0.12, -0.04]] as const;
          b.prism(cut, 0.98 - t * 0.2, { mat: i % 2 ? 'secondary' : 'primary', bevel: 0.05, panel: 0 });
          b.prism([[x * 0.72, 0.045], [x + 0.06, 0.02 + f], [x * 0.91, -0.115], [x * 0.7, -0.06]], 1.02 - t * 0.2, { mat: 'gold', bevel: 0.03, panel: 0 });
          if (p.lit && i === 0) for (const z of [0.5, -0.5]) strip(b, [0.36, 0.03], { at: [0.34, 0.02, z], rot: [0, z > 0 ? 0 : 180, -6] });
        });
      }
      b.cyl(0.1, 0.06, { at: [0.2, 0.52, 0], mat: 'gold', seg: 10, bevel: 0.02, panel: 0 });
    });
  },
});

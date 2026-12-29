import { definePart, range, toggle } from '#engine';

export const platePack = definePart({
  id: 'pack.plates', kind: 'pack', name: 'SOLAR ARGUMENT',
  blurb: 'Two rows of radiators. They drink the sun all day and give it back in one breath.',
  tags: ['hulk', 'saurian'],
  stats: { mass: 12, armor: 12, firepower: 46, power: 26 },
  params: { plates: range('Plates', 3, 6, 5), size: range('Size', 0.7, 1.5, 1.05), splay: range('Splay', 2, 28, 12, 1), run: range('Row length', 3.4, 7.5, 5.8, 0.1), lit: toggle('Lit core', true) },
  build(b, p) {
    const n = p.plates;
    b.box([1.0, 0.5, p.run], { mat: 'joint', bevel: 0.14 });
    b.mirror((s) => {
      for (let i = 0; i < n; i++) {
        // The rows are half a step apart, and the biggest one stands over the hips.
        const t = (i + (s === 'L' ? 0.25 : 0.75)) / n, z = (0.5 - t) * p.run, k = p.size * (0.62 + 0.75 * Math.sin(Math.PI * (0.18 + 0.72 * t)) ** 1.3), y = Math.max(0, t - 0.8) * -1.6 - Math.max(0, 0.2 - t) * 2.2;
        b.group({ at: [0.42, y, z], rot: [8 - t * 26, 0, -p.splay], scale: k }, () => {
          b.prism([[-0.55, 0], [-1.0, 1.0], [-0.6, 2.0], [0.0, 2.75], [0.62, 1.9], [0.95, 0.95], [0.55, 0]], 0.26, { axis: 'x', mat: 'primary', bevel: 0.09 });
          b.prism([[-0.34, 0.35], [-0.6, 1.0], [-0.34, 1.7], [0, 2.15], [0.36, 1.65], [0.58, 0.95], [0.34, 0.35]], 0.34, { axis: 'x', mat: p.lit ? 'glow' : 'secondary', bias: p.lit ? -1.6 : 0, bevel: 0.05, panel: 0 });
          for (const y0 of [0.7, 1.2, 1.65]) b.box([0.42, 0.13, 1.1 - y0 * 0.32], { at: [0, y0, 0], mat: 'secondary', bevel: 0.03, panel: 0 });
          if (i === n - 2) b.muzzle({ at: [0.1, 2.2, 0.4], rot: [-30, s === 'L' ? 8 : -8, 0], shot: 'pulse', rate: 0.8, delay: s === 'L' ? 0 : 0.6, size: 1.6, color: 'glow' });
        });
      }
    });
  },
});

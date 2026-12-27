import { definePart, range, toggle } from '#engine';
import { flesh } from '../_shape.ts';

export const hiveCore = definePart({
  id: 'core.hive', kind: 'core', name: 'TENEMENT',
  blurb: 'Hexagonal rooms, all let. The tenants come out when you knock.',
  tags: ['carapace', 'abyssal', 'brood', 'rain'],
  stats: { vigor: 34, dread: 10, mass: 5 },
  params: { size: range('Size', 0.7, 1.4, 1), rings: range('Rings', 1, 2, 1), wax: toggle('Wax rim', true) },
  build(b, p) {
    flesh(b, () => {
      const cell = (x: number, y: number, i: number) => b.group({ at: [x, y, 0.1 - Math.hypot(x, y) * 0.12] }, () => {
        b.pipe(0.62, 0.46, 0.9, { axis: 'z', seg: 6, mat: i % 2 ? 'tertiary' : 'primary' });
        b.sphere(0.44, { squash: [1, 1, 0.7], mat: i % 3 === 1 ? 'dark' : 'glow', bias: i % 3 ? -0.6 : 0, seg: 8, rows: 6 });
      });
      cell(0, 0, 0);
      for (let r = 1; r <= p.rings; r++) for (let i = 0; i < 6 * r; i++) { const a = (i / (6 * r)) * Math.PI * 2 + Math.PI / 6; cell(Math.cos(a) * 1.1 * r, Math.sin(a) * 1.1 * r, i + r); }
      if (p.wax) b.torus(1.1 * p.rings + 0.75, 0.34, { axis: 'z', seg: 14, tube: 6, mat: 'gold', at: [0, 0, -0.15 * p.rings] });
      b.flare({ at: [0, 0, 1.0], r: 2.2 });
    }, p.size);
  },
});

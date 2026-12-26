import { definePart, range } from '#engine';

export const gyro = definePart({
  id: 'halo.gyro', kind: 'halo', name: 'GYRO', blurb: 'Keeps the heart level, whatever the rest is doing.',
  tags: ['machine', 'relic'], stats: { armor: 14, guard: 8, mass: 9, power: -10 },
  params: { radius: range('Radius', 2, 4, 2.8, 0.1), rings: range('Rings', 1, 3, 2) },
  build(b, p) {
    for (let i = 0; i < p.rings; i++) b.joint(`gyro${i}`, { axis: i % 2 ? 'x' : 'z', min: -180, max: 180, rest: i * 40 + 20, spin: i % 2 ? 22 : -16, label: `Ring ${i + 1}` }, () => {
      const r = p.radius + i * 0.34;
      b.torus(r, 0.1, { axis: 'y', seg: 40, tube: 4, band: [0.12, 0.26], mat: i % 2 ? 'secondary' : 'primary', panel: 0.6 });
      b.radial(6, (k) => { b.box([0.4, 0.34, 0.24], { at: [0, 0, r], mat: k % 3 ? 'joint' : 'trim', bevel: 0.06 }); if (!(k % 3)) b.box([0.2, 0.08, 0.05], { at: [0, 0, r + 0.14], mat: 'glow', bevel: 0, panel: 0 }); });
    });
  },
});

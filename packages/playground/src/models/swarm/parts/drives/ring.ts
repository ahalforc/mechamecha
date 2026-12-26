import { definePart, range } from '#engine';

export const ringDrive = definePart({
  id: 'drive.ring', kind: 'drive', name: 'NULL RING', blurb: 'It does not push. Everything else moves the other way.',
  tags: ['relic', 'machine'], stats: { thrust: 100, guard: 8, mass: 9, power: -44 },
  params: { radius: range('Radius', 0.7, 2.4, 1.5), rings: range('Rings', 1, 4, 2), teeth: range('Teeth', 6, 20, 12) },
  build(b, p) {
    b.cyl(0.4, 0.8, { r2: 0.26, axis: 'z', at: [0, 0, -0.3], rot: [0, 180, 0], seg: 12, mat: 'joint', panel: 0 });
    for (let i = 0; i < p.rings; i++) b.joint(`ring${i}`, { at: [0, 0, -0.5 - i * 0.55], axis: 'z', min: -180, max: 180, spin: i % 2 ? -50 : 36, label: `Ring ${i + 1}` }, () => {
      const r = p.radius * (1 - i * 0.2);
      b.torus(r, 0.1, { axis: 'z', seg: 28, tube: 5, band: [0.2, 0.3], mat: i % 2 ? 'primary' : 'white' });
      b.torus(r * 0.86, 0.05, { axis: 'z', seg: 28, tube: 4, mat: 'glow', panel: 0 });
      b.radial(p.teeth, () => b.box([0.12, 0.3, 0.26], { at: [0, r + 0.14, 0], mat: 'gold', bevel: 0.02, panel: 0 }), { axis: 'z' });
      b.radial(3, () => b.box([0.09, r - 0.2, 0.12], { at: [0, r / 2 + 0.1, 0], mat: 'steel', bevel: 0.02, panel: 0 }), { axis: 'z' });
    });
    b.halo({ at: [0, 0, -0.6 - p.rings * 0.55], r: p.radius * 0.9, dashes: 18, speed: 0.9 });
    b.flame({ at: [0, 0, -0.7], r: p.radius * 0.4, len: 3.6, color: 'glow' });
  },
});

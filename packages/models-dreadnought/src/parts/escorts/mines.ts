import { definePart, range } from '#engine';
import { orbit } from './_orbit.ts';

export const mineRing = definePart({
  id: 'escort.mines',
  kind: 'escort',
  name: 'THORN HALO',
  blurb: 'A ring of tethered mines. Visitors are asked to stay on the marked path.',
  tags: ['industrial', 'cathedral', 'naval'],
  stats: { defense: 44, firepower: 16 },
  params: {
    rings: range('Rings', 1, 3, 2),
    count: range('Mines per ring', 5, 18, 10),
    radius: range('Ring radius', 7.5, 12, 8.2, 0.1),
    size: range('Mine size', 0.6, 1.6, 1),
    speed: range('Orbit speed', -14, 14, 4, 0.5),
  },
  build(b, p) {
    const r = 0.3 * p.size, ring = 0.5 + p.count * r * 0.62;
    for (let k = 0; k < p.rings; k++) for (let i = 0; i < p.count; i++) {
      const a = ((i + k * 0.5) / p.count) * Math.PI * 2;
      orbit(b, { id: `r${k}m${i}`, r: p.radius + (i % 2) * 0.5, z: (k - (p.rings - 1) / 2) * 8 + 1, phase: (i / p.count) * 360 + k * 17, speed: p.speed * (k % 2 ? -1 : 1), spread: 0.8, bob: 0.2, gap: 0.3 + r * 1.8, show: [Math.sin(a) * ring * (1 - k * 0.42), Math.cos(a) * ring * (1 - k * 0.42), k * 0.7] }, () => {
        b.joint(`r${k}m${i}roll`, { axis: [1, 0.4, 0.2], spin: 14 + (i % 4) * 5, hidden: true }, () => {
          b.sphere(r, { mat: 'dark', bias: 2.2, seg: 8, rows: 6, crease: 20, panel: 0 });
          b.torus(r * 1.02, 0, { seg: 10, band: [0.03, r * 0.3], mat: i % 2 ? 'hazard' : 'gold', panel: 0 });
          for (const lat of [0, 1, 2]) b.radial(lat === 1 ? 4 : 1, () => b.cyl(r * 0.16, r * 0.9, { r2: r * 0.03, at: lat === 1 ? [0, 0, r * 1.25] : [0, (lat ? -1 : 1) * r * 1.25, 0], rot: lat === 1 ? [90, 0, 0] : [lat ? 180 : 0, 0, 0], mat: 'steel', seg: 4, panel: 0 }), { start: 45 });
        });
        b.flare({ r: r * 1.5, color: 'hazard', blink: 0.5 + (i % 3) * 0.2 });
      });
    }
  },
});

import { definePart, ngon, range } from '#engine';
import { orbit } from './_orbit.ts';

export const mirrors = definePart({
  id: 'escort.mirrors',
  kind: 'escort',
  name: 'MIRROR CHOIR',
  blurb: 'Drifting mirrors that turn to face trouble and wear a shield of their own.',
  tags: ['cathedral', 'alien'],
  stats: { defense: 60, armor: 30, power: -40 },
  params: {
    count: range('Mirrors', 2, 10, 6),
    radius: range('Orbit radius', 7.5, 11, 8, 0.1),
    size: range('Mirror size', 0.6, 1.4, 1),
    speed: range('Orbit speed', -16, 16, 5, 0.5),
    field: range('Field radius', 1, 4, 2.4),
  },
  build(b, p) {
    const ring = 0.3 + p.count * 0.36 * p.size;
    for (let i = 0; i < p.count; i++) {
      const t = i / p.count, s = 0.78 * p.size;
      orbit(b, { id: `m${i}`, r: p.radius, z: 1 + (i % 3 - 1) * 5.4, phase: t * 360 + 38, speed: p.speed, spread: 0.7, gap: s * 1.75, show: [Math.sin(t * Math.PI * 2) * ring, Math.cos(t * Math.PI * 2) * ring * 0.8, 0] }, () => {
        b.joint(`m${i}tilt`, { axis: 'x', min: -60, max: 60, rest: 24, deploy: 0, sway: [8, 0.06, t], hidden: true }, () => {
          // Polished hexagon facing away from the ship, in a gilded rim.
          b.loft(ngon(6), [[-0.05, s * 1.7, s * 1.7], [0.03, s * 1.9, s * 1.9], [0.08, s * 1.5, s * 1.5], [0.05, s * 0.4, s * 0.4]], { mat: 'steel', bias: -0.4, crease: 4, panel: 0 });
          b.torus(s * 0.98, 0, { seg: 6, start: 30, band: [0.09 * s, 0.13], mat: 'gold', panel: 0 });
          b.radial(6, (k) => b.prism([[-0.07, s * 0.95], [0.07, s * 0.95], [0, s * (k % 2 ? 1.25 : 1.6)]], 0.05, { rot: [90, 0, 0], mat: 'gold', bevel: 0.01, panel: 0 }), { start: 30 });
          b.cyl(0.13 * s, 0.34, { r2: 0.2 * s, at: [0, -0.2, 0], mat: 'primary', seg: 6, panel: 0 });
          b.radial(3, () => b.tube([[0, -0.3, 0], [0, -0.05, s * 0.78]], 0.03, { mat: 'joint', smooth: false, seg: 4, panel: 0 }));
          b.box([0.09, 0.09, 0.09], { at: [0, -0.42, 0], mat: 'glow', bevel: 0, panel: 0 });
          b.flare({ at: [0, 0.12, 0], r: 0.3 * s, color: 'energy' });
          b.shield({ at: [0, 0.6 - p.field, 0], rot: [-90, 0, 0], r: p.field, arc: 48, deployed: true });
        });
      });
    }
  },
});

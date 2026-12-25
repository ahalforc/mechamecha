import { PROFILE, definePart, range, type PartBuilder, type Slot } from '#engine';
import { orbit } from './_orbit.ts';

/** Delta-wing interceptor about 1.1 units long, nose toward +Z. */
export function interceptor(b: PartBuilder, lead: Slot = 'white') {
  b.loft(PROFILE.hex, [[-0.42, 0.2, 0.15], [-0.1, 0.24, 0.18], [0.2, 0.16, 0.13, 0, 0.01], [0.62, 0.02, 0.02, 0, -0.02]], { axis: 'z', mat: lead, panel: 0, crease: 20 });
  b.prism([[-0.05, 0.22], [0.05, 0.22], [0.52, -0.3], [0.54, -0.46], [0.14, -0.36], [-0.14, -0.36], [-0.54, -0.46], [-0.52, -0.3]], 0.05, { axis: 'y', mat: 'primary', bevel: 0.015, panel: 0 });
  b.sphere(0.075, { at: [0, 0.09, 0.14], squash: [0.8, 0.7, 1.9], mat: 'glass', bias: 2, seg: 7, rows: 4, panel: 0 });
  b.mirror(() => {
    b.prism([[-0.44, 0.02], [-0.16, 0.02], [-0.42, 0.3], [-0.52, 0.3]], 0.035, { axis: 'x', at: [0.17, 0, 0], rot: [0, 0, -18], mat: 'hazard', bevel: 0.01, panel: 0 });
    b.cyl(0.062, 0.3, { axis: 'z', at: [0.12, -0.01, -0.36], mat: 'joint', seg: 6, panel: 0 });
    b.cyl(0.05, 0.02, { axis: 'z', at: [0.12, -0.01, -0.52], mat: 'heat', seg: 6, panel: 0 });
    b.box([0.045, 0.05, 0.36], { at: [0.4, -0.015, -0.24], mat: 'steel', bevel: 0, panel: 0 });
  });
  b.flame({ at: [0, -0.01, -0.5], r: 0.12, len: 1.1, always: true });
}

export const fighters = definePart({
  id: 'escort.fighters',
  kind: 'escort',
  name: 'FALCON FLIGHTS',
  blurb: 'Interceptors in close formation, close enough to read the hull number.',
  tags: ['naval', 'leviathan', 'industrial'],
  stats: { defense: 26, firepower: 20, crew: 9 },
  params: {
    flights: range('Flights', 1, 5, 3),
    craft: range('Craft per flight', 1, 7, 3, 2),
    radius: range('Orbit radius', 7.5, 12, 8.6, 0.1),
    size: range('Craft size', 0.7, 2, 1.3),
    speed: range('Orbit speed', -14, 14, 4, 0.5),
  },
  build(b, p) {
    const reach = ((p.craft - 1) / 2) * 1.05 * p.size + 0.4 * p.size;
    for (let f = 0; f < p.flights; f++) {
      const phase = -58 + f * 137, z = [5.5, -1.5, 9.5, 1.5, -6][f]!;
      orbit(b, { id: `f${f}`, r: p.radius + (f % 2) * 0.8, z, phase, speed: p.speed * (1 - f * 0.12), spread: 0.6, bob: 0.25, gap: 0.55 + reach, show: [(f % 2 ? 1 : f ? -1 : 0) * (0.9 + reach), f * 0.35, -Math.ceil(f / 2) * 1.5] }, () => {
        for (let i = 0; i < p.craft; i++) {
          const rank = Math.ceil(i / 2), side = i % 2 ? 1 : -1, s = p.size;
          b.joint(`f${f}c${i}`, { at: [side * rank * 1.05 * s, -rank * 0.12, -rank * 0.95 * s], slide: 'z', min: -1, max: 1, sway: [0.14, 0.13, (i * 0.31 + f * 0.2) % 1], hidden: true }, () => {
            b.group({ rot: [0, 0, side * rank * -4], scale: s }, () => {
              interceptor(b, i ? 'white' : 'trim');
              b.muzzle({ at: [0.4, -0.05, 0.1], shot: 'shell', rate: 1.4, delay: 0.1 + b.rng() * 0.7, size: 0.3, color: 'light' });
            });
          });
        }
      });
    }
  },
});

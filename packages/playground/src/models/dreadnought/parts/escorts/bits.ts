import { definePart, ngon, range } from '#engine';
import { orbit } from './_orbit.ts';

export const bits = definePart({
  id: 'escort.bits',
  kind: 'escort',
  name: 'CHORUS BITS',
  blurb: 'Remote guns that hang around the ship until it points at something.',
  tags: ['alien', 'leviathan', 'cathedral'],
  stats: { firepower: 60, defense: 12, power: -30 },
  params: {
    count: range('Bits', 3, 14, 8),
    radius: range('Orbit radius', 7.5, 11, 8, 0.1),
    size: range('Bit size', 0.6, 1.8, 1.25),
    speed: range('Orbit speed', -24, 24, 9, 0.5),
    helix: range('Stagger', 0, 9, 5.5, 0.1),
  },
  build(b, p) {
    const ring = (0.36 + p.count * 0.13) * p.size;
    for (let i = 0; i < p.count; i++) {
      const t = i / p.count, z = 2 + Math.sin(t * Math.PI * 2) * p.helix;
      orbit(b, { id: `b${i}`, r: p.radius, z, phase: t * 360 + 20, speed: p.speed, upright: true, spread: 1.2, bob: 0.2, gap: 0.95 * p.size, show: [Math.cos(t * Math.PI * 2 + 0.4) * ring, Math.sin(t * Math.PI * 2 + 0.4) * ring, (i % 2) * 0.5] }, () => {
        b.joint(`b${i}yaw`, { axis: 'y', min: -180, max: 180, aim: 'yaw', hidden: true }, () => b.joint(`b${i}pitch`, { axis: 'x', min: -88, max: 88, aim: 'pitch', sway: [4, 0.12, t], hidden: true }, () => {
          b.group({ scale: p.size }, () => {
            // Slim lance head with folding vanes.
            b.loft(ngon(4, 0), [[-0.34, 0.1, 0.1], [-0.12, 0.26, 0.26], [0.22, 0.15, 0.15], [0.42, 0.11, 0.11]], { axis: 'z', mat: 'white', crease: 0, panel: 0 });
            b.cyl(0.05, 0.36, { axis: 'z', at: [0, 0, 0.54], mat: 'gold', seg: 6, panel: 0 });
            b.cyl(0.036, 0.03, { axis: 'z', at: [0, 0, 0.73], mat: 'energy', seg: 6, panel: 0 });
            for (let v = 0; v < 4; v++) b.group({ rot: [0, 0, 45 + v * 90] }, () => b.joint(`b${i}v${v}`, { at: [0, 0.1, -0.1], axis: 'x', min: -70, max: 40, rest: -52, deploy: -8, hidden: true }, () => b.prism([[-0.08, 0], [0.08, 0], [-0.04, 0.46], [-0.16, 0.5]], 0.035, { axis: 'x', mat: 'primary', bevel: 0.01, panel: 0 })));
            b.box([0.06, 0.06, 0.05], { at: [0, 0, -0.36], mat: 'glow', bevel: 0, panel: 0 });
            b.flare({ at: [0, 0, -0.4], r: 0.26, color: 'glow' });
            b.muzzle({ at: [0, 0, 0.76], shot: 'beam', rate: 0.8, delay: 0.1 + ((i * 0.37) % 1.25), size: 0.3 * p.size });
          });
        }));
      });
    }
  },
});

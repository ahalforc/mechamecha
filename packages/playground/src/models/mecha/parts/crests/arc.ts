import { definePart, range, toggle } from '#engine';
import { sweep } from '../torsos/_shapes.ts';

export const arc = definePart({
  id: 'crest.arc',
  kind: 'crest',
  name: 'BROKEN HALO',
  blurb: 'Floating ring segments held a hand-width off the skull. They close when it is angry.',
  tags: ['seraph', 'relic'],
  stats: { mass: 0.3, sensors: 12, output: 6 },
  params: {
    radius: range('Radius', 0.5, 1.3, 0.8),
    arc: range('Arc length', 20, 110, 74, 1),
    tilt: range('Tilt', -70, 80, 24, 1),
    rings: range('Segments', 1, 4, 2, 1),
    lit: toggle('Light edge', true),
  },
  build(b, p) {
    b.prism([[-0.12, -0.1], [0.1, -0.1], [0.16, 0.04], [0.0, 0.14], [-0.12, 0.1]], 0.1, { axis: 'x', mat: 'secondary', bevel: 0.03, panel: 0 });
    b.box([0.04, 0.08, 0.1], { at: [0.06, 0.02, 0.02], mat: 'energy', bevel: 0, panel: 0 });
    // The rings share a centre with the skull, not with the socket.
    b.joint('hover', { at: [-0.4, 0.12, 0], slide: 'y', min: -0.2, max: 0.3, sway: [0.035, 0.22, 0], hidden: true }, () => {
      b.group({ rot: [-p.tilt, 0, 0] }, () => {
        for (let i = 0; i < p.rings; i++) {
          const R = p.radius + i * 0.17, span = p.arc * (1 - i * 0.16), mid = 12 + i * 9;
          b.joint(`segment${i}`, { axis: 'z', min: -90, max: 90, rest: mid, deploy: 90 - span / 2 - 2 - i * 4, sway: [3 + i * 2, 0.12, i * 0.3], hidden: i > 0, label: 'Ring turn' }, () => {
            const st = Array.from({ length: 6 }, (_, k) => {
              const t = k / 5, a = ((t - 0.5) * span * Math.PI) / 180, m = Math.sin(t * Math.PI);
              return [Math.cos(a) * R, Math.sin(a) * R, 0, 0.012 + 0.055 * m, 0.02 + 0.06 * m] as const;
            });
            sweep(b, st, { mat: i % 2 ? 'gold' : 'white', up: [0, 0, 1], k: 2.6, seg: 8, steps: 2, crease: 40 });
            // Follows the inner face as the segment thickens, so it never leaves the metal.
            if (p.lit) sweep(b, st.slice(1, -1).map(([x, y, z, r]) => [x * (1 - (r * 0.95) / R), y * (1 - (r * 0.95) / R), z, 0.018, 0.024] as const), { mat: 'glow', up: [0, 0, 1], k: 4, seg: 4, steps: 3 });
          });
        }
      });
    });
  },
});

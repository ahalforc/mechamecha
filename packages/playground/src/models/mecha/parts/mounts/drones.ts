import { definePart, range, toggle } from '#engine';
import { edge, sample } from '../weapons/_kit.ts';

export const drones = definePart({
  id: 'mount.drones',
  kind: 'mount',
  name: 'SEVEN SISTERS',
  blurb: 'Flock of remote gun-darts. They sleep on the shoulder and hunt in a crescent.',
  tags: ['seraph', 'relic', 'gun'],
  stats: { mass: 4, firepower: 30, power: -16, mobility: 4 },
  params: {
    count: range('Drones', 3, 9, 6),
    size: range('Drone size', 0.6, 2, 1.3),
    spread: range('Spread', 0.8, 3.2, 1.9),
    arc: range('Crescent', 60, 220, 130, 1),
    rack: toggle('Glowing rack', true),
  },
  build(b, p) {
    const n = p.count, k = p.size;
    // Cradle: a raked arch the drones dock on, turned outward so no dart sleeps in the unit's face.
    b.box([0.44, 0.16, 0.5], { at: [0, 0.04, 0], taper: [0.8, 0.8], mat: 'secondary', bevel: 0.04, panel: 0 });
    b.prism([[-0.24, 0.08], [-0.42, 0.42], [-0.3, 0.52], [0.1, 0.36], [0.24, 0.08]], 0.18, { axis: 'x', mat: 'white', bevel: 0.04, panel: 0 });
    b.torus(0.42, 0.06, { at: [0, 0.46, -0.22], axis: 'z', arc: 176, start: -40, mat: 'primary', tube: 5, panel: 0 });
    if (p.rack) b.torus(0.42, 0.03, { at: [0, 0.46, -0.16], axis: 'z', arc: 156, start: -30, mat: 'glow', tube: 4, panel: 0 });
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const a = (124 - t * 150) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      // The open crescent leans away from the head, toward +X.
      const o = ((62 + p.arc / 2 - t * p.arc) * Math.PI) / 180;
      const from = [c * 0.44, 0.46 + s * 0.44, -0.12] as const;
      const to = [0.35 + Math.cos(o) * p.spread, 0.75 + Math.sin(o) * p.spread * 0.95, 0.1 - 0.5 * Math.sin(t * Math.PI)] as const;
      b.joint(`fly${i}`, { at: from, slide: [to[0] - from[0], to[1] - from[1], to[2] - from[2]], min: -0.1, max: 1.3, rest: 0, deploy: 1, sway: [0.018, 0.23, i * 0.17], hidden: true }, () => {
        b.joint(`turn${i}`, { axis: 'z', min: -180, max: 180, rest: (a * 180) / Math.PI - 90, deploy: (o * 180) / Math.PI - 90, sway: [5, 0.19, i * 0.31], hidden: true }, () => {
          b.joint(`nose${i}`, { axis: 'x', min: -120, max: 60, rest: -78, deploy: -66, sway: [4, 0.27, i * 0.23], hidden: true }, () => {
            b.group({ scale: k }, () => {
              // Shard with its long axis along the crescent, so the fan reads from the front.
              // The gun is a lens under the nose and always looks forward.
              edge(b, [[-0.26, 0, 0.05, 0.07, 0.12], [-0.05, 0.01, 0.1, 0.12, 0.28], [0.24, 0, 0.06, 0.08, 0.2], [0.82, -0.03, 0.005, 0.01, 0.02]], { mat: i % 2 ? 'white' : 'primary', bias: 0.4, flat: 0.3, spine: 0.4 });
              b.mirror(() => b.blade([[0, -0.2, 0.12, 0.05], [0.2, -0.26, -0.06, 0.035], [0.3, -0.3, -0.24, 0.01]], { at: [0.05, 0, 0], rot: [90, 0, -90], mat: 'secondary', panel: 0 }));
              b.box([0.07, 0.05, 0.34], { at: [0, -0.095, 0.12], mat: 'glow', bevel: 0, panel: 0 });
              b.cyl(0.055, 0.1, { axis: 'z', at: [0, 0, -0.27], mat: 'gold', seg: 6, panel: 0 });
              b.flame({ at: [0, 0, -0.3], r: 0.06, len: 0.5, color: 'glow' });
              b.muzzle({ at: [0, -0.16, 0.1], rot: [66, 0, 0], shot: 'beam', rate: 0.9, delay: 0.1 + ((i * 5) % n) * 0.13, size: 0.16 });
            });
          });
        });
      });
    }
    b.group({ at: [0, 0.46, -0.2] }, () => { for (const t of sample(2, (x) => x)) b.cyl(0.05, 0.1, { axis: 'z', at: [Math.cos((t * 176 - 40) * Math.PI / 180) * 0.42, Math.sin((t * 176 - 40) * Math.PI / 180) * 0.42, 0], mat: 'gold', seg: 8, panel: 0 }); });
  },
});

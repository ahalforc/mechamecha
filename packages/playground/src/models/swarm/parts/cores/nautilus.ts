import { definePart, range, squircle } from '#engine';
import { fittings, heart } from './_kit.ts';

export const nautilus = definePart({
  id: 'core.nautilus',
  kind: 'core',
  name: 'NAUTILUS',
  blurb: 'It adds a chamber every year. Nobody has asked what is in the old ones.',
  tags: ['insect', 'relic'],
  stats: { armor: 96, mass: 48, output: 190 },
  params: { size: range('Size', 0.7, 1.4, 1), turns: range('Turns', 1, 1.9, 1.45), ribs: range('Chambers', 10, 28, 18) },
  build(b, p) {
    const s = p.size, n = p.ribs, ring = squircle(2.3, 12), at = (t: number) => { const a = t * p.turns * Math.PI * 2, r = 2.3 * s * Math.exp(-1.05 * t * p.turns); return { r, y: Math.cos(a) * r * 0.9, z: -Math.sin(a) * r * 0.9 }; };
    // A spiral of rings, each a little smaller than the one before, from the mouth inward.
    b.group({ at: [0, 0.2 * s, -0.4 * s] }, () => {
      for (let i = 0; i < n; i++) {
        const t = i / n, q = at(t), u = at((i + 1) / n), turn = (Math.atan2(-(u.y - q.y), u.z - q.z) * 180) / Math.PI, long = Math.hypot(u.y - q.y, u.z - q.z), w = q.r * 0.98, v = u.r * 0.98;
        b.group({ at: [0, q.y, q.z], rot: [turn, 0, 0] }, () => { b.loft(ring, [[-0.02, w, w * 0.94], [long * 0.7, (w + v) / 2, (w + v) * 0.47], [long * 1.15, v * 0.92, v * 0.88]], { axis: 'z', mat: i % 3 === 2 ? 'tertiary' : 'primary', bias: i % 2 ? 0.2 : -0.2, crease: 40, panel: 0.4 }); if (i % 3 === 0) b.torus(w * 0.5, 0.05 * s, { axis: 'z', seg: 18, tube: 4, mat: 'gold', panel: 0 }); });
      }
      b.mirror(() => b.sphere(0.44 * s, { at: [0.98 * s, 0.5 * s, -0.5 * s], squash: [0.5, 1, 1], seg: 12, rows: 7, mat: 'glow', panel: 0 }));
    });
    // The mouth: a lip, and the heart behind it.
    b.group({ at: [0, 2.0 * s, 0.6 * s], rot: [-16, 0, 0] }, () => {
      b.lathe([[1.0 * s, -0.5 * s], [1.24 * s, 0.1 * s], [1.36 * s, 0.6 * s], [1.16 * s, 0.7 * s], [1.0 * s, 0.2 * s], [0.4 * s, -0.4 * s]], { axis: 'z', seg: 22, mat: 'white', crease: 36 });
      heart(b, 0.74 * s, [0, 0, 0.36 * s]);
      b.radial(9, (i) => b.tube([[0, 1.0 * s, 0.6 * s], [0.1 * s, 1.36 * s, 1.1 * s], [0.2 * s * (i % 2 ? 1 : -1), 1.2 * s, 1.7 * s], [0, 0.86 * s, 2.0 * s]], 0.09 * s, { mat: i % 2 ? 'hazard' : 'secondary', seg: 5, panel: 0 }), { axis: 'z' });
    });
    b.radial(5, () => b.prism([[-0.2, 0], [0.2, 0], [0, 0.7]], 0.12, { at: [0, 2.05 * s, 0], mat: 'trim', bevel: 0.03 }), { axis: 'x', start: 130, arc: 120 });
    fittings(b, { mind: { at: [0, 3.1 * s, -0.5 * s], default: 'mind.eye' }, drive: { at: [0, 0.4 * s, -2.7 * s], default: 'drive.jets' }, emitter: { at: [0, -1.5 * s, 1.4 * s], default: 'emitter.gate' }, halo: { at: [0, 0.3 * s, 0], default: null }, fab: { at: [1.2 * s, -0.4 * s, -0.6 * s], default: 'fab.pods' }, vane: { at: [0.8 * s, 1.4 * s, -1.3 * s], default: 'vane.feeler' }, flights: ['drone.moth', 'drone.mantis', 'drone.moth'], r: 1.08 });
  },
});

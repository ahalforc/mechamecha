import { definePart, range } from '#engine';

export const crown = definePart({
  id: 'mind.crown', kind: 'mind', name: 'CROWN OF NAILS', blurb: 'One spike for every swarm it has outlived.',
  tags: ['relic', 'machine'], stats: { guard: 12, armor: 8, mass: 6, power: -10 },
  params: { spikes: range('Spikes', 5, 15, 9), height: range('Height', 0.6, 2.6, 1.5), radius: range('Radius', 0.4, 1.2, 0.74) },
  build(b, p) {
    b.lathe([[p.radius * 0.7, -0.1], [p.radius * 1.08, 0.06], [p.radius * 1.08, 0.3], [p.radius * 0.8, 0.36]], { seg: 20, mat: 'gold', closed: true, crease: 30 });
    b.joint('turn', { axis: 'y', min: -180, max: 180, spin: 14, label: 'Turn' }, () => {
      b.radial(p.spikes, (i) => b.blade([[0, 0.1, 0.1, 0.12], [p.height * (i % 2 ? 0.6 : 1) * 0.7, 0.07, 0.07, 0.08], [p.height * (i % 2 ? 0.6 : 1), 0.005, 0.005, 0.01]], { at: [0, 0.24, p.radius], rot: [10, 0, 0], mat: i % 2 ? 'steel' : 'white', panel: 0 }));
      b.halo({ at: [0, 0.9, 0], rot: [90, 0, 0], r: p.radius * 1.5, dashes: 12, speed: 0.4 });
    });
    b.sphere(0.2, { at: [0, 0.6, 0], seg: 10, rows: 7, mat: 'energy', panel: 0 });
    b.flare({ at: [0, 0.6, 0], r: 0.7 });
  },
});

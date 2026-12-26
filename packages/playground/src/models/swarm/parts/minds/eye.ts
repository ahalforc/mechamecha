import { definePart, range } from '#engine';

export const eye = definePart({
  id: 'mind.eye', kind: 'mind', name: 'WATCHER', blurb: 'It sees through four dozen others and still looks at you.',
  tags: ['relic', 'insect'], stats: { firepower: 14, mass: 5, power: -14 },
  params: { radius: range('Radius', 0.4, 1.1, 0.7), lids: range('Lid', 0, 70, 34) },
  build(b, p) {
    const r = p.radius;
    b.cyl(r * 0.5, r * 0.6, { r2: r * 0.8, seg: 12, at: [0, r * 0.2, 0], mat: 'joint', panel: 0 });
    b.group({ at: [0, r * 1.3, 0] }, () => {
      b.joint('look', { axis: 'y', min: -70, max: 70, aim: 'yaw', label: 'Look' }, () => {
        b.sphere(r, { seg: 18, rows: 11, mat: 'white', panel: 0 });
        b.cyl(r * 0.56, 0.08, { axis: 'z', at: [0, 0, r * 0.86], seg: 18, mat: 'glow', panel: 0 });
        b.cyl(r * 0.24, 0.1, { axis: 'z', at: [0, 0, r * 0.94], seg: 12, mat: 'dark', panel: 0 });
        b.flare({ at: [0, 0, r * 1.1], r: r * 1.1 });
      });
      for (const s of [1, -1]) b.group({ rot: [s * -p.lids, 0, 0] }, () => b.lathe([[r * 1.1, 0], [r * 1.02, r * 0.5], [r * 0.7, r * 0.9], [0.02, r * 1.14]].map(([x, y]) => [x!, y! * s] as const).sort((u, v) => u[1] - v[1]), { seg: 18, mat: s > 0 ? 'primary' : 'secondary', crease: 40 }));
      b.torus(r * 1.16, 0.06, { axis: 'x', seg: 20, tube: 4, mat: 'gold', panel: 0 });
    });
  },
});

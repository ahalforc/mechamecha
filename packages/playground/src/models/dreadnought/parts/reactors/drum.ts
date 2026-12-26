import { definePart, hose, range } from '#engine';

export const drum = definePart({
  id: 'reactor.drum',
  kind: 'reactor',
  name: 'OPEN DRUM',
  blurb: 'A tokamak left running with the covers off.',
  tags: ['leviathan'],
  stats: { mass: 30, output: 360, heat: 60 },
  params: { size: range('Size', 0.6, 1.8, 1), rings: range('Containment rings', 1, 5, 3) },
  build(b, p) {
    const r = 0.62 * p.size;
    b.box([r * 2.6, 0.3, r * 2.8], { at: [0, 0.05, 0], mat: 'frame', bevel: 0.07 });
    b.group({ at: [0, r * 0.95 + 0.1, 0] }, () => {
      b.sphere(r * 0.52, { mat: 'energy', panel: 0 });
      b.orb({ r: r * 0.86 });
      for (let i = 0; i < p.rings; i++) b.joint(`ring${i}`, { axis: [1, i * 0.4, 0.2], spin: (i % 2 ? -1 : 1) * (40 + i * 22), hidden: true }, () => b.torus(r * (0.92 + i * 0.05), r * 0.07, { axis: i % 2 ? 'x' : 'z', band: [r * 0.06, r * 0.2], mat: i % 2 ? 'gold' : 'steel', seg: 26, panel: 0 }));
      b.mirror(() => {
        b.prism([[-0.5 * r, -r], [0.5 * r, -r], [0.3 * r, 0.3 * r], [-0.3 * r, 0.3 * r]], 0.16, { axis: 'x', at: [r * 1.22, 0, 0], mat: 'primary', bevel: 0.04, panel: 0 });
        hose(b, [r * 1.2, -r * 0.4, r * 0.6], [r * 1.0, -r * 0.9, r * 1.5], [0.2, 0.2, 0], 0.06, 'joint');
        b.arc([r * 1.1, 0.1, 0], [r * 0.4, 0, 0], { amp: r * 0.3 });
      });
      b.motes({ r: r * 1.8, n: 24, color: 'energy', rise: 1 });
    });
  },
});

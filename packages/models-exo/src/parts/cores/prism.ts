import { definePart, range } from '#engine';

export const prismCore = definePart({
  id: 'core.prism', kind: 'core', name: 'PRISM', blurb: 'A splinter that takes in any light and gives back one colour. Easy to carry, and fair to feed from.',
  tags: ['strix', 'archon'], stats: { output: 95, mobility: 9, sensors: 6 },
  params: { size: range('Size', 0.7, 1.5, 1), facets: range('Facets', 4, 8, 6, 1), shards: range('Shards', 0, 5, 3, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.torus(0.2, 0.03, { axis: 'z', mat: 'white', seg: 6, tube: 4, panel: 0 });
      b.joint('prism', { at: [0, 0, 0.06], axis: 'y', spin: 70, hidden: true }, () => {
        b.cyl(0.09, 0.16, { r2: 0.005, at: [0, 0.08, 0], seg: p.facets, mat: 'energy', crease: 5, panel: 0 });
        b.cyl(0.005, 0.16, { r2: 0.09, at: [0, -0.08, 0], seg: p.facets, mat: 'energy', crease: 5, panel: 0 });
      });
      b.joint('shards', { at: [0, 0, 0.06], axis: 'z', spin: -40, hidden: true }, () => b.radial(p.shards, () => b.prism([[-0.02, 0.2], [0.02, 0.2], [0, 0.3]], 0.02, { mat: 'energy', bevel: 0, panel: 0 }), { axis: 'z' }));
      b.orb({ at: [0, 0, 0.04], r: 0.13 });
    });
  },
});

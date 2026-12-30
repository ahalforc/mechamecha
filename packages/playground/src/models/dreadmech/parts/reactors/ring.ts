import { definePart, range } from '#engine';

export const ringReactor = definePart({
  id: 'reactor.ring', kind: 'reactor', name: 'COLLIDER', blurb: 'Eighty metres of tunnel, wound up small. It hums a very low note.',
  tags: ['paladin'], stats: { output: 210, mass: 6 },
  params: { size: range('Size', 0.7, 1.3, 1), coils: range('Coils', 4, 12, 8, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.cyl(0.32, 0.1, { axis: 'z', at: [0, 0, -0.04], mat: 'dark', seg: 20, panel: 0 });
      b.torus(0.25, 0.05, { axis: 'z', mat: 'glow', seg: 22, tube: 6, panel: 0 });
      b.joint('spin', { axis: 'z', spin: 30, fireSpin: 160, hidden: true }, () => b.radial(p.coils, () => b.box([0.07, 0.14, 0.14], { at: [0, 0.25, 0.01], mat: 'white', bevel: 0.02, panel: 0 }), { axis: 'z' }));
      b.sphere(0.1, { at: [0, 0, 0.04], mat: 'energy', seg: 10, rows: 6, panel: 0 });
      b.flare({ at: [0, 0, 0.12], r: 0.45, color: 'energy' });
    });
  },
});

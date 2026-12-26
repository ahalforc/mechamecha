import { definePart, plate, range } from '#engine';

export const plateTasset = definePart({
  id: 'tasset.plate', kind: 'tasset', name: 'TASSET', blurb: 'One big plate over each hip, hung from a strap that has been mended more often than the plate.',
  tags: ['templar', 'gryphon'], stats: { mass: 1, armor: 6 },
  params: { length: range('Length', 0.6, 1.7, 1), width: range('Width', 0.7, 1.4, 1), flare: range('Flare', 0, 30, 10, 1) },
  build(b, p) {
    const l = p.length, w = p.width;
    b.joint('tasset', { axis: 'z', min: -5, max: 70, rest: p.flare, deploy: p.flare + 8, sway: [1.2, 0.29, 0], label: 'Plate lift' }, () => {
      for (const z of [-0.18, 0.18]) b.box([0.05, 0.22, 0.1], { at: [0, -0.02, z * w], mat: 'tertiary', bevel: 0.02, panel: 0 });
      plate(b, [[0.32 * w, -0.08], [0.4 * w, -0.4 * l], [0.24 * w, -0.86 * l], [0, -1.02 * l], [-0.28 * w, -0.8 * l], [-0.4 * w, -0.36 * l], [-0.32 * w, -0.08]], 0.09, { axis: 'x', at: [0.05, 0, 0], mat: 'gold', inner: 'primary', margin: 0.06, lift: 0.025, bevel: 0.03 });
      b.prism([[0.05, -0.2 * l], [0.05, -0.74 * l], [0, -0.82 * l], [-0.05, -0.74 * l], [-0.05, -0.2 * l]], 0.18, { axis: 'x', at: [0.05, 0, 0], mat: 'steel', bevel: 0.02, panel: 0 });
    });
  },
});

import { definePart, piston, range } from '#engine';

export const printer = definePart({
  id: 'fab.printer', kind: 'fab', name: 'PRINT BED', blurb: 'Layer by layer, one every half second, until the metal runs out.',
  tags: ['machine', 'relic'], stats: { regrow: 32, mass: 12, power: -26 },
  params: { width: range('Width', 0.8, 2, 1.3), heads: range('Heads', 1, 4, 2) },
  build(b, p) {
    const w = p.width;
    b.box([0.9, 0.3, w * 1.3], { at: [0.5, -0.6, 0], mat: 'frame', bevel: 0.08 });
    b.box([0.76, 0.05, w * 1.1], { at: [0.52, -0.43, 0], mat: 'heat', bias: -0.8, bevel: 0, panel: 0 });
    b.box([0.4, 1.7, w * 1.3], { at: [0.02, 0.1, 0], mat: 'primary', bevel: 0.1 });
    for (const z of [-1, 1]) b.box([0.12, 1.3, 0.12], { at: [0.84, 0.1, z * w * 0.56], mat: 'steel', bevel: 0.02, panel: 0 });
    b.box([1.0, 0.24, w * 1.3], { at: [0.5, 0.82, 0], mat: 'secondary', bevel: 0.07 });
    b.joint('head', { at: [0.5, 0.3, 0], slide: 'z', min: -1, max: 1, rest: 0, sway: [w * 0.34, 0.6, 0], label: 'Head' }, () => { b.box([0.8, 0.14, 0.2], { mat: 'gold', bevel: 0.03 }); b.row(p.heads, [0.26, 0, 0], () => { b.cyl(0.07, 0.3, { r2: 0.02, seg: 6, at: [0, -0.2, 0], rot: [180, 0, 0], mat: 'steel', panel: 0 }); b.flare({ at: [0, -0.4, 0], r: 0.24, color: 'heat', blink: 3 }); }); });
    // The one that is being made.
    b.prism([[-0.34, 0], [0.4, 0], [0.1, 0.16], [-0.3, 0.2]], 0.3, { axis: 'x', at: [0.52, -0.4, 0], mat: 'joint', bevel: 0.02, panel: 0 });
    piston(b, [0.1, 0.7, -w * 0.5], [0.7, -0.4, -w * 0.62], 0.05);
  },
});

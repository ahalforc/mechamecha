import { bolts, choice, definePart, nozzle, range, toggle } from '#engine';
import { grip, slash } from './_kit.ts';

export const greatsword = definePart({
  id: 'weapon.greatsword',
  kind: 'weapon',
  name: 'DOORSTOP',
  blurb: 'Cut from the hull of a cruiser. Too heavy to swing, so it brings its own rockets.',
  tags: ['goliath', 'fenrir', 'bastion', 'blade'],
  stats: { mass: 12, firepower: 50, armor: 6, mobility: -5 },
  params: {
    length: range('Blade length', 3, 7.5, 5),
    width: range('Blade width', 0.6, 1.7, 1),
    tip: choice('Tip', ['cleaver', 'point', 'broken'], 'cleaver'),
    burners: range('Burners', 0, 4, 3, 1),
    slots: toggle('Lightening slots', true),
    hot: toggle('Hot edge', true),
  },
  build(b, p) {
    const L = p.length, w = 0.52 * p.width, z0 = 0.62, z1 = z0 + L;
    grip(b, -1.15, 0.42, { mat: 'dark', band: 'tertiary', r: 0.075, n: 8 });
    b.cyl(0.13, 0.2, { axis: 'z', at: [0, 0, -1.22], mat: 'joint', seg: 8, bevel: 0.03, panel: 0 });
    // Guard: a block with the motor in it.
    b.prism([[0.36, -w * 1.1], [0.36, w * 1.2], [0.62, w * 1.45], [0.96, w * 1.1], [0.96, -w * 0.9], [0.62, -w * 1.25]], 0.36, { axis: 'x', mat: 'primary', bevel: 0.06, panel: 0 });
    b.mirror(() => { b.cyl(0.15, 0.06, { axis: 'x', at: [0.2, 0, 0.66], mat: 'gold', seg: 12, bevel: 0.02, panel: 0 }); b.cyl(0.08, 0.1, { axis: 'x', at: [0.2, 0, 0.66], mat: 'glow', seg: 8, panel: 0 }); });
    // Blade: spine up, edge down. Two slabs, so it reads as thick from any side.
    const end = p.tip === 'cleaver' ? [[z1 - 0.1, w * 0.95], [z1, w * 0.4], [z1 - 0.7, -w * 1.02]] as const : p.tip === 'point' ? [[z1 - 0.9, w * 0.9], [z1 + 0.1, -w * 0.2], [z1 - 0.5, -w * 1.0]] as const : [[z1 - 0.7, w * 0.95], [z1 - 1.0, w * 0.3], [z1 - 0.55, -w * 0.1], [z1 - 0.95, -w * 0.6], [z1 - 0.8, -w]] as const;
    b.prism([[0.9, -w * 0.84], [0.9, w * 0.9], [1.3, w], ...end, [1.3, -w * 1.02]], 0.15, { axis: 'x', mat: 'steel', bevel: 0.03, panel: 0.6 });
    b.prism([[0.9, w * 0.2], [0.9, w * 1.06], [1.2, w * 1.16], [z1 - 0.9, w * 1.04], [z1 - 1.1, w * 0.36]], 0.25, { axis: 'x', mat: 'secondary', bevel: 0.05, panel: 0.8 });
    // Edge.
    b.prism([[1.2, -w * 0.86], [1.4, -w * 1.18], [z1 - 0.86, -w * 1.18], [z1 - 0.72, -w * 0.96]], 0.055, { axis: 'x', mat: p.hot ? 'heat' : 'white', bevel: 0.015, bias: p.hot ? -0.5 : 0.6, panel: 0 });
    if (p.slots) for (let i = 0; i < 3; i++) b.prism([[1.5 + i * L * 0.2, -w * 0.52], [1.6 + i * L * 0.2, w * 0.04], [1.5 + (i + 0.72) * L * 0.2, w * 0.04], [1.4 + (i + 0.72) * L * 0.2, -w * 0.52]], 0.17, { axis: 'x', mat: 'dark', bevel: 0.01, panel: 0 });
    b.mirror(() => {
      b.decal('warning', [0.24, 0.24], { at: [0.13, w * 0.68, 1.5], rot: [0, 90, 0], mat: 'hazard' });
      bolts(b, [[-1.2, w * 0.5], [-1.2, w * 0.86], [-z1 + 1.4, w * 0.6], [-z1 + 1.4, w * 0.86]], 0.035, { at: [0.125, 0, 0], rot: [0, 90, 0] });
    });
    // Rockets along the spine push the cut.
    for (let i = 0; i < p.burners; i++) nozzle(b, 0.12, 0.26, { at: [0, w * 1.1, 1.7 + i * ((L - 2) / Math.max(1, p.burners))], rot: [90, 0, 0], flame: 0.9, seg: 10 });
    slash(b, z1, p.hot ? 'heat' : 'energy', 'great');
  },
});

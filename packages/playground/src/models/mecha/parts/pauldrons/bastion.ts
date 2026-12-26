import { bolts, definePart, range, toggle, vent } from '#engine';

export const bastionPauldron = definePart({
  id: 'pauldron.bastion',
  kind: 'pauldron',
  name: 'BULWARK',
  blurb: 'Slab of tank armour hung off the shoulder. Swings out to cover the flank.',
  tags: ['bastion'],
  stats: { mass: 8, armor: 26, mobility: -3 },
  params: {
    height: range('Slab height', 0.7, 1.7, 1),
    width: range('Slab depth', 0.75, 1.4, 1),
    applique: toggle('Applique plate', true),
    hazard: toggle('Hazard edge', true),
    smoke: toggle('Smoke pots', true),
  },
  build(b, p) {
    const h = p.height, w = p.width;
    // Roof wedge, sloped so rounds skid off.
    b.prism([[-0.34, 0.34], [0.04, 0.66], [0.72, 0.68], [0.98, 0.5], [0.94, 0.2], [-0.24, 0.16]], 1.12 * w, { mat: 'primary', bevel: 0.07 });
    b.prism([[-0.12, 0.6], [0.08, 0.76], [0.64, 0.78], [0.76, 0.62]], 0.62 * w, { mat: 'secondary', bevel: 0.04 });
    vent(b, [0.42, 0.4 * w], { at: [0.36, 0.79, 0], rot: [-90, 0, 0], slats: 4 });
    b.prism([[0.1, 0.24], [0.1, 0.5], [0.18, 0.6], [0.6, 0.6], [0.7, 0.5], [0.7, 0.24]], 1.12 * w + 0.06, { mat: 'secondary', bevel: 0.03, panel: 0 });
    b.decal('emblem', [0.32, 0.32], { at: [0.4, 0.42, 0.56 * w + 0.036], mat: 'white' });
    b.box([0.5, 0.42, 0.5], { at: [0.4, 0.02, 0], mat: 'frame' });
    b.joint('slab', { at: [0.84, 0.46, 0], axis: 'z', min: -10, max: 60, rest: 7, deploy: 20, label: 'Side slab' }, () => {
      const lo = -1.62 * h;
      b.prism([[-0.6 * w, 0.24], [0.5 * w, 0.3], [0.74 * w, 0.04], [0.7 * w, lo * 0.66], [0.34 * w, lo], [-0.42 * w, lo * 0.96], [-0.72 * w, lo * 0.62], [-0.76 * w, 0.0]], 0.2, { axis: 'x', at: [0.18, 0, 0], mat: 'primary', bevel: 0.06 });
      // Rams between roof and slab: rod here, sleeve on the roof. The ratios keep them in line as the slab swings.
      b.joint('ramRod', { at: [0.1, -0.62, 0], axis: 'z', follow: ['slab', -0.41], hidden: true }, () => {
        for (const z of [0.3 * w, -0.3 * w]) {
          b.tube([[0, 0, z], [-0.584, 0.208, z]], 0.035, { mat: 'steel', smooth: false, seg: 6 });
          b.sphere(0.075, { at: [0, 0, z], mat: 'joint', seg: 8, rows: 5 });
        }
      });
      if (p.applique) {
        b.prism([[-0.5 * w, 0.1], [0.42 * w, 0.14], [0.58 * w, -0.06], [0.52 * w, lo * 0.4], [0.16 * w, lo * 0.56], [-0.52 * w, lo * 0.48], [-0.6 * w, -0.08]], 0.14, { axis: 'x', at: [0.31, 0, 0], mat: 'tertiary', bevel: 0.05 });
        bolts(b, [[-0.42 * w, 0.0], [0.42 * w, 0.0], [-0.42 * w, lo * 0.38], [0.4 * w, lo * 0.32]], 0.045, { at: [0.39, 0, 0], rot: [0, 90, 0], mat: 'dark' });
        b.decal('number', [0.56 * w, 0.5 * h], { at: [0.386, lo * 0.2, 0], rot: [0, 90, 0], mat: 'white' });
      }
      if (p.hazard) {
        b.prism([[-0.66 * w, lo * 0.7], [0.62 * w, lo * 0.72], [0.5 * w, lo * 0.86], [-0.52 * w, lo * 0.84]], 0.27, { axis: 'x', at: [0.18, 0, 0], mat: 'hazard', bevel: 0.02, panel: 0 });
        b.decal('stripes', [0.96 * w, -lo * 0.13], { at: [0.32, lo * 0.78, 0], rot: [0, 90, 0], mat: 'dark' });
      }
      // Leading edge: a thick chin that reads from the front.
      b.prism([[0.02, 0.16], [0.36, 0.1], [0.4, lo * 0.5], [0.24, lo * 0.78], [0.04, lo * 0.6]], 0.16, { at: [0, 0, 0.72 * w], mat: 'secondary', bevel: 0.05 });
      if (p.smoke) b.row(3, [0, -0.17, 0], () => b.cyl(0.075, 0.26, { r2: 0.085, axis: 'z', at: [0.21, lo * 0.22, 0.86 * w], rot: [-24, 12, 0], mat: 'dark', seg: 8, panel: 0 }));
    });
    b.joint('ramSleeve', { at: [0.5, 0, 0], axis: 'z', follow: ['slab', 0.59], hidden: true }, () => {
      for (const z of [0.3 * w, -0.3 * w]) b.tube([[-0.1, 0.036, z], [0.32, -0.114, z]], 0.065, { mat: 'frame', smooth: false, seg: 8 });
    });
  },
});

import { bolts, definePart, piston, range, toggle, vent } from '#engine';

export const bastionHip = definePart({
  id: 'hip.bastion',
  kind: 'hip',
  name: 'TASSET',
  blurb: 'Two hinged slabs that slap the thigh with every step.',
  tags: ['bastion'],
  stats: { mass: 4, armor: 14, mobility: -1 },
  params: {
    length: range('Length', 0.7, 1.6, 1.05),
    width: range('Width', 0.7, 1.5, 1),
    splay: range('Splay', 0, 50, 14, 1),
    lower: toggle('Lower plate', true),
    hazard: toggle('Hazard lip', true),
  },
  build(b, p) {
    const L = p.length, w = p.width;
    b.box([0.24, 0.24, 0.5], { at: [0.02, 0.02, 0], mat: 'joint', bevel: 0.04, panel: 0 });
    b.joint('tasset', { at: [0.16, 0.08, 0], axis: 'z', min: -5, max: 90, rest: p.splay, deploy: p.splay + 22, sway: [0.8, 0.3, 0], label: 'Side plate' }, () => {
      b.cyl(0.09, 0.8 * w, { axis: 'z', mat: 'dark', seg: 8, panel: 0 });
      b.prism([[-0.44 * w, 0.14], [0.36 * w, 0.18], [0.56 * w, -0.1], [0.6 * w, -0.8 * L], [0.3 * w, -1.12 * L], [-0.34 * w, -1.06 * L], [-0.58 * w, -0.72 * L], [-0.56 * w, -0.1]], 0.16, { axis: 'x', at: [0.12, 0, 0], mat: 'primary', bevel: 0.05 });
      b.prism([[-0.34 * w, -0.02], [0.3 * w, 0.0], [0.42 * w, -0.2], [0.36 * w, -0.52 * L], [0.06 * w, -0.66 * L], [-0.32 * w, -0.56 * L], [-0.42 * w, -0.2]], 0.13, { axis: 'x', at: [0.22, 0, 0], mat: 'secondary', bevel: 0.04 });
      vent(b, [0.38 * w, 0.24], { at: [0.29, -0.26, 0], rot: [0, 90, 0], slats: 3 });
      bolts(b, [[-0.4 * w, -0.84 * L], [0.4 * w, -0.84 * L], [0, -0.92 * L]], 0.04, { at: [0.21, 0, 0], rot: [0, 90, 0], mat: 'dark' });
      piston(b, [0.02, -0.1, -0.3 * w], [0.06, -0.86 * L, -0.26 * w], 0.05);
      if (p.lower) b.joint('lowerPlate', { at: [0.08, -0.94 * L, 0], axis: 'z', min: -40, max: 60, rest: -p.splay * 0.6, deploy: 14, sway: [1.4, 0.3, 0.3], label: 'Lower plate' }, () => {
        b.prism([[-0.44 * w, 0.06], [0.46 * w, 0.06], [0.52 * w, -0.24 * L], [0.24 * w, -0.72 * L], [-0.16 * w, -0.74 * L], [-0.5 * w, -0.26 * L]], 0.13, { axis: 'x', at: [0.02, 0, 0], mat: 'tertiary', bevel: 0.04 });
        if (p.hazard) {
          b.prism([[-0.4 * w, -0.4 * L], [0.44 * w, -0.4 * L], [0.24 * w, -0.72 * L], [-0.16 * w, -0.74 * L]], 0.18, { axis: 'x', at: [0.02, 0, 0], mat: 'hazard', bevel: 0.03, panel: 0 });
          b.decal('stripes', [0.5 * w, 0.24 * L], { at: [0.115, -0.55 * L, 0.03], rot: [0, 90, 0], mat: 'dark' });
        }
      });
    });
  },
});

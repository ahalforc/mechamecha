import { PROFILE, antenna, bolts, choice, definePart, hose, lens, piston, range, toggle } from '#engine';
import { neck } from './_neck.ts';

export const vultureHead = definePart({
  id: 'head.vulture',
  kind: 'head',
  name: 'MAGPIE CLUSTER',
  blurb: 'A bunch of salvaged camera lenses on a crane neck. They mostly agree on what they are looking at.',
  tags: ['vulture'],
  stats: { mass: 2, sensors: 38, armor: 1 },
  params: {
    size: range('Size', 0.8, 1.5, 1.12),
    lenses: range('Lenses', 2, 9, 7, 1),
    reach: range('Neck reach', 0, 1, 0.45),
    main: choice('Main lens', ['left', 'right'], 'left'),
    hood: toggle('Glare hoods', true),
  },
  build(b, p) {
    const f = p.reach * 0.4;
    neck(b, p.size, () => {
      // Crane neck: bent lattice arm, ram and signal bundle.
      b.mirror(() => {
        b.tube([[0.09, 0.0, -0.08], [0.1, 0.24, -0.16], [0.09, 0.46, -0.04 + f * 0.6]], 0.035, { mat: 'primary', seg: 6, panel: 0 });
        hose(b, [0.14, 0.02, 0.06], [0.16, 0.42, 0.02 + f * 0.7], [0.08, -0.04, 0.06], 0.026, 'dark');
      });
      piston(b, [0, 0.04, 0.08], [0, 0.4, 0.1 + f * 0.8], 0.04);
      b.cyl(0.14, 0.3, { at: [0, 0.48, f * 0.7], axis: 'x', mat: 'joint', bevel: 0.03, seg: 10, panel: 0 });

      b.group({ at: [0, 0.56, f], ...(p.main === 'right' ? { scale: [-1, 1, 1] } : {}) }, () => {
        // Sensor head: a narrow crate with a mismatched side pack.
        b.loft(PROFILE.plate, [[-0.36, 0.22, 0.24, 0, 0.04], [-0.12, 0.44, 0.42, 0, 0.02], [0.16, 0.5, 0.46], [0.24, 0.44, 0.4]], { axis: 'z', mat: 'primary' });
        b.box([0.2, 0.34, 0.36], { at: [-0.34, 0.04, -0.04], mat: 'tertiary', bevel: 0.03 });
        b.box([0.08, 0.2, 0.2], { at: [-0.46, 0.04, 0], mat: 'hazard', bevel: 0.02, panel: 0 });
        bolts(b, [[-0.28, 0.16], [-0.4, 0.16], [-0.28, -0.08], [-0.4, -0.08]], 0.018, { at: [0, 0, 0.145] });
        b.prism([[-0.3, 0.2], [0.22, 0.24], [0.3, 0.19], [0.22, 0.16], [-0.3, 0.14]], 0.52, { axis: 'x', at: [0.02, 0.06, 0], mat: 'white', bevel: 0.015, panel: 0 });

        // Main lens on a focusing tube.
        b.joint('focus', { slide: 'z', min: -0.06, max: 0.12, rest: 0, deploy: 0.1, sway: [0.02, 0.3, 0], label: 'Focus' }, () => {
          b.pipe(0.21, 0.16, 0.3, { axis: 'z', at: [0.1, 0.02, 0.32], seg: 16, mat: 'joint', panel: 0 });
          b.torus(0.2, 0.03, { axis: 'z', at: [0.1, 0.02, 0.4], seg: 16, tube: 4, mat: 'gold', panel: 0 });
          lens(b, 0.19, { at: [0.1, 0.02, 0.46], color: 'glow', mat: 'steel', flare: false });
          b.flare({ at: [0.1, 0.02, 0.56], r: 0.2 });
          if (p.hood) b.prism([[0.3, 0.22], [0.66, 0.22], [0.5, 0.29], [0.3, 0.29]], 0.34, { axis: 'x', at: [0.1, 0, 0], mat: 'secondary', bevel: 0.02, panel: 0 });
        });
        // The rest, smallest last.
        const eye = (i: number, x: number, y: number, z: number, r: number, color: 'glow' | 'glass' | 'light', rot = 0) => {
          if (p.lenses < i) return;
          b.group({ at: [x, y, z], rot: [0, rot, 0] }, () => {
            b.cyl(r * 1.15, 0.16, { axis: 'z', at: [0, 0, -0.07], seg: 10, mat: i % 2 ? 'frame' : 'joint', panel: 0 });
            b.pipe(r * 1.25, r * 0.9, 0.08, { axis: 'z', at: [0, 0, 0.02], seg: 10, mat: 'steel', panel: 0 });
            b.sphere(r * 0.85, { at: [0, 0, 0.01], squash: [1, 1, 0.5], mat: color, seg: 8, rows: 5, panel: 0 });
            if (color === 'glow') b.flare({ at: [0, 0, 0.08], r: r * 2 });
          });
        };
        eye(2, -0.18, 0.1, 0.3, 0.075, 'glow');
        eye(3, -0.16, -0.09, 0.3, 0.06, 'glass');
        eye(5, 0.32, 0.18, 0.2, 0.06, 'light', 16);
        eye(6, -0.34, 0.15, 0.2, 0.05, 'glow');
        eye(7, -0.34, -0.02, 0.2, 0.066, 'glass');

        // Revolving objective turret on an outrigger.
        if (p.lenses >= 4) {
          b.tube([[0.2, -0.1, 0], [0.42, -0.14, 0.08], [0.46, -0.08, 0.16]], 0.035, { mat: 'joint', panel: 0 });
          b.joint('objective', { at: [0.46, -0.06, 0.2], axis: 'z', spin: 40, label: 'Objective turret', hidden: true }, () => {
            b.cyl(0.13, 0.07, { axis: 'z', mat: 'secondary', seg: 10, bevel: 0.02, panel: 0 });
            b.radial(3, (i) => {
              b.pipe(0.055, 0.035, 0.13 + i * 0.03, { axis: 'z', at: [0, 0.075, 0.07], seg: 8, mat: 'steel', panel: 0 });
              b.cyl(0.036, 0.01, { axis: 'z', at: [0, 0.075, 0.1 + i * 0.012], seg: 8, mat: i ? 'glass' : 'glow', panel: 0 });
            }, { axis: 'z' });
          });
        }
        if (p.lenses >= 8) {
          b.tube([[0, 0.24, -0.1], [-0.06, 0.42, -0.06], [-0.04, 0.5, 0.04]], 0.024, { mat: 'joint', panel: 0 });
          eye(8, -0.04, 0.5, 0.14, 0.07, 'glow');
          eye(9, 0.12, 0.42, 0.1, 0.05, 'light');
        }
        antenna(b, 0.62, 0.016, { at: [-0.4, 0.2, -0.14], rot: [-16, 0, 18], tip: true });
        antenna(b, 0.36, 0.014, { at: [-0.32, 0.2, -0.18], rot: [-30, 0, 4] });
        hose(b, [-0.3, -0.12, -0.1], [-0.1, -0.44, -0.12 - f], [-0.16, -0.04, -0.1], 0.03, 'hazard');
      });
      b.mirror((s) => b.socket(`crest.${s}`, { at: [0.38, 0.62, -0.1 + f], accepts: 'crest', label: `Antenna ${s}` }));
    }, { r: 0.15, yaw: 95 });
  },
});

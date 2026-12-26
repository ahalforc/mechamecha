import { PROFILE, definePart, piston, range, squircle, strip } from '#engine';

export const seraphPelvis = definePart({
  id: 'pelvis.seraph',
  kind: 'pelvis',
  name: 'SERAPH',
  blurb: 'Biped hips with a codpiece prow and room for side skirts.',
  tags: ['seraph'],
  stats: { mass: 5, armor: 8, mobility: 6 },
  params: { width: range('Hip width', 0.8, 1.4, 1), skirt: range('Front skirt', 0, 1.5, 0.8) },
  build(b, p) {
    const w = p.width;
    b.joint('waistYaw', { axis: 'y', min: -50, max: 50, label: 'Waist twist' }, () => {
      b.joint('waistPitch', { axis: 'x', min: -25, max: 25, label: 'Waist bend' }, () => {
        b.cyl(0.27, 0.3, { at: [0, -0.02, 0], mat: 'frame', panel: 0 });
        b.torus(0.31, 0.06, { at: [0, 0.02, 0], mat: 'joint', tube: 5, panel: 0 });
        b.loft(squircle(3, 12), [[0.0, 0.72, 0.58], [-0.22, 1.1 * w, 0.76], [-0.5, 1.0 * w, 0.74], [-0.84, 0.42, 0.5]], { mat: 'frame', crease: 40 });
        // Codpiece: keeled prow under a stepped belt.
        b.loft(PROFILE.oct, [[0.0, 0.6, 0.3, 0, 0.24], [-0.22, 0.6, 0.46, 0, 0.3], [-0.56, 0.42, 0.44, 0, 0.32], [-1.06, 0.08, 0.12, 0, 0.24]], { mat: 'primary', panel: 0.6 });
        b.prism([[-0.3, 0.06], [0.3, 0.06], [0.36, -0.1], [0.2, -0.32], [0, -0.42], [-0.2, -0.32], [-0.36, -0.1]], 0.16, { at: [0, 0, 0.47], rot: [4, 0, 0], mat: 'primary', bias: 0.5, bevel: 0.05, panel: 0 });
        b.cyl(0.12, 0.1, { axis: 'z', at: [0, -0.13, 0.55], mat: 'gold', bevel: 0.03, seg: 8, panel: 0 });
        // Tail plate in two scales.
        b.loft(PROFILE.plate, [[-0.08, 0.7, 0.3, 0, -0.28], [-0.6, 0.6, 0.24, 0, -0.38], [-1.1, 0.16, 0.1, 0, -0.44]], { mat: 'secondary', circuit: 0.7 });
        b.prism([[-0.24, 0.06], [0.24, 0.06], [0.26, -0.18], [0, -0.42], [-0.26, -0.18]], 0.12, { at: [0, -0.1, -0.46], rot: [11, 0, 0], mat: 'primary', bevel: 0.04, panel: 0 });
        b.mirror((side) => {
          b.prism([[0.24, 0.04], [0.5, 0.06], [0.78 * w, 0.0], [0.88 * w, -0.24], [0.6 * w, -0.4], [0.26, -0.28]], 0.36, { at: [0, 0, 0.24], mat: 'primary', bevel: 0.08, panel: 0.7 });
          b.prism([[0.42, 0.0], [0.7 * w, -0.03], [0.76 * w, -0.2], [0.56 * w, -0.3], [0.42, -0.24]], 0.42, { at: [0, 0, 0.24], mat: 'tertiary', bevel: 0.03, panel: 0 });
          if (p.skirt > 0.05) {
            const s = p.skirt;
            b.joint(`frontSkirt${side}`, { at: [0.42 * w, -0.3, 0.42], axis: 'x', min: -60, max: 10, rest: -10, label: 'Front skirt', sway: [1.2, 0.3, 0.1] }, () => {
              // Tasset: long, pointed, leaning outward over the thigh.
              b.prism([[-0.2, 0.06], [0.26, 0.06], [0.34, -0.36 * s], [0.24, -0.98 * s], [0.1, -1.34 * s], [-0.06, -0.9 * s], [-0.2, -0.4 * s]], 0.12, { mat: 'primary', bevel: 0.05, panel: 0.6 });
              b.prism([[-0.12, 0.0], [0.17, 0.0], [0.23, -0.36 * s], [0.1, -0.78 * s], [-0.1, -0.38 * s]], 0.18, { mat: 'white', bevel: 0.03, panel: 0 });
              b.box([0.36, 0.08, 0.2], { at: [0.03, 0.03, 0], mat: 'secondary', bevel: 0.025, panel: 0 });
              strip(b, [0.028, 0.34 * s], { at: [0.17, -0.8 * s, 0.056], rot: [0, 0, -12], bias: -1 });
            });
          }
          piston(b, [0.3 * w, -0.1, -0.24], [0.56 * w, -0.6, -0.12], 0.05);
          b.cyl(0.24, 0.3, { axis: 'x', at: [0.56 * w, -0.52, 0], mat: 'joint', bevel: 0.05, panel: 0 });
        });
        b.mirror((s) => b.socket(`leg.${s}`, { at: [0.62 * w, -0.52, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.seraph', optional: false }));
        b.mirror((s) => b.socket(`hip.${s}`, { at: [0.84 * w, -0.2, -0.02], accepts: 'hip', label: `Side skirt ${s}`, default: 'hip.fang' }));
        b.socket('tail', { at: [0, -0.35, -0.5], accepts: 'tail', label: 'Tail', trails: true });
      });
    });
  },
});

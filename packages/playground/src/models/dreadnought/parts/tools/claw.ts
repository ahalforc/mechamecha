import { definePart, piston, range } from '#engine';

export const claw = definePart({
  id: 'tool.claw',
  kind: 'tool',
  name: 'SALVAGE CLAW',
  blurb: 'Three fingers and no sense of its own strength.',
  tags: ['industrial', 'leviathan', 'alien'],
  stats: { mass: 6, utility: 14 },
  params: {
    fingers: range('Fingers', 2, 6, 3),
    size: range('Size', 0.6, 2, 1),
    hook: range('Hook', 0.2, 1.6, 0.8),
  },
  build(b, p) {
    const k = p.size, h = p.hook;
    b.lathe([[0.16 * k, 0.02], [0.3 * k, -0.08 * k], [0.34 * k, -0.24 * k], [0.22 * k, -0.34 * k], [0.02, -0.36 * k]], { seg: 12, mat: 'frame', panel: 0 });
    b.torus(0.33 * k, 0.03 * k, { at: [0, -0.16 * k, 0], seg: 14, tube: 4, mat: 'hazard', panel: 0 });
    b.cyl(0.09 * k, 0.06, { at: [0, -0.37 * k, 0], mat: 'glow', seg: 8, panel: 0 });
    b.radial(p.fingers, (i) => {
      // One hand-driven knuckle, the rest are geared to it.
      const o = i ? ({ follow: ['clamp', 1], hidden: true, min: -70, max: 14 } as const) : ({ min: -70, max: 14, rest: -16, deploy: -44, sway: [3, 0.16, 0], label: 'Clamp' } as const);
      b.joint(i ? `clamp${i}` : 'clamp', { at: [0, -0.22 * k, 0.28 * k], axis: 'x', ...o }, () => {
        b.cyl(0.09 * k, 0.22 * k, { axis: 'x', mat: 'joint', seg: 9, panel: 0 });
        b.prism([[-0.08 * k, 0.04 * k], [0.1 * k, 0.06 * k], [0.24 * k, -0.34 * k], [0.16 * k, -0.52 * k], [0.02 * k, -0.46 * k], [0.06 * k, -0.3 * k]], 0.17 * k, { axis: 'x', mat: 'primary', bevel: 0.03 * k, panel: 0 });
        piston(b, [0, 0.02 * k, 0.12 * k], [0, -0.38 * k, 0.24 * k], 0.035 * k);
        b.joint(`tip${i}`, { at: [0, -0.46 * k, 0.12 * k], axis: 'x', min: -40, max: 60, rest: 0, follow: ['clamp', -0.55], hidden: true }, () => {
          b.cyl(0.07 * k, 0.2 * k, { axis: 'x', mat: 'gold', seg: 8, panel: 0 });
          b.prism([[-0.07 * k, 0], [0.09 * k, 0.02 * k], [0.06 * k, -0.34 * k], [-0.2 * h * k, -0.66 * k], [-0.12 * h * k, -0.4 * k], [-0.1 * k, -0.2 * k]], 0.12 * k, { axis: 'x', mat: 'steel', bevel: 0.025 * k, panel: 0 });
        });
      });
    });
  },
});

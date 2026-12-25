import { definePart, hose, hub, piston, range, windows } from '#engine';
import { hinge, sideMount, truss } from './_arm.ts';

export const crane = definePart({
  id: 'arm.crane',
  kind: 'arm',
  name: 'GANTRY CRANE',
  blurb: 'Rated for six hundred tonnes or one unwilling frigate.',
  tags: ['industrial', 'naval'],
  stats: { mass: 28, utility: 40, crew: 4 },
  params: {
    boom: range('Boom', 1.4, 3.8, 2.3),
    jib: range('Jib', 1.2, 3.8, 2.4),
    girth: range('Girder width', 0.7, 1.5, 1),
    weight: range('Counterweight', 0, 1.4, 0.8),
  },
  build(b, p) {
    const A = p.boom, J = p.jib, g = 0.27 * p.girth;
    sideMount(b, { size: 1, out: 0.72, yaw: 100, deploy: 24 }, () => {
      // Slewing cab with the driver's windows looking down the boom.
      b.box([0.86, 0.5, 0.8], { at: [0, -0.3, -0.06], mat: 'primary', bevel: 0.07, panel: 1.2 });
      b.box([0.9, 0.09, 0.84], { at: [0, -0.5, -0.06], mat: 'hazard', bevel: 0.02, panel: 0 });
      windows(b, [0.6, 0.18], 4, 1, { at: [0, -0.26, 0.345], lit: 1 });
      b.mirror(() => b.box([0.06, 0.3, 0.5], { at: [0.44, -0.32, -0.06], mat: 'frame', bevel: 0.02, panel: 0 }));
      if (p.weight > 0.05) b.box([0.7, 0.5 * p.weight, 0.5 * p.weight], { at: [0, -0.3, -0.5 - 0.22 * p.weight], mat: 'joint', bevel: 0.05, panel: 1.2 });
      hinge(b, 'armShoulder', [0, -0.62, 0.05], { min: -150, max: 50, rest: -126, deploy: -96 }, () => {
        hub(b, 0.24, 0.72);
        truss(b, A, g * 1.15, g, Math.max(2, Math.round(A / 0.62)), { chord: 'hazard', brace: 'joint', r: 0.075 });
        b.mirror(() => piston(b, [0.34, 0.0, 0.3], [g + 0.06, -A * 0.62, g + 0.03], 0.075));
        hose(b, [g, -0.1, -g], [g * 0.6, -A * 0.96, -g], [0.05, 0, -0.26], 0.035);
        hinge(b, 'armElbow', [0, -A - 0.06, 0], { min: -150, max: 140, rest: 102, deploy: 50, sway: [0.8, 0.09, 0.4] }, () => {
          hub(b, 0.23, g * 2 + 0.24);
          b.box([g * 1.9, 0.26, g * 2.4], { at: [0, 0.1, 0], mat: 'frame', bevel: 0.05, panel: 0 });
          truss(b, J, g * 0.86, g * 0.5, Math.max(2, Math.round(J / 0.56)), { chord: 'hazard', brace: 'joint', r: 0.06 });
          // Warning lamps and a winch drum on the jib root.
          b.cyl(0.17, g * 1.5, { axis: 'x', at: [0, -0.24, -g - 0.12], mat: 'steel', seg: 10, panel: 0 });
          b.tube([[0, -0.24, -g - 0.26], [0, -J * 0.95, -g * 0.7]], 0.018, { mat: 'dark', smooth: false, seg: 4, panel: 0 });
          b.flare({ at: [0, -J * 0.6, g + 0.05], r: 0.2, color: 'hazard', blink: 1 });
          hinge(b, 'armWrist', [0, -J - 0.08, 0], { min: -110, max: 110, rest: 24, deploy: -44 }, () => {
            hub(b, 0.17, g * 1.1 + 0.18);
            b.cyl(0.15, 0.24, { at: [0, -0.16, 0], mat: 'joint', seg: 10, bevel: 0.03, panel: 0 });
            b.socket('tool', { at: [0, -0.28, 0], accepts: 'tool', label: 'Crane tool', default: 'tool.claw' });
          });
        });
      });
    });
  },
});

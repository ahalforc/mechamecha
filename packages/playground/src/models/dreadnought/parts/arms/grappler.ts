import { bellows, bolts, definePart, hose, hub, piston, range, squircle, strip } from '#engine';
import { hinge, sideMount } from './_arm.ts';

export const grappler = definePart({
  id: 'arm.grappler',
  kind: 'arm',
  name: 'TITAN GRAPPLER',
  blurb: 'A fist for a ship. Built to hold the other ship still.',
  tags: ['leviathan', 'industrial'],
  stats: { mass: 46, armor: 16, utility: 30, power: -14 },
  params: {
    upper: range('Upper arm', 1, 2.8, 1.7),
    fore: range('Forearm', 1.2, 3.2, 2.1),
    girth: range('Girth', 0.7, 1.5, 1),
    pauldron: range('Shoulder shell', 0.6, 1.6, 1),
  },
  build(b, p) {
    const g = p.girth, U = p.upper, F = p.fore, round = squircle(3, 14);
    sideMount(b, { size: 1.15 * g, out: 0.8, yaw: 96, deploy: 80, mat: 'secondary' }, () => {
      hinge(b, 'armShoulder', [0, -0.42 * g, 0], { min: -120, max: 60, rest: -52, deploy: -84 }, () => {
        hub(b, 0.42 * g, 0.98 * g);
        // Shoulder shell: a banded cap over the hinge.
        const s = p.pauldron * g;
        b.torus(0.56 * s, 0, { axis: 'x', arc: 170, start: 20, seg: 24, band: [0.16, 0.86 * s], mat: 'primary', panel: 0.8 });
        b.torus(0.63 * s, 0, { axis: 'x', arc: 120, start: 44, seg: 24, band: [0.1, 0.3 * s], mat: 'white', panel: 0 });
        b.loft(round, [[-0.2, 0.6 * g, 0.62 * g], [-U * 0.45, 0.74 * g, 0.78 * g], [-U * 0.86, 0.6 * g, 0.62 * g]].map(([t, x, z]) => [t!, x!, z!] as const), { mat: 'primary', crease: 46, panel: 0.8 });
        b.mirror(() => {
          piston(b, [0.4 * g, -0.12, -0.34 * g], [0.3 * g, -U * 0.94, -0.24 * g], 0.085 * g);
          strip(b, [0.06, U * 0.34], { at: [0.375 * g, -U * 0.45, 0.06], rot: [0, 90, 0] });
        });
        hinge(b, 'armElbow', [0, -U, 0], { min: -140, max: 20, rest: -104, deploy: -16, sway: [0.8, 0.08, 0.3] }, () => {
          hub(b, 0.36 * g, 0.86 * g);
          bellows(b, 0.3 * g, 0.42, 5, { at: [0, -0.34 * g, 0] });
          // Forearm flares toward the wrist like a gauntlet.
          b.loft(round, [[-0.42, 0.62 * g, 0.66 * g], [-F * 0.42, 0.84 * g, 0.9 * g], [-F * 0.8, 0.98 * g, 1.04 * g], [-F * 0.95, 0.86 * g, 0.92 * g]].map(([t, x, z]) => [t!, x!, z!] as const), { mat: 'primary', crease: 46, panel: 0.8 });
          b.loft(round, [[-F * 0.74, 1.06 * g, 1.12 * g], [-F * 0.82, 1.06 * g, 1.12 * g]], { mat: 'hazard', panel: 0 });
          b.loft(round, [[-F * 0.5, 0.94 * g, 1.0 * g], [-F * 0.56, 0.94 * g, 1.0 * g]], { mat: 'secondary', panel: 0 });
          b.mirror(() => {
            hose(b, [0.3 * g, -0.1, 0.24 * g], [0.38 * g, -F * 0.4, 0.3 * g], [0.2, 0, 0.12], 0.06, 'joint');
            bolts(b, [[0, 0.16], [0, 0], [0, -0.16]], 0.05, { at: [0.45 * g, -F * 0.64, 0], rot: [0, 90, 0], mat: 'gold' });
            b.decal('number', [0.62 * g, 0.5 * g], { at: [0.44 * g, -F * 0.36, 0], rot: [0, 90, 180] });
          });
          hinge(b, 'armWrist', [0, -F, 0], { min: -80, max: 80, rest: 22, deploy: 6 }, () => {
            hub(b, 0.28 * g, 0.66 * g);
            b.cyl(0.3 * g, 0.24, { at: [0, -0.26 * g, 0], mat: 'gold', seg: 12, bevel: 0.04, panel: 0 });
            b.socket('tool', { at: [0, -0.36 * g, 0], accepts: 'tool', label: 'Grappler tool', default: { part: 'tool.claw', params: { size: 1.5, fingers: 4 } } });
          });
        });
      });
    });
  },
});

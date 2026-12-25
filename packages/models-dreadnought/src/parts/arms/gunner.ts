import { PROFILE, definePart, greeble, hose, hub, piston, range, strip } from '#engine';
import { hinge, sideMount } from './_arm.ts';

export const gunner = definePart({
  id: 'arm.gunner',
  kind: 'arm',
  name: 'OUTRIGGER GUN ARM',
  blurb: 'Holds a full turret well away from the hull, where the blast bothers nobody.',
  tags: ['leviathan', 'naval', 'industrial'],
  stats: { mass: 34, firepower: 6, power: -8 },
  params: {
    upper: range('Upper arm', 1, 3, 2.1),
    fore: range('Forearm', 1, 3, 1.9),
    deck: range('Gun deck', 0.7, 1.4, 1),
    girth: range('Girth', 0.7, 1.4, 1),
  },
  build(b, p) {
    const U = p.upper, F = p.fore, g = p.girth, d = p.deck, sh = -40, el = -104;
    sideMount(b, { size: 1.05, out: 0.76, yaw: 96, deploy: 90 }, () => {
      hinge(b, 'armShoulder', [0, -0.38, 0], { min: -120, max: 60, rest: sh, deploy: sh - 16 }, () => {
        hub(b, 0.32 * g, 0.8 * g);
        // Paired link plates with a ram between them.
        b.mirror(() => b.prism([[-0.26 * g, 0.16], [0.26 * g, 0.16], [0.34 * g, -U * 0.5], [0.2 * g, -U - 0.1], [-0.2 * g, -U - 0.1], [-0.2 * g, -U * 0.5]], 0.14, { axis: 'x', at: [0.28 * g, 0, 0], mat: 'primary', bevel: 0.04, panel: 1 }));
        piston(b, [0, -0.1, -0.2 * g], [0, -U * 0.92, -0.08], 0.11 * g, { mat: 'joint' });
        b.mirror(() => strip(b, [0.05, U * 0.4], { at: [0.355 * g, -U * 0.42, 0.06], rot: [0, 90, 0] }));
        hinge(b, 'armElbow', [0, -U, 0], { min: -150, max: 30, rest: el, deploy: el + 14, sway: [0.6, 0.07, 0.2] }, () => {
          hub(b, 0.28 * g, 0.76 * g);
          b.loft(PROFILE.plate, [[0.05, 0.4 * g, 0.44 * g], [-F * 0.4, 0.5 * g, 0.56 * g], [-F * 0.94, 0.34 * g, 0.4 * g]].map(([t, x, z]) => [t!, x!, z!] as const), { mat: 'primary', panel: 1 });
          b.loft(PROFILE.plate, [[-F * 0.3, 0.58 * g, 0.64 * g], [-F * 0.44, 0.58 * g, 0.64 * g]], { mat: 'hazard', panel: 0 });
          greeble(b, [0.3 * g, F * 0.4], { at: [0, -F * 0.7, -0.23 * g], rot: [0, 180, 0], unit: 0.13, height: 0.12, density: 0.8 });
          b.mirror(() => hose(b, [0.24 * g, -0.1, 0.1], [0.16 * g, -F * 0.94, 0.12], [0.22, 0, 0.1], 0.045, 'dark'));
          // The wrist undoes the tilt above it, so the gun deck rides level at rest.
          hinge(b, 'armWrist', [0, -F, 0], { min: -90, max: 150, rest: -(sh + el), deploy: -(sh + el) + 2 }, () => {
            hub(b, 0.24 * g, 0.62 * g);
            b.cyl(0.24, 0.34, { at: [0, 0.16, 0], mat: 'joint', seg: 10, panel: 0 });
            b.loft(PROFILE.oct, [[0.2, 0.7 * d, 0.7 * d], [0.34, 1.34 * d, 1.34 * d], [0.46, 1.4 * d, 1.4 * d]], { mat: 'secondary', panel: 1 });
            b.torus(0.7 * d, 0, { at: [0, 0.5, 0], seg: 8, band: [0.05, 0.08], mat: 'hazard', panel: 0 });
            b.mirror(() => b.flare({ at: [0.72 * d, 0.42, 0], r: 0.2, color: 'glow', blink: 0.6 }));
            // The deck turns back as the arm slews out, so the turret keeps facing the bow.
            b.joint('deck', { at: [0, 0.44, 0], axis: 'y', min: -180, max: 180, rest: 0, follow: ['armYaw', -1], hidden: true }, () => {
              b.cyl(0.56 * d, 0.05, { mat: 'joint', seg: 12, panel: 0 });
              b.socket('gun', { at: [0, 0.02, 0], accepts: ['battery', 'flak'], label: 'Arm turret', default: 'battery.beam', scale: 0.72 * d, group: 'batteries' });
            });
            b.cyl(0.14, 0.24, { at: [0, -0.24, 0], mat: 'joint', seg: 9, panel: 0 });
            b.socket('tool', { at: [0, -0.36, 0], accepts: 'tool', label: 'Underslung tool', default: 'tool.torch', scale: 0.7 });
          });
        });
      });
    });
  },
});

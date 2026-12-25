import { PROFILE, antenna, bolts, definePart, greeble, range, strip, toggle, vent } from '#engine';

export const bunker = definePart({
  id: 'bridge.bunker',
  kind: 'bridge',
  name: 'BUNKER',
  blurb: 'A slit, a periscope and two metres of plate. Nobody complains about the view twice.',
  tags: ['naval', 'leviathan'],
  stats: { mass: 44, armor: 70, sensors: 24, crew: 60 },
  params: { width: range('Width', 0.7, 1.8, 1.15), length: range('Length', 0.7, 1.8, 1.1), height: range('Height', 0.7, 2, 1.1), visor: toggle('Blast visor', true) },
  build(b, p) {
    const w = p.width, l = p.length, h = p.height;
    // Wedge-faced casemate with a second, smaller lid on top.
    b.prism([[-1.5 * l, 0], [1.35 * l, 0], [1.5 * l, 0.22 * h], [0.72 * l, 0.92 * h], [-1.1 * l, 1.0 * h], [-1.6 * l, 0.5 * h]], 2.3 * w, { axis: 'x', mat: 'primary', bevel: 0.16, panel: 0.7 });
    b.mirror(() => {
      b.prism([[-1.2 * l, 0], [1.0 * l, 0], [0.5 * l, 0.7 * h], [-0.9 * l, 0.74 * h]], 0.36, { axis: 'x', at: [1.2 * w, 0, 0], rot: [0, 0, 8], mat: 'secondary', bevel: 0.1 });
      b.group({ at: [1.2 * w, 0, 0], rot: [0, 0, 8] }, () => {
        vent(b, [0.7 * l, 0.26 * h], { at: [0.2, 0.34 * h, -0.4 * l], rot: [0, 90, 0], slats: 3 });
        bolts(b, [[-0.5 * l, 0], [0, 0], [0.5 * l, 0]], 0.045, { at: [0.18, 0.6 * h, 0], rot: [0, 90, 0], mat: 'steel' });
      });
      antenna(b, 1.6, 0.025, { at: [0.8 * w, 1.0 * h, -1.0 * l], rot: [-18, 0, -8], tip: true });
    });
    const tilt = Math.atan2(0.7 * h, 0.78 * l) * 57.3;
    b.group({ at: [0, 0.62 * h, 1.06 * l], rot: [tilt - 90, 0, 0] }, () => {
      b.box([1.9 * w, 0.24 * h, 0.16], { mat: 'dark', bevel: 0.02, panel: 0 });
      b.box([1.7 * w, 0.075, 0.06], { at: [0, 0, 0.08], mat: 'light', bevel: 0, panel: 0 });
      b.row(6, [0.3 * w, 0, 0], () => b.box([0.05, 0.24 * h, 0.1], { at: [0, 0, 0.08], mat: 'joint', bevel: 0, panel: 0 }));
      if (p.visor) b.joint('visor', { at: [0, 0.16 * h, 0.12], axis: 'x', min: -40, max: 70, rest: -8, deploy: 42, label: 'Blast visor' }, () => b.box([2.0 * w, 0.32 * h, 0.09], { at: [0, 0.16 * h, 0.03], mat: 'secondary', bevel: 0.03, panel: 0 }));
    });
    b.loft(PROFILE.plate, [[0.9 * h, 1.5 * w, 1.5 * l, 0, -0.25 * l], [1.18 * h, 1.3 * w, 1.25 * l, 0, -0.28 * l], [1.26 * h, 1.1 * w, 1.05 * l, 0, -0.3 * l]], { mat: 'secondary', panel: 1 });
    greeble(b, [1.0 * w, 0.9 * l], { at: [0, 1.26 * h, -0.34 * l], rot: [-90, 0, 0], unit: 0.2, height: 0.18, density: 0.6 });
    // Coincidence rangefinder: the one part that turns.
    b.cyl(0.2, 0.34, { at: [0, 1.36 * h, 0.1 * l], seg: 10, mat: 'frame', panel: 0 });
    b.joint('director', { at: [0, 1.36 * h + 0.26, 0.1 * l], axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Rangefinder' }, () => {
      b.box([1.7 * w, 0.18, 0.2], { mat: 'primary', bevel: 0.05, panel: 0 });
      b.box([0.46, 0.26, 0.42], { mat: 'secondary', bevel: 0.06, panel: 0 });
      b.mirror(() => b.box([0.1, 0.12, 0.05], { at: [0.78 * w, 0, 0.11], mat: 'glow', bevel: 0, panel: 0 }));
      strip(b, [0.26, 0.05], { at: [0, 0.03, 0.22] });
    });
    b.flare({ at: [0, 1.36 * h + 0.5, 0.1 * l], r: 0.25, color: 'hazard', blink: 0.4 });
  },
});

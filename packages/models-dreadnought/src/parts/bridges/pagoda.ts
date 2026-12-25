import { PROFILE, antenna, definePart, greeble, range, strip, windows } from '#engine';

export const pagoda = definePart({
  id: 'bridge.pagoda',
  kind: 'bridge',
  name: 'PAGODA TOWER',
  blurb: 'Stacked command decks in the old battleship style.',
  tags: ['leviathan', 'naval'],
  stats: { mass: 30, sensors: 60, crew: 180, armor: 20 },
  params: { decks: range('Decks', 2, 7, 4), width: range('Width', 0.7, 1.5, 1), lean: range('Rake', -0.2, 0.3, 0.08) },
  build(b, p) {
    const w = p.width;
    b.box([1.9 * w, 0.5, 2.2], { at: [0, 0.2, 0], mat: 'secondary', bevel: 0.1, taper: [0.86, 0.86] });
    greeble(b, [1.4 * w, 0.7], { at: [0, 0.46, -0.7], rot: [-90, 0, 0], unit: 0.2, height: 0.2 });
    let y = 0.45, z = 0;
    for (let i = 0; i < p.decks; i++) {
      const t = i / p.decks, k = 1 - t * 0.52, h = 0.52 - t * 0.08;
      b.loft(PROFILE.plate, [[y, 1.25 * w * k, 1.5 * k, 0, z], [y + h * 0.72, 1.12 * w * k, 1.36 * k, 0, z + 0.02], [y + h, 1.0 * w * k, 1.2 * k, 0, z + 0.02]], { mat: i % 2 ? 'secondary' : 'primary', panel: 1.4 });
      // Overhanging walkway with a lit window band.
      b.box([1.5 * w * k, 0.07, 1.75 * k], { at: [0, y + h * 0.74, z + 0.06], mat: 'joint', bevel: 0.02, panel: 0 });
      windows(b, [0.86 * w * k, 0.12], Math.max(4, Math.round(9 * k)), 1, { at: [0, y + h * 0.44, z + 0.755 * k], lit: 0.9 });
      b.mirror(() => {
        windows(b, [1.0 * k, 0.12], Math.max(4, Math.round(9 * k)), 1, { at: [0.605 * w * k, y + h * 0.44, z], rot: [0, 90, 0] });
        if (i < p.decks - 1) b.box([0.2, 0.16, 0.24], { at: [0.7 * w * k, y + h * 0.9, z + 0.3], mat: 'frame', bevel: 0.03, panel: 0 });
      });
      y += h; z -= p.lean;
    }
    // Fire-control director and radar.
    b.cyl(0.24 * w, 0.2, { at: [0, y + 0.08, z], mat: 'frame', seg: 12, panel: 0 });
    b.joint('director', { at: [0, y + 0.28, z], axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Director' }, () => {
      b.box([0.95 * w, 0.2, 0.26], { mat: 'primary', bevel: 0.05, panel: 0 });
      b.box([0.4 * w, 0.26, 0.4], { mat: 'secondary', bevel: 0.05, panel: 0 });
      strip(b, [0.3 * w, 0.05], { at: [0, 0.03, 0.21] });
    });
    b.joint('radar', { at: [0, y + 0.5, z - 0.12], axis: 'y', spin: 50, hidden: true }, () => {
      b.cyl(0.035, 0.3, { at: [0, 0.05, 0], mat: 'joint', seg: 6, panel: 0 });
      b.box([0.06, 0.06, 0.24], { at: [0, 0.22, 0.05], mat: 'joint', bevel: 0, panel: 0 });
      b.torus(0.5, 0.03, { at: [0, 0.3, -0.36], arc: 90, start: 45, axis: 'y', band: [0.03, 0.26], mat: 'steel', panel: 0 });
    });
    const top = 1 - ((p.decks - 1) / p.decks) * 0.52;
    b.mirror(() => { antenna(b, 1.3, 0.025, { at: [0.44 * w * top, y - 0.1, z - 0.5 * top], rot: [-14, 0, -12], tip: true }); antenna(b, 0.8, 0.02, { at: [0.28 * w * top, y - 0.04, z - 0.5 * top], rot: [-24, 0, -8] }); });
    b.flare({ at: [0, y + 1.0, z - 0.1], r: 0.35, color: 'hazard', blink: 0.5 });
  },
});

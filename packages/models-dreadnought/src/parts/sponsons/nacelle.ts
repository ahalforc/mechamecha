import { definePart, greeble, nozzle, range, squircle, strip, vent, windows } from '#engine';

export const nacelle = definePart({
  id: 'sponson.nacelle',
  kind: 'sponson',
  name: 'DRIVE NACELLE',
  blurb: 'Armoured outrigger engine with its own gun deck.',
  tags: ['leviathan'],
  stats: { mass: 48, thrust: 70, armor: 40 },
  params: { length: range('Length', 3, 9, 5.6), girth: range('Girth', 0.7, 1.5, 1), reach: range('Pylon', 0.2, 2, 0.8), drop: range('Drop', -1.5, 1, -0.3) },
  build(b, p) {
    const L = p.length, k = p.girth, x = p.reach + 0.75 * k, y = p.drop, round = squircle(3, 16);
    b.prism([[0, -0.36], [x, y - 0.3], [x, y + 0.3], [0, 0.4]], L * 0.44, { mat: 'frame', bevel: 0.1 });
    greeble(b, [Math.max(0.4, p.reach), L * 0.36], { at: [x * 0.42, y * 0.4 + 0.42, 0], rot: [-90, 0, 0], unit: 0.22, height: 0.16 });
    b.group({ at: [x, y, 0] }, () => {
      b.loft(round, [[-L * 0.5, 1.2 * k, 1.1 * k], [-L * 0.34, 1.66 * k, 1.5 * k], [L * 0.24, 1.7 * k, 1.54 * k], [L * 0.44, 1.3 * k, 1.16 * k], [L * 0.52, 0.8 * k, 0.7 * k]], { axis: 'z', mat: 'primary', crease: 46, panel: 0.6 });
      b.loft(round, [[L * 0.02, 1.8 * k, 1.64 * k], [L * 0.08, 1.8 * k, 1.64 * k]], { axis: 'z', mat: 'secondary', panel: 0 });
      b.loft(round, [[-L * 0.3, 1.8 * k, 1.64 * k], [-L * 0.2, 1.8 * k, 1.64 * k]], { axis: 'z', mat: 'secondary', panel: 0 });
      vent(b, [L * 0.2, 0.5 * k], { at: [0.86 * k, 0, L * 0.18], rot: [0, 90, 0], glow: 'heat' });
      windows(b, [L * 0.26, 0.2], 14, 2, { at: [0.86 * k, 0.12 * k, -L * 0.07], rot: [0, 90, 0] });
      strip(b, [L * 0.3, 0.05], { at: [0.855 * k, -0.22 * k, -L * 0.07], rot: [0, 90, 0] });
      greeble(b, [L * 0.5, 0.5 * k], { at: [0, -0.8 * k, -0.2], rot: [90, 0, 90], unit: 0.28, height: 0.24 });
      nozzle(b, 0.56 * k, 1.0 * k, { at: [0, 0, -L * 0.48], flame: 3.6 * k, petals: 8 });
      b.socket('gun', { at: [0, 0.76 * k, L * 0.02], accepts: ['battery', 'flak'], label: 'Nacelle gun', default: 'battery.triple', scale: 0.62, group: 'batteries' });
      b.socket('fin', { at: [0.5 * k, -0.66 * k, -L * 0.1], accepts: 'wing', label: 'Nacelle fin' });
    });
  },
});

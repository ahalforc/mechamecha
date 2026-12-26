import { definePart, greeble, range, squircle, strip, windows } from '#engine';

export const outrigger = definePart({
  id: 'sponson.outrigger',
  kind: 'sponson',
  name: 'OUTRIGGER PRONG',
  blurb: 'A spare siege barrel, carried where the enemy can count it.',
  tags: ['leviathan'],
  stats: { mass: 64, armor: 55, firepower: 24, power: -14 },
  params: { length: range('Length', 5, 16, 9.5, 0.25), girth: range('Girth', 0.6, 1.4, 0.9), lead: range('Forward set', 0, 0.8, 0.4), reach: range('Pylon', 0.2, 3, 1.0), bands: range('Bands', 0, 7, 4) },
  build(b, p) {
    const L = p.length, k = p.girth, w = 1.6 * k, h = 1.4 * k, x = p.reach + w / 2, back = -L * (0.5 - p.lead * 0.5), tip = back + L, round = squircle(3.4, 18);
    b.prism([[-1.5, -0.34], [0.9, -0.34], [1.5, 0.1], [0.7, 0.4], [-1.8, 0.4]], x, { axis: 'x', at: [x / 2, 0, 0], mat: 'frame', bevel: 0.1, panel: 0.8 });
    greeble(b, [Math.max(0.3, p.reach), 2.0], { at: [p.reach / 2, 0.4, -0.4], rot: [-90, 0, 0], unit: 0.22, height: 0.22, density: 0.75 });
    b.group({ at: [x, 0, 0] }, () => {
      b.loft(round, [[back, w * 0.7, h * 0.66], [back + 0.6, w * 0.96, h * 0.92], [0, w, h], [tip - 1.1, w * 0.98, h * 0.96], [tip - 0.9, w * 0.9, h * 0.88]], { axis: 'z', mat: 'primary', crease: 50, panel: 0.45 });
      b.loft(round, [[tip - 0.95, w * 1.06, h * 1.05], [tip - 0.14, w * 1.06, h * 1.05], [tip, w * 0.94, h * 0.92]], { axis: 'z', mat: 'primary', crease: 40, bias: -0.3 });
      b.loft(round, [[tip - 0.02, w * 0.76, h * 0.72], [tip + 0.02, w * 0.76, h * 0.72]], { axis: 'z', mat: 'dark', panel: 0 });
      greeble(b, [w * 0.6, h * 0.55], { at: [0, 0, tip + 0.02], unit: 0.17, height: 0.12, density: 0.9 });
      b.pipe(0.2 * k, 0.12 * k, 0.5, { axis: 'z', at: [0, 0, tip + 0.18], seg: 10, mat: 'steel', panel: 0 });
      b.box([0.14, 0.14, 0.05], { at: [0, 0, tip + 0.12], mat: 'glow', bevel: 0, panel: 0 });
      b.muzzle({ at: [0, 0, tip + 0.5], shot: 'beam', rate: 0.4, delay: 0.6, size: 1.6 * k });
      for (let i = 0; i < p.bands; i++) { const z = back + 1.4 + ((L - 3.2) * i) / Math.max(1, p.bands - 1); b.loft(round, [[z, w * 1.05, h * 1.06], [z + 0.14, w * 1.05, h * 1.06]], { axis: 'z', mat: 'secondary', crease: 30, panel: 0 }); }
      // Underslung trench, same language as the great prongs.
      b.prism([[back + 0.8, -h * 0.34], [tip - 1.8, -h * 0.34], [tip - 2.6, -h * 0.72], [back + 1.4, -h * 0.84]], w * 0.68, { axis: 'x', mat: 'secondary', bevel: 0.08, panel: 0.7 });
      greeble(b, [L * 0.6, h * 0.3], { at: [w * 0.35, -h * 0.62, (back + tip) / 2 - 0.6], rot: [0, 90, 0], unit: 0.24, height: 0.16, density: 0.75, lights: 0.12 });
      strip(b, [L * 0.4, 0.05], { at: [w * 0.505, 0, tip - L * 0.36], rot: [0, 90, 0] });
      windows(b, [1.8, 0.24], 11, 2, { at: [w * 0.5, 0.02, back + 2.2], rot: [0, 90, 0] });
      b.box([0.12, 0.3, L * 0.7], { at: [-w * 0.5, 0, tip - L * 0.42], mat: 'joint', bevel: 0.02, panel: 0 });
      b.row(Math.round(L * 0.7), [0, 0, 0.9], () => b.box([0.14, 0.46, 0.16], { at: [-w * 0.52, 0, tip - L * 0.42], mat: 'gold', bevel: 0, panel: 0 }));
      b.socket('gun', { at: [0, h * 0.49, back + L * 0.34], accepts: ['battery', 'flak'], label: 'Prong gun', default: 'battery.triple', group: 'batteries', scale: 0.62 });
      b.socket('flak', { at: [0, h * 0.49, tip - 1.6], accepts: 'flak', label: 'Prong flak', default: 'flak.twin', group: 'flak' });
    });
  },
});

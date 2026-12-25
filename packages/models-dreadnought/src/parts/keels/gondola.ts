import { PROFILE, antenna, definePart, greeble, lens, range, windows } from '#engine';

export const gondola = definePart({
  id: 'keel.gondola',
  kind: 'keel',
  name: 'GUN GONDOLA',
  blurb: 'The best view on the ship and the shortest life expectancy.',
  tags: ['naval', 'leviathan', 'cathedral'],
  stats: { mass: 36, firepower: 6, sensors: 22, crew: 70 },
  params: { drop: range('Drop', 0.3, 3, 1.1), length: range('Length', 2.4, 8, 4.6), beam: range('Beam', 0.8, 2, 1.25), struts: range('Struts', 2, 5, 3), nose: range('Glazed nose', 0.4, 2, 1) },
  build(b, p) {
    const L = p.length, w = p.beam, top = -p.drop, h = 1.05, mid = top - h / 2;
    b.box([1.0, 0.3, L * 0.7], { at: [0, -0.02, 0], mat: 'frame', bevel: 0.07 });
    b.row(p.struts, [0, 0, (L * 0.62) / Math.max(1, p.struts - 1)], (i) => {
      b.box([0.26, p.drop + 0.3, 0.5], { at: [0, top / 2, 0], mat: i % 2 ? 'joint' : 'secondary', bevel: 0.05, panel: 0 });
      b.mirror(() => b.tube([[0.46, -0.05, 0], [w * 0.4, top - 0.1, 0]], 0.055, { mat: 'joint', smooth: false, seg: 5, panel: 0 }));
    });
    b.cyl(0.16, p.drop + 0.2, { at: [0, top / 2, -L * 0.2], seg: 8, mat: 'gold', panel: 0 });
    b.loft(PROFILE.plate, [[-L / 2, w * 0.4, h * 0.36, 0, mid + 0.16], [-L * 0.32, w * 0.9, h * 0.9, 0, mid + 0.03], [L * 0.26, w, h, 0, mid], [L * 0.4, w * 0.94, h * 0.94, 0, mid]], { axis: 'z', mat: 'primary', panel: 0.8 });
    b.loft(PROFILE.plate, [[L * 0.05, w * 1.07, h * 1.07, 0, mid], [L * 0.09, w * 1.07, h * 1.07, 0, mid]], { axis: 'z', mat: 'trim', panel: 0 });
    // Bomber-style birdcage nose.
    const n0 = L * 0.39, n1 = n0 + p.nose;
    b.loft(PROFILE.oct, [[n0, w * 0.84, h * 0.84, 0, mid], [n0 + p.nose * 0.55, w * 0.72, h * 0.7, 0, mid - 0.02], [n1, w * 0.3, h * 0.3, 0, mid - 0.06]], { axis: 'z', mat: 'glass', panel: 0 });
    for (const [t, k] of [[0.02, 0.86], [0.3, 0.8], [0.58, 0.73]] as const) b.loft(PROFILE.oct, [[n0 + p.nose * t, w * k, h * k, 0, mid - 0.01], [n0 + p.nose * t + 0.05, w * k, h * k, 0, mid - 0.01]], { axis: 'z', mat: 'white', panel: 0 });
    lens(b, 0.17, { at: [0, mid - 0.06, n1 + 0.02], color: 'light' });
    b.mirror(() => {
      windows(b, [L * 0.44, 0.2], Math.round(L * 2.4), 1, { at: [w * 0.492, mid + 0.12, L * 0.03], rot: [0, 90, 0], lit: 0.8 });
      greeble(b, [L * 0.4, 0.28], { at: [w * 0.478, mid - 0.2, L * 0.03], rot: [0, 90, 0], unit: 0.17, height: 0.13, density: 0.8 });
      b.prism([[-L * 0.3, -0.08], [-L * 0.46, -0.08], [-L * 0.56, 0.5], [-L * 0.44, 0.52]], 0.07, { axis: 'x', at: [w * 0.24, mid + 0.18, 0], rot: [0, 0, -40], mat: 'primary', bevel: 0, panel: 0 });
      antenna(b, 0.9, 0.02, { at: [w * 0.3, mid - h * 0.5, L * 0.3], rot: [170, 0, 10], tip: true });
      b.cyl(0.3, 0.2, { axis: 'x', at: [w * 0.52, mid, L * 0.24], seg: 10, mat: 'secondary', panel: 0 });
    });
    b.mirror((s) => b.socket(`waist.${s}`, { at: [w * 0.56, mid, L * 0.24], rot: [0, 0, -90], accepts: 'flak', label: `Waist gun ${s}`, default: 'flak.twin', group: 'flak' }));
    b.cyl(0.62, 0.16, { at: [0, mid - h * 0.5, -L * 0.06], seg: 16, mat: 'joint', panel: 0 });
    b.socket('gun', { at: [0, mid - h * 0.5 - 0.05, -L * 0.06], rot: [0, 0, 180], accepts: ['battery', 'flak'], label: 'Gondola gun', default: 'battery.triple', group: 'batteries', scale: 0.74 });
  },
});

import { PROFILE, definePart, greeble, range, strip, windows, type V2 } from '#engine';

export const gallery = definePart({
  id: 'sponson.gallery',
  kind: 'sponson',
  name: 'BROADSIDE GALLERY',
  blurb: 'A street of guns. Ships of the line had the right idea and the wrong budget.',
  tags: ['naval', 'cathedral', 'leviathan'],
  stats: { mass: 58, armor: 60, crew: 340 },
  params: { guns: range('Gun houses', 1, 5, 3), spacing: range('Spacing', 1.4, 2.6, 1.8), tiers: range('Casemate tiers', 0, 3, 1), reach: range('Reach', 0.7, 2.4, 1.3) },
  build(b, p) {
    const L = p.guns * p.spacing + 1.2, R = p.reach, deck = 0.35, low = -0.5 - p.tiers * 0.52;
    // Stepped balcony with a chamfered belly.
    const face: V2[] = [[-0.35, deck], [R, deck], [R + 0.16, deck - 0.16], [R + 0.16, -0.24], [R * 0.86, -0.5], ...(p.tiers ? [[R * 0.82, low + 0.1] as V2, [R * 0.5, low - 0.28] as V2] : [[R * 0.4, -0.86] as V2]), [-0.35, low - 0.5]];
    b.prism(face, L, { mat: 'primary', bevel: 0.1, panel: 0.6 });
    b.box([R + 0.4, 0.1, L * 1.01], { at: [R / 2, deck + 0.02, 0], mat: 'secondary', bevel: 0.03, panel: 0.8 });
    b.row(p.guns + 1, [0, 0, p.spacing], () => {
      b.prism([[0, deck + 0.42], [R * 0.5, deck + 0.42], [R + 0.14, deck + 0.02], [0, deck]], 0.18, { mat: 'secondary', bevel: 0.03, panel: 0 });
      b.prism([[R + 0.06, deck - 0.06], [R + 0.36, deck - 0.2], [R + 0.3, -0.4], [R * 0.6, low - 0.2]], 0.22, { mat: 'tertiary', bevel: 0.04, panel: 0 });
      b.box([0.06, 0.12, 0.06], { at: [R + 0.36, deck - 0.24, 0], mat: 'light', bevel: 0, panel: 0 });
    });
    // Fixed casemate guns below the main deck.
    for (let t = 0; t < p.tiers; t++) b.row(p.guns * 2, [0, 0, p.spacing / 2], () => {
      const y = -0.62 - t * 0.52, x = R * 0.84 - t * 0.05;
      b.box([0.12, 0.3, 0.42], { at: [x, y, 0], mat: 'dark', bevel: 0.02, panel: 0 });
      b.box([0.16, 0.08, 0.48], { at: [x + 0.02, y + 0.2, 0], mat: 'secondary', bevel: 0, panel: 0 });
      b.cyl(0.055, 0.66, { axis: 'x', at: [x + 0.32, y, 0], seg: 6, mat: 'steel', panel: 0 });
      b.muzzle({ at: [x + 0.68, y, 0], rot: [0, 90, 0], shot: 'shell', rate: 0.5, delay: b.rand(0, 1.6), size: 0.8, color: 'heat' });
    });
    windows(b, [L * 0.9, 0.12], Math.round(L * 4), 1, { at: [R + 0.17, 0.0, 0], rot: [0, 90, 0], lit: 0.6 });
    strip(b, [L * 0.94, 0.05], { at: [R + 0.17, deck - 0.24, 0], rot: [0, 90, 0], mat: 'trim' });
    for (const s of [1, -1]) {
      b.loft(PROFILE.oct, [[0, R * 1.0, 1.0, R * 0.52, 0], [0.5, R * 0.7, 0.66, R * 0.42, 0.06], [0.72, R * 0.3, 0.3, R * 0.34, 0.1]], { axis: 'z', at: [0, -0.1, s * (L / 2 - 0.04)], scale: [1, 1, s], mat: 'secondary', panel: 0.8 });
      b.box([0.34, 0.5, 0.5], { at: [R * 0.9, deck + 0.2, s * (L / 2 - 0.32)], mat: 'white', bevel: 0.05, panel: 0 });
    }
    greeble(b, [L * 0.9, 0.34], { at: [0.2, deck + 0.14, 0], rot: [-40, 90, 0], unit: 0.2, height: 0.24, density: 0.8, lights: 0.12 });
    b.row(p.guns, [0, 0, p.spacing], (i) => {
      b.cyl(0.5, 0.18, { at: [R * 0.82, deck + 0.08, 0], seg: 14, mat: 'joint', panel: 0 });
      b.socket(`gun${i + 1}`, { at: [R * 0.82, deck + 0.14, 0], rot: [0, 78, 0], accepts: ['battery', 'flak'], label: `Gallery gun ${i + 1}`, default: { part: 'battery.triple', params: { barrels: 2 } }, group: 'batteries', scale: 0.56 });
    });
    for (const s of [1, -1]) b.socket(s > 0 ? 'flakFore' : 'flakAft', { at: [R * 0.9, deck + 0.45, s * (L / 2 - 0.32)], rot: [0, 90, 0], accepts: 'flak', label: s > 0 ? 'Fore flak' : 'Aft flak', default: 'flak.twin', group: 'flak', scale: 0.8 });
  },
});

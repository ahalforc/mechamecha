import { PROFILE, definePart, greeble, range, strip, windows } from '#engine';

export const habitat = definePart({
  id: 'sponson.habitat',
  kind: 'sponson',
  name: 'GRAVITY DRUM',
  blurb: 'The only place aboard where soup stays in the bowl.',
  tags: ['industrial', 'cathedral'],
  stats: { mass: 50, crew: 700, power: -10 },
  params: { radius: range('Radius', 0.8, 2.2, 1.4), length: range('Length', 1.6, 7, 3.8), decks: range('Window rows', 1, 5, 3), reach: range('Pylon', 0.2, 2.5, 0.7) },
  build(b, p) {
    const R = p.radius, L = p.length, x = p.reach + R + 0.15;
    // Yoke: the drum hangs between two fixed bearings.
    for (const s of [1, -1]) {
      const z = s * (L / 2 + 0.42);
      b.prism([[0, -0.5], [x, -0.42], [x + 0.5, 0], [x, 0.42], [0, 0.5]], 0.34, { at: [0, 0, z], mat: 'primary', bevel: 0.07, panel: 0.8 });
      b.cyl(0.52, 0.42, { axis: 'z', at: [x, 0, z + s * 0.2], seg: 14, bevel: 0.08, mat: 'secondary', panel: 0 });
      b.cyl(0.22, 0.3, { axis: 'z', at: [x, 0, z + s * 0.45], seg: 8, mat: 'gold', panel: 0 });
      b.cyl(0.07, 0.04, { axis: 'z', at: [x, 0, z + s * 0.61], seg: 6, mat: 'glow', bias: -0.4, panel: 0 });
      greeble(b, [Math.max(0.4, x * 0.7), 0.6], { at: [x * 0.45, 0, z + s * 0.17], rot: [0, s > 0 ? 0 : 180, 0], unit: 0.2, height: 0.12, density: 0.6 });
    }
    b.box([0.4, 0.8, L + 0.9], { at: [0.05, 0, 0], mat: 'secondary', bevel: 0.08, panel: 0.8 });
    b.tube([[0.2, 0.42, -L * 0.45], [0.2, 0.5, L * 0.45]], 0.09, { mat: 'joint', panel: 0 });
    b.joint('drum', { at: [x, 0, 0], axis: 'z', spin: 14, label: 'Habitat spin', min: -180, max: 180 }, () => {
      b.cyl(R * 0.8, L, { axis: 'z', seg: 16, mat: 'frame', panel: 0.8 });
      const n = 8;
      b.radial(n, (i) => {
        // Eight long modules like staves of a barrel, dark gaps between.
        const w = 2 * R * Math.tan(Math.PI / n) * 0.84;
        b.loft(PROFILE.plate, [[-L / 2, w * 0.7, 0.2], [-L / 2 + 0.2, w, 0.34], [L / 2 - 0.2, w, 0.34], [L / 2, w * 0.7, 0.2]], { axis: 'z', at: [0, R - 0.18, 0], mat: i % 4 === 1 ? 'tertiary' : 'primary', panel: 0.8 });
        b.group({ at: [0, R - 0.0, 0], rot: [-90, 0, 0] }, () => { if (i % 2) greeble(b, [w * 0.7, L * 0.6], { unit: 0.24, height: 0.14, density: 0.6, lights: 0.12 }); else for (let k = 0; k < p.decks; k++) windows(b, [0.12, L * 0.8], 1, Math.round(L * 5), { at: [(k - (p.decks - 1) / 2) * w * 0.2, 0, 0.0], lit: 0.65 }); });
        b.box([0.05, 0.04, L * 0.86], { at: [w * 0.58, R * 0.86, 0], mat: i % 2 ? 'light' : 'dark', bias: -1.2, bevel: 0, panel: 0 });
      }, { axis: 'z' });
      for (const s of [1, -1]) { b.torus(R * 0.98, 0.07, { axis: 'z', at: [0, 0, s * (L / 2 - 0.3)], seg: 24, tube: 4, mat: 'trim', panel: 0 }); b.radial(6, () => b.box([0.1, R * 0.8, 0.1], { at: [0, R * 0.45, s * (L / 2 + 0.06)], mat: 'joint', bevel: 0, panel: 0 }), { axis: 'z' }); }
      b.flare({ at: [0, R + 0.1, L / 2 - 0.2], r: 0.25, color: 'hazard', blink: 0.5 });
    });
    strip(b, [L * 0.8, 0.05], { at: [0.26, -0.2, 0], rot: [0, 90, 0] });
    b.socket('gun', { at: [x * 0.6, 0.44, L / 2 + 0.42], accepts: ['flak', 'mast'], label: 'Yoke mount', default: 'flak.twin', group: 'flak' });
  },
});

import { PROFILE, antenna, definePart, range, windows } from '#engine';

export const city = definePart({
  id: 'keel.city',
  kind: 'keel',
  name: 'INVERTED CITY',
  blurb: 'Down there the rich live lowest, nearest the stars.',
  tags: ['cathedral', 'industrial', 'alien'],
  stats: { mass: 80, crew: 1800, sensors: 14 },
  params: { depth: range('Depth', 1.4, 8, 4), towers: range('Towers', 3, 16, 9), spread: range('Spread', 0.7, 2.4, 1.3), taper: range('Taper', 0, 1, 0.55), lit: range('Lights', 0.1, 0.9, 0.5) },
  build(b, p) {
    const D = p.depth, R = p.spread;
    b.loft(PROFILE.oct, [[0.1, R * 1.7, R * 2.6], [-0.18, R * 2.0, R * 3.0], [-0.36, R * 1.8, R * 2.7]], { mat: 'secondary', panel: 0.8 });
    b.loft(PROFILE.oct, [[-0.17, R * 2.06, R * 3.08], [-0.25, R * 2.06, R * 3.08]], { mat: 'white', panel: 0 });
    /** One stepped block hanging from the plate. */
    const block = (x: number, z: number, w: number, d: number, h: number, spike: boolean, mat: 'primary' | 'tertiary') => b.group({ at: [x, -0.3, z] }, () => {
      const steps = h > D * 0.55 ? 3 : 2;
      let y = 0, k = 1;
      for (let i = 0; i < steps; i++) {
        const sh = h * (steps === 3 ? [0.44, 0.33, 0.23][i]! : [0.6, 0.4][i]!), sw = w * k, sd = d * k;
        b.box([sw, sh, sd], { at: [0, y - sh / 2, 0], mat: i === 1 ? 'secondary' : mat, bevel: 0, panel: 1.6 });
        b.box([sw * 1.12, 0.05, sd * 1.12], { at: [0, y - sh, 0], mat: 'joint', bevel: 0, panel: 0 });
        const rows = Math.max(2, Math.round(sh / 0.16));
        b.radial(4, (f) => { const fw = f % 2 ? sd : sw, fd = f % 2 ? sw : sd; if (b.rng() < 0.86) windows(b, [fw * 0.76, sh * 0.86], Math.max(2, Math.round(fw / 0.15)), rows, { at: [0, y - sh / 2, fd / 2 + 0.01], lit: p.lit }); });
        y -= sh; k *= 0.7;
      }
      if (spike) { b.cyl(w * 0.16, h * 0.26, { r2: 0.008, at: [0, y - h * 0.13, 0], rot: [180, 0, 0], seg: 6, mat: 'gold', panel: 0 }); b.flare({ at: [0, y - h * 0.28, 0], r: 0.3, color: 'light', blink: 0.3 }); } else if (b.rng() < 0.5) antenna(b, 0.5, 0.018, { at: [0, y, 0], rot: [180, 0, 0], tip: true });
    });
    block(0, 0, 0.72, 0.84, D * 0.8, true, 'tertiary');
    // Sunflower scatter keeps towers evenly packed at any count.
    for (let i = 1; i < p.towers; i++) {
      const t = i / p.towers, a = i * 2.39996, r = Math.sqrt(t);
      block(Math.cos(a) * r * R * 0.82, Math.sin(a) * r * R * 1.24, b.rand(0.34, 0.56), b.rand(0.34, 0.6), Math.max(0.5, D * 0.74 * (1 - r * p.taper) * b.rand(0.55, 1)), i < 3 && p.towers > 5, i % 3 ? 'primary' : 'tertiary');
    }
    // Elevated ring road around the middle of the tallest tower.
    b.torus(R * 0.62, 0.04, { at: [0, -0.3 - D * 0.3, 0], band: [0.13, 0.05], seg: 20, mat: 'white', panel: 0 });
    b.radial(10, () => b.box([0.05, 0.05, 0.05], { at: [0, -0.3 - D * 0.3, R * 0.7], mat: 'light', bevel: 0, panel: 0 }));
  },
});

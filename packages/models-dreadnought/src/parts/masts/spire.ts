import { PROFILE, antenna, definePart, range, strip, windows } from '#engine';

export const spire = definePart({
  id: 'mast.spire',
  kind: 'mast',
  name: 'RELAY SPIRE',
  blurb: 'Needle-thin, fifty metres tall, and every fleet in the sector talks through it.',
  tags: ['leviathan', 'industrial', 'naval'],
  stats: { mass: 10, sensors: 58, crew: 14, power: -6 },
  params: {
    height: range('Height', 2, 6.5, 4.2),
    rings: range('Ring decks', 1, 6, 3),
    girth: range('Girth', 0.6, 1.6, 1),
    fins: range('Fins', 0, 4, 3),
    dishes: range('Dishes', 0, 6, 4),
  },
  build(b, p) {
    const H = p.height, g = p.girth, r = (t: number) => (0.34 * (1 - t) ** 1.3 + 0.045) * g;
    b.loft(PROFILE.oct, [[-0.05, 1.1 * g, 1.1 * g], [0.16, 1.0 * g, 1.0 * g], [0.36, 0.7 * g, 0.7 * g]], { mat: 'secondary', panel: 1 });
    b.loft(PROFILE.oct, [0, 0.12, 0.3, 0.5, 0.72, 1].map((t) => [0.3 + t * (H - 0.3), r(t) * 2, r(t) * 2] as const), { mat: 'primary', panel: 1.2 });
    b.radial(p.fins, () => {
      b.prism([[r(0) * 0.8, 0.2], [0.72 * g, 0.2], [0.5 * g, H * 0.3], [r(0.4), H * 0.46]], 0.09, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0.8 });
      strip(b, [0.045, H * 0.16], { at: [0, H * 0.2, 0.62 * g], rot: [-14, 0, 0] });
    }, { start: 180 });
    for (let i = 0; i < p.rings; i++) {
      const t = 0.34 + (0.46 * i) / Math.max(1, p.rings - 1), y = 0.3 + t * (H - 0.3), R = (0.46 - i * 0.055) * g;
      b.lathe([[r(t) * 0.9, y - 0.1], [R, y - 0.03], [R, y + 0.05], [r(t) * 0.9, y + 0.1]], { seg: 14, mat: i % 2 ? 'white' : 'steel', panel: 0 });
      b.radial(8, () => windows(b, [0.14, 0.05], 2, 1, { at: [0, y + 0.01, R + 0.005], lit: 0.85 }));
      b.radial(3, () => antenna(b, 0.4 - i * 0.04, 0.02, { at: [0, y + 0.03, R * 0.9] }), { start: i * 40 });
    }
    for (let i = 0; i < p.dishes; i++) {
      const y = 0.7 + i * 0.36 * (H / 4.2), a = i * 137;
      b.group({ rot: [0, a, 0] }, () => b.joint(`dish${i}`, { at: [0, y, r(y / H) + 0.05], axis: 'y', min: -50, max: 50, sway: [24, 0.05 + i * 0.012, i * 0.23], hidden: true }, () => {
        b.box([0.05, 0.05, 0.16], { at: [0, 0, 0.04], mat: 'joint', bevel: 0, panel: 0 });
        b.lathe([[0.02, 0.1], [0.14, 0.14], [0.2, 0.24], [0.17, 0.24], [0.03, 0.13]], { axis: 'z', seg: 10, mat: 'white', crease: 50, panel: 0 });
      }));
    }
    antenna(b, H * 0.24, 0.035, { at: [0, H - 0.05, 0], tip: true });
    b.flare({ at: [0, H * 1.24, 0], r: 0.4, color: 'hazard', blink: 0.6 });
    b.flare({ at: [0, H * 0.62, r(0.6) + 0.08], r: 0.2, color: 'hazard', blink: 0.6 });
  },
});

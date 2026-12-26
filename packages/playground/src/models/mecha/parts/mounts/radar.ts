import { antenna, choice, definePart, hose, lens, range, toggle } from '#engine';
import { sample } from '../weapons/_kit.ts';

export const radar = definePart({
  id: 'mount.radar',
  kind: 'mount',
  name: 'WIDE AWAKE',
  blurb: 'Radar dish on a mast. Hears engines three valleys over and refuses to be turned down.',
  tags: ['vulture'],
  stats: { mass: 2, power: -6, mobility: 4 },
  params: {
    mast: range('Mast height', 0.2, 2.2, 0.85),
    dish: range('Dish size', 0.5, 1.9, 1.25),
    array: choice('Array', ['dish', 'bar', 'grid'], 'dish'),
    whips: range('Whip antennas', 0, 4, 2),
    pod: toggle('Camera pod', true),
  },
  build(b, p) {
    const H = 0.3 + p.mast, R = 0.52 * p.dish, X = 0.12 + p.mast * 0.14;
    b.box([0.46, 0.3, 0.5], { at: [0, 0.1, 0], taper: [0.8, 0.7], mat: 'secondary', bevel: 0.05 });
    b.box([0.2, 0.18, 0.12], { at: [0.05, 0.12, 0.24], mat: 'hazard', bevel: 0.02, panel: 0 });
    // Lattice mast: three legs and rungs, leaning out so the dish turns clear of the head.
    for (const a of [0, 120, 240]) {
      const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
      b.tube([[c * 0.15, 0.2, s * 0.15], [X + c * 0.075, H, s * 0.075]], 0.03, { mat: 'joint', smooth: false, seg: 5 });
    }
    for (const t of sample(3, (k) => k)) b.cyl(0.14 - t * 0.05, 0.04, { at: [X * (0.12 / (H - 0.2) * (1 - t) + t), 0.32 + (H - 0.36) * t, 0], mat: 'steel', seg: 6, panel: 0 });
    hose(b, [0.1, 0.24, -0.2], [X + 0.04, H - 0.04, -0.06], [0.06, 0, -0.16], 0.03, 'hazard');
    b.joint('scan', { at: [X, H, 0], axis: 'y', spin: 38, label: 'Scan' }, () => {
      b.cyl(0.14, 0.16, { at: [0, 0.06, 0], mat: 'gold', seg: 10, bevel: 0.03, panel: 0 });
      b.joint('dishTilt', { at: [0, 0.2, 0], axis: 'x', min: -60, max: 40, rest: -16, sway: [7, 0.13, 0], label: 'Dish tilt' }, () => {
        b.box([0.12, 0.3, 0.14], { mat: 'joint', bevel: 0.03, panel: 0 });
        b.group({ at: [0, R * 0.55, 0.05] }, () => {
          if (p.array === 'dish') {
            const bowl = sample(5, (t) => [Math.max(0.01, R * t), R * 0.42 * t * t] as const);
            b.lathe([...bowl, ...[...bowl].reverse().map(([r, z]) => [r, z - 0.05] as const)], { axis: 'z', seg: 16, mat: 'white', panel: 0, crease: 40 });
            b.torus(R, 0.035, { axis: 'z', at: [0, 0, R * 0.41], mat: 'hazard', seg: 16, tube: 4, panel: 0 });
            b.radial(3, () => b.tube([[0, R * 0.9, R * 0.36], [0, 0.03, R * 0.98]], 0.022, { mat: 'steel', smooth: false, seg: 4 }), { axis: 'z' });
            b.cyl(0.08, 0.14, { axis: 'z', at: [0, 0, R * 0.98], mat: 'primary', seg: 8, bevel: 0.02, panel: 0 });
            b.sphere(0.055, { at: [0, 0, R * 0.98 - 0.09], mat: 'glow', seg: 8, rows: 5, panel: 0 });
            b.box([0.24, 0.3, 0.2], { at: [0, 0, -0.14], mat: 'primary', bevel: 0.04, panel: 0 });
          } else if (p.array === 'bar') {
            b.prism([[-R * 1.5, -0.12], [-R * 1.35, 0.14], [R * 1.35, 0.14], [R * 1.5, -0.12]], 0.16, { mat: 'white', bevel: 0.04 });
            b.box([R * 2.5, 0.07, 0.05], { at: [0, 0.02, 0.09], mat: 'glow', bias: -0.6, bevel: 0, panel: 0 });
            b.box([0.3, 0.2, 0.26], { at: [0, 0, -0.12], mat: 'primary', bevel: 0.04, panel: 0 });
          } else {
            b.prism([[-R, -R * 0.6], [-R * 0.8, R * 0.7], [R * 0.8, R * 0.7], [R, -R * 0.6]], 0.08, { mat: 'frame', bevel: 0.02, panel: 0 });
            for (const y of [-0.36, 0, 0.36]) for (const x of [-0.6, -0.2, 0.2, 0.6]) b.box([R * 0.32, R * 0.28, 0.06], { at: [x * R, y * R + R * 0.05, 0.05], mat: (x + y) % 0.4 ? 'gold' : 'white', bevel: 0.01, panel: 0 });
          }
        });
      });
    });
    for (let i = 0; i < p.whips; i++) antenna(b, 1.5 + (i % 2) * 0.7, 0.028, { at: [0.2 - (i % 2) * 0.32, 0.2, -0.18 - Math.floor(i / 2) * 0.16], rot: [-12 - i * 5, 0, (i % 2 ? 1 : -1) * 9], tip: i === 0 });
    if (p.pod) b.group({ at: [0.27, 0.34, 0.16], rot: [8, 14, 0] }, () => {
      b.box([0.26, 0.24, 0.36], { mat: 'primary', bevel: 0.05, panel: 0 });
      lens(b, 0.1, { at: [0, 0.01, 0.2], color: 'glow', mat: 'joint' });
    });
  },
});

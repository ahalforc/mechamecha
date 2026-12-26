import { antenna, definePart, greeble, range, toggle, windows } from '#engine';
import { NECK, onNeck, root } from './_mount.ts';

export const sensor = definePart({
  id: 'prow.sensor',
  kind: 'prow',
  name: 'LISTENING BOWSPRIT',
  blurb: 'Hears a reactor light up from two systems away. Hates parties.',
  tags: ['naval', 'industrial'],
  stats: { mass: 18, sensors: 110, power: -10 },
  params: {
    length: range('Boom length', 3, 9, 6),
    vanes: range('Yagi vanes', 3, 14, 8),
    vane: range('Vane span', 0.4, 2, 1.2),
    dish: range('Dish size', 0.5, 1.7, 1.05),
    stays: toggle('Rigging', true),
    neck: NECK,
  },
  build: (b, p) => onNeck(b, p.neck, () => {
    const L = p.length, n = 6;
    root(b, 0.95, 1.0);
    // Listening post with a lit gallery, then a lattice boom.
    b.lathe([[0.34, 0.8], [0.58, 1.0], [0.6, 1.3], [0.42, 1.55], [0.2, 1.62]], { axis: 'z', seg: 14, mat: 'primary', panel: 0 });
    b.mirror(() => windows(b, [0.4, 0.22], 4, 2, { at: [0.585, 0.02, 1.15], rot: [0, 90, 0], lit: 0.9 }));
    greeble(b, [0.5, 0.4], { at: [0, 0.56, 1.14], rot: [-90, 0, 0], unit: 0.14, height: 0.16, density: 0.9 });
    const r = (t: number) => 0.36 * (1 - t * 0.74), z = (t: number) => 1.5 + t * (L - 1.6);
    b.radial(3, () => b.tube([[0, r(0), z(0)], [0, r(1), z(1)]], 0.055, { mat: 'steel', smooth: false, seg: 5, panel: 0 }), { axis: 'z' });
    for (let i = 0; i < n; i++) {
      const a = i / n, c = (i + 1) / n;
      b.torus(r(a) * 1.02, 0.045, { axis: 'z', at: [0, 0, z(a)], seg: 6, tube: 4, mat: 'joint', panel: 0 });
      b.radial(3, () => b.tube([[0, r(a), z(a)], [0.866 * r(c), -0.5 * r(c), z(c)]], 0.032, { mat: 'steel', smooth: false, seg: 4, panel: 0 }), { axis: 'z' });
    }
    // Yagi vanes shrink toward the tip, alternating upright and level.
    for (let i = 0; i < p.vanes; i++) {
      const t = 0.3 + (0.68 * i) / Math.max(1, p.vanes - 1), s = p.vane * (1.15 - t * 0.85), up = i % 2;
      b.box(up ? [0.07, s * 2, 0.12] : [s * 2, 0.07, 0.12], { at: [0, 0, z(t)], mat: i % 3 ? 'steel' : 'white', bevel: 0, panel: 0 });
      b.mirror(() => b.box([0.09, 0.09, 0.16], { at: up ? [0, s, z(t)] : [s, 0, z(t)], mat: 'hazard', bevel: 0, panel: 0 }));
      if (up) b.box([0.09, 0.09, 0.16], { at: [0, -s, z(t)], mat: 'hazard', bevel: 0, panel: 0 });
    }
    b.joint('dishYaw', { at: [0, 0.56, 1.3], axis: 'y', min: -180, max: 180, sway: [60, 0.04, 0], label: 'Dish turn' }, () => {
      b.cyl(0.1, 0.3, { at: [0, 0.12, 0], mat: 'joint', seg: 8, panel: 0 });
      b.joint('dishTilt', { at: [0, 0.3 + p.dish * 0.42, 0], axis: 'x', min: -80, max: 20, rest: -22, sway: [12, 0.07, 0.3], aim: 'pitch', label: 'Dish tilt' }, () => {
        const D = p.dish;
        b.lathe([[0.04, 0], [D * 0.5, D * 0.12], [D * 0.86, D * 0.38], [D * 0.8, D * 0.38], [D * 0.44, D * 0.17], [0.04, 0.06]], { axis: 'z', seg: 18, mat: 'white', crease: 50, panel: 0 });
        b.torus(D * 0.84, 0.035, { axis: 'z', at: [0, 0, D * 0.38], seg: 18, tube: 4, mat: 'hazard', panel: 0 });
        b.radial(3, () => b.tube([[0, D * 0.8, D * 0.38], [0, 0.04, D * 0.86]], 0.02, { mat: 'joint', smooth: false, seg: 4, panel: 0 }), { axis: 'z' });
        b.box([0.12, 0.12, 0.14], { at: [0, 0, D * 0.88], mat: 'glow', bevel: 0.01, panel: 0 });
        b.box([D * 0.4, D * 0.3, 0.2], { at: [0, 0, -0.06], mat: 'frame', bevel: 0.03, panel: 0 });
      });
    });
    if (p.stays) for (const [x, y] of [[0, 0.52], [0.5, -0.2], [-0.5, -0.2]] as const) b.tube([[x * 0.8, y * 0.8, 0.9], [x * 2.2, y * 2.2, 2.0], [0, 0, z(0.86)]], 0.016, { mat: 'steel', smooth: false, seg: 4, panel: 0 });
    b.mirror(() => antenna(b, 1.5, 0.028, { at: [0.36, -0.34, 1.2], rot: [118, 0, -24], tip: true }));
    b.sphere(0.14, { at: [0, 0, L], mat: 'gold', seg: 8, rows: 6, panel: 0 });
    antenna(b, 0.9, 0.03, { at: [0, 0, L], rot: [90, 0, 0] });
    b.flare({ at: [0, 0, L + 0.95], r: 0.5, color: 'hazard', blink: 0.9 });
  }),
});

import { definePart, greeble, hub, range, toggle, windows } from '#engine';

export const radar = definePart({
  id: 'mast.radar',
  kind: 'mast',
  name: 'BIG SWEEP',
  blurb: 'Search radar the size of a chapel roof. You can set a watch by it.',
  tags: ['naval', 'industrial', 'leviathan'],
  stats: { mass: 12, sensors: 70, power: -8 },
  params: {
    height: range('Mast height', 0.6, 3.6, 1.6),
    span: range('Array span', 1.2, 3.8, 2.4),
    rise: range('Array height', 0.5, 1.6, 0.95),
    speed: range('Sweep', -120, 120, 36, 1),
    second: toggle('Second array', true),
  },
  build(b, p) {
    const H = p.height, S = p.span, h = p.rise;
    b.box([0.9, 0.5, 0.9], { at: [0, 0.16, 0], mat: 'secondary', bevel: 0.07, panel: 1.2, taper: [0.8, 0.8] });
    b.mirror(() => windows(b, [0.6, 0.12], 5, 1, { at: [0.42, 0.24, 0], rot: [-6, 90, 0] }));
    windows(b, [0.6, 0.12], 5, 1, { at: [0, 0.24, 0.42], rot: [-6, 0, 0] });
    b.radial(4, () => b.tube([[0.34, 0.3, 0.34], [0.12, H, 0.12]], 0.055, { mat: 'joint', smooth: false, seg: 5, panel: 0 }));
    const n = Math.max(1, Math.round(H / 0.45));
    for (let i = 0; i < n; i++) {
      const q = (t: number) => 0.34 - 0.22 * t, a = q(i / n), c = q((i + 1) / n), y0 = 0.3 + ((H - 0.3) * i) / n, y1 = 0.3 + ((H - 0.3) * (i + 1)) / n;
      b.radial(4, () => b.tube([[a, y0, a], [-c, y1, c]], 0.026, { mat: 'steel', smooth: false, seg: 4, panel: 0 }));
    }
    b.cyl(0.32, 0.12, { at: [0, H, 0], mat: 'frame', seg: 12, panel: 0 });
    b.torus(0.4, 0.02, { at: [0, H + 0.14, 0], seg: 12, tube: 4, mat: 'steel', panel: 0 });
    b.joint('sweep', { at: [0, H + 0.06, 0], axis: 'y', min: -180, max: 180, spin: p.speed, label: 'Array bearing' }, () => {
      b.cyl(0.16, 0.36, { at: [0, 0.14, 0], mat: 'joint', seg: 10, panel: 0 });
      hub(b, 0.12, 0.44, { at: [0, 0.32, 0] });
      b.group({ at: [0, 0.34 + h * 0.5, 0.06], rot: [-10, 0, 0] }, () => {
        // Curved lattice reflector: vertical slats on a bowed frame.
        const slats = Math.max(7, Math.round(S / 0.2)), bow = (x: number) => 0.34 * (x / (S / 2)) ** 2;
        for (let i = 0; i < slats; i++) {
          const x = -S / 2 + (S * i) / (slats - 1), k = 1 - 0.35 * Math.abs(x / (S / 2)) ** 3;
          b.box([S / slats * 0.6, h * k, 0.04], { at: [x, 0, bow(x)], rot: [0, (-x / S) * 62, 0], mat: 'steel', bias: i % 2 ? -0.7 : 0.4, bevel: 0, panel: 0 });
        }
        for (const v of [-0.4, 0, 0.4]) b.tube([-1, -0.5, 0, 0.5, 1].map((u) => [(u * S) / 2, v * h, bow((u * S) / 2) - 0.05] as const), 0.035, { mat: 'frame', smooth: false, seg: 4, panel: 0 });
        b.box([S * 0.36, h * 0.44, 0.2], { at: [0, 0, -0.14], mat: 'primary', bevel: 0.04, panel: 0 });
        greeble(b, [S * 0.3, h * 0.36], { at: [0, 0, -0.24], rot: [0, 180, 0], unit: 0.14, height: 0.12, density: 0.8 });
        // Feed horn on its boom.
        b.mirror(() => b.tube([[S * 0.24, -h * 0.36, 0.06], [0.05, -h * 0.1, 0.72]], 0.024, { mat: 'joint', smooth: false, seg: 4, panel: 0 }));
        b.box([0.24, 0.12, 0.14], { at: [0, -h * 0.08, 0.74], mat: 'hazard', bevel: 0.02, panel: 0 });
        b.mirror(() => b.flare({ at: [S / 2, h * 0.36, 0.3], r: 0.18, color: 'hazard', blink: 0.8 }));
      });
      if (p.second) {
        b.cyl(0.05, h + 0.5, { at: [0, 0.4 + h * 0.6, -0.12], mat: 'joint', seg: 6, panel: 0 });
        b.joint('sweep2', { at: [0, h + 0.66, -0.12], axis: 'y', spin: -p.speed * 2.6, hidden: true }, () => { b.box([S * 0.42, 0.13, 0.1], { mat: 'white', bevel: 0.02, panel: 0 }); b.box([S * 0.3, 0.05, 0.03], { at: [0, 0, 0.06], mat: 'glow', bevel: 0, panel: 0 }); });
      }
    });
  },
});

import { PROFILE, bolts, definePart, hub, range, strip, toggle } from '#engine';

export const missilePauldron = definePart({
  id: 'pauldron.missile',
  kind: 'pauldron',
  name: 'HORNET NEST',
  blurb: 'Shoulder missile launcher with jaw hatches. Combat mode opens wide.',
  tags: ['bastion', 'gun'],
  stats: { mass: 7, armor: 10, firepower: 34 },
  params: {
    cols: range('Columns', 2, 4, 3),
    rows: range('Rows', 2, 4, 3),
    tilt: range('Elevation', 0, 60, 16, 1),
    depth: range('Magazine depth', 0.7, 1.6, 1),
    fins: toggle('Deflector', true),
  },
  build(b, p) {
    const c = 0.26, W = p.cols * c + 0.2, H = p.rows * c + 0.2, D = 0.95 * p.depth;
    // Shoulder cup, so the box sits on armour and not on thin air.
    b.loft(PROFILE.oct, [[-0.16, 0.72, 0.5, 0, 0.0], [0.2, 0.96, 0.7, 0, 0.0], [0.7, 0.84, 0.6, 0, -0.06], [0.94, 0.5, 0.34, 0, -0.1]], { axis: 'x', mat: 'primary' });
    b.prism([[0.1, 0.02], [0.92, -0.04], [0.98, -0.3], [0.7, -0.66], [0.3, -0.5]], 0.86, { mat: 'secondary', bevel: 0.08 });
    b.decal('warning', [0.34, 0.34], { at: [0.66, -0.3, 0.44], mat: 'white' });
    b.joint('elevation', { at: [0.14 + W / 2, 0.36, -0.12], axis: 'x', min: -80, max: 20, rest: -p.tilt, label: 'Launcher elevation', recoil: -5 }, () => {
      hub(b, 0.16, W + 0.2, { cap: 'gold' });
      b.group({ at: [0, H / 2 + 0.06, 0] }, () => {
        b.box([W, H, D], { mat: 'primary', bevel: 0.05 });
        b.box([W + 0.06, H * 0.5, D * 0.56], { at: [0, 0, -0.08], mat: 'tertiary', bevel: 0.04 });
        b.box([W * 0.7, H * 0.7, 0.24], { at: [0, 0, -D / 2 - 0.08], taper: [0.8, 0.8], mat: 'frame', bevel: 0.05 });
        for (const s of [1, -1]) {
          const u = D * 0.225, v = H * 0.19;
          bolts(b, [[-u, v], [u, v], [-u, -v], [u, -v]], 0.03, { at: [s * (W / 2 + 0.035), 0, -0.08], rot: [0, 90 * s, 0], mat: 'dark' });
        }
        b.decal('number', [Math.min(0.36, D * 0.38), H * 0.3], { at: [W / 2 + 0.037, 0, -0.08], rot: [0, 90, 0], mat: 'white' });
        // Tubes with live rounds in them.
        b.box([W - 0.1, H - 0.1, 0.05], { at: [0, 0, D / 2 + 0.005], mat: 'dark', bevel: 0.01, panel: 0 });
        for (let y = 0; y < p.rows; y++) for (let x = 0; x < p.cols; x++) {
          const at = [(x - (p.cols - 1) / 2) * c, (y - (p.rows - 1) / 2) * c] as const, i = y * p.cols + x;
          b.pipe(0.115, 0.088, 0.1, { axis: 'z', at: [at[0], at[1], D / 2 + 0.04], seg: 8, mat: 'joint', panel: 0 });
          b.lathe([[0.082, 0], [0.078, 0.05], [0.045, 0.12], [0.002, 0.17]], { axis: 'z', at: [at[0], at[1], D / 2 + 0.01], seg: 8, mat: 'hazard', panel: 0 });
          b.muzzle({ at: [at[0], at[1], D / 2 + 0.2], shot: 'missile', rate: 0.6, delay: (i * 0.23) % 1.6, size: 0.8, color: 'heat' });
        }
        // Jaw doors.
        const door = (top: 1 | -1) => b.joint(top > 0 ? 'hatchTop' : 'hatchLow', { at: [0, top * (H / 2 - 0.01), D / 2 + 0.06], axis: 'x', min: -140, max: 140, rest: 0, deploy: -top * 112, label: top > 0 ? 'Upper hatch' : 'Lower hatch' }, () => {
          b.box([W * 0.98, H * 0.49, 0.09], { at: [0, -top * H * 0.245, 0.09], mat: 'primary', bevel: 0.03, taper: top > 0 ? [0.94, 1] : [1, 1] });
          b.box([W * 0.6, H * 0.2, 0.1], { at: [0, -top * H * 0.22, 0.12], mat: 'secondary', bevel: 0.03, panel: 0 });
          b.cyl(0.05, W * 0.8, { axis: 'x', at: [0, 0, 0.06], mat: 'joint', seg: 8, panel: 0 });
          if (top < 0) strip(b, [W * 0.4, 0.035], { at: [0, H * 0.22, 0.175], mat: 'glow' });
        });
        door(1);
        door(-1);
        if (p.fins) b.prism([[-D * 0.62, H / 2 - 0.02], [D * 0.36, H / 2 - 0.02], [D * 0.2, H / 2 + 0.14], [-D * 0.5, H / 2 + 0.3], [-D * 0.86, H / 2 + 0.34]], W * 0.5, { axis: 'x', mat: 'secondary', bevel: 0.04 });
      });
    });
  },
});

import { bolts, definePart, hub, range, toggle } from '#engine';

export const missileHip = definePart({
  id: 'hip.missiles',
  kind: 'hip',
  name: 'SIDEWINDER BOX',
  blurb: 'Quiver of short-range missiles. Swings level before it speaks.',
  tags: ['bastion', 'gun', 'vulture'],
  stats: { mass: 3, firepower: 18, armor: 2 },
  params: {
    tubes: range('Tubes', 2, 6, 4),
    length: range('Length', 0.7, 1.5, 1),
    droop: range('Droop at rest', 0, 80, 52, 1),
    lid: toggle('Blast lid', true),
  },
  build(b, p) {
    const rows = Math.ceil(p.tubes / 2), W = 0.52, H = rows * 0.24 + 0.14, D = 1.05 * p.length;
    b.box([0.3, 0.24, 0.3], { at: [0.08, 0, 0], mat: 'joint', bevel: 0.04, panel: 0 });
    // Hangs muzzle down, then levels for combat.
    b.joint('quiver', { at: [0.3, -0.06, 0], axis: 'x', min: -20, max: 100, rest: p.droop, deploy: -4, sway: [1, 0.25, 0], recoil: -5, label: 'Quiver pitch' }, () => {
      hub(b, 0.17, 0.3, { cap: 'gold' });
      b.group({ at: [0.32, -0.08, -0.02] }, () => {
        b.box([W, H, D], { mat: 'primary', bevel: 0.05, taper: [0.9, 1] });
        b.box([W * 1.1, H * 0.6, D * 0.42], { at: [0, 0, -D * 0.12], mat: 'secondary', bevel: 0.04 });
        b.box([W * 0.7, H * 0.7, 0.2], { at: [0, 0, -D / 2 - 0.06], taper: [0.8, 1], mat: 'dark', bevel: 0.04, panel: 0 });
        b.box([W * 1.04, H * 1.02, 0.09], { at: [0, 0, D / 2 - 0.12], mat: 'hazard', bevel: 0.02, panel: 0 });
        bolts(b, [[-0.14, 0], [0.14, 0]], 0.035, { at: [W * 0.56, 0, -D * 0.12], rot: [0, 90, 0], mat: 'dark' });
        b.decal('arrow', [0.22, 0.22], { at: [W / 2 + 0.005, 0, D * 0.24], rot: [0, 90, -90], mat: 'white' });
        for (let i = 0; i < p.tubes; i++) {
          const x = i === p.tubes - 1 && p.tubes % 2 ? 0 : (i % 2 ? 0.115 : -0.115), y = (Math.floor(i / 2) - (rows - 1) / 2) * 0.24;
          b.pipe(0.105, 0.082, 0.12, { axis: 'z', at: [x, y, D / 2 + 0.03], seg: 8, mat: 'joint', panel: 0 });
          b.lathe([[0.076, -0.02], [0.074, 0.08], [0.04, 0.17], [0.003, 0.22]], { axis: 'z', at: [x, y, D / 2 + 0.01], seg: 8, mat: 'white', panel: 0 });
          b.muzzle({ at: [x, y, D / 2 + 0.24], shot: 'missile', rate: 0.7, delay: 0.2 + i * 0.21, size: 0.7, color: 'heat' });
        }
        if (p.lid) b.joint('lid', { at: [0, H / 2, D / 2], axis: 'x', min: -150, max: 0, rest: -24, deploy: -128, label: 'Blast lid' }, () => {
          b.box([W * 0.96, H * 0.96, 0.07], { at: [0, -H * 0.46, 0.1], mat: 'tertiary', bevel: 0.02 });
          b.cyl(0.045, W * 0.8, { axis: 'x', at: [0, 0, 0.05], mat: 'joint', seg: 6, panel: 0 });
        });
      });
    });
  },
});

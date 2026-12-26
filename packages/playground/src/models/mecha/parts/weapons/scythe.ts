import { definePart, range, toggle } from '#engine';
import { edge, grip, horn, sample, type Cut } from './_kit.ts';

export const scythe = definePart({
  id: 'weapon.scythe',
  kind: 'weapon',
  name: 'GRIEF HARVEST',
  blurb: 'Grown, not forged. The blade unfolds from the spine in combat mode.',
  tags: ['relic', 'blade'],
  stats: { mass: 5, firepower: 40, mobility: 4 },
  params: {
    haft: range('Haft', 2, 5, 3.4),
    reach: range('Blade reach', 1.4, 4, 2.7),
    hook: range('Hook', 0, 1.4, 0.8),
    spurs: range('Spurs', 0, 7, 4),
    eye: toggle('Hinge organ', true),
  },
  build(b, p) {
    const H = p.haft, R = p.reach;
    const bow = (z: number) => 0.16 * Math.sin(((z + 1) / (H + 1)) * Math.PI) - 0.02;
    // Haft: a run of vertebrae threaded on dark sinew.
    horn(b, sample(10, (t) => { const z = -1.0 + (H + 1) * t; return [0, bow(z) - bow(0) * (Math.abs(z) < 0.5 ? 1 : 0), z, 0.065] as const; }), { mat: 'dark' });
    grip(b, -0.42, 0.42, { mat: 'frame', band: 'tertiary', r: 0.075 });
    const n = Math.round((H - 0.7) / 0.3);
    for (let i = 0; i < n; i++) {
      const z = 0.62 + ((H - 0.8) * i) / Math.max(1, n - 1), s = 0.85 + 0.35 * (i / n);
      b.group({ at: [0, bow(z), z], scale: s }, () => {
        b.loft([[-0.5, -0.2], [-0.2, -0.5], [0.2, -0.5], [0.5, -0.2], [0.4, 0.3], [0, 0.6], [-0.4, 0.3]], [[-0.13, 0.17, 0.2], [0, 0.27, 0.3], [0.13, 0.17, 0.2]], { axis: 'z', mat: 'white', panel: 0 });
      });
    }
    for (let i = 0; i < p.spurs; i++) {
      const z = 0.9 + ((H - 1.3) * (i + 0.5)) / Math.max(1, p.spurs), s = 0.6 + 0.5 * (i / Math.max(1, p.spurs));
      horn(b, [[0, bow(z) + 0.08, z, 0.07 * s], [0, bow(z) + 0.28 * s, z - 0.06, 0.05 * s], [0, bow(z) + 0.5 * s, z - 0.26 * s, 0.008]], { mat: 'white' });
    }
    // Butt claw.
    horn(b, [[0, bow(-0.9), -0.72, 0.09], [0, bow(-0.9) - 0.03, -0.98, 0.1], [0, -0.2, -1.22, 0.05], [0, -0.42, -1.3, 0.006]], { mat: 'white' });

    // Head turns on the haft. A slight default roll keeps the blade visible from the front.
    b.joint('headRoll', { axis: 'z', min: -90, max: 90, rest: 22, label: 'Head roll' }, () => {
    // Hinge: two bone cheeks around the organ that drives the blade.
    b.mirror(() => edge(b, [[H - 0.42, -0.02, 0.06, 0.12, 0.05], [H - 0.12, 0.08, 0.2, 0.2, 0.1], [H + 0.22, 0.12, 0.24, 0.2, 0.1], [H + 0.52, 0.42, 0.02, 0.1, 0.03]], { at: [0.18, 0, 0], mat: 'primary', spine: 0.6 }));
    if (p.eye) {
      b.sphere(0.19, { at: [0, 0.04, H + 0.04], mat: 'energy', squash: [1.35, 1, 1], panel: 0, seg: 10, rows: 6 });
      b.flare({ at: [0, 0.04, H + 0.04], r: 0.28, color: 'energy' });
    } else b.sphere(0.2, { at: [0, 0.04, H + 0.04], mat: 'joint', squash: [1.3, 1, 1], panel: 0 });
    horn(b, [[0, 0.1, H + 0.1, 0.13], [0, 0.42, H + 0.24, 0.11], [0, 0.8, H + 0.2, 0.07], [0, 1.15, H - 0.02, 0.008]], { mat: 'white' });

    // Folded along the haft at rest, swings out past square when deployed.
    b.joint('bladeHinge', { at: [0, 0, H + 0.06], axis: 'x', min: -20, max: 100, rest: 74, deploy: -6, label: 'Blade hinge' }, () => {
      b.muzzle({ rot: [90, 0, 0], shot: 'slash', len: R, rate: 2.6, color: 'glow', style: 'scythe' });
      const path = (t: number): readonly [number, number] => [Math.sin(t * 2.1) * 0.42 - t * t * (0.55 + p.hook), -0.1 - R * Math.sin(t * 1.45) / Math.sin(1.45)];
      // Travelling away from the hinge, the inside of the curve is on the right.
      edge(b, sample(12, (t, i): Cut => { const [z, y] = path(t), k = Math.sqrt(Math.max(0, 1 - t * t)); return i === 12 ? [z, y, 0.005, 0.02, 0.01] : [z, y, 0.34 * k + 0.02, 0.09 * k + 0.02, 0.13 * k + 0.02]; }), { mat: 'steel', bias: 0.3, ridge: 0.8, flat: 0.1, spine: 0.5 });
      // Bone spine gripping the back of the blade.
      horn(b, sample(9, (t) => { const [z, y] = path(t * 0.8); return [0, y, z + 0.07 * (1 - t), 0.115 * (1 - t * 0.85)] as const; }), { mat: 'white' });
      for (let i = 0; i < 4; i++) {
        const [z, y] = path(0.1 + i * 0.13);
        horn(b, [[0, y, z + 0.08, 0.08], [0, y + 0.03, z + 0.26, 0.05], [0, y + 0.14, z + 0.42 - i * 0.03, 0.006]], { mat: 'primary' });
      }
      b.sphere(0.2, { mat: 'frame', squash: [0.8, 1, 1], panel: 0, seg: 10, rows: 6 });
    });
    });
  },
});

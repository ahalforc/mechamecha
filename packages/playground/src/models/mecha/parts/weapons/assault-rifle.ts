import { PROFILE, bolts, choice, definePart, lens, range, toggle, vent } from '#engine';
import { gunLoop, sample } from './_kit.ts';

export const assaultRifle = definePart({
  id: 'weapon.assault-rifle',
  kind: 'weapon',
  name: 'DRUMLINE',
  blurb: 'Standard issue 90 mm carbine. Every scratch is somebody else.',
  tags: ['bastion', 'gun'],
  stats: { mass: 6, firepower: 30, heat: 8 },
  params: {
    barrel: range('Barrel length', 0.5, 2.6, 1.3),
    magazine: choice('Magazine', ['curved', 'straight', 'double'], 'curved'),
    stock: range('Stock', 0, 1.4, 1),
    launcher: toggle('Under-barrel launcher', true),
    optic: choice('Optic', ['scope', 'carry handle', 'none'], 'scope'),
  },
  build(b, p) {
    gunLoop(b, { drop: 0.36, z1: 0.4 });
    // Receiver.
    b.prism([[0.32, -0.46], [0.3, 0.12], [0.5, 0.25], [1.5, 0.22], [1.62, 0.04], [1.56, -0.32], [0.7, -0.46]], 0.36, { axis: 'x', mat: 'primary', bevel: 0.06 });
    b.prism([[0.52, 0.18], [0.62, 0.38], [1.36, 0.34], [1.5, 0.18]], 0.24, { axis: 'x', mat: 'secondary', bevel: 0.04 });
    b.mirror((s) => {
      b.box([0.05, 0.13, 0.36], { at: [0.18, 0.06, 1.16], mat: 'dark', bevel: 0.01, panel: 0 });
      b.box([0.05, 0.05, 0.3], { at: [0.2, 0.06, 1.14], mat: 'gold', bevel: 0.01, panel: 0 });
      bolts(b, [[-0.5, -0.2], [-1.36, -0.18]], 0.045, { at: [0.18, 0, 0], rot: [0, 90, 0], mat: 'steel' });
      b.decal(s === 'L' ? 'number' : 'code', [0.3, 0.26], { at: [0.185, -0.16, 0.92], rot: [0, 90, 0] });
    });
    // Magazine leans forward, which gives the gun its profile.
    const mag = (z: number) => b.group({ at: [0, 0, z] }, () => {
      const c = p.magazine === 'straight' ? 0 : 0.22;
      b.prism([[-0.2, -0.36], [0.2, -0.36], [0.24 + c * 0.3, -0.72], [0.22 + c * 1.1, -1.16], [-0.16 + c * 1.1, -1.24], [-0.17 + c * 0.35, -0.76]], 0.23, { axis: 'x', mat: 'tertiary', bevel: 0.035 });
      b.prism([[-0.04 + c * 0.1, -0.5], [0.06 + c * 0.1, -0.5], [0.08 + c, -1.08], [-0.02 + c, -1.1]], 0.28, { axis: 'x', mat: 'gold', bevel: 0.01, panel: 0 });
      b.box([0.28, 0.1, 0.46], { at: [0, -1.2, 0.03 + c * 1.1], rot: [6, 0, 0], mat: 'frame', bevel: 0.03, panel: 0 });
    });
    if (p.magazine === 'double') { mag(0.78); mag(1.28); } else mag(0.98);

    b.joint('recoil', { slide: 'z', min: -0.3, max: 0.1, rest: 0, recoil: -0.2, hidden: true }, () => {
      const z1 = 2.5, tip = z1 + p.barrel;
      b.loft(PROFILE.hex, [[1.5, 0.36, 0.4], [1.62, 0.44, 0.48], [2.36, 0.36, 0.4], [z1, 0.24, 0.26]], { axis: 'z', mat: 'secondary' });
      b.mirror(() => vent(b, [0.52, 0.12], { at: [0.2, 0.02, 1.98], rot: [0, 90, 0], slats: 2 }));
      b.prism([[1.56, 0.2], [1.7, 0.32], [2.5, 0.24], [2.56, 0.14]], 0.12, { axis: 'x', mat: 'primary', bevel: 0.03 });
      b.cyl(0.075, p.barrel + 0.1, { axis: 'z', at: [0, 0, z1 + p.barrel / 2 - 0.05], mat: 'steel', seg: 8, panel: 0 });
      b.prism([[z1 + 0.08, 0.12], [z1 + 0.14, 0.38], [z1 + 0.24, 0.38], [z1 + 0.34, 0.08]], 0.07, { axis: 'x', mat: 'frame', bevel: 0.015, panel: 0 });
      // Slab-sided muzzle brake.
      b.box([0.26, 0.24, 0.42], { at: [0, 0, tip + 0.1], mat: 'frame', bevel: 0.05, panel: 0 });
      b.row(2, [0, 0, 0.15], () => b.box([0.3, 0.12, 0.07], { at: [0, 0, tip + 0.1], mat: 'dark', bevel: 0, panel: 0 }));
      b.box([0.28, 0.27, 0.07], { at: [0, 0, tip + 0.29], mat: 'hazard', bevel: 0.03, panel: 0 });
      if (p.launcher) {
        b.pipe(0.15, 0.1, 0.96, { axis: 'z', at: [0, -0.3, 2.06], mat: 'joint', seg: 10, panel: 0 });
        b.cyl(0.11, 0.02, { axis: 'z', at: [0, -0.3, 2.44], mat: 'hazard', seg: 8, panel: 0 });
        b.box([0.2, 0.26, 0.3], { at: [0, -0.28, 1.74], mat: 'frame', bevel: 0.04, panel: 0 });
      }
      b.muzzle({ at: [0, 0, tip + 0.36], shot: 'shell', rate: 7, size: 0.8, color: 'heat' });
    });
    if (p.optic === 'scope') {
      b.cyl(0.1, 0.62, { axis: 'z', at: [0, 0.52, 1.0], mat: 'frame', seg: 8, bevel: 0.02, panel: 0 });
      lens(b, 0.13, { at: [0, 0.52, 1.34], color: 'glow', flare: false, mat: 'joint' });
      b.row(2, [0, 0, 0.32], () => b.box([0.12, 0.16, 0.08], { at: [0, 0.4, 0.98], mat: 'joint', bevel: 0.01, panel: 0 }));
    } else if (p.optic === 'carry handle') b.tube([[0, 0.34, 0.66], [0, 0.56, 0.74], [0, 0.58, 1.2], [0, 0.32, 1.42]], 0.05, { mat: 'frame', seg: 6 });
    if (p.stock > 0.05) {
      const s = p.stock;
      b.prism([[-0.34, -0.26], [-0.44, -0.44], [-0.44 - s * 0.7, -0.62], [-0.44 - s * 0.86, -0.88], [-0.48 - s, -0.88], [-0.48 - s, -0.3], [-0.4 - s * 0.86, -0.24]], 0.2, { axis: 'x', mat: 'primary', bevel: 0.05 });
      b.box([0.24, 0.62, 0.1], { at: [0, -0.58, -0.52 - s], mat: 'dark', bevel: 0.03, panel: 0 });
      b.mirror(() => b.prism(sample(3, (t) => [-0.62 - s * 0.55 * (t > 0.4 && t < 0.9 ? 1 : 0), t < 0.5 ? -0.36 : -0.56] as const), 0.03, { axis: 'x', at: [0.105, 0, 0], mat: 'secondary', bevel: 0.005, panel: 0 }));
    }
  },
});

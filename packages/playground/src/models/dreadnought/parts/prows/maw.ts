import { PROFILE, definePart, piston, range, squircle, strip } from '#engine';
import { charge } from '../reactors/_fx.ts';
import { NECK, onNeck, root } from './_mount.ts';

export const maw = definePart({
  id: 'prow.maw',
  kind: 'prow',
  name: 'JAWS OF TIAMAT',
  blurb: 'Smiles in combat. There is a small sun behind the teeth.',
  tags: ['alien', 'leviathan'],
  stats: { mass: 70, firepower: 150, armor: 20, power: -90 },
  params: {
    length: range('Jaw length', 1.8, 5, 3),
    girth: range('Jaw girth', 0.8, 1.7, 1.15),
    gape: range('Gape', 12, 60, 34, 1),
    teeth: range('Teeth', 3, 10, 6),
    fang: range('Fang length', 0.5, 2, 1),
    horns: range('Horns', 0, 4, 2),
    neck: NECK,
  },
  build: (b, p) => onNeck(b, p.neck, () => {
    const L = p.length, w = p.girth, hz = 0.95, shell = squircle(2.6, 14);
    root(b, 1.0, 1.1);
    b.cyl(0.4, 0.94, { axis: 'x', at: [0, 0, hz], mat: 'joint', seg: 14, bevel: 0.05, panel: 0 });
    b.pipe(0.34, 0.2, 0.5, { axis: 'z', at: [0, 0, hz + 0.34], mat: 'gold', seg: 12, panel: 0 });
    charge(b, { at: [0, 0, hz + L * 0.4], r: 0.62 * w, min: 0.1 });
    b.muzzle({ at: [0, -0.02, hz + L * 0.74], shot: 'beam', rate: 0.6, size: 3 * w });
    const teeth = (side: 1 | -1, y: number) => b.mirror(() => {
      for (let i = 0; i < p.teeth; i++) {
        const t = (i + 0.6) / p.teeth, x = 0.45 * w * Math.sqrt(Math.max(0.02, 1 - (t * 0.94) ** 3)), f = (i === p.teeth - 1 ? 0.62 : 0.28 + 0.12 * Math.sin(i * 2.4)) * p.fang * w;
        b.cyl(0.085 * w, f, { r2: 0.004, at: [x, y + side * (f / 2 - 0.04), 0.15 + t * L * 0.93], rot: [side > 0 ? 8 : 172, 0, 0], mat: 'white', seg: 5, panel: 0 });
      }
    });
    // Upper jaw: skull with brows, eyes and horns swept back over the bow.
    b.joint('jawTop', { at: [0, 0.12, hz], axis: 'x', min: -60, max: 6, rest: 0, deploy: -p.gape * 0.6, recoil: -7, label: 'Upper jaw' }, () => {
      b.loft(shell, [[-0.2, 0.7, 0.5, 0, 0.3], [0.35, 1.06 * w, 0.98 * w, 0, 0.36 * w], [L * 0.42, 1.12 * w, 0.8 * w, 0, 0.3 * w], [L * 0.78, 0.92 * w, 0.5 * w, 0, 0.2 * w], [L * 0.97, 0.56 * w, 0.3 * w, 0, 0.12 * w], [L * 1.03, 0.2 * w, 0.14 * w, 0, 0.08 * w]], { axis: 'z', mat: 'primary', crease: 46, panel: 0.8 });
      b.loft(PROFILE.hex, [[0.1, 0.22 * w, 0.2, 0, 0.84 * w], [L * 0.45, 0.26 * w, 0.2, 0, 0.7 * w], [L * 0.95, 0.12 * w, 0.1, 0, 0.27 * w]], { axis: 'z', mat: 'trim', panel: 0 });
      b.mirror(() => {
        b.prism([[0.2, 0.42 * w], [L * 0.36, 0.5 * w], [L * 0.5, 0.36 * w], [L * 0.4, 0.62 * w], [0.1, 0.78 * w]], 0.14, { axis: 'x', at: [0.52 * w, 0, 0], rot: [0, 0, 14], mat: 'secondary', bevel: 0.04, panel: 0 });
        b.sphere(0.1 * w, { at: [0.55 * w, 0.38 * w, L * 0.36], squash: [0.5, 0.7, 1.6], mat: 'glow', seg: 8, rows: 5, panel: 0 });
        b.flare({ at: [0.62 * w, 0.4 * w, L * 0.38], r: 0.34, color: 'glow' });
        for (let i = 0; i < p.horns; i++) b.loft(PROFILE.hex, [[0.3, 0.2, 0.2, (0.3 + i * 0.12) * w, 0.6 * w - i * 0.1], [-0.4, 0.16, 0.16, (0.46 + i * 0.16) * w, 0.95 * w - i * 0.16], [-1.1 + i * 0.3, 0.02, 0.02, (0.44 + i * 0.22) * w, 1.45 * w - i * 0.34]], { axis: 'z', mat: 'white', panel: 0, crease: 20 });
      });
      teeth(-1, 0.02);
    });
    b.joint('jawLow', { at: [0, -0.12, hz], axis: 'x', min: -6, max: 60, rest: 0, deploy: p.gape, recoil: 5, label: 'Lower jaw' }, () => {
      b.loft(shell, [[-0.2, 0.66, 0.4, 0, -0.24], [0.3, 0.96 * w, 0.6 * w, 0, -0.26 * w], [L * 0.5, 0.94 * w, 0.46 * w, 0, -0.2 * w], [L * 0.86, 0.62 * w, 0.3 * w, 0, -0.12 * w], [L * 0.98, 0.3 * w, 0.16 * w, 0, -0.04 * w]], { axis: 'z', mat: 'secondary', crease: 46, panel: 0.8 });
      b.mirror(() => strip(b, [L * 0.4, 0.05], { at: [0.485 * w, -0.22 * w, L * 0.36], rot: [0, 90, 0] }));
      teeth(1, -0.06);
    });
    b.mirror(() => piston(b, [0.4, 0.42, 0.5], [0.44, 0.1, hz + 0.3], 0.07));
  }),
});

import { bolts, definePart, hub, lens, range, toggle } from '#engine';
import { sample } from '../weapons/_kit.ts';
import { swivel } from './_turret.ts';

export const rotaryMount = definePart({
  id: 'mount.rotary',
  kind: 'mount',
  name: 'CROWS PARADE',
  blurb: 'Gatling gun off a helicopter door, on a wheelchair motor. Follows whatever twitches.',
  tags: ['vulture', 'bastion', 'gun'],
  stats: { mass: 5, firepower: 26, heat: 12 },
  params: {
    barrels: range('Barrels', 3, 7, 5),
    length: range('Barrel length', 0.7, 2.6, 1.5),
    bore: range('Bore', 0.7, 1.5, 1),
    crate: range('Ammo crate', 0.6, 1.5, 1),
    lamp: toggle('Gunner lamp', true),
  },
  build(b, p) {
    const L = p.length, R = 0.125 * p.bore;
    swivel(b, 0.34, () => {
      b.mirror(() => b.prism([[-0.2, -0.04], [-0.1, 0.34], [0.12, 0.34], [0.2, -0.04]], 0.07, { axis: 'x', at: [0.23, 0, 0], mat: 'joint', bevel: 0.02, panel: 0 }));
      b.joint('elevation', { at: [0, 0.26, 0], axis: 'x', min: -35, max: 20, rest: -32, deploy: 0, aim: 'pitch', label: 'Elevation' }, () => {
        hub(b, 0.13, 0.56);
        // Open receiver: spine tube, motor and a mismatched feed cover.
        b.cyl(0.17, 0.66, { axis: 'z', at: [0, 0.02, 0.06], mat: 'frame', seg: 10, bevel: 0.03, panel: 0 });
        b.prism([[-0.36, 0.1], [-0.28, 0.3], [0.22, 0.26], [0.34, 0.1]], 0.3, { axis: 'x', mat: 'primary', bevel: 0.04 });
        b.cyl(0.13, 0.3, { axis: 'z', at: [-0.2, 0.14, -0.22], mat: 'hazard', seg: 8, bevel: 0.03, panel: 0 });
        b.tube([[0.1, 0.1, -0.3], [0.2, 0.24, -0.52], [0, 0.3, -0.62], [-0.2, 0.24, -0.52], [-0.1, 0.1, -0.3]], 0.03, { mat: 'joint', seg: 5 });
        b.group({ at: [0.42, -0.06, -0.12], scale: p.crate }, () => {
          b.box([0.28, 0.44, 0.52], { mat: 'tertiary', bevel: 0.04 });
          b.box([0.32, 0.08, 0.56], { at: [0, 0.2, 0], mat: 'secondary', bevel: 0.02, panel: 0 });
          b.decal('stripes', [0.4, 0.14], { at: [0.145, -0.08, 0], rot: [0, 90, 0], mat: 'hazard' });
          bolts(b, [[-0.18, 0.08], [0.18, 0.08]], 0.03, { at: [0.14, 0, 0], rot: [0, 90, 0], mat: 'steel' });
        });
        for (const t of sample(5, (k) => k)) b.box([0.08, 0.05, 0.2], { at: [0.4 - t * 0.26, 0.18 + Math.sin(t * Math.PI) * 0.16 - t * 0.06, 0.04], rot: [0, 0, 40 - t * 90], mat: 'gold', bevel: 0.01, panel: 0 });
        b.joint('recoil', { slide: 'z', min: -0.2, max: 0.1, rest: 0, recoil: -0.07, hidden: true }, () => {
          b.joint('barrels', { at: [0, 0.02, 0.38], axis: 'z', fireSpin: 1500, label: 'Barrels' }, () => {
            b.radial(p.barrels, () => b.cyl(Math.min(0.055 * p.bore, (R * 2.7) / p.barrels), L, { axis: 'z', at: [0, R, L / 2], mat: 'steel', seg: 5, panel: 0 }), { axis: 'z' });
            b.cyl(R + 0.08, 0.14, { axis: 'z', at: [0, 0, 0.06], mat: 'secondary', seg: 10, bevel: 0.02, panel: 0 });
            b.cyl(R + 0.07, 0.07, { axis: 'z', at: [0, 0, L * 0.5], mat: 'gold', seg: 10, bevel: 0.01, panel: 0 });
            b.cyl(R + 0.075, 0.12, { axis: 'z', at: [0, 0, L * 0.93], mat: 'joint', seg: 10, bevel: 0.02, panel: 0 });
          });
          for (let i = 0; i < 2; i++) b.muzzle({ at: [0, 0.08, 0.5 + L], shot: 'shell', rate: 8, delay: i * 0.062, size: 0.5, color: 'heat' });
        });
        if (p.lamp) lens(b, 0.12, { at: [-0.24, -0.1, 0.28], color: 'light', mat: 'joint' });
      });
    }, { r: 0.22, foot: 'frame', ring: 'joint' });
  },
});

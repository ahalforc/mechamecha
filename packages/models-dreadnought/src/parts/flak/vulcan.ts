import { definePart, range } from '#engine';
import { ring } from './_mount.ts';

export const vulcan = definePart({
  id: 'flak.vulcan',
  kind: 'flak',
  name: 'WHITE BISHOP',
  blurb: 'Radar in the hat, six barrels in the belly, no human in the loop.',
  tags: ['naval', 'industrial', 'leviathan'],
  stats: { mass: 3, firepower: 6, defense: 14 },
  params: { length: range('Barrel length', 0.4, 1.4, 0.75), barrels: range('Barrels', 3, 6, 5), hat: range('Radome', 0.6, 1.6, 1) },
  build(b, p) {
    ring(b, 0.28);
    b.joint('traverse', { axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Traverse' }, () => {
      b.box([0.42, 0.1, 0.4], { at: [0, 0.15, 0], mat: 'primary', bevel: 0.03, panel: 0 });
      b.mirror(() => {
        b.prism([[-0.14, 0.16], [0.15, 0.16], [0.1, 0.46], [0.02, 0.54], [-0.08, 0.5]], 0.07, { axis: 'x', at: [0.18, 0, 0], mat: 'primary', bevel: 0.018, panel: 0 });
        b.cyl(0.055, 0.03, { axis: 'x', at: [0.225, 0.42, 0.01], seg: 8, mat: 'gold', panel: 0 });
        b.box([0.02, 0.05, 0.1], { at: [0.218, 0.26, -0.01], mat: 'hazard', bevel: 0, panel: 0 });
      });
      b.joint('elevation', { at: [0, 0.42, 0], axis: 'x', min: -85, max: 15, rest: -10, deploy: -24, aim: 'pitch', label: 'Elevation' }, () => {
        const h = 0.34 * p.hat, L = p.length, r = 0.058, w = Math.min(0.028, r * Math.sin(Math.PI / p.barrels) * 0.92);
        b.box([0.24, 0.24, 0.36], { mat: 'frame', bevel: 0.03, panel: 0 });
        // Radome with a scanner window and a tracking eye below it.
        b.lathe([[0.13, 0.1], [0.155, 0.15], [0.155, 0.16 + h * 0.62], [0.11, 0.16 + h * 0.9], [0.01, 0.16 + h]], { at: [0, 0, -0.03], seg: 10, mat: 'white', crease: 50, panel: 0 });
        b.torus(0.157, 0, { at: [0, 0.18, -0.03], seg: 10, band: [0.025, 0.05], mat: 'hazard', panel: 0 });
        b.box([0.14, h * 0.2, 0.04], { at: [0, 0.16 + h * 0.42, 0.11], mat: 'dark', bevel: 0.01, panel: 0 });
        b.box([0.05, h * 0.1, 0.02], { at: [0.03, 0.16 + h * 0.42, 0.135], mat: 'glow', bevel: 0, panel: 0 });
        // Belt-fed drum slung under the breech.
        b.cyl(0.12, 0.2, { axis: 'x', at: [0, -0.14, -0.14], mat: 'gold', seg: 10, bevel: 0.015, panel: 0 });
        b.cyl(0.126, 0.05, { axis: 'x', at: [0, -0.14, -0.14], mat: 'joint', seg: 10, panel: 0 });
        b.pipe(r * 2.1, r * 1.5, 0.12, { axis: 'z', at: [0, 0, 0.22], mat: 'primary', seg: 9, panel: 0 });
        b.joint('spin', { axis: 'z', fireSpin: 1100, hidden: true }, () => {
          b.cyl(r * 0.5, L * 0.9, { axis: 'z', at: [0, 0, L * 0.45 + 0.16], mat: 'dark', seg: 5, panel: 0 });
          b.radial(p.barrels, (i) => {
            b.pipe(w, w * 0.5, L, { axis: 'z', at: [0, r, L / 2 + 0.16], mat: 'steel', seg: 5, panel: 0, bias: i % 2 ? -0.6 : 0.2 });
            b.cyl(w * 0.6, 0.01, { axis: 'z', at: [0, r, L + 0.13], mat: 'dark', seg: 4, bias: -1, panel: 0 });
          }, { axis: 'z' });
          for (const t of [0.45, 0.84]) b.cyl(r * 1.75, 0.045, { axis: 'z', at: [0, 0, L * t + 0.16], mat: 'joint', seg: 8, panel: 0 });
        });
        b.muzzle({ at: [0, 0, L + 0.2], shot: 'shell', rate: 14, delay: b.rand(0, 0.1), size: 0.38, color: 'light' });
      });
    });
  },
});

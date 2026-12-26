import { PROFILE, definePart, greeble, lens, range, squircle, strip } from '#engine';
import { trunnion, turntable } from './_mount.ts';

export const beamTwin = definePart({
  id: 'battery.beam',
  kind: 'battery',
  name: 'TWIN SUNLANCE',
  blurb: 'Two beam tubes that spread a peacock tail of radiators before they fire.',
  tags: ['leviathan', 'alien'],
  stats: { mass: 16, firepower: 48, power: -22 },
  params: {
    length: range('Tube length', 1, 3.6, 2),
    calibre: range('Aperture', 0.6, 1.6, 1),
    vanes: range('Cooling vanes', 0, 6, 4),
    vane: range('Vane height', 0.5, 1.8, 1.1),
    spread: range('Tube spacing', 0.7, 1.5, 1),
  },
  build(b, p) {
    const L = p.length, r = 0.15 * p.calibre, x = 0.36 * p.spread + (r - 0.15), w = x * 2 + 0.75;
    turntable(b, 0.78, () => {
      // Low rounded house, open at the front so the tubes read as separate guns.
      b.loft(squircle(3.2, 14), [[-1.0, w * 0.7, 0.42, 0, 0.6], [-0.7, w, 0.66, 0, 0.62], [0.15, w * 1.02, 0.7, 0, 0.62], [0.55, w * 0.86, 0.44, 0, 0.54]], { axis: 'z', mat: 'primary', crease: 42, panel: 1.2 });
      b.loft(squircle(3.2, 14), [[-0.36, w * 1.08, 0.78, 0, 0.62], [-0.2, w * 1.08, 0.78, 0, 0.62]], { axis: 'z', mat: 'trim', panel: 0 });
      greeble(b, [w * 0.6, 0.4], { at: [0, 0.94, -0.56], rot: [-84, 0, 0], unit: 0.16, height: 0.12, density: 0.8 });
      b.mirror((s) => {
        for (let i = 0; i < p.vanes; i++) {
          // Stacked when stowed, fanned out like a tail in combat.
          b.joint(`vane${s}${i}`, { at: [0.12, 0.78, -0.62 - i * 0.07], axis: 'z', min: -110, max: 0, rest: -4 - i * 4, deploy: -14 - i * (84 / Math.max(1, p.vanes - 1)), hidden: true }, () => {
            b.prism([[-0.1, 0], [0.1, 0], [0.17, p.vane * 0.8], [0.06, p.vane], [-0.12, p.vane * 0.86]], 0.05, { mat: i % 2 ? 'steel' : 'white', bevel: 0.015, panel: 0 });
            b.box([0.05, p.vane * 0.55, 0.07], { at: [0.02, p.vane * 0.5, 0], mat: 'heat', bevel: 0, panel: 0 });
          });
        }
      });
      trunnion(b, [0, 0.6, 0.3], {}, () => {
        b.cyl(0.26, w * 0.8, { axis: 'x', mat: 'joint', seg: 12, bevel: 0.04, panel: 0 });
        b.mirror((s) => {
          b.joint(`recoil${s}`, { at: [x, 0, 0], slide: 'z', min: -0.3, max: 0, recoil: -0.18, hidden: true }, () => {
            b.loft(PROFILE.oct, [[-0.1, r * 3.0, r * 3.0], [L * 0.1, r * 3.3, r * 3.3], [L * 0.42, r * 2.9, r * 2.9], [L * 0.46, r * 2.2, r * 2.2]], { axis: 'z', mat: 'primary', panel: 1 });
            strip(b, [L * 0.26, 0.05], { at: [r * 1.55, 0, L * 0.24], rot: [0, 90, 0] });
            b.pipe(r * 0.9, r * 0.5, L * 0.6, { axis: 'z', at: [0, 0, L * 0.7], mat: 'steel', seg: 10 });
            for (let i = 0; i < 3; i++) b.torus(r * 1.15, r * 0.24, { axis: 'z', at: [0, 0, L * (0.54 + i * 0.13)], seg: 12, tube: 4, mat: 'gold', panel: 0 });
            b.pipe(r * 1.5, r * 0.8, L * 0.1, { axis: 'z', at: [0, 0, L * 0.95], mat: 'frame', seg: 10, panel: 0, flare: 1.12 });
            lens(b, r * 0.95, { at: [0, 0, L * 0.985], flare: false });
            b.muzzle({ at: [0, 0, L + 0.05], shot: 'beam', rate: 0.8, delay: s === 'L' ? 0 : 0.35, size: 1.4 * p.calibre });
          });
        });
      });
    });
  },
});

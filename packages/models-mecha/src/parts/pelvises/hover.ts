import { PROFILE, choice, definePart, range, strip, vent } from '#engine';
import { shell } from '../torsos/_shapes.ts';
import { waist } from './_waist.ts';

export const hoverPelvis = definePart({
  id: 'pelvis.hover',
  kind: 'pelvis',
  name: 'CATHEDRAL SKIRT',
  blurb: 'Lift fans under an armoured gown, no legs. It does not walk toward you, it arrives.',
  tags: ['seraph', 'oni'],
  stats: { mass: 16, armor: 20, thrust: 60, mobility: 12, power: -20 },
  params: {
    height: range('Gown length', 0.7, 1.4, 1),
    flare: range('Gown flare', 0.7, 1.4, 1),
    fans: choice('Lift fans', ['4', '3', '6'], '4'),
    size: range('Fan size', 0.7, 1.3, 1),
    panels: range('Gown panels', 5, 11, 8, 1),
    glow: range('Lift fire', 0.3, 2, 1),
  },
  build(b, p) {
    const H = 2.55 * p.height, R = 1.3 * p.flare, fans = +p.fans;
    waist(b, () => {
      b.cyl(0.36, 0.2, { at: [0, 0, 0], mat: 'joint', seg: 14, bevel: 0.03, panel: 0 });
      // Corset and hip yoke.
      b.loft(PROFILE.oct, [[0.0, 0.74, 0.66], [-0.3, 1.06, 0.92], [-0.62, 1.3, 1.2], [-H * 0.8, 1.2 * p.flare, 1.2 * p.flare]], { mat: 'frame' });
      b.prism([[-0.4, 0.04], [0.4, 0.04], [0.62, -0.26], [0.18, -0.5], [0, -0.94], [-0.18, -0.5], [-0.62, -0.26]], 0.2, { at: [0, 0, 0.5], rot: [-8, 0, 0], mat: 'white', bevel: 0.05 });
      b.prism([[-0.14, -0.1], [0.14, -0.1], [0.16, -0.3], [0, -0.7], [-0.16, -0.3]], 0.28, { at: [0, 0, 0.52], rot: [-8, 0, 0], mat: 'gold', bevel: 0.04, panel: 0 });

      // Gown: alternating long and short panels, all hinged at the hip.
      const n = p.panels, step = 360 / n, r0 = 0.62;
      for (let i = 0; i < n; i++) {
        const long = i % 2 === 0, turn = i * step + (n % 2 ? 0 : step / 2);
        b.group({ rot: [0, turn, 0] }, () => {
          b.joint(`gown${i}`, { at: [0, -0.32, r0], axis: 'x', min: -60, max: 12, rest: -3, deploy: -12, sway: [1.2, 0.2, (i * 2) / n], hidden: i > 0, label: 'Gown flare' }, () => {
            const h = (long ? H * 0.82 : H * 0.6) - 0.2, r1 = long ? R : R * 0.86;
            shell(b, r0, r1, 0, -h, { at: [0, 0, -r0 + (long ? 0.03 : -0.02)], arc: step * (long ? 1.02 : 0.9), seg: 4, t: 0.08, belly: -0.14, dip: 0.22, mat: long ? 'primary' : 'secondary', circuit: long ? 0.8 : 0, panel: 0.8 });
            shell(b, r1 + 0.02, r1 + 0.03, -h + 0.13, -h - 0.02, { at: [0, 0, -r0 + 0.03], arc: step * 0.98, seg: 4, t: 0.08, dip: 0.22, mat: long ? 'gold' : 'trim', panel: 0 });
            if (long) strip(b, [0.05, h * 0.36], { at: [0, -h * 0.55, (r1 - r0) * 0.44], rot: [-24 * p.flare, 0, 0] });
          });
        });
      }

      // Ducted fans on flying buttresses, clear of the hem even when the gown flares.
      const r = (fans > 4 ? 0.42 : 0.55) * p.size, pod = R + r * 1.2 + 0.26, y = -H * 0.64, inner = pod - r * 1.24;
      b.radial(fans, (i) => {
        b.prism([[0.5, y + 1.0], [0.84, y + 0.98], [inner - 0.16, y + 0.36], [inner, y + 0.13], [inner, y - 0.09], [inner - 0.2, y - 0.07], [0.86, y + 0.42], [0.5, y + 0.4]], 0.2, { axis: 'x', mat: 'primary', bevel: 0.04, panel: 0.6 });
        b.prism([[0.8, y + 0.88], [inner - 0.24, y + 0.32], [inner - 0.26, y + 0.12], [0.84, y + 0.6]], 0.26, { axis: 'x', mat: 'frame', bevel: 0.02, panel: 0 });
        b.prism([[inner - 0.3, y + 0.38], [inner - 0.02, y + 0.2], [inner - 0.1, y + 0.72]], 0.08, { axis: 'x', mat: 'gold', bevel: 0.02, panel: 0 });
        // Fork that holds the duct by its trunnions.
        b.mirror(() => {
          b.tube([[0.04, y + 0.02, inner - 0.04], [r * 0.8, y + 0.02, inner + r * 0.18], [r * 1.24 + 0.05, y + 0.01, pod - r * 0.5], [r * 1.24 + 0.05, y, pod]], 0.055, { mat: 'joint', seg: 6, panel: 0 });
          b.cyl(0.1, 0.14, { axis: 'x', at: [r * 1.24 + 0.03, y, pod], mat: 'gold', seg: 8, bevel: 0.02, panel: 0 });
        });
        b.joint(`pod${i}`, { at: [0, y, pod], axis: 'x', min: -25, max: 25, rest: 5, deploy: 14, sway: [3, 0.23, i / fans], hidden: i > 0, label: 'Fan gimbal' }, () => {
          b.lathe([[r, -0.19], [r * 1.06, -0.19], [r * 1.17, -0.12], [r * 1.22, 0.02], [r * 1.13, 0.14], [r, 0.17]], { closed: true, seg: 16, mat: 'secondary', crease: 50, panel: 0.7 });
          b.lathe([[r * 0.96, -0.19], [r * 1.01, -0.19], [r * 1.01, 0.18], [r * 0.93, 0.08]], { closed: true, seg: 16, mat: 'dark', panel: 0 });
          b.torus(r * 1.02, 0.035, { at: [0, 0.17, 0], seg: 16, tube: 4, mat: 'dark', panel: 0 });
          b.torus(r * 1.0, 0.03, { at: [0, -0.19, 0], seg: 16, tube: 4, mat: 'heat', panel: 0 });
          // Prow plate on the outside, so the pod has a front.
          b.prism([[r * 1.06, 0.17], [r * 1.3 + 0.12, 0.05], [r * 1.3 + 0.06, -0.1], [r * 1.06, -0.16]], r * 0.8, { axis: 'x', mat: 'primary', bevel: 0.04, panel: 0 });
          b.prism([[r * 1.2, 0.12], [r * 1.3 + 0.26, 0.03], [r * 1.3 + 0.04, -0.07]], r * 0.22, { axis: 'x', mat: 'gold', bevel: 0.02, panel: 0 });
          b.joint(`fan${i}`, { at: [0, 0.07, 0], axis: 'y', spin: i % 2 ? 700 : -700, hidden: true }, () => {
            b.radial(7, () => b.box([0.17 * p.size, 0.02, r * 0.78], { at: [0, 0, r * 0.5], rot: [0, 0, 30], mat: 'white', bevel: 0, panel: 0 }));
          });
          b.lathe([[0.12 * p.size, 0.02], [0.12 * p.size, 0.14], [0.02, 0.24]], { seg: 8, mat: 'gold', panel: 0 });
          // Guide vanes: three struts over the intake, a ring of stators under it.
          b.radial(3, () => b.box([0.035, 0.05, r * 0.94], { at: [0, 0.155, r * 0.52], mat: 'gold', bevel: 0.01, panel: 0 }));
          b.radial(6, () => b.box([0.025, 0.15, r * 0.8], { at: [0, -0.14, r * 0.52], rot: [0, 0, 16], mat: 'joint', bevel: 0, panel: 0 }));
          b.cyl(r * 0.94, 0.03, { at: [0, -0.04, 0], seg: 14, mat: 'dark', panel: 0 });
          b.flame({ at: [0, -0.12, 0], rot: [-90, 0, 0], r: r * 0.7, len: 0.9 * p.glow, always: true });
        });
      }, { start: fans === 4 ? 45 : fans === 3 ? 60 : 30 });

      // Main lift well under the gown.
      b.cyl(0.62 * p.flare, 0.2, { at: [0, -H * 0.8, 0], r2: 0.5, mat: 'joint', seg: 14, panel: 0 });
      b.cyl(0.5 * p.flare, 0.06, { at: [0, -H * 0.8 - 0.1, 0], mat: 'heat', seg: 14, panel: 0 });
      b.flame({ at: [0, -H * 0.8, 0], rot: [-90, 0, 0], r: 0.52 * p.flare, len: 1.5 * p.glow, always: true });
      // Trailing static wicks are the only thing that touches the ground.
      b.radial(4, () => {
        b.tube([[0, -H * 0.76, 0.46], [0, -H * 0.94, 0.54], [0, -H - 0.42, 0.44]], 0.02, { mat: 'steel', seg: 4, panel: 0 });
        b.sphere(0.045, { at: [0, -H - 0.42, 0.44], mat: 'gold', seg: 6, rows: 4, panel: 0 });
      });
      vent(b, [0.5, 0.3], { at: [0, -0.3, -0.56], rot: [6, 180, 0], slats: 3 });
      b.mirror((s) => b.socket(`hip.${s}`, { at: [0.66, -0.24, 0], accepts: 'hip', label: `Side skirt ${s}` }));
      b.socket('tail', { at: [0, -0.36, -0.58], accepts: 'tail', label: 'Tail', trails: true });
    }, { pitch: 6 });
  },
});

import { bolts, choice, definePart, lens, range, toggle } from '#engine';
import { shell } from '../arms/_shapes.ts';

export const lampKnee = definePart({
  id: 'knee.lamp',
  kind: 'knee',
  name: 'PATHFINDER',
  blurb: 'Lights the ground ahead, or listens to it.',
  tags: ['vulture', 'seraph'],
  stats: { mass: 0.5, sensors: 14 },
  params: {
    kind: choice('Unit', ['floodlight', 'sensor cluster'], 'floodlight'),
    size: range('Size', 0.7, 1.7, 1.1),
    visor: toggle('Hood', true),
  },
  build(b, p) {
    const k = p.size;
    b.box([0.28, 0.3, 0.14], { mat: 'frame', bevel: 0.04 });
    b.joint('lamp', { at: [0, 0.02, 0.08], axis: 'y', min: -60, max: 60, rest: 0, sway: [13, 0.11, 0], label: 'Lamp sweep' }, () => {
      b.group({ scale: k, at: [0, 0, 0.04] }, () => {
        if (p.kind === 'floodlight') {
          b.lathe([[0.1, -0.02], [0.2, 0.08], [0.25, 0.24], [0.25, 0.3], [0.2, 0.3], [0.17, 0.18]], { axis: 'z', seg: 14, mat: 'primary', panel: 0 });
          b.cyl(0.19, 0.03, { axis: 'z', at: [0, 0, 0.23], seg: 14, mat: 'light', panel: 0 });
          b.torus(0.23, 0.03, { axis: 'z', at: [0, 0, 0.3], seg: 16, tube: 4, mat: 'gold', panel: 0 });
          b.flare({ at: [0, 0, 0.32], r: 0.28 * k, color: 'light' });
          for (const x of [-0.07, 0.07]) b.box([0.025, 0.42, 0.03], { at: [x, 0, 0.34], mat: 'dark', bevel: 0, panel: 0 });
        } else {
          b.box([0.44, 0.36, 0.24], { at: [0, 0, 0.12], mat: 'primary', bevel: 0.06 });
          lens(b, 0.13, { at: [-0.08, 0.03, 0.26], color: 'glow' });
          lens(b, 0.07, { at: [0.12, 0.08, 0.26], color: 'heat', flare: false });
          lens(b, 0.055, { at: [0.12, -0.08, 0.26], color: 'light', flare: false });
          b.cyl(0.02, 0.62, { at: [0.2, 0.34, 0.06], rot: [-14, 0, -12], mat: 'steel', seg: 5, panel: 0 });
          bolts(b, [[-0.18, -0.13], [0.02, -0.14]], 0.025, { at: [0, 0, 0.245], mat: 'dark' });
        }
        if (p.visor) shell(b, (u, v) => { const a = 0.35 + u * 2.44, r = 0.31; return [Math.cos(a) * r, Math.sin(a) * r * 0.94 + 0.02, 0.06 + v * (0.34 + 0.12 * Math.sin(u * Math.PI))]; }, 0.045, { mat: 'secondary', nu: 7, nv: 2, panel: 0 });
      });
    });
  },
});

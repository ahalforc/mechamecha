import { definePart, lens, ngon, range, toggle } from '#engine';
import { neck } from '../_rig.ts';
import { line, ports } from '../_shapes.ts';

export const bulwarkBridge = definePart({
  id: 'bridge.bulwark',
  kind: 'bridge',
  name: 'LID',
  blurb: 'Six sides, one window all the way around, and a roof thick enough to fall on.',
  tags: ['bulwark'],
  stats: { mass: 4, armor: 14, sensors: 14 },
  params: { width: range('Width', 0.8, 1.5, 1), roof: range('Roof', 0.6, 1.6, 1), eye: toggle('Search eye', true), lines: toggle('Edge lines', true) },
  build(b, p) {
    const w = p.width, r = p.roof, hex = ngon(6, 0);
    neck(b, 1, () => {
      b.cyl(0.3, 0.18, { at: [0, 0.05, 0], mat: 'joint', seg: 16, panel: 0 });
      b.loft(hex, [[0.12, 0.8 * w, 0.72], [0.22, 1.04 * w, 0.92]], { mat: 'secondary' });
      b.loft(hex, [[0.22, 0.98 * w, 0.86], [0.38, 1.0 * w, 0.88]], { mat: 'glass', panel: 0 });
      ports(b, 0.44 * w, 5, { at: [0, 0.3, 0.39] });
      b.loft(hex, [[0.38, 1.12 * w, 0.98], [0.42 + 0.06 * r, 1.14 * w, 1.0], [0.44 + 0.18 * r, 0.76 * w, 0.66]], { mat: 'primary' });
      if (p.lines) b.loft(hex, [[0.365, 1.15 * w, 1.01], [0.4, 1.15 * w, 1.01]], { mat: 'trim', panel: 0 });
      b.mirror(() => { b.box([0.1, 0.28, 0.42], { at: [0.56 * w, 0.28, -0.08], mat: 'secondary', bevel: 0.03 }); line(b, [0.5 * w, 0.2], [0.62 * w, 0.2], 0.14, {}); });
      if (p.eye) { b.box([0.2, 0.14, 0.16], { at: [0.24 * w, 0.52 + 0.16 * r, 0.1], mat: 'frame', bevel: 0.03, panel: 0 }); lens(b, 0.055, { at: [0.24 * w, 0.52 + 0.16 * r, 0.19] }); }
      b.cyl(0.035, 0.34, { at: [-0.28 * w, 0.56 + 0.16 * r, -0.12], mat: 'steel', seg: 6, panel: 0 });
    });
  },
});

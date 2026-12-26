import { definePart, nozzle, range, squircle, strip } from '#engine';
import { spine } from '../_shapes.ts';

export const vanePack = definePart({
  id: 'pack.vane', kind: 'pack', name: 'SECOND SPINE', blurb: 'Grips the first one. The wings grow out of the gaps.',
  tags: ['strix', 'moroi'], stats: { mass: 1, thrust: 28, mobility: 8 },
  params: { size: range('Size', 0.8, 1.4, 1), bones: range('Vertebrae', 3, 8, 5, 1), hook: range('Tail', 0, 1.6, 0.8) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.loft(squircle(2.1, 16), [[-0.7, 0.16, 0.14, 0, -0.1], [-0.3, 0.34, 0.3, 0, -0.16], [0.16, 0.56, 0.36, 0, -0.18], [0.46, 0.4, 0.24, 0, -0.12], [0.6, 0.14, 0.1, 0, -0.06]], { mat: 'primary', crease: 60, panel: 0 });
      spine(b, [[0, 0.5, -0.26, 0.07], [0, 0.0, -0.4, 0.08], [0, -0.6, -0.26, 0.06], [0, -0.7 - 0.7 * p.hook, -0.4 - 0.4 * p.hook, 0.03]], p.bones + 2, { mat: 'white', spike: 0.12 });
      b.mirror((s) => {
        nozzle(b, 0.1, 0.22, { at: [0.17, -0.38, -0.2], rot: [-58, 8, 0], flame: 1.9, seg: 10 });
        strip(b, [0.03, 0.22], { at: [0.17, 0.12, -0.33], rot: [0, 154, 0] });
        b.sphere(0.13, { at: [0.33, 0.24, -0.18], mat: 'joint', seg: 10, rows: 6, panel: 0 });
        b.socket(`wing.${s}`, { at: [0.4, 0.24, -0.2], accepts: 'wing', label: `Wing ${s}`, default: 'wing.dart' });
      });
    });
  },
});

import { definePart, range, squircle, strip, toggle } from '#engine';
import { waist } from './_waist.ts';

export const wraithPelvis = definePart({
  id: 'pelvis.wraith',
  kind: 'pelvis',
  name: 'HOURGLASS',
  blurb: 'Two shells and a hinge. Turns further than anything with a spine should.',
  tags: ['wraith'],
  stats: { mass: 2, armor: 5, mobility: 15 },
  params: {
    width: range('Hip width', 0.8, 1.3, 1),
    crest: range('Hip crest', 0, 1.6, 1),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const w = p.width, soft = squircle(2.4, 18);
    waist(b, () => {
      b.cyl(0.29, 0.16, { mat: 'joint', seg: 16, bevel: 0.03, panel: 0 });
      b.loft(soft, [[0.06, 0.66, 0.48], [-0.2, 0.96 * w, 0.62], [-0.5, 0.98 * w, 0.64], [-0.8, 0.48, 0.5], [-0.98, 0.2, 0.28]], { mat: 'dark', crease: 60, panel: 0 });
      b.mirror(() => {
        // Iliac shell: high on the side, a point in the middle.
        b.group({ at: [0.02, -0.3, 0.3], rot: [4, 32, 0] }, () => {
          b.prism([[0, 0.1], [0.26 * w, 0.28], [0.52 * w, 0.42 + 0.14 * p.crest], [0.5 * w, 0.14], [0.2, -0.2], [0, -0.62]], 0.1, { mat: 'primary', bevel: 0.035, panel: 0 });
          if (p.seams) strip(b, [0.34, 0.025], { at: [0.22 * w, 0.02, 0.056], rot: [0, 0, 48] });
        });
        b.group({ at: [0.24 * w, -0.34, -0.3], rot: [0, 160, 0] }, () => b.prism([[-0.24, 0.24], [0.2, 0.3], [0.2, -0.06], [0.06, -0.42], [-0.2, -0.1]], 0.1, { mat: 'primary', bevel: 0.035, panel: 0 }));
        b.cyl(0.24, 0.24, { axis: 'x', at: [0.48 * w, -0.52, 0], mat: 'joint', seg: 16, bevel: 0.04, panel: 0 });
      });
      b.mirror((s) => b.socket(`leg.${s}`, { at: [0.56 * w, -0.52, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.wraith', optional: false }));
      b.mirror((s) => b.socket(`hip.${s}`, { at: [0.62 * w, -0.1, -0.02], accepts: 'hip', label: `Side skirt ${s}` }));
      b.socket('tail', { at: [0, -0.3, -0.34], accepts: 'tail', label: 'Tail', trails: true });
    });
  },
});

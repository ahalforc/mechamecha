import { definePart, hub, range, strip, symmetric, toggle, type V2 } from '#engine';
import { sweep } from '../torsos/_shapes.ts';
import { waist } from './_waist.ts';

const KEEL: V2[] = symmetric([[0.2, -0.5], [0.5, -0.2], [0.44, 0.2], [0, 0.5]]);

export const ravagerPelvis = definePart({
  id: 'pelvis.ravager',
  kind: 'pelvis',
  name: 'WISHBONE',
  blurb: 'A thorn with two hinges. Pull on both ends and only one of you gets the wish.',
  tags: ['ravager'],
  stats: { mass: 3, armor: 7, mobility: 14 },
  params: {
    width: range('Hip width', 0.85, 1.35, 1.08),
    thorn: range('Front thorn', 0.3, 1.8, 1),
    blades: range('Side blades', 0, 1.8, 1),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const w = p.width, h = p.thorn;
    waist(b, () => {
      b.cyl(0.26, 0.2, { mat: 'joint', seg: 12, bevel: 0.03, panel: 0 });
      b.loft(KEEL, [[0.04, 0.56, 0.5], [-0.28, 0.8 * w, 0.66], [-0.6, 0.56 * w, 0.52], [-0.9, 0.16, 0.24]], { mat: 'frame', crease: 28 });
      b.mirror(() => {
        b.group({ at: [0, -0.3, 0.3], rot: [8, 34, 0] }, () => {
          b.prism([[0, 0.26], [0.42 * w, 0.34], [0.38 * w, 0.02], [0.1, -0.4 - 0.2 * h], [0, -0.5 - 0.5 * h]], 0.14, { mat: 'primary', bevel: 0.045, panel: 0 });
          if (p.seams) strip(b, [0.3, 0.035], { at: [0.18, 0.1, 0.075], rot: [0, 0, 14] });
        });
        sweep(b, [[0.12, -0.24, -0.3, 0.1, 0.12], [0.2, -0.5, -0.54, 0.07, 0.1], [0.18, -0.96, -0.62, 0.006]], { mat: 'secondary', seg: 4, k: 1 });
        // Hip bones: struts that reach out to the leg.
        sweep(b, [[0.16, -0.24, 0.04, 0.14], [0.42 * w, -0.34, 0.06, 0.13], [0.64 * w, -0.52, 0, 0.12]], { mat: 'joint', seg: 8 });
        hub(b, 0.23, 0.3, { at: [0.58 * w, -0.52, 0], cap: 'tertiary' });
      });
      b.mirror((s) => {
        if (p.blades > 0.05) b.joint(`flank${s}`, { at: [0.46 * w, -0.12, -0.06], axis: 'z', min: -10, max: 70, rest: 24, deploy: 38, sway: [1.6, 0.34, 0.1], hidden: true }, () => {
          const l = p.blades;
          b.prism([[-0.2, 0.14], [0.18, 0.2], [0.24, -0.14], [0.02, -0.96 * l], [-0.18, -0.3 * l]], 0.08, { axis: 'x', at: [0.1, 0, 0], rot: [8, 0, 0], mat: 'primary', bevel: 0.03, panel: 0 });
          b.prism([[-0.02, 0.04], [0.1, 0.06], [0.12, -0.12], [0.02, -0.6 * l], [-0.06, -0.2 * l]], 0.11, { axis: 'x', at: [0.1, 0, 0], rot: [8, 0, 0], mat: 'tertiary', bevel: 0.015, panel: 0 });
        });
        b.socket(`leg.${s}`, { at: [0.72 * w, -0.52, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.ravager', optional: false });
      });
      b.mirror((s) => b.socket(`hip.${s}`, { at: [0.8 * w, -0.2, -0.04], accepts: 'hip', label: `Side skirt ${s}` }));
      b.socket('tail', { at: [0, -0.28, -0.36], accepts: 'tail', label: 'Tail', trails: true });
    });
  },
});

import { PROFILE, definePart, range, strip, toggle } from '#engine';
import { waist } from './_waist.ts';

export const fenrirPelvis = definePart({
  id: 'pelvis.fenrir',
  kind: 'pelvis',
  name: 'GLEIPNIR',
  blurb: 'High-cut hips that leave the legs all the room they want. The name is that of the leash that broke.',
  tags: ['fenrir', 'wraith'],
  stats: { mass: 4, armor: 9, mobility: 11 },
  params: {
    width: range('Hip width', 0.85, 1.35, 1),
    tassets: range('Side blades', 0, 2, 1),
    tails: range('Rear blades', 0, 2, 1),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const w = p.width;
    waist(b, () => {
      b.cyl(0.32, 0.2, { mat: 'joint', seg: 14, bevel: 0.03, panel: 0 });
      b.loft(PROFILE.oct, [[0.02, 0.72, 0.58], [-0.24, 0.98 * w, 0.7], [-0.52, 0.8 * w, 0.62], [-0.84, 0.34, 0.42], [-1.04, 0.16, 0.22]], { mat: 'frame' });
      // Front: a long V, two facets with a keel between.
      b.mirror(() => b.group({ at: [0, -0.36, 0.36], rot: [6, 26, 0] }, () => {
        b.prism([[0, 0.34], [0.3 * w, 0.44], [0.46 * w, 0.3], [0.24, -0.24], [0, -0.74]], 0.16, { mat: 'primary', bevel: 0.05, panel: 0 });
        if (p.seams) strip(b, [0.4, 0.03], { at: [0.21, 0.03, 0.085], rot: [0, 0, 58] });
      }));
      b.prism([[0, 0.36], [0.12, 0.2], [0.1, -0.1], [0, -0.44], [-0.1, -0.1], [-0.12, 0.2]], 0.2, { at: [0, -0.34, 0.44], rot: [6, 0, 0], mat: 'tertiary', bevel: 0.04, panel: 0 });
      b.mirror((s) => {
        b.cyl(0.25, 0.3, { axis: 'x', at: [0.52 * w, -0.52, 0], mat: 'joint', seg: 12, bevel: 0.04, panel: 0 });
        b.prism([[0.28 * w, 0.0], [0.62 * w, 0.1], [0.72 * w, -0.1], [0.5 * w, -0.3]], 0.62, { mat: 'secondary', bevel: 0.06, panel: 0 });
        if (p.tassets > 0.05) b.joint(`tasset${s}`, { at: [0.6 * w, -0.04, 0.12], axis: 'z', min: -10, max: 60, rest: 16, deploy: 26, sway: [1.4, 0.3, 0.1], hidden: true }, () => {
          const h = p.tassets;
          b.prism([[-0.24, 0.12], [0.2, 0.16], [0.26, -0.24], [0.02, -0.92 * h - 0.1], [-0.2, -0.4 * h]], 0.09, { axis: 'x', at: [0.12, 0, 0], mat: 'primary', bevel: 0.035, panel: 0.6 });
          b.prism([[-0.12, 0.02], [0.12, 0.04], [0.14, -0.2], [0.02, -0.6 * h], [-0.1, -0.26]], 0.12, { axis: 'x', at: [0.12, 0, 0], mat: 'tertiary', bevel: 0.02, panel: 0 });
        });
        if (p.tails > 0.05) b.joint(`rear${s}`, { at: [0.26 * w, -0.16, -0.36], axis: 'x', min: -20, max: 60, rest: 14, deploy: 30, sway: [2, 0.26, 0.2], hidden: true }, () => {
          const h = p.tails;
          b.group({ rot: [0, -10, 5] }, () => {
            b.prism([[-0.18, 0.1], [0.2, 0.14], [0.26, -0.3], [0.1, -1.26 * h - 0.1], [-0.08, -0.66 * h]], 0.09, { mat: 'primary', bevel: 0.035, panel: 0.6 });
            b.prism([[-0.08, -0.06], [0.1, -0.04], [0.12, -0.3], [0.06, -0.86 * h], [-0.04, -0.5 * h]], 0.13, { mat: 'secondary', bevel: 0.02, panel: 0 });
          });
        });
      });
      b.mirror((s) => b.socket(`leg.${s}`, { at: [0.62 * w, -0.52, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.fenrir', optional: false }));
      b.mirror((s) => b.socket(`hip.${s}`, { at: [0.74 * w, -0.16, -0.06], accepts: 'hip', label: `Side skirt ${s}` }));
      b.socket('tail', { at: [0, -0.32, -0.4], accepts: 'tail', label: 'Tail', trails: true });
    });
  },
});

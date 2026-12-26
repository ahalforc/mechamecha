import { definePart, hub, lens, range, strip, toggle } from '#engine';
import { cone } from '../reactors/_fx.ts';
import { hinge, sideMount } from './_arm.ts';

export const inspector = definePart({
  id: 'arm.inspector',
  kind: 'arm',
  name: 'SURGEON BOOM',
  blurb: 'Folds flat for transit, reaches everywhere, sees everything, judges the welds.',
  tags: ['leviathan', 'naval', 'cathedral', 'alien'],
  stats: { mass: 9, utility: 22, sensors: 16 },
  params: {
    upper: range('First boom', 1.4, 4, 2.7),
    fore: range('Second boom', 1.2, 4, 2.5),
    girth: range('Tube girth', 0.7, 1.6, 1),
    fold: range('Rest fold', 40, 158, 104, 1),
    lamp: toggle('Work lamp', true),
  },
  build(b, p) {
    const U = p.upper, F = p.fore, r = 0.13 * p.girth;
    const tube = (L: number, sleeve: 'white' | 'steel') => {
      b.cyl(r, L, { at: [0, -L / 2, 0], mat: sleeve, seg: 10, panel: 0.6 });
      for (const t of [0.12, 0.5, 0.88]) b.cyl(r * 1.24, 0.1, { at: [0, -L * t, 0], mat: t === 0.5 ? 'gold' : 'frame', seg: 10, bevel: 0.02, panel: 0 });
      b.cyl(r * 0.24, L * 0.8, { at: [r * 1.15, -L * 0.5, 0], mat: 'dark', seg: 5, panel: 0 });
    };
    sideMount(b, { size: 0.8, out: 0.6, yaw: 100, deploy: 26 }, () => {
      hinge(b, 'armShoulder', [0, -0.3, 0], { min: -165, max: 60, rest: -116, deploy: -70 }, () => {
        hub(b, r * 1.9, 0.5 * p.girth);
        tube(U, 'white');
        b.decal('code', [0.7, 0.22], { at: [r * 1.03, -U * 0.32, 0], rot: [0, 90, 90], mat: 'hazard' });
        // Second boom folds back beside the first, so it is offset sideways.
        hinge(b, 'armElbow', [r * 2.5, -U, 0], { min: -160, max: 160, rest: p.fold, deploy: p.fold * 0.3, sway: [0.6, 0.09, 0.2] }, () => {
          hub(b, r * 1.55, r * 4.6, { at: [-r * 1.25, 0, 0] });
          tube(F, 'steel');
          strip(b, [0.045, F * 0.3], { at: [0, -F * 0.3, r * 1.02] });
          hinge(b, 'armWrist', [0, -F, 0], { min: -120, max: 120, rest: -58, deploy: -50, sway: [6, 0.13, 0.6] }, () => {
            hub(b, r * 1.4, r * 3);
            b.box([r * 2.6, 0.24, r * 2.8], { at: [0, -0.16, 0], mat: 'white', bevel: 0.03, panel: 0 });
            // Stereo camera eyes beside the tool, with a work lamp above.
            b.mirror(() => lens(b, 0.085, { at: [r * 1.9, -0.2, r * 0.6], rot: [90, 0, 0], flare: false, color: 'glow', mat: 'frame' }));
            b.box([r * 5, 0.1, r * 1.3], { at: [0, -0.12, r * 0.6], mat: 'frame', bevel: 0.02, panel: 0 });
            if (p.lamp) { b.box([0.05, 0.05, r * 1.8], { at: [0, -0.14, r * 1.5], mat: 'frame', bevel: 0, panel: 0 }); b.cyl(0.09, 0.12, { r2: 0.05, at: [0, -0.2, r * 2.2], mat: 'light', seg: 8, panel: 0 }); cone(b, { at: [0, -0.26, r * 2.2], rot: [90, 0, 0], r: 0.6, len: 2.2, min: 0.35 }); }
            b.socket('tool', { at: [0, -0.28, 0], accepts: 'tool', label: 'Boom tool', default: { part: 'tool.torch', params: { size: 0.8 } } });
          });
        });
      });
    });
  },
});

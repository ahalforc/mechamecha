import { antenna, choice, definePart, hose, lens, range, toggle } from '#engine';
import { neck } from './_neck.ts';

export const periscopeHead = definePart({
  id: 'head.periscope',
  kind: 'head',
  name: 'PERISCOPE',
  blurb: 'A camera on a turntable, for machines whose designers did not see the point of a face.',
  tags: ['goliath', 'vulture'],
  stats: { mass: 1, sensors: 26, armor: 2 },
  params: {
    size: range('Size', 0.7, 1.5, 1),
    lift: range('Mast', 0, 1.4, 0.2),
    lenses: choice('Lenses', ['one', 'two', 'three'], 'two'),
    hood: toggle('Hood', true),
    whip: range('Whip aerial', 0, 2, 1),
  },
  build(b, p) {
    neck(b, p.size, () => {
      const y = 0.18 + p.lift * 0.5;
      b.cyl(0.3, 0.12, { at: [0, 0.03, 0], mat: 'joint', seg: 16, bevel: 0.03, panel: 0 });
      b.cyl(0.15, y, { at: [0, y / 2, 0], mat: 'frame', seg: 12, panel: 0 });
      if (p.lift > 0.3) hose(b, [0.14, 0.06, -0.1], [0.12, y, -0.14], [0.12, 0, -0.14], 0.03, 'dark');
      b.group({ at: [0, y + 0.14, 0.02] }, () => {
        b.prism([[-0.34, -0.14], [0.26, -0.18], [0.36, -0.04], [0.34, 0.14], [0.16, 0.22], [-0.24, 0.2], [-0.4, 0.06]], 0.5, { axis: 'x', mat: 'primary', bevel: 0.07, panel: 0.6 });
        b.box([0.4, 0.22, 0.08], { at: [0, 0, 0.34], mat: 'dark', bevel: 0.03, panel: 0 });
        if (p.lenses === 'one') lens(b, 0.14, { at: [0, 0, 0.38] });
        else { lens(b, 0.12, { at: [0.09, 0.01, 0.38] }); lens(b, 0.065, { at: [-0.12, 0.04, 0.38], flare: false }); }
        if (p.lenses === 'three') lens(b, 0.045, { at: [-0.12, -0.08, 0.38], flare: false, color: 'heat' });
        if (p.hood) b.prism([[0.1, 0.18], [0.52, 0.14], [0.54, 0.2], [0.1, 0.28]], 0.5, { axis: 'x', mat: 'secondary', bevel: 0.02, panel: 0 });
        b.cyl(0.1, 0.6, { axis: 'x', at: [0, 0.02, -0.12], mat: 'gold', seg: 10, bevel: 0.02, panel: 0 });
        if (p.whip > 0.05) antenna(b, 0.9 * p.whip, 0.016, { at: [-0.2, 0.18, -0.24], rot: [-12, 0, 6], tip: true });
        b.mirror((s) => b.socket(`crest.${s}`, { at: [0.3, 0.06, -0.1], accepts: 'crest', label: `Antenna ${s}` }));
      });
    }, { post: false });
  },
});

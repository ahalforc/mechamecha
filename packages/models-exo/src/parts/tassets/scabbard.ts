import { definePart, range, toggle } from '#engine';

export const scabbardTasset = definePart({
  id: 'tasset.scabbard', kind: 'tasset', name: 'SCABBARD', blurb: 'There is something in it. It is for later.',
  tags: ['moroi', 'archon', 'strix', 'warden'], stats: { mass: 1, armor: 2, mobility: 2 },
  params: { length: range('Length', 1.4, 3.6, 2.5), tilt: range('Tilt', 10, 80, 48, 1), hilt: toggle('With a sword', true) },
  build(b, p) {
    const l = p.length;
    b.torus(0.1, 0.03, { axis: 'x', at: [0.06, 0, 0], mat: 'gold', seg: 12, tube: 4, panel: 0 });
    b.joint('scabbard', { at: [0.12, -0.02, 0.05], axis: 'x', min: -10, max: 100, rest: p.tilt, sway: [1.6, 0.31, 0.2], label: 'Scabbard tilt' }, () => {
      b.loft([[-0.5, -0.3], [0, -0.5], [0.5, -0.3], [0.5, 0.3], [0, 0.5], [-0.5, 0.3]], [[0.3, 0.13, 0.24], [-l * 0.5, 0.1, 0.19, 0, -0.03], [-l + 0.3, 0.07, 0.12, 0, 0.0]], { mat: 'secondary', panel: 0 });
      for (const t of [0.04, 0.34, 0.9]) b.box([0.16, 0.12, 0.27 - t * 0.1], { at: [0, 0.3 - (l + 0) * t, -0.02], mat: 'gold', bevel: 0.03, panel: 0 });
      if (p.hilt) { b.box([0.12, 0.07, 0.42], { at: [0, 0.38, 0], mat: 'steel', bevel: 0.03, panel: 0 }); b.cyl(0.05, 0.5, { at: [0, 0.66, 0], mat: 'dark', seg: 8, panel: 0 }); b.sphere(0.08, { at: [0, 0.94, 0], mat: 'gold', seg: 8, rows: 5, panel: 0 }); }
    });
  },
});

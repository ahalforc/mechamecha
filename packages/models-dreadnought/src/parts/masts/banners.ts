import { definePart, range, choice } from '#engine';

export const banners = definePart({
  id: 'mast.banners',
  kind: 'mast',
  name: 'PARADE RIG',
  blurb: 'Signal flags on a yard and one war banner. There is no wind, so there are motors.',
  tags: ['naval', 'cathedral'],
  stats: { mass: 5, sensors: 12, crew: 8 },
  params: {
    height: range('Mast height', 1.6, 5, 3.1),
    banner: range('Banner length', 0.8, 3.6, 2.2),
    flags: range('Signal flags', 0, 7, 5),
    yard: range('Yard', 0.8, 2.6, 1.6),
    top: choice('Finial', ['cross', 'spear', 'lamp']),
  },
  build(b, p) {
    const H = p.height, Y = p.yard;
    b.lathe([[0.4, -0.05], [0.42, 0.1], [0.24, 0.2], [0.16, 0.42], [0.1, 0.5]], { seg: 12, mat: 'primary', panel: 0 });
    b.cyl(0.075, H, { r2: 0.045, at: [0, H / 2, 0], mat: 'steel', seg: 8, panel: 0 });
    for (const t of [0.3, 0.55]) b.torus(0.09, 0.03, { at: [0, H * t, 0], seg: 10, tube: 4, mat: 'gold', panel: 0 });
    b.box([Y, 0.07, 0.07], { at: [0, H * 0.86, 0], mat: 'joint', bevel: 0.015, panel: 0 });
    b.mirror(() => { b.sphere(0.07, { at: [Y / 2, H * 0.86, 0], mat: 'gold', seg: 7, rows: 5, panel: 0 }); b.tube([[Y / 2, H * 0.86, 0], [0.36, 0.1, -0.2]], 0.014, { mat: 'dark', smooth: false, seg: 4, panel: 0 }); });
    if (p.top === 'cross') { b.box([0.07, 0.5, 0.07], { at: [0, H + 0.2, 0], mat: 'gold', bevel: 0.015, panel: 0 }); b.box([0.34, 0.07, 0.07], { at: [0, H + 0.26, 0], mat: 'gold', bevel: 0.015, panel: 0 }); } else if (p.top === 'spear') b.blade([[0, -0.05, 0.05, 0.06], [0.16, -0.13, 0.13, 0.06], [0.62, -0.005, 0.005, 0.01]], { at: [0, H, 0], mat: 'steel' });
    else { b.cyl(0.13, 0.2, { at: [0, H + 0.1, 0], mat: 'light', seg: 6, panel: 0 }); b.cyl(0.18, 0.16, { r2: 0.01, at: [0, H + 0.28, 0], mat: 'gold', seg: 6, panel: 0 }); b.flare({ at: [0, H + 0.1, 0], r: 0.3, color: 'light' }); }

    // War banner: cloth is a chain of hinged strips streaming aft, each lagging the last.
    const n = 7, w = 0.95, seg = p.banner / n;
    const cloth = (i: number) => {
      if (i >= n) return;
      b.joint(`cloth${i}`, { at: [0, 0, i ? -seg : -0.05], axis: 'y', min: -60, max: 60, rest: 0, sway: [i ? 11 : 6, 0.42, -i * 0.13], hidden: true }, () => {
        const d = i === n - 1;
        b.prism(d ? [[0, -w / 2], [0, w / 2], [-seg * 1.6, w / 2], [-seg * 0.5, 0], [-seg * 1.6, -w / 2]] : [[0.02, -w / 2], [0.02, w / 2], [-seg - 0.02, w / 2], [-seg - 0.02, -w / 2]], 0.035, { axis: 'x', mat: 'hazard', bias: i % 2 ? -0.3 : 0.2, bevel: 0, panel: 0 });
        for (const s of [1, -1]) b.box([0.05, 0.07, seg], { at: [0, s * w * 0.44, -seg / 2], mat: 'gold', bevel: 0, panel: 0 });
        if (i === 2) b.mirror(() => b.decal('emblem', [0.7, 0.7], { at: [0.024, 0, -seg * 0.5], rot: [0, 90, 0] }));
        cloth(i + 1);
      });
    };
    b.group({ at: [0, H * 0.58, -0.06] }, () => { b.cyl(0.03, w + 0.16, { mat: 'joint', seg: 5, panel: 0 }); cloth(0); });

    // Signal flags hang under the yard and flutter out of step.
    const mats = ['white', 'hazard', 'trim', 'tertiary', 'gold', 'white', 'primary'] as const;
    b.mirror((s) => {
      for (let i = 0; i < p.flags; i++) {
        const t = (i + 0.6) / 7, x = Y * 0.48 - t * (Y * 0.48 - 0.32) * 0.9, y = H * 0.86 - 0.14 - t * (H * 0.72);
        b.joint(`flag${s}${i}`, { at: [x, y, 0], axis: 'y', min: -80, max: 80, rest: 12, sway: [22, 0.5, i * 0.17 + (s === 'L' ? 0 : 0.4)], hidden: true }, () => {
          const f = mats[(i + (s === 'L' ? 0 : 3)) % mats.length]!;
          b.box([0.02, 0.2, 0.3], { at: [0, 0, -0.17], mat: f, bevel: 0, panel: 0 });
          b.box([0.03, i % 2 ? 0.07 : 0.2, i % 2 ? 0.3 : 0.1], { at: [0, 0, -0.17], mat: f === 'white' ? 'hazard' : 'white', bevel: 0, panel: 0 });
        });
      }
    });
  },
});

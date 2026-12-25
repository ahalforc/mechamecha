import { definePart, ngon, range, toggle } from '#engine';
import { cone } from '../reactors/_fx.ts';

const arch = (w: number, h: number): [number, number][] => [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.58], [w * 0.27, h * 0.85], [0, h], [-w * 0.27, h * 0.85], [-w / 2, h * 0.58]];

export const belfry = definePart({
  id: 'mast.belfry',
  kind: 'mast',
  name: 'DROWNED BELFRY',
  blurb: 'The bell carries through the hull plates. Nobody admits to ringing it.',
  tags: ['cathedral'],
  stats: { mass: 18, sensors: 24, crew: 30, armor: 6 },
  params: {
    height: range('Tower height', 1.2, 3.6, 2.1),
    width: range('Width', 0.7, 1.5, 1),
    spire: range('Spire', 0.6, 3, 1.7),
    lantern: toggle('Lighthouse lamp', true),
    buttress: toggle('Buttresses', true),
  },
  build(b, p) {
    const w = 0.92 * p.width, H = p.height, open = 0.95 * p.width, y1 = H, y2 = H + open;
    b.box([w * 1.3, 0.2, w * 1.3], { at: [0, 0.04, 0], mat: 'secondary', bevel: 0.05, panel: 1 });
    b.box([w, H, w], { at: [0, H / 2, 0], mat: 'primary', bevel: 0.05, panel: 1.4 });
    b.radial(4, (i) => {
      // Lancets glow from inside, two tiers on every face.
      const tiers = Math.max(1, Math.round((H - 0.5) / 0.75));
      for (let k = 0; k < tiers; k++) {
        const y = 0.3 + ((H - 0.35) * k) / tiers;
        b.prism(arch(w * 0.42, ((H - 0.4) / tiers) * 0.86), 0.05, { at: [0, y, w / 2 - 0.005], mat: 'gold', bevel: 0.015, panel: 0 });
        b.prism(arch(w * 0.28, ((H - 0.4) / tiers) * 0.72), 0.05, { at: [0, y + 0.05, w / 2 + 0.015], mat: i % 2 ? 'heat' : 'light', bevel: 0, panel: 0, bias: -0.6 });
        b.box([0.03, ((H - 0.4) / tiers) * 0.7, 0.04], { at: [0, y + 0.05 + ((H - 0.4) / tiers) * 0.33, w / 2 + 0.045], mat: 'dark', bevel: 0, panel: 0 });
      }
      b.group({ at: [w / 2, 0, w / 2] }, () => {
        b.box([0.17, y2 + 0.05, 0.17], { at: [0, y2 / 2, 0], mat: 'secondary', bevel: 0.03, panel: 0 });
        b.cyl(0.12, 0.6 * p.width, { r2: 0.005, at: [0, y2 + 0.36, 0], rot: [0, 45, 0], mat: 'gold', seg: 4, panel: 0 });
      });
      // Open belfry arch: spandrels either side of a pointed gap.
      b.mirror(() => b.prism([[w * 0.46, y1], [w * 0.38, y1], [w * 0.38, y1 + open * 0.5], [w * 0.2, y1 + open * 0.8], [0, y1 + open * 0.94], [0, y2 + 0.05], [w * 0.46, y2 + 0.05]], 0.1, { at: [0, 0, w / 2 - 0.03], mat: 'primary', bevel: 0.02, panel: 0 }));
      b.prism([[-w * 0.46, y2], [w * 0.46, y2], [0, y2 + w * 0.62]], 0.1, { at: [0, 0, w / 2 - 0.02], mat: 'secondary', bevel: 0.03, panel: 0 });
      b.cyl(0.08, 0.05, { axis: 'z', at: [0, y2 + w * 0.2, w / 2 + 0.035], mat: 'light', seg: 8, panel: 0 });
      if (p.buttress) b.group({ rot: [0, 45, 0] }, () => b.prism([[w * 0.62, 0], [w * 1.12, 0], [w * 1.04, H * 0.34], [w * 0.72, H * 0.72], [w * 0.62, H * 0.72], [w * 0.92, H * 0.3], [w * 0.92, 0.12], [w * 0.62, 0.12]], 0.11, { axis: 'x', mat: 'primary', bevel: 0.02, panel: 0 }));
    });
    b.box([w * 1.16, 0.1, w * 1.16], { at: [0, y1, 0], mat: 'gold', bevel: 0.025, panel: 0 });
    b.loft(ngon(8), [[y2, w * 0.96, w * 0.96], [y2 + 0.12, w * 0.98, w * 0.98], [y2 + p.spire * 0.45, w * 0.44, w * 0.44], [y2 + p.spire, 0.03, 0.03]], { mat: 'secondary', panel: 1.2 });
    b.cyl(0.03, 0.42, { at: [0, y2 + p.spire + 0.16, 0], mat: 'gold', seg: 5, panel: 0 });
    b.box([0.24, 0.05, 0.05], { at: [0, y2 + p.spire + 0.22, 0], mat: 'gold', bevel: 0, panel: 0 });
    b.joint('bell', { at: [0, y2 - 0.08, 0], axis: 'x', min: -50, max: 50, sway: [24, 0.42, 0], label: 'Bell' }, () => {
      b.cyl(0.04, w * 0.7, { axis: 'x', mat: 'joint', seg: 6, panel: 0 });
      const k = p.width;
      b.lathe([[0.05 * k, -0.06], [0.14 * k, -0.12 * k], [0.18 * k, -0.34 * k], [0.29 * k, -0.52 * k], [0.24 * k, -0.52 * k], [0.12 * k, -0.3 * k]], { seg: 12, mat: 'gold', crease: 50, panel: 0 });
      b.sphere(0.06, { at: [0, -0.52 * k, 0], mat: 'dark', seg: 6, rows: 4, panel: 0 });
    });
    if (p.lantern) b.joint('lamp', { at: [0, y1 + 0.16, 0], axis: 'y', spin: 22, hidden: true }, () => {
      b.cyl(0.12, 0.16, { mat: 'light', seg: 8, panel: 0 });
      cone(b, { at: [0, 0.04, 0.1], r: 0.75, len: 5 });
      cone(b, { at: [0, 0.04, -0.1], rot: [0, 180, 0], r: 0.75, len: 5 });
    });
  },
});

import { definePart, range, toggle, type PartBuilder } from '#engine';
import { lerp } from '../arms/_shapes.ts';

export const cableTail = definePart({
  id: 'tail.cables',
  kind: 'tail',
  name: 'UMBILICAL',
  blurb: 'Torn out of the gantry at launch. Nobody has asked for them back.',
  tags: ['vulture'],
  stats: { mass: 2, output: 14, armor: -1 },
  params: {
    cables: range('Cables', 2, 7, 5),
    length: range('Length', 2.4, 6, 4.6),
    thickness: range('Thickness', 0.7, 1.6, 1.1),
    live: toggle('Live ends', true),
  },
  build(b, p) {
    b.box([0.8, 0.42, 0.26], { at: [0, 0, 0], mat: 'frame', bevel: 0.07 });
    b.box([0.56, 0.24, 0.2], { at: [0, 0.02, -0.16], mat: 'hazard', bevel: 0.03, panel: 0 });
    const segs = 7;
    for (let c = 0; c < p.cables; c++) {
      const u = p.cables > 1 ? c / (p.cables - 1) - 0.5 : 0, L = p.length * b.rand(0.72, 1.08), l = L / segs, r = 0.075 * p.thickness * b.rand(0.8, 1.25);
      const mat = (['dark', 'tertiary', 'joint', 'dark', 'secondary', 'primary', 'joint'] as const)[c]!;
      const plug = c % 3;
      const link = (b: PartBuilder, i: number) => {
        // Shoots out behind, sags straight down, then trails off along the deck.
        const bend = i === 0 ? -22 - Math.abs(u) * 26 : i < 4 ? -17 : 24;
        b.joint(`cable${c}_${i}`, { at: i ? [0, 0, -l] : [u * 0.62, 0.02, -0.12], rot: i ? [bend, 0, 0] : [bend, -u * 58, 0], axis: 'y', min: -60, max: 60, rest: i ? u * 6 : 0, sway: [i ? 2.4 + i * 0.7 : 2, 0.2 + c * 0.017, c * 0.21 - i * 0.11], hidden: true }, () => {
          if (i === 0) b.cyl(r * 1.9, 0.26, { axis: 'z', at: [0, 0, -0.04], mat: 'gold', seg: 8, bevel: 0.02, panel: 0 });
          b.sphere(r * 1.02, { mat, panel: 0, seg: 8, rows: 6 });
          b.tube([[0, 0, 0], [0, 0, -l]], r, { mat, smooth: false, seg: 7, panel: 0 });
          if (i % 2 === 0) b.cyl(r * 1.3, 0.09, { axis: 'z', at: [0, 0, -l * 0.55], mat: i % 4 ? 'steel' : 'hazard', seg: 8, panel: 0 });
          if (i < segs - 1) return link(b, i + 1);
          b.group({ at: [0, 0, -l] }, () => {
            b.cyl(r * 2, 0.24, { axis: 'z', at: [0, 0, -0.08], mat: plug === 1 ? 'primary' : 'steel', seg: 8, bevel: 0.03, panel: 0 });
            b.cyl(r * 1.4, 0.12, { axis: 'z', at: [0, 0, -0.24], mat: 'gold', seg: 8, panel: 0 });
            if (plug !== 2) b.radial(3, () => b.box([0.03, 0.03, 0.18], { at: [0, r * 0.8, -0.36], mat: 'steel', bevel: 0, panel: 0 }), { axis: 'z' });
            if (p.live && plug === 0) { b.flare({ at: [0, 0, -0.42], r: lerp(0.3, 0.2, Math.abs(u)), color: 'energy', blink: 2.3 }); b.motes({ at: [0, 0, -0.42], r: 0.4, n: 8, color: 'energy', rise: -0.6 }); }
          });
        });
      };
      link(b, 0);
    }
  },
});

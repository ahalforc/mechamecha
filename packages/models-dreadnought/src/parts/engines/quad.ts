import { PROFILE, definePart, greeble, range, vent } from '#engine';
import { drive } from './_nozzle.ts';

export const quad = definePart({
  id: 'engine.quad',
  kind: 'engine',
  name: 'QUAD TORCH',
  blurb: 'Four main bells around a ring of verniers.',
  tags: ['leviathan', 'naval'],
  stats: { mass: 60, thrust: 180, power: -20 },
  params: { bells: range('Main bells', 2, 6, 4), size: range('Bell size', 0.6, 1.5, 1), spread: range('Spread', 0.7, 1.5, 1), length: range('Housing', 0.5, 3, 1.6) },
  build(b, p) {
    const L = p.length;
    b.loft(PROFILE.oct, [[-L, 3.6 * p.spread, 2.3], [-L * 0.5, 4.0 * p.spread, 2.6], [0.1, 3.4, 2.1]], { axis: 'z', mat: 'secondary', panel: 0.6 });
    b.loft(PROFILE.oct, [[-L * 0.7, 4.2 * p.spread, 2.76], [-L * 0.45, 4.2 * p.spread, 2.76]], { axis: 'z', mat: 'primary', panel: 0.6 });
    greeble(b, [3.0 * p.spread, 1.6], { at: [0, 0, -L], rot: [0, 180, 0], unit: 0.3, height: 0.3 });
    const top = Math.ceil(p.bells / 2), low = p.bells - top;
    const bell = (n: number, y: number) => n > 0 && b.row(n, [1.75 * p.spread, 0, 0], () => {
      b.cyl(0.72 * p.size, 0.9, { axis: 'z', at: [0, y, -L - 0.1], mat: 'frame', seg: 16, bevel: 0.1 });
      drive(b, 0.74 * p.size, 1.3 * p.size, { at: [0, y, -L - 0.4], flame: 5.5 * p.size, petals: 10, rim: 'primary' });
    });
    bell(top, low ? 0.62 : 0);
    bell(low, -0.62);
    b.mirror(() => {
      for (const s of [1, -1]) {
        b.box([0.34, 0.5, 0.5], { at: [1.66 * p.spread, s * 0.86, -L + 0.3], mat: 'frame', bevel: 0.05, panel: 0 });
        drive(b, 0.26, 0.5, { at: [1.75 * p.spread, s, -L + 0.1], flame: 1.8 });
      }
      vent(b, [(L * 0.7) / Math.max(1, p.spread) ** 2, 0.8], { at: [2.0 * p.spread, 0, -L * 0.5], rot: [0, 90, 0], glow: 'heat', slats: 5 });
    });
  },
});

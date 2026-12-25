import { definePart, greeble, hub, range } from '#engine';
import { accretion, lensring } from './_fx.ts';

export const singularity = definePart({
  id: 'reactor.singularity',
  kind: 'reactor',
  name: 'CAPTIVE HOLE',
  blurb: 'A very small black hole on a very short leash. Clocks near it run late.',
  tags: ['leviathan', 'alien'],
  stats: { mass: 90, output: 590, heat: 90 },
  params: {
    size: range('Horizon', 0.6, 1.5, 1),
    disc: range('Disc width', 1.4, 3.2, 2.2),
    tilt: range('Disc tilt', -40, 40, 14, 1),
    rings: range('Gimbal rings', 0, 3, 2),
    pylons: range('Pylons', 3, 6, 4),
  },
  build(b, p) {
    const h = 0.36 * p.size, D = h * p.disc + 0.1, G = D + 0.14, y = G + 0.3;
    b.lathe([[G * 0.98, -0.05], [G * 1.02, 0.12], [G * 0.8, 0.24], [G * 0.42, 0.28], [G * 0.3, 0.4], [0.1, 0.44]], { seg: 16, mat: 'secondary', panel: 0.8 });
    b.radial(4, () => greeble(b, [0.5, 0.26], { at: [0, 0.2, G * 0.74], rot: [-76, 0, 0], unit: 0.13, height: 0.12, density: 0.8 }), { start: 45 });
    b.radial(p.pylons, () => {
      // Pylons bow around the disc and point an emitter at the hole.
      b.prism([[G * 0.8, 0.1], [G * 1.12, 0.1], [G * 1.28, y * 0.72], [G * 1.2, y * 1.08], [G * 1.02, y * 1.3], [G * 0.9, y * 1.28], [G * 1.06, y * 0.98], [G * 1.1, y * 0.72]], 0.16, { axis: 'x', mat: 'primary', bevel: 0.04, panel: 0.8 });
      b.box([0.2, 0.2, 0.14], { at: [0, y * 0.74, G * 1.26], mat: 'gold', bevel: 0.03, panel: 0 });
      b.cyl(0.07, 0.24, { r2: 0.02, axis: 'y', at: [0, y * 1.24, G * 0.84], rot: [-122, 0, 0], mat: 'steel', seg: 6, panel: 0 });
      b.arc([0, y * 1.2, G * 0.78], [0, y + h * 0.7, h * 0.7], { amp: 0.1, color: 'glow' });
    }, { start: 45 });
    b.group({ at: [0, y, 0] }, () => {
      b.sphere(h, { mat: 'dark', bias: -4, seg: 18, rows: 10, panel: 0 });
      lensring(b, { r: h * 1.02 });
      b.group({ rot: [90 + p.tilt, 0, 0] }, () => accretion(b, { inner: h * 1.25, outer: D }));
      for (let i = 0; i < p.rings; i++) {
        const r = G * (1 - i * 0.075);
        b.joint(`gimbal${i}`, { axis: i % 2 ? 'x' : 'y', rest: i * 35, min: -180, max: 180, spin: i % 2 ? -14 : 22, hidden: true }, () => {
          b.torus(r, 0, { axis: i % 2 ? 'z' : 'x', seg: 32, band: [0.055, 0.12], mat: i % 2 ? 'gold' : 'steel', panel: 0 });
          hub(b, 0.09, 0.12, { at: i % 2 ? [r, 0, 0] : [0, r, 0], rot: i % 2 ? [0, 0, 0] : [0, 0, 90] });
          hub(b, 0.09, 0.12, { at: i % 2 ? [-r, 0, 0] : [0, -r, 0], rot: i % 2 ? [0, 0, 0] : [0, 0, 90] });
        });
      }
    });
  },
});

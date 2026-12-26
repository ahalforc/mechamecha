import { choice, definePart, range, strip, symmetric, toggle, type V2, type V3 } from '#engine';
import { neck } from './_neck.ts';

const SKULL: V2[] = symmetric([[0.24, -0.5], [0.44, -0.3], [0.5, 0.05], [0.36, 0.36], [0, 0.5]]);

export const wraithHead = definePart({
  id: 'head.wraith',
  kind: 'head',
  name: 'REVENANT',
  blurb: 'Long white helm with a slit of light. The loop behind it is a cable nobody dares to unplug.',
  tags: ['wraith'],
  stats: { mass: 2, sensors: 26, armor: 4 },
  params: {
    size: range('Size', 0.8, 1.4, 1),
    sweep: range('Helm sweep', 0.4, 1.8, 1),
    visor: choice('Visor', ['slit', 'wide', 'dark'], 'slit'),
    loop: range('Cable loop', 0, 1.6, 1),
    probe: toggle('Cheek probe', true),
  },
  build(b, p) {
    neck(b, p.size, () => {
      const s = p.sweep;
      // Dark face under a helm that runs far back.
      b.loft(SKULL, [[0.06, 0.24, 0.26, 0, 0.12], [0.24, 0.42, 0.52, 0, 0.04], [0.56, 0.5, 0.72, 0, 0], [0.74, 0.4, 0.6, 0, -0.04]], { mat: 'dark', crease: 40, panel: 0 });
      b.prism([[0.2, 0.42], [0.42, 0.4], [0.36, 0.16], [0.24, 0.04], [0.06, 0.1]], 0.2, { axis: 'x', mat: 'joint', bevel: 0.05, panel: 0 });
      b.group({ at: [0, 0.6, -0.02], rot: [-14, 0, 0] }, () => {
        b.loft(SKULL, [[-0.08, 0.6, 0.96, 0, 0.0], [0.08, 0.64, 1.0 + 0.1 * s, 0, -0.04 * s], [0.26, 0.54, 0.86 + 0.14 * s, 0, -0.12 * s], [0.38, 0.3, 0.52 + 0.1 * s, 0, -0.2 * s], [0.42, 0.1, 0.24, 0, -0.24 * s]], { mat: 'primary', crease: 52, panel: 0.7 });
        // Tail of the helm.
        b.prism([[-0.3, 0.24], [-0.56 - 0.26 * s, 0.16], [-0.62 - 0.34 * s, 0.02], [-0.4, -0.12], [-0.2, -0.1]], 0.4, { axis: 'x', mat: 'primary', bevel: 0.09, panel: 0 });
        b.prism([[0.3, 0.22], [0.0, 0.415], [-0.4, 0.36], [0.0, 0.34]], 0.09, { axis: 'x', mat: 'white', bevel: 0.015, panel: 0 });
      });
      // The slit wraps around to the temples.
      if (p.visor !== 'dark') {
        const h = p.visor === 'wide' ? 0.13 : 0.07;
        b.mirror(() => b.prism([[0, -h * 0.7], [0.24, 0], [0.3, h], [0, h * 0.5]], 0.05, { at: [0, 0.48, 0.42], rot: [4, 34, 0], mat: 'glow', bevel: 0.01, panel: 0 }));
        b.flare({ at: [0, 0.5, 0.48], r: 0.34 });
      }
      b.mirror(() => {
        b.prism([[-0.16, 0.5], [0.14, 0.42], [0.3, 0.2], [0.2, 0.1], [-0.12, 0.24]], 0.07, { axis: 'x', at: [0.23, 0, 0.02], rot: [0, 14, 0], mat: 'primary', bevel: 0.025, panel: 0 });
        b.cyl(0.1, 0.07, { axis: 'x', at: [0.27, 0.5, -0.12], mat: 'white', seg: 16, bevel: 0.02, panel: 0 });
        b.cyl(0.05, 0.1, { axis: 'x', at: [0.27, 0.5, -0.12], mat: 'joint', seg: 10, panel: 0 });
      });
      if (p.probe) b.group({ at: [0.31, 0.5, -0.12], rot: [6, 8, 0] }, () => { b.cyl(0.016, 0.56, { axis: 'z', at: [0, 0, 0.26], mat: 'steel', seg: 6, panel: 0 }); b.sphere(0.028, { at: [0, 0, 0.55], mat: 'glow', seg: 6, rows: 4, panel: 0 }); });
      if (p.loop > 0.05) {
        const l = p.loop, ring: V3[] = Array.from({ length: 13 }, (_, i) => { const a = (-36 + i * 25) * Math.PI / 180; return [0.02 * Math.sin(a * 2), 0.98 + 0.27 * l * Math.sin(a), -0.5 - 0.2 * s * 0.5 - 0.27 * l * Math.cos(a)]; });
        b.tube(ring, 0.045, { mat: 'joint', seg: 8, panel: 0 });
        for (const i of [2, 5, 8, 11]) b.sphere(0.065, { at: ring[i]!, mat: 'white', seg: 8, rows: 5, panel: 0 });
        b.tube([[0, 0.66, -0.4], [0, 0.8, -0.52], ring[0]!], 0.05, { mat: 'dark', seg: 8, panel: 0 });
      }
      strip(b, [0.12, 0.02], { at: [0, 0.3, 0.41], rot: [-10, 0, 0] });
      b.mirror((side) => b.socket(`crest.${side}`, { at: [0.3, 0.62, -0.16], accepts: 'crest', label: `Antenna ${side}` }));
    }, { r: 0.13 });
  },
});

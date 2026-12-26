import { definePart, range, toggle } from '#engine';
import { edge, sample, type Cut } from '../weapons/_kit.ts';

export const tomoe = definePart({
  id: 'core.tomoe',
  kind: 'core',
  name: 'THUNDER DRUM',
  blurb: 'War drum with commas of light chasing each other round the skin. Nobody has ever heard it stop.',
  tags: ['oni'],
  stats: { mass: 2, output: 132, heat: 12, strength: 4 },
  params: {
    size: range('Size', 0.7, 1.6, 1),
    commas: range('Commas', 2, 4, 3),
    speed: range('Turn speed', -240, 240, 70, 5),
    drums: toggle('Halo of drums', true),
  },
  build(b, p) {
    b.group({ scale: p.size, at: [0, 0, 0.06] }, () => {
      b.cyl(0.4, 0.14, { axis: 'z', mat: 'gold', seg: 18, bevel: 0.04, panel: 0 });
      b.cyl(0.33, 0.17, { axis: 'z', mat: 'dark', seg: 18, bevel: 0.02, panel: 0 });
      b.joint('drum', { at: [0, 0, 0.1], axis: 'z', spin: p.speed, hidden: true }, () => {
        b.radial(p.commas, (i) => {
          // Swept in the YZ plane, then turned to face forward.
          b.group({ rot: [0, -90, 0] }, () => {
            const k = 3 / Math.max(3, p.commas);
            edge(b, sample(10, (t): Cut => {
              const a = 0.2 - t * 1.9, r = 0.15 + t * 0.13, w = (0.06 * k * (1 - t) ** 0.8) + 0.006;
              return [Math.cos(a) * r, Math.sin(a) * r, w, w, 0.06];
            }), { mat: i % 2 && p.commas !== 3 ? 'energy' : 'glow', flat: 0.8, spine: 1 });
            b.sphere(0.078 * k, { at: [0, 0.03, 0.152], squash: [0.4, 1, 1], mat: i % 2 && p.commas !== 3 ? 'energy' : 'glow', seg: 10, rows: 7, panel: 0 });
          });
        }, { axis: 'z' });
      });
      b.radial(10, () => b.sphere(0.03, { at: [0, 0.365, 0.08], mat: 'steel', seg: 6, rows: 4, panel: 0 }), { axis: 'z' });
      if (p.drums) b.radial(5, () => {
        // On arms that reach forward, clear of the slope of any chest.
        b.prism([[-0.03, 0.36], [0.03, 0.36], [0.03, 0.5], [-0.03, 0.5]], 0.04, { at: [0, 0, 0.12], mat: 'gold', bevel: 0.01, panel: 0 });
        b.cyl(0.085, 0.12, { axis: 'z', at: [0, 0.5, 0.15], mat: 'hazard', seg: 10, bevel: 0.02, panel: 0 });
        b.cyl(0.05, 0.14, { axis: 'z', at: [0, 0.5, 0.15], mat: 'white', seg: 8, panel: 0 });
      }, { axis: 'z', arc: 200, start: -100 });
    });
  },
});

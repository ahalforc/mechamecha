import { definePart, range, toggle } from '#engine';

export const blackHole = definePart({
  id: 'core.black-hole',
  kind: 'core',
  name: 'EVENT HORIZON',
  blurb: 'Black hole the size of a pinhead, on a leash. Weighs eleven tonnes and nothing at all.',
  tags: ['seraph', 'relic', 'oni'],
  stats: { mass: 8, output: 190, heat: 2, power: 10 },
  params: {
    size: range('Horizon', 0.6, 1.7, 1),
    disc: range('Disc width', 0.6, 1.8, 1),
    tilt: range('Disc tilt', 0, 90, 66, 1),
    leash: toggle('Containment arms', true),
    dust: toggle('Infalling dust', true),
  },
  build(b, p) {
    const r = 0.19 * p.size;
    b.group({ at: [0, 0, 0.2] }, () => {
      b.sphere(r, { mat: 'dark', bias: -3, seg: 16, rows: 10, panel: 0 });
      // Light bent around the rim, always facing out of the chest.
      b.halo({ r: r * 1.24, w: r * 0.26, at: [0, 0, r * 0.2], color: 'energy', speed: 0.6 });
      b.joint('precess', { axis: 'z', spin: 14, rest: 24, hidden: true }, () => {
        b.group({ rot: [p.tilt, 0, 0] }, () => {
          const w = r * 0.62 * p.disc;
          b.joint('swirl', { axis: 'z', spin: 210, hidden: true }, () => {
            // Broken arcs so the spin is visible.
            for (const [a, len, k] of [[0, 130, 0], [150, 90, 1], [255, 85, 2]] as const) b.torus(r * 1.75 + w * 0.3, 0, { axis: 'z', arc: len, start: a, band: [w, 0.022], seg: 26, mat: k ? 'energy' : 'heat', bias: k ? 0 : 0.4, panel: 0 });
          });
          b.halo({ r: r * 2.35 + w * 0.6, w: 0.03, color: 'heat', dashes: 14, speed: 0.9 });
        });
      });
      if (p.dust) b.motes({ r: r * 3, n: 16, color: 'energy', rise: -0.2 });
    });
    if (p.leash) b.radial(3, () => {
      const k = Math.max(0.36, r * 1.95);
      b.prism([[-0.08, k - 0.06], [0.0, k + 0.12], [0.2, k + 0.14], [0.3, k + 0.02], [0.2, k + 0.04], [0.06, k - 0.02]], 0.15, { axis: 'x', mat: 'primary', bevel: 0.025, panel: 0 });
      b.sphere(0.045, { at: [0, k + 0.03, 0.29], mat: 'gold', seg: 8, rows: 5, panel: 0 });
    }, { axis: 'z', start: 0 });
  },
});

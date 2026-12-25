import { definePart, range, toggle, type Slot } from '#engine';

export const trinity = definePart({
  id: 'core.trinity',
  kind: 'core',
  name: 'THREE OF CUPS',
  blurb: 'Glowing power cells on a carousel, each running at its own temperature.',
  tags: ['vulture', 'seraph', 'bastion'],
  stats: { mass: 2, output: 126, heat: 14 },
  params: {
    cells: range('Cells', 2, 5, 3),
    size: range('Cell size', 0.7, 1.5, 1),
    ring: range('Orbit', 0.7, 1.5, 1),
    speed: range('Orbit speed', -120, 120, 34, 1),
    mixed: toggle('Mixed colours', true),
  },
  build(b, p) {
    const R = 0.23 * p.ring * (p.cells > 3 ? 1.2 : 1), r = 0.125 * p.size;
    const slots: Slot[] = ['energy', 'heat', 'glow', 'heat', 'glow'];
    b.group({ at: [0, 0, 0.1] }, () => {
      b.cyl(R * 0.7, 0.1, { axis: 'z', at: [0, 0, -0.05], mat: 'frame', seg: 8, bevel: 0.02, panel: 0 });
      b.joint('orbit', { axis: 'z', spin: p.speed, label: 'Orbit' }, () => {
        b.cyl(0.075, 0.2, { axis: 'z', at: [0, 0, 0.05], mat: 'gold', seg: 6, bevel: 0.03, panel: 0 });
        b.radial(p.cells, (i) => {
          const mat = p.mixed ? slots[i]! : 'glow';
          b.sphere(r * 0.86, { at: [0, R, 0.05], mat, seg: 10, rows: 7, panel: 0 });
          b.orb({ at: [0, R, 0.05], r: r * 0.8, color: mat, swirl: 1.4 });
          // Half cup behind every cell and a strut to the hub.
          b.torus(r * 1.18, 0.034, { axis: 'z', at: [0, R, 0.02], arc: 220, start: -20, mat: 'white', seg: 18, tube: 5, panel: 0 });
          b.box([0.07, R * 0.7, 0.07], { at: [0, R * 0.36, 0], mat: 'steel', bevel: 0.015, panel: 0 });
        }, { axis: 'z' });
        b.radial(p.cells, () => b.prism([[-0.07, 0.05], [0.07, 0.05], [0.03, R + r * 0.9], [-0.03, R + r * 0.9]], 0.09, { at: [0, 0, 0.03], mat: 'secondary', bevel: 0.015, panel: 0 }), { axis: 'z', start: 180 / p.cells });
      });
    });
  },
});

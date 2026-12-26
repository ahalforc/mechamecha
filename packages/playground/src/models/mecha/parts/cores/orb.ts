import { choice, definePart, range } from '#engine';

export const orb = definePart({
  id: 'core.orb',
  kind: 'core',
  name: 'METATRON ORB',
  blurb: 'Naked plasma sphere inside counter-rotating rings.',
  tags: ['seraph'],
  stats: { mass: 1, output: 120, heat: 20 },
  params: { size: range('Size', 0.6, 1.8, 1), rings: range('Rings', 0, 3, 2), claw: choice('Cradle', ['none', 'claws'], 'claws') },
  build(b, p) {
    const r = 0.2 * p.size;
    b.sphere(r * 0.8, { mat: 'energy', panel: 0 });
    b.orb({ r: r * 1.25 });
    for (let i = 0; i < p.rings; i++) {
      b.joint(`ring${i}`, { axis: i % 2 ? [0.4, 1, 0] : [1, 0.3, 0], spin: i % 2 ? -110 : 80 + i * 30, hidden: true }, () => {
        b.torus(r * (1.5 + i * 0.32), r * 0.1, { mat: i % 2 ? 'gold' : 'steel', tube: 4, seg: 26, panel: 0, axis: i % 2 ? 'x' : 'y' });
      });
    }
    if (p.claw === 'claws') b.radial(4, () => b.prism([[r * 1.3, -0.05], [r * 1.9, -0.06], [r * 2.0, 0.06], [r * 1.35, 0.02]], 0.08, { at: [0, 0, 0.04], mat: 'white', bevel: 0.02, panel: 0 }), { axis: 'z', start: 45 });
    b.motes({ r: r * 3.4, n: 14, color: 'energy', rise: 0.8 });
  },
});

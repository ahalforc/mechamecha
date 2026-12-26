import { definePart, ngon, range } from '#engine';
import { mount } from './_mount.ts';

export const nova = definePart({
  id: 'emitter.nova', kind: 'emitter', name: 'NOVA COIL', blurb: 'Breathe in. Everyone close. Now breathe out.',
  tags: ['machine', 'relic', 'nova'], stats: { firepower: 50, guard: 10, mass: 8, power: -40 },
  params: { size: range('Size', 0.5, 1.3, 0.85), prongs: range('Prongs', 4, 12, 8) },
  build(b, p) {
    const s = p.size;
    mount(b, 0.4);
    b.group({ at: [0, -0.5 - s, 0] }, () => {
      b.loft(ngon(8, 0), [[-s, 0.1, 0.1], [-s * 0.3, s, s], [s * 0.3, s, s], [s, 0.3, 0.3]], { mat: 'secondary', crease: 0 });
      b.torus(s * 1.06, 0.08, { axis: 'y', seg: 24, tube: 5, mat: 'glow', panel: 0 });
      b.joint('prongs', { axis: 'y', min: -180, max: 180, spin: -24, label: 'Prongs' }, () => b.radial(p.prongs, (i) => { b.box([0.1, 0.12, s * 0.9], { at: [0, (i % 2 ? 1 : -1) * 0.2, s * 1.4], rot: [i % 2 ? -16 : 16, 0, 0], taper: [0.5, 1], mat: 'white', bevel: 0.02 }); b.sphere(0.09, { at: [0, (i % 2 ? 1 : -1) * 0.34, s * 1.9], seg: 7, rows: 5, mat: 'energy', panel: 0 }); }));
      b.motes({ r: s * 2, n: 14, rise: -0.6 });
      b.flare({ at: [0, 0, 0], r: s * 1.8, blink: 0.8 });
    });
  },
});

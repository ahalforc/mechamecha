import { PROFILE, barrel, bolts, definePart, greeble, range, toggle } from '#engine';

export const triple = definePart({
  id: 'battery.triple',
  kind: 'battery',
  name: 'TRIPLE 460',
  blurb: 'Classic gun house. Barrels recoil in sequence.',
  tags: ['leviathan', 'naval'],
  stats: { mass: 18, firepower: 42, power: -8 },
  params: {
    barrels: range('Barrels', 1, 4, 3),
    length: range('Barrel length', 1, 4, 2.2),
    calibre: range('Calibre', 0.6, 1.8, 1),
    house: range('Gun house', 0.7, 1.4, 1),
    rangefinder: toggle('Rangefinder ears', true),
  },
  build(b, p) {
    const s = p.house, w = (0.7 + p.barrels * 0.34) * s;
    b.cyl(0.78 * s, 0.22, { at: [0, 0.08, 0], mat: 'frame', seg: 18, bevel: 0.04, panel: 0 });
    b.joint('traverse', { axis: 'y', min: -180, max: 180, aim: 'yaw', label: 'Traverse' }, () => {
      b.cyl(0.66 * s, 0.14, { at: [0, 0.24, 0], mat: 'joint', seg: 18, panel: 0 });
      // House: sloped face, flat roof, overhanging rear.
      b.prism([[-1.0 * s, 0.3], [0.62 * s, 0.3], [0.86 * s, 0.46], [0.34 * s, 0.86], [-0.94 * s, 0.86], [-1.1 * s, 0.62]], w, { axis: 'x', mat: 'primary', bevel: 0.08, panel: 1.4 });
      greeble(b, [w * 0.7, 0.8 * s], { at: [0, 0.87, -0.35 * s], rot: [-90, 0, 0], unit: 0.2, height: 0.12, density: 0.55 });
      b.box([w * 0.9, 0.2, 0.3], { at: [0, 0.55, -1.1 * s], mat: 'secondary', bevel: 0.04 });
      bolts(b, [[-w * 0.4, 0.4], [w * 0.4, 0.4]], 0.04, { at: [0, 0, 0.8 * s] });
      if (p.rangefinder) b.mirror(() => { b.box([0.24, 0.2, 0.3], { at: [w / 2 + 0.1, 0.66, -0.55 * s], mat: 'frame', bevel: 0.03, panel: 0 }); b.box([0.06, 0.1, 0.12], { at: [w / 2 + 0.23, 0.67, -0.44 * s], mat: 'glow', panel: 0, bevel: 0 }); });
      b.joint('elevation', { at: [0, 0.56, 0.42 * s], axis: 'x', min: -70, max: 6, rest: -3, deploy: -10, aim: 'pitch', label: 'Elevation' }, () => {
        const r = 0.095 * p.calibre;
        b.row(p.barrels, [w / (p.barrels + 0.4), 0, 0], (i) => {
          b.box([r * 3.2, r * 3.2, 0.36], { at: [0, 0, 0.06], mat: 'dark', bevel: 0.04, panel: 0 });
          b.joint(`recoil${i}`, { slide: 'z', min: -0.5, max: 0, recoil: -0.4, hidden: true }, () => {
            barrel(b, r, p.length, { rings: 1, brake: false });
            b.muzzle({ at: [0, 0, p.length], shot: 'shell', rate: 0.9, delay: i * 0.16, size: 1.3 * p.calibre, color: 'heat' });
          });
        });
      });
    });
    void PROFILE;
  },
});

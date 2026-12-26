import { choice, definePart, hose, lens, range, toggle } from '#engine';
import { swivel } from './_turret.ts';

export const shoulderGun = definePart({
  id: 'mount.shoulder-gun',
  kind: 'mount',
  name: 'PARROT',
  blurb: 'Sits on the shoulder, looks where the pilot looks and repeats itself.',
  tags: ['wraith', 'fenrir'],
  stats: { mass: 1, firepower: 12, power: -4 },
  params: {
    length: range('Barrel length', 0.6, 1.8, 1),
    barrels: range('Barrels', 1, 3, 2, 1),
    load: choice('Load', ['bolt', 'beam'], 'bolt'),
    shell: toggle('Shell', true),
  },
  build(b, p) {
    const L = 0.8 * p.length, n = p.barrels;
    swivel(b, 0.36, () => {
      b.cyl(0.1, 0.2, { axis: 'x', at: [0, 0.06, 0], mat: 'joint', seg: 12, panel: 0 });
      b.joint('mountPitch', { at: [0, 0.08, 0], axis: 'x', min: -50, max: 25, rest: -4, aim: 'pitch', label: 'Turret pitch' }, () => {
        b.prism([[-0.4, -0.08], [0.3, -0.1], [0.42, 0.0], [0.3, 0.13], [-0.3, 0.17], [-0.46, 0.06]], 0.22 + n * 0.05, { axis: 'x', mat: p.shell ? 'primary' : 'joint', bevel: 0.05, panel: 0 });
        b.box([0.1, 0.05, 0.3], { at: [0, 0.17, -0.08], mat: 'secondary', bevel: 0.015, panel: 0 });
        lens(b, 0.055, { at: [0.0, 0.14, 0.3] });
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 0.12;
          b.joint(`kick${i}`, { at: [x, 0, 0.34], slide: 'z', min: -0.2, max: 0, recoil: -0.12, hidden: true }, () => {
            b.cyl(0.036, L, { axis: 'z', at: [0, 0, L / 2], mat: 'dark', seg: 8, panel: 0 });
            b.cyl(0.055, L * 0.4, { axis: 'z', at: [0, 0, L * 0.3], mat: 'joint', seg: 8, bevel: 0.01, panel: 0 });
            b.muzzle({ at: [0, 0, L + 0.06], shot: p.load, rate: p.load === 'bolt' ? 5 : 1, delay: i * 0.1, size: 0.13, color: 'energy' });
          });
        }
        hose(b, [0.06, 0, -0.38], [0.02, -0.18, -0.04], [0.06, -0.16, -0.14], 0.022, 'dark');
      });
    }, { r: 0.14, foot: 'frame', ring: 'white', out: 0.08 });
  },
});

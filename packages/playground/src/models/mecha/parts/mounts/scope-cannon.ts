import { barrel, choice, definePart, hose, lens, range, toggle } from '#engine';
import { swivel } from './_turret.ts';

export const scopeCannon = definePart({
  id: 'mount.scope-cannon',
  kind: 'mount',
  name: 'SURVEYOR',
  blurb: 'Started as a theodolite. Somebody asked what would happen if the light went the other way.',
  tags: ['goliath', 'vulture'],
  stats: { mass: 5, firepower: 24, sensors: 12, power: -10 },
  params: {
    length: range('Tube length', 0.6, 1.8, 1),
    bore: range('Bore', 0.7, 1.5, 1),
    load: choice('Load', ['beam', 'shell'], 'beam'),
    cables: toggle('Loose cables', true),
    hood: toggle('Lens hood', true),
  },
  build(b, p) {
    const L = 1.3 * p.length, r = 0.27 * p.bore;
    swivel(b, 0.5, () => {
      b.box([0.3, 0.22, 0.4], { at: [0, 0.02, 0], mat: 'frame', bevel: 0.05, panel: 0 });
      b.joint('mountPitch', { at: [0, 0.2, 0], axis: 'x', min: -50, max: 20, rest: -6, aim: 'pitch', label: 'Turret pitch' }, () => {
        b.joint('kick', { slide: 'z', min: -0.3, max: 0, recoil: -0.2, hidden: true }, () => {
          b.cyl(r, L, { axis: 'z', at: [0, r * 0.5, 0.1], mat: 'primary', seg: 18, bevel: 0.05 });
          for (const z of [-0.3, 0.12]) b.torus(r * 1.02, 0.035, { axis: 'z', at: [0, r * 0.5, z * L + 0.1], mat: 'secondary', seg: 18, tube: 4, panel: 0 });
          b.cyl(r * 1.12, 0.2, { axis: 'z', at: [0, r * 0.5, 0.02 + L / 2], mat: 'secondary', seg: 18, bevel: 0.03, panel: 0 });
          if (p.hood) b.pipe(r * 1.2, r * 1.0, 0.24, { axis: 'z', at: [0, r * 0.5, 0.2 + L / 2], mat: 'primary', seg: 18, panel: 0 });
          lens(b, r * 0.78, { at: [0, r * 0.5, 0.13 + L / 2] });
          // Finder on the side, breech behind.
          b.cyl(0.08, 0.5, { axis: 'z', at: [r + 0.09, r * 1.1, 0.16], mat: 'joint', seg: 10, bevel: 0.02, panel: 0 });
          lens(b, 0.06, { at: [r + 0.09, r * 1.1, 0.42], flare: false });
          b.box([r * 1.5, r * 1.5, 0.3], { at: [0, r * 0.5, -L / 2], mat: 'joint', bevel: 0.05, panel: 0 });
          if (p.load === 'shell') barrel(b, r * 0.5, 0.5, { at: [0, r * 0.5, 0.2 + L / 2], brake: true });
          b.muzzle({ at: [0, r * 0.5, 0.36 + L / 2 + (p.load === 'shell' ? 0.4 : 0)], shot: p.load, rate: p.load === 'beam' ? 0.7 : 1.1, size: 0.34 * p.bore, color: p.load === 'beam' ? 'energy' : 'heat' });
        });
      });
      if (p.cables) {
        hose(b, [0.1, 0.06, -0.2], [0.14, 0.3, -L / 2 + 0.04], [0.2, -0.3, -0.2], 0.03, 'dark');
        hose(b, [-0.06, 0.04, -0.2], [-0.1, 0.24, -L / 2 + 0.04], [-0.16, -0.4, -0.2], 0.025, 'hazard');
      }
    }, { r: 0.24, foot: 'frame', ring: 'joint' });
  },
});

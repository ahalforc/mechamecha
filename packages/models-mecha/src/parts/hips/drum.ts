import { choice, definePart, hose, hub, range } from '#engine';

export const drumHip = definePart({
  id: 'hip.drum',
  kind: 'hip',
  name: 'QUARTERMASTER',
  blurb: 'Carries whatever runs out first: shells, fuel or both.',
  tags: ['vulture', 'bastion'],
  stats: { mass: 4, firepower: 6, output: 10 },
  params: {
    load: choice('Load', ['ammo drum', 'fuel tank', 'both'], 'ammo drum'),
    size: range('Size', 0.7, 1.5, 1.05),
    splay: range('Splay', 0, 40, 10, 1),
  },
  build(b, p) {
    const k = p.size;
    b.box([0.34, 0.22, 0.3], { at: [0.1, 0.0, 0], mat: 'joint', bevel: 0.04, panel: 0 });
    b.joint('hanger', { at: [0.24, 0.02, 0], axis: 'z', min: 0, max: 60, rest: p.splay, deploy: p.splay + 8, sway: [1, 0.29, 0], label: 'Hanger' }, () => {
      if (p.load !== 'fuel tank') {
        const y = -0.44 * k;
        b.group({ at: [0.2 * k + 0.06, y, 0.04] }, () => {
          b.cyl(0.52 * k, 0.4 * k, { axis: 'x', seg: 16, mat: 'primary', bevel: 0.07 });
          b.torus(0.51 * k, 0.045, { axis: 'x', at: [0.13 * k, 0, 0], seg: 18, tube: 4, mat: 'gold', panel: 0 });
          b.torus(0.51 * k, 0.045, { axis: 'x', at: [-0.13 * k, 0, 0], seg: 18, tube: 4, mat: 'dark', panel: 0 });
          b.joint('carousel', { at: [0.2 * k, 0, 0], axis: 'x', spin: 12, fireSpin: 260, hidden: true }, () => {
            b.cyl(0.4 * k, 0.09, { axis: 'x', seg: 14, mat: 'secondary', bevel: 0.03, panel: 0 });
            b.radial(6, () => b.cyl(0.075 * k, 0.1, { axis: 'x', at: [0.05, 0.27 * k, 0], seg: 8, mat: 'gold', bevel: 0.015, panel: 0 }), { axis: 'x' });
            hub(b, 0.12 * k, 0.16, { at: [0.05, 0, 0], cap: 'dark' });
          });
          b.box([0.3 * k, 0.24, 0.5 * k], { at: [0, 0.42 * k, 0.24 * k], rot: [30, 0, 0], mat: 'frame', bevel: 0.04 });
          hose(b, [0, 0.42 * k, 0.4 * k], [-0.06, 0.62 * k, -0.5 * k], [0.12, 0.42, -0.02], 0.09, 'joint');
        });
      }
      if (p.load !== 'ammo drum') {
        const y = p.load === 'both' ? -1.12 * k : -0.42 * k, L = 0.8 * k, r = 0.25 * k;
        b.group({ at: [0.2 * k + 0.08, y, -0.08], rot: [14, 0, 0] }, () => {
          b.lathe([[0.01, L * 1.16], [r * 0.6, L * 1.02], [r, L * 0.68], [r, -L * 0.6], [r * 0.62, -L * 1.0], [0.05, -L * 1.2]], { axis: 'z', seg: 14, mat: 'white' });
          for (const z of [0.5, -0.4]) b.cyl(r * 1.08, 0.09, { axis: 'z', at: [0, 0, z * L], seg: 14, mat: 'joint', panel: 0 });
          b.cyl(r * 1.04, 0.2 * k, { axis: 'z', at: [0, 0, 0.05], seg: 14, mat: 'hazard', panel: 0 });
          b.radial(3, () => b.prism([[-L * 0.5, r * 0.8], [-L * 0.86, r * 0.6], [-L * 1.24, r * 1.7], [-L * 0.98, r * 1.8]], 0.05, { axis: 'x', mat: 'tertiary', bevel: 0.015, panel: 0 }), { axis: 'z', start: 0 });
          b.box([0.16, 0.24, 0.6 * k], { at: [-0.04, r * 1.1, 0], mat: 'frame', bevel: 0.03 });
        });
      }
    });
  },
});

import { PROFILE, definePart, hose, nozzle, range, toggle, type V3 } from '#engine';

export const reactorPack = definePart({
  id: 'backpack.reactor',
  kind: 'backpack',
  name: 'TOKAMAK PACK',
  blurb: 'An unshielded fusion ring with two lightning pylons. Stand somewhere else.',
  tags: ['vulture', 'bastion'],
  stats: { mass: 10, output: 110, thrust: 18, armor: -4 },
  params: {
    ring: range('Ring size', 0.7, 1.4, 1),
    coils: range('Coils', 6, 18, 12),
    pylons: range('Pylon height', 0.6, 1.8, 1.1),
    spread: range('Pylon spread', 0, 40, 16, 1),
    arcs: toggle('Open arcs', true),
  },
  build(b, p) {
    const R = 0.62 * p.ring;
    b.loft(PROFILE.plate, [[-0.76, 0.7, 0.3, 0, -0.16], [-0.2, 1.1, 0.4, 0, -0.2], [0.5, 1.1, 0.4, 0, -0.2], [0.8, 0.7, 0.26, 0, -0.14]], { mat: 'frame' });
    // Plasma ring wound in copper, open to the back.
    b.group({ at: [0, 0.05, -0.56] }, () => {
      b.cyl(R * 0.5, 0.42, { axis: 'z', at: [0, 0, 0.08], mat: 'secondary', seg: 12, bevel: 0.06 });
      b.cyl(R * 0.3, 0.5, { axis: 'z', at: [0, 0, 0.02], mat: 'dark', seg: 8, bevel: 0.03, panel: 0 });
      b.torus(R, 0.075 * p.ring, { axis: 'z', seg: 28, tube: 6, mat: 'energy', bias: -1, panel: 0 });
      b.radial(p.coils, (i) => {
        b.torus(0.17 * p.ring, 0.06, { axis: 'x', at: [0, R, 0], seg: 10, tube: 4, mat: i % 3 === 0 ? 'white' : 'gold', panel: 0 });
      }, { axis: 'z' });
      b.joint('rotor', { at: [0, 0, -0.2], axis: 'z', spin: 90, hidden: true }, () => {
        b.radial(3, () => b.prism([[-0.07, 0.08], [0.07, 0.08], [0.05, R * 0.86], [-0.05, R * 0.86]], 0.08, { mat: 'steel', bevel: 0.02, panel: 0 }), { axis: 'z' });
        b.cyl(0.11, 0.14, { axis: 'z', mat: 'hazard', seg: 6, bevel: 0.03, panel: 0 });
      });
      b.orb({ r: 0.13, at: [0, 0, -0.24] });
    });
    nozzle(b, 0.2, 0.36, { at: [0, -0.62, -0.4], rot: [-56, 0, 0], flame: 2, petals: 6 });
    const H = 1.7 * p.pylons, a = p.spread * Math.PI / 180;
    const base: V3 = [0.66, 0.62, -0.42], tip: V3 = [base[0] + Math.sin(a) * (H + 0.18), base[1] + Math.cos(a) * (H + 0.18), base[2] - 0.1];
    b.mirror((s) => {
      b.box([0.42, 0.46, 0.42], { at: [0.66, 0.46, -0.36], rot: [0, 0, -p.spread * 0.6], mat: 'primary', bevel: 0.07 });
      b.box([0.3, 0.12, 0.44], { at: [0.66, 0.32, -0.38], mat: 'hazard', bevel: 0.02, panel: 0 });
      // Tesla pylon: ribbed insulator, gilt toroid.
      b.group({ at: base, rot: [-3, 0, -p.spread] }, () => {
        b.cyl(0.07, H, { at: [0, H / 2, 0], mat: 'dark', seg: 8, panel: 0 });
        const n = Math.round(5 + p.pylons * 3);
        for (let i = 0; i < n; i++) { const t = i / n, r = 0.2 - t * 0.08; b.lathe([[0.07, -0.05], [r, -0.03], [r * 0.8, 0.03], [0.07, 0.05]], { at: [0, 0.12 + t * (H - 0.3), 0], seg: 10, mat: 'white', panel: 0, bias: -0.3 }); }
        b.torus(0.19, 0.075, { at: [0, H, 0], seg: 14, tube: 6, mat: 'gold', panel: 0 });
        b.sphere(0.1, { at: [0, H + 0.08, 0], mat: 'energy', panel: 0, seg: 8, rows: 6 });
        b.flare({ at: [0, H + 0.08, 0], r: 0.3, color: 'energy' });
      });
      hose(b, [0.86, 0.36, -0.44], [0.42, -0.4, -0.5], [0.24, -0.1, -0.16], 0.06, 'tertiary');
      hose(b, [0.76, 0.3, -0.52], [0.32, -0.5, -0.5], [0.24, -0.16, -0.26], 0.05, 'dark');
      b.box([0.28, 0.3, 0.3], { at: [0.62, -0.14, -0.3], mat: 'joint', bevel: 0.05, panel: 0 });
      b.socket(`wing.${s}`, { at: [0.76, -0.1, -0.38], accepts: 'wing', label: `Wing ${s}` });
      if (p.arcs) {
        const lo: V3 = [base[0] + Math.sin(a) * H * 0.45, base[1] + Math.cos(a) * H * 0.45, base[2] - 0.05];
        b.arc([0.4 * p.ring, 0.4 * p.ring + 0.05, -0.72], lo, { amp: 0.2 });
      }
    });
    if (p.arcs) {
      b.arc([-tip[0], tip[1], tip[2]], tip, { amp: 0.25 });
    }
  },
});

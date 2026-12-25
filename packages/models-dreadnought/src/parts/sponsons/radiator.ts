import { definePart, greeble, hose, range, toggle } from '#engine';

export const radiator = definePart({
  id: 'sponson.radiator',
  kind: 'sponson',
  name: 'HEAT ORGAN',
  blurb: 'Vents a battle in eleven minutes. Do not stand on the fourth deck.',
  tags: ['industrial', 'alien', 'cathedral'],
  stats: { mass: 30, cooling: 90, power: -6 },
  params: { height: range('Height', 1.4, 6, 3.4), vanes: range('Vanes', 4, 16, 9), length: range('Length', 1.4, 5, 2.8), reach: range('Reach', 0.6, 3, 1.3), both: toggle('Hang below too', true) },
  build(b, p) {
    const L = p.length, x = p.reach, H = p.height;
    b.box([x + 0.5, 0.9, L * 0.9], { at: [x / 2 + 0.05, 0, 0], mat: 'secondary', bevel: 0.12, panel: 0.8 });
    greeble(b, [L * 0.8, 0.6], { at: [x + 0.31, 0, 0], rot: [0, 90, 0], unit: 0.2, height: 0.16, density: 0.8, lights: 0.1 });
    const side = (s: 1 | -1, h: number) => b.group({ at: [x, s * 0.4, 0] }, () => {
      b.joint(s > 0 ? 'spreadUp' : 'spreadDown', { axis: 'z', min: -60, max: 60, rest: s * -8, deploy: s * -30, label: s > 0 ? 'Upper bank' : 'Lower bank' }, () => {
        b.group({ scale: [1, s, 1] }, () => {
          b.box([0.5, 0.3, L * 0.96], { at: [0, 0.1, 0], mat: 'frame', bevel: 0.05, panel: 0 });
          // Heat pipes up the middle, thin vanes across them, tallest amidships like organ pipes.
          const n = p.vanes;
          for (let i = 0; i < n; i++) {
            const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, z = u * L * 0.45, vh = h * (1 - 0.42 * u * u);
            b.prism([[-0.34, 0.2], [0.34, 0.2], [0.42, vh * 0.7], [0.2, vh], [-0.2, vh], [-0.42, vh * 0.7]], 0.09, { at: [0, 0, z], mat: i % 2 ? 'white' : 'tertiary', bevel: 0.01, panel: 0.6 });
            b.prism([[0.34, 0.2], [0.46, 0.2], [0.54, vh * 0.7], [0.42, vh * 0.7]], 0.13, { at: [0, 0, z], mat: 'steel', bevel: 0, panel: 0 });
            b.box([0.52, 0.05, 0.12], { at: [0, vh * 0.72, z], mat: 'heat', bias: -1.2, bevel: 0, panel: 0 });
            b.box([0.4, 0.07, 0.13], { at: [0, vh - 0.02, z], mat: 'trim', bevel: 0, panel: 0 });
          }
          for (const t of [0.24, 0.48]) { b.cyl(0.07, L * 0.94, { axis: 'z', at: [0.2, h * t, 0], seg: 6, mat: 'gold', panel: 0 }); b.cyl(0.07, L * 0.94, { axis: 'z', at: [-0.2, h * t, 0], seg: 6, mat: 'gold', panel: 0 }); }
          b.box([0.12, h * 0.5, L * 0.86], { at: [0, h * 0.3, 0], mat: 'heat', bias: -2.2, bevel: 0, panel: 0 });
        });
      });
    });
    side(1, H);
    if (p.both) side(-1, H * 0.62);
    hose(b, [0.1, 0.4, L * 0.3], [x - 0.1, 0.6, L * 0.36], [0, 0.4, 0.2], 0.09, 'joint');
    hose(b, [0.1, 0.4, -L * 0.3], [x - 0.1, 0.6, -L * 0.36], [0, 0.4, -0.2], 0.09, 'joint');
    b.motes({ at: [x, H, 0], r: 1.0, n: 10, color: 'heat', rise: 1.2 });
  },
});

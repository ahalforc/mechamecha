import { definePart, greeble, range, strip } from '#engine';

export const torpedo = definePart({
  id: 'silo.torpedo',
  kind: 'silo',
  name: 'LONG LANCE TUBES',
  blurb: 'Slanted torpedo tubes. Slow fish, long memory.',
  tags: ['naval', 'leviathan'],
  stats: { mass: 18, firepower: 44 },
  params: { tubes: range('Tubes', 2, 6, 4), length: range('Length', 1.2, 3, 2), slant: range('Slant', 6, 24, 12, 1) },
  build(b, p) {
    const s = 0.28, w = p.tubes * s, L = p.length;
    b.box([w + 0.16, 0.16, L + 0.1], { at: [0, 0.03, 0], mat: 'frame', bevel: 0.04, panel: 1.2 });
    // Wedge cradle that lifts the muzzles clear of the deck clutter.
    const lift = 0.2 + Math.sin((p.slant * Math.PI) / 180) * L * 0.6;
    b.prism([[-L * 0.3, 0.05], [L * 0.4, 0.05], [L * 0.36, lift - s * 0.3], [-L * 0.3, 0.2]], w * 0.9, { axis: 'x', mat: 'secondary', bevel: 0.03, panel: 1.2 });
    b.group({ at: [0, lift, L * 0.42], rot: [-p.slant, 0, 0] }, () => {
      b.row(p.tubes, [s, 0, 0], (i) => {
        b.cyl(s * 0.46, L * 0.62, { axis: 'z', at: [0, 0, -L * 0.3], mat: 'primary', seg: 10, bevel: 0.02, panel: 0 });
        b.cyl(s * 0.5, 0.1, { axis: 'z', at: [0, 0, -L * 0.18], mat: 'joint', seg: 10, panel: 0 });
        b.pipe(s * 0.5, s * 0.36, 0.14, { axis: 'z', at: [0, 0, 0], mat: 'steel', seg: 10, panel: 0 });
        b.cyl(s * 0.37, 0.02, { axis: 'z', at: [0, 0, 0.0], mat: 'dark', seg: 8, panel: 0 });
        b.joint(`fish${i}`, { slide: 'z', min: -0.5, max: 0.4, rest: -0.12, deploy: 0.1, recoil: -0.3, hidden: true }, () => b.lathe([[s * 0.28, -0.12], [s * 0.28, 0.02], [s * 0.18, 0.1], [0.01, 0.14]], { axis: 'z', seg: 8, mat: 'hazard', crease: 50, panel: 0 }));
        b.joint(`door${i}`, { at: [0, s * 0.5, 0.07], axis: 'x', min: -120, max: 0, deploy: -104, hidden: true }, () => b.cyl(s * 0.48, 0.05, { axis: 'z', at: [0, -s * 0.5, 0.03], mat: 'white', seg: 10, bevel: 0.015, panel: 0, bias: -0.6 }));
        b.muzzle({ at: [0, 0, 0.32], shot: 'missile', rate: 0.5, delay: i * 0.32, size: 1.5, color: 'glow' });
      });
    });
    // Reload gallery behind the tubes.
    b.box([w + 0.1, 0.26, L * 0.3], { at: [0, 0.16, -L * 0.34], mat: 'secondary', bevel: 0.05, panel: 1.2 });
    greeble(b, [w * 0.9, L * 0.24], { at: [0, 0.29, -L * 0.34], rot: [-90, 0, 0], unit: 0.16, height: 0.1, density: 0.8 });
    b.mirror(() => strip(b, [L * 0.4, 0.04], { at: [w / 2 + 0.08, 0.04, 0.1], rot: [0, 90, 0] }));
  },
});

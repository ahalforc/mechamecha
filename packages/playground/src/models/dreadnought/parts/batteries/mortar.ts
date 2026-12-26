import { bolts, definePart, greeble, range, toggle, windows } from '#engine';
import { trunnion, turntable } from './_mount.ts';

export const mortar = definePart({
  id: 'battery.mortar',
  kind: 'battery',
  name: 'KETTLEDRUM MORTAR',
  blurb: 'Fat, short and pointed at the sky. The deck dents a little each time.',
  tags: ['naval', 'industrial'],
  stats: { mass: 24, firepower: 50, armor: 12 },
  params: {
    tubes: range('Tubes', 1, 3, 2),
    calibre: range('Calibre', 0.7, 1.5, 1),
    length: range('Tube length', 0.6, 2, 1.05),
    dome: range('Dome', 0.8, 1.35, 1),
    skirt: toggle('Blast skirt', true),
  },
  build(b, p) {
    const R = 0.92 * p.dome, r = 0.23 * p.calibre, gap = r * 2.25, slot = gap * p.tubes + 0.06;
    turntable(b, R * 0.95, () => {
      // Half a dome each side of the firing slot, so the tubes really sit inside.
      const half = Math.max(0.1, (R * 2 - slot) / 2);
      const y0 = 0.32;
      b.lathe([0, 14, 28, 42, 56, 70, 83, 90].map((a) => [Math.cos((a * Math.PI) / 180) * R, y0 + Math.sin((a * Math.PI) / 180) * R] as const), { seg: 18, mat: 'primary', crease: 40, panel: 1 });
      b.lathe([[R * 0.97, 0.28], [R * 1.05, 0.31], [R * 1.05, 0.42], [R * 0.99, 0.46]], { seg: 18, mat: 'secondary', panel: 0 });
      // Raised rails and dark slot running over the crown.
      b.torus(R * 0.96, 0, { axis: 'x', at: [0, y0, 0], arc: 132, start: 0, seg: 34, band: [0.16, slot], mat: 'frame', panel: 0 });
      // Roller shutter closing the slot under the tubes.
      b.group({ at: [0, y0, 0] }, () => b.radial(15, () => b.box([slot * 0.94, 0.05, 0.05], { at: [0, 0, R * 1.045], mat: 'joint', bevel: 0, panel: 0, bias: -0.8 }), { axis: 'x', start: -128, arc: 124 }));
      b.mirror(() => {
        b.torus(R * 1.0, 0, { axis: 'x', at: [slot / 2 + 0.05, y0, 0], arc: 136, start: 0, seg: 30, band: [0.24, 0.11], mat: 'frame', panel: 0 });
        bolts(b, [[0, 0], [0.16, 0.05], [-0.16, 0.05]], 0.035, { at: [R * 0.9, y0 + 0.36, 0], rot: [-22, 90, 0] });
        if (half > 0.2) windows(b, [0.4, 0.1], 4, 1, { at: [R * 0.76, 0.66, R * 0.52], rot: [-18, 56, 0] });
      });
      b.box([slot + 0.4, 0.34, 0.36], { at: [0, 0.48, -R * 0.94], mat: 'secondary', bevel: 0.06 });
      greeble(b, [slot + 0.24, 0.26], { at: [0, 0.48, -R * 0.94 - 0.18], rot: [0, 180, 0], unit: 0.13, height: 0.1, density: 0.9 });
      if (p.skirt) b.radial(10, (i) => b.box([R * 0.5, 0.3, 0.07], { at: [0, 0.36, R * 1.12], rot: [-24, 0, 0], mat: i % 3 === 1 ? 'hazard' : 'secondary', bevel: 0.02, panel: 0 }), { start: 45, arc: 270 });
      trunnion(b, [0, 0.42, 0], { min: -84, max: -14, rest: -46, deploy: -58 }, () => {
        b.row(p.tubes, [gap, 0, 0], (i) => {
          b.joint(`recoil${i}`, { slide: 'z', min: -0.4, max: 0, recoil: -0.3, hidden: true }, () => {
            const z = R * 0.55, L = p.length;
            b.pipe(r * 1.12, r * 0.6, 0.4, { axis: 'z', at: [0, 0, z + 0.1], mat: 'joint', seg: 12, panel: 0 });
            b.lathe([[r * 0.68, z], [r * 0.95, z], [r * 0.9, z + L * 0.72], [r * 1.18, z + L * 0.76], [r * 1.18, z + L], [r * 0.78, z + L], [r * 0.68, z + L * 0.8]], { axis: 'z', closed: true, seg: 12, mat: 'steel', panel: 0 });
            b.torus(r * 1.0, r * 0.12, { axis: 'z', at: [0, 0, z + L * 0.5], seg: 12, tube: 4, mat: 'hazard', panel: 0 });
            b.cyl(r * 0.75, 0.02, { axis: 'z', at: [0, 0, z + L * 0.86], mat: 'dark', seg: 10, panel: 0 });
            b.muzzle({ at: [0, 0, z + L], shot: 'shell', rate: 0.7, delay: i * 0.35, size: 2.6 * p.calibre, color: 'heat' });
          });
        });
      });
    }, 14);
  },
});

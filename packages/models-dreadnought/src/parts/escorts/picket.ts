import { PROFILE, definePart, greeble, range, strip, toggle, windows, type PartBuilder, type Slot } from '#engine';
import { orbit } from './_orbit.ts';

/** Frigate about 3.4 units long, bow toward +Z. */
function frigate(b: PartBuilder, id: string, coat: Slot, guns: number, i: number) {
  // Knife bow, slab midships, and a drive block that is wider than the hull.
  b.loft(PROFILE.oct, [[-1.1, 0.42, 0.5], [-0.5, 0.46, 0.52], [0.5, 0.4, 0.46, 0, 0.01], [1.2, 0.24, 0.34, 0, 0.04], [1.86, 0.03, 0.1, 0, 0.12]], { axis: 'z', mat: coat, crease: 24, panel: 1.4 });
  b.loft(PROFILE.oct, [[-0.9, 0.5, 0.16, 0, -0.12], [0.6, 0.46, 0.15, 0, -0.1], [1.5, 0.18, 0.08, 0, 0]], { axis: 'z', mat: 'secondary', panel: 1 });
  b.loft(PROFILE.oct, [[-1.62, 0.6, 0.44], [-1.44, 0.72, 0.56], [-0.98, 0.66, 0.54], [-0.86, 0.44, 0.44]], { axis: 'z', mat: 'frame', panel: 1 });
  b.box([0.74, 0.1, 0.16], { at: [0, 0, -1.2], mat: 'hazard', bevel: 0.02, panel: 0 });
  b.mirror(() => {
    b.cyl(0.13, 0.24, { r2: 0.17, axis: 'z', at: [0.19, 0, -1.72], rot: [0, 180, 0], mat: 'joint', seg: 9, panel: 0 });
    b.cyl(0.1, 0.02, { axis: 'z', at: [0.19, 0, -1.85], mat: 'heat', seg: 8, panel: 0 });
    b.flame({ at: [0.19, 0, -1.84], r: 0.13, len: 1.3, always: true });
    b.prism([[-1.5, 0], [-1.0, 0], [-1.36, 0.5], [-1.66, 0.54]], 0.05, { axis: 'x', at: [0.33, 0.02, 0], rot: [0, 0, -62], mat: coat, bevel: 0.015, panel: 0 });
    windows(b, [0.9, 0.09], 9, 1, { at: [0.232, 0.05, 0.02], rot: [0, 90, 0], lit: 0.8 });
    b.cyl(0.05, 0.62, { axis: 'z', at: [0.27, -0.06, -0.36], mat: 'steel', seg: 6, bevel: 0.015, panel: 0 });
  });
  // Stepped bridge with a lit visor and a radar mast.
  b.box([0.3, 0.2, 0.52], { at: [0, 0.34, -0.42], mat: 'primary', bevel: 0.03, panel: 0 });
  b.box([0.24, 0.16, 0.32], { at: [0, 0.5, -0.4], mat: 'white', bevel: 0.03, panel: 0 });
  strip(b, [0.2, 0.04], { at: [0, 0.52, -0.235] });
  b.cyl(0.018, 0.5, { at: [0, 0.8, -0.48], mat: 'steel', seg: 4, panel: 0 });
  for (const [y, w] of [[0.78, 0.3], [0.94, 0.18]] as const) b.box([w, 0.02, 0.02], { at: [0, y, -0.48], mat: 'steel', bevel: 0, panel: 0 });
  b.flare({ at: [0, 1.06, -0.48], r: 0.22, color: 'hazard', blink: 0.8 });
  greeble(b, [0.24, 0.3], { at: [0, 0.255, -0.86], rot: [-90, 0, 0], unit: 0.09, height: 0.09, density: 0.8 });
  // Turrets on the centreline. The second one stands on a barbette and fires over the first, the third hangs below.
  b.cyl(0.13, 0.2, { at: [0, 0.29, 0.3], mat: 'frame', seg: 9, panel: 0 });
  for (let g = 0; g < guns; g++) b.group({ at: [0, [0.23, 0.39, -0.24][g]!, [0.82, 0.3, 0.2][g]!], rot: [0, 0, g === 2 ? 180 : 0] }, () => b.joint(`${id}gun${g}`, { axis: 'y', min: -150, max: 150, aim: 'yaw', hidden: true }, () => {
    b.prism([[-0.14, 0], [0.1, 0], [0.13, 0.05], [0.04, 0.13], [-0.13, 0.13]], 0.22, { axis: 'x', mat: 'primary', bevel: 0.015, panel: 0 });
    b.mirror(() => b.pipe(0.024, 0.012, 0.36, { axis: 'z', at: [0.05, 0.08, 0.27], mat: 'steel', seg: 5, panel: 0 }));
    b.muzzle({ at: [0, 0.08, 0.5], shot: 'shell', rate: 0.9, delay: 0.1 + ((i * 0.37 + g * 0.41) % 1), size: 0.6, color: 'light' });
  }));
  for (const s of [1, -1]) b.decal('number', [0.34, 0.26], { at: [s * 0.2, 0.06, 0.86], rot: [0, s * 83, 0] });
}

export const picket = definePart({
  id: 'escort.picket',
  kind: 'escort',
  name: 'PICKET LINE',
  blurb: 'Two frigates with four hundred crew each. They look like toys from the bridge.',
  tags: ['naval', 'leviathan', 'industrial', 'cathedral'],
  stats: { defense: 48, firepower: 46, crew: 380 },
  params: {
    ships: range('Frigates', 1, 5, 2),
    radius: range('Station radius', 7.5, 12, 8.4, 0.1),
    size: range('Frigate size', 0.7, 1.6, 1.15),
    guns: range('Turrets', 1, 3, 3),
    speed: range('Orbit speed', -6, 6, 0, 0.5),
    livery: toggle('Mixed livery', true),
  },
  build(b, p) {
    for (let i = 0; i < p.ships; i++) {
      orbit(b, { id: `p${i}`, r: p.radius, z: [3.5, -2, 8, -7, 1][i]!, phase: [104, -98, -128, 132, 178][i]!, speed: p.speed, upright: true, spread: 0.8, bob: 0.18, gap: 0.95 * p.size, half: 2.1 * p.size, show: [(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.7 * p.size, (i % 2) * 0.4, -Math.ceil(i / 2) * 1.3 * p.size] }, () =>
        b.group({ scale: p.size }, () => frigate(b, `p${i}`, p.livery && i % 2 ? 'tertiary' : 'primary', p.guns, i)));
    }
  },
});

import { definePart, range, toggle, windows } from '#engine';
import { orbit } from './_orbit.ts';

export const tugs = definePart({
  id: 'escort.tugs',
  kind: 'escort',
  name: 'TUG GANG',
  blurb: 'Fat little tugs hauling freight on short cables. Union rules, long breaks.',
  tags: ['industrial', 'naval'],
  stats: { mobility: 16, crew: 14, defense: 6 },
  params: {
    count: range('Tugs', 1, 8, 5),
    radius: range('Station radius', 7.5, 12, 8, 0.1),
    size: range('Tug size', 0.7, 2, 1.35),
    cargo: range('Crates in tow', 0, 4, 2),
    speed: range('Orbit speed', -8, 8, 2, 0.5),
    lamps: toggle('Beacons', true),
  },
  build(b, p) {
    const paint = ['hazard', 'tertiary', 'white', 'primary', 'gold'] as const;
    for (let i = 0; i < p.count; i++) {
      orbit(b, { id: `t${i}`, r: p.radius + (i % 2) * 1.1, z: [6, -3, 10, 2, -8, 13, -5, 8][i]!, phase: -64 + i * 129, speed: p.speed, upright: true, bob: 0.25, gap: 0.95 * p.size, half: (1 + p.cargo * 0.8) * p.size, show: [(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.35 * p.size, (i % 3) * 0.4, -Math.ceil(i / 2) * 0.7] }, () => {
        b.joint(`t${i}yaw`, { axis: 'y', min: -180, max: 180, rest: (i % 3 - 1) * 14, sway: [8, 0.04, i * 0.21], hidden: true }, () => b.group({ scale: p.size }, () => {
          // Stubby hull: all engine, bumper and cab.
          b.box([0.5, 0.36, 0.62], { mat: 'hazard', bevel: 0.07, panel: 0 });
          b.box([0.54, 0.09, 0.66], { at: [0, -0.06, 0], mat: 'frame', bevel: 0.02, panel: 0 });
          b.box([0.3, 0.2, 0.26], { at: [0, 0.25, 0.1], mat: 'white', bevel: 0.03, panel: 0 });
          windows(b, [0.24, 0.12], 2, 1, { at: [0, 0.27, 0.235], lit: 1 });
          b.box([0.58, 0.14, 0.1], { at: [0, -0.02, 0.36], mat: 'dark', bias: 1.5, bevel: 0.03, panel: 0 });
          b.mirror((s) => {
            b.cyl(0.15, 0.44, { axis: 'z', at: [0.34, 0.02, -0.18], mat: 'joint', seg: 8, bevel: 0.03, panel: 0 });
            b.cyl(0.11, 0.1, { r2: 0.15, axis: 'z', at: [0.34, 0.02, -0.42], rot: [0, 180, 0], mat: 'dark', seg: 8, panel: 0 });
            b.flame({ at: [0.34, 0.02, -0.44], r: 0.14, len: 0.9, always: true });
            // Pusher arms with rubber pads.
            b.joint(`t${i}arm${s}`, { at: [0.2, -0.14, 0.32], axis: 'y', min: -50, max: 50, rest: 14, sway: [7, 0.13, i * 0.3], hidden: true }, () => { b.box([0.07, 0.07, 0.34], { at: [0, 0, 0.16], mat: 'steel', bevel: 0.01, panel: 0 }); b.box([0.17, 0.17, 0.07], { at: [0, 0, 0.35], mat: 'dark', bias: 1, bevel: 0.02, panel: 0 }); });
          });
          b.cyl(0.02, 0.24, { at: [-0.1, 0.46, 0.04], mat: 'steel', seg: 4, panel: 0 });
          if (p.lamps) b.flare({ at: [-0.1, 0.6, 0.04], r: 0.24, color: 'hazard', blink: 1.2 });
          if (p.cargo) b.tube([[0, 0, -0.3], [0, -0.08, -0.7], [0, 0, -1.0]], 0.018, { mat: 'steel', seg: 4, panel: 0 });
          for (let c = 0; c < p.cargo; c++) b.joint(`t${i}crate${c}`, { at: [0, 0, -1.02 - c * 0.86], axis: 'y', min: -30, max: 30, sway: [4, 0.09, c * 0.2 + i * 0.3], hidden: true }, () => {
            b.box([0.42, 0.42, 0.74], { at: [0, 0, -0.38], mat: paint[(i + c * 2) % paint.length]!, bevel: 0.02, panel: 1.6 });
            for (const z of [-0.04, -0.72]) b.box([0.46, 0.46, 0.06], { at: [0, 0, z], mat: 'frame', bevel: 0.01, panel: 0 });
          });
        }));
      });
    }
  },
});

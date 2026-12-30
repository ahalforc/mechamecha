import { PROFILE, choice, definePart, hub, range, toggle } from '#engine';
import { armRig, gun } from '../_rig.ts';
import { ladder, ports, slab } from '../_shapes.ts';

/** No hand. The arm is the gun, and the gun is also a wall. */
export const broadsideArm = definePart({
  id: 'arm.broadside',
  kind: 'arm',
  name: 'BROADSIDE',
  blurb: 'Main battery of a battleship with an elbow. Folded in front of the hull it makes a good wall.',
  tags: ['citadel', 'titan', 'gun'],
  stats: { mass: 30, armor: 34, firepower: 60, mobility: -6 },
  params: { length: range('Barrel length', 0.8, 1.35, 1), bulk: range('Bulk', 0.85, 1.25, 1), barrels: choice('Barrels', ['3', '2', '1'], '3'), rows: range('Rows of plates', 3, 7, 5, 1), brake: toggle('Muzzle brakes', true) },
  build(b, p) {
    const up = 1.6, k = p.bulk, len = 2.9 * p.length, n = p.rows;
    armRig(b, {
      up, spread: 22, elbow: -22, plate: 'shoulder.citadel', plateAt: [0.2, 0.2, 0],
      shoulder: () => { b.sphere(0.5 * k, { mat: 'joint', panel: 0 }); },
      upper: () => {
        b.cyl(0.42 * k, up, { at: [0, -up / 2, 0], mat: 'frame', seg: 14, panel: 0 });
        slab(b, [0.96 * k, 0.8, 1.0 * k], { at: [0, -0.82, 0], mat: 'secondary', cut: 0.12 });
      },
      fore: () => {
        hub(b, 0.54 * k, 1.1 * k, { cap: 'secondary' });
        b.loft(PROFILE.plate, [[0.34, 0.8 * k, 0.8 * k], [0.1, 1.0 * k, 1.1 * k], [-len + 0.5, 1.06 * k, 1.16 * k], [-len + 0.36, 0.9 * k, 1.0 * k]], { mat: 'frame' });
        // A back like an armadillo.
        for (let r = 0; r < n; r++) {
          const h = (len - 0.4) / n, y = 0.2 - (r + 0.5) * h, s = 1 + 0.12 * Math.sin(((r + 0.5) / n) * Math.PI);
          b.prism([[-0.66 * k * s, 0], [-0.52 * k * s, 0.34 * k], [0, 0.46 * k * s], [0.52 * k * s, 0.34 * k], [0.66 * k * s, 0], [0.5 * k, -0.1], [-0.5 * k, -0.1]], h * 1.04, { axis: 'y', at: [0.36 * k, y, 0], rot: [0, 90, 0], mat: r % 3 === 1 ? 'white' : 'primary', bevel: 0.05, bias: b.rand(-0.4, 0.4) });
        }
        ports(b, 0.7 * k, 6, { at: [-0.06, -0.3, 0.6 * k] });
        ladder(b, len - 0.9, { at: [-0.2 * k, -len + 0.5, -0.6 * k], rot: [0, 180, 0] });
        b.decal('number', [0.5, 0.5], { at: [-0.54 * k, -len * 0.5, 0], rot: [0, -90, 0], mat: 'white' });
        // Down the arm is +Z in here.
        b.group({ at: [0, -len + 0.44, 0], rot: [90, 0, 0] }, () => {
          b.box([0.86 * k, 0.94 * k, 0.2], { mat: 'dark', bevel: 0.05, panel: 0 });
          const c = Number(p.barrels), r = c === 1 ? 0.3 : 0.17;
          for (let i = 0; i < c; i++) gun(b, `recoil${i}`, [c === 1 ? 0 : (i - (c - 1) / 2) * 0.05, c === 1 ? 0 : (i - (c - 1) / 2) * 0.34 * k, -0.2], r * k, 0.9, { shot: 'shell', rate: 0.5, delay: i * 0.22, size: c === 1 ? 4 : 2.8, brake: p.brake });
        });
      },
    });
  },
});

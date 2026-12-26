import { PROFILE, bolts, choice, definePart, hatch, hose, range, toggle, vent } from '#engine';
import { shell } from '../torsos/_shapes.ts';
import { neck } from './_neck.ts';

export const bastionHead = definePart({
  id: 'head.bastion',
  kind: 'head',
  name: 'MONO TURRET',
  blurb: 'Tank turret for a head: one eye on a rail and smoke mortars over the ear.',
  tags: ['bastion'],
  stats: { mass: 4, sensors: 20, armor: 9, firepower: 6 },
  params: {
    size: range('Size', 0.8, 1.4, 1.08),
    brow: range('Brow overhang', 0, 1, 0.5),
    eye: choice('Eye', ['mono', 'binocular', 'triad'], 'mono'),
    smoke: range('Smoke tubes', 0, 4, 3, 1),
    hoses: toggle('Breather hoses', true),
  },
  build(b, p) {
    neck(b, p.size, () => {
      b.cyl(0.3, 0.12, { at: [0, 0.14, -0.04], mat: 'joint', bevel: 0.03, seg: 14, panel: 0 });
      // Lower hull, a boat-shaped jaw.
      b.loft(PROFILE.plate, [[-0.42, 0.56, 0.24, 0, 0.32], [-0.12, 0.82, 0.32, 0, 0.3], [0.26, 0.74, 0.32, 0, 0.28], [0.5, 0.42, 0.22, 0, 0.26]], { axis: 'z', mat: 'secondary' });
      b.prism([[0.3, 0.1], [0.56, 0.12], [0.64, 0.24], [0.54, 0.4], [0.3, 0.4]], 0.34, { axis: 'x', mat: 'primary', bevel: 0.05, panel: 0 });
      vent(b, [0.24, 0.15], { at: [0, 0.255, 0.615], rot: [18, 0, 0], slats: 3, mat: 'steel' });
      // Eye rail.
      shell(b, 0.42, 0.42, 0.62, 0.42, { arc: 300, seg: 18, t: 0.12, squash: 1.04, mat: 'dark', panel: 0 });
      shell(b, 0.445, 0.445, 0.465, 0.43, { arc: 236, seg: 16, t: 0.06, squash: 1.04, mat: 'steel', panel: 0 });
      b.cyl(0.33, 0.3, { at: [0, 0.52, 0], mat: 'dark', seg: 14, panel: 0 });
      b.joint('eye', { at: [0, 0.53, 0], axis: 'y', min: -95, max: 95, sway: [30, 0.08, 0], label: 'Eye rail' }, () => {
        const lens = (a: number, r: number) => b.group({ rot: [0, a, 0] }, () => {
          b.pipe(r * 1.45, r, 0.12, { axis: 'z', at: [0, 0, 0.42], seg: 12, mat: 'steel', panel: 0 });
          b.sphere(r, { at: [0, 0, 0.42], mat: 'glow', seg: 10, rows: 6, panel: 0 });
          b.flare({ at: [0, 0, 0.52], r: r * 2.8 });
        });
        if (p.eye === 'mono') lens(0, 0.088);
        if (p.eye === 'binocular') { lens(-14, 0.07); lens(14, 0.07); }
        if (p.eye === 'triad') { lens(0, 0.08); lens(-24, 0.045); lens(22, 0.045); }
      });
      // Turret roof overhanging the slot.
      const o = p.brow * 0.16;
      b.prism([[-0.56, 0.6], [-0.6, 0.74], [-0.36, 0.9], [0.12, 0.92], [0.46 + o, 0.7], [0.5 + o, 0.6]], 0.6, { axis: 'x', mat: 'primary', bevel: 0.08 });
      b.mirror(() => {
        b.prism([[-0.46, 0.58], [-0.44, 0.76], [0.06, 0.8], [0.36 + o, 0.65], [0.36 + o, 0.58]], 0.24, { axis: 'x', at: [0.34, 0, 0], rot: [0, 0, -7], mat: 'primary', bevel: 0.06 });
        // Ear drum, bolted armour cheek.
        b.cyl(0.2, 0.16, { axis: 'x', at: [0.42, 0.46, -0.1], mat: 'tertiary', bevel: 0.03, seg: 12, panel: 0 });
        b.cyl(0.1, 0.22, { axis: 'x', at: [0.42, 0.46, -0.1], mat: 'joint', bevel: 0.02, seg: 6, panel: 0 });
        if (p.hoses) {
          hose(b, [0.15, 0.2, 0.52], [0.36, 0.28, -0.26], [0.26, -0.12, 0.12], 0.055, 'dark');
          b.torus(0.075, 0.025, { at: [0.17, 0.19, 0.5], axis: 'z', seg: 8, tube: 4, mat: 'gold', panel: 0 });
        }
      });
      b.box([0.2, 0.04, 0.5], { at: [-0.1, 0.92, -0.12], mat: 'secondary', bevel: 0.01, panel: 0 });
      hatch(b, [0.24, 0.24], { at: [0.16, 0.91, -0.2], rot: [-90, 0, 0], mat: 'secondary' });
      b.box([0.12, 0.12, 0.14], { at: [-0.12, 0.98, 0.06], mat: 'frame', bevel: 0.02, panel: 0 });
      b.box([0.08, 0.05, 0.02], { at: [-0.12, 0.99, 0.135], mat: 'glass', bevel: 0, panel: 0 });
      bolts(b, [[-0.22, 0], [0.22, 0]], 0.025, { at: [0, 0.68, 0.52 + o] });
      // Smoke dischargers on one side only.
      b.group({ at: [-0.44, 0.7, 0.12], rot: [-24, -26, 0] }, () => b.row(p.smoke, [-0.1, 0.02, 0], (i) => {
        b.pipe(0.055, 0.035, 0.24, { axis: 'z', at: [0, 0.04, 0.1], seg: 8, mat: 'joint', panel: 0 });
        b.cyl(0.036, 0.02, { axis: 'z', at: [0, 0.04, 0.2], seg: 8, mat: 'hazard', panel: 0 });
        b.muzzle({ at: [0, 0.04, 0.3], shot: 'missile', rate: 0.4, delay: 0.2 + i * 0.16, size: 0.35, color: 'heat' });
      }, false));
      b.box([0.5, 0.2, 0.16], { at: [0, 0.72, -0.62], mat: 'frame', bevel: 0.03, panel: 0 });
      b.mirror((s) => b.socket(`crest.${s}`, { at: [0.5, 0.5, -0.1], accepts: 'crest', label: `Antenna ${s}` }));
    }, { r: 0.22, yaw: 120, pitch: 22 });
  },
});

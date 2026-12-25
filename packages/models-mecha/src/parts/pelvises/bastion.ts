import { PROFILE, bolts, definePart, hatch, piston, range, toggle, vent } from '#engine';
import { waist } from './_waist.ts';

export const bastionPelvis = definePart({
  id: 'pelvis.bastion',
  kind: 'pelvis',
  name: 'ORDNANCE BELT',
  blurb: 'Wide truck hips with the ready rounds worn outside, where everybody can count them.',
  tags: ['bastion'],
  stats: { mass: 11, armor: 18, firepower: 6 },
  params: {
    width: range('Hip width', 0.9, 1.45, 1.12),
    shells: range('Belt rounds', 0, 9, 6, 1),
    racks: range('Rear racks', 0, 1.5, 1),
    skirt: range('Front plates', 0, 1.5, 0.9),
    hazard: toggle('Hazard paint', true),
  },
  build(b, p) {
    const w = p.width;
    waist(b, () => {
      b.cyl(0.42, 0.2, { at: [0, 0, 0], mat: 'joint', seg: 16, bevel: 0.03, panel: 0 });
      b.radial(12, () => b.box([0.07, 0.12, 0.05], { at: [0, 0.02, 0.42], mat: 'frame', bevel: 0, panel: 0 }));
      b.loft(PROFILE.plate, [[-0.02, 1.0, 0.84], [-0.2, 1.3 * w, 0.96], [-0.56, 1.16 * w, 0.88], [-0.9, 0.5, 0.6]], { mat: 'secondary' });
      // Glacis: ploughshare front with a towing eye.
      b.prism([[0.2, -0.04], [0.52, -0.12], [0.72, -0.44], [0.5, -1.08], [0.24, -1.12], [0.1, -0.5]], 0.5, { axis: 'x', mat: 'primary', bevel: 0.09 });
      b.prism([[0.46, -0.1], [0.66, -0.36], [0.78, -0.44], [0.62, -0.66], [0.5, -0.4]], 0.3, { axis: 'x', mat: 'tertiary', bevel: 0.03, panel: 0 });
      b.torus(0.09, 0.03, { axis: 'z', at: [0, -0.74, 0.68], seg: 10, tube: 4, mat: 'joint', panel: 0 });

      // Cartridge belt across the front.
      const n = p.shells;
      for (let i = 0; i < n; i++) {
        const f = n > 1 ? i / (n - 1) - 0.5 : 0, a = f * 118;
        b.group({ rot: [0, a, 0], at: [Math.sin(a * Math.PI / 180) * 0.16 * w, 0, 0] }, () => {
          b.lathe([[0.075, -0.24], [0.08, -0.2], [0.08, 0.1], [0.055, 0.16]], { at: [0, -0.1, 0.62], seg: 8, mat: 'gold', panel: 0 });
          b.lathe([[0.058, 0.14], [0.05, 0.24], [0.012, 0.36]], { at: [0, -0.1, 0.62], seg: 8, mat: i % 3 ? 'joint' : 'hazard', panel: 0 });
          b.box([0.2, 0.09, 0.08], { at: [0, -0.16, 0.66], mat: 'dark', bevel: 0.01, panel: 0 });
        });
      }

      b.mirror((side) => {
        // Hip housings.
        b.prism([[0.28, 0.0], [0.86 * w, -0.02], [1.0 * w, -0.26], [0.86 * w, -0.56], [0.4 * w, -0.5]], 0.62, { at: [0, 0, 0], mat: 'primary', bevel: 0.08 });
        b.cyl(0.3, 0.32, { axis: 'x', at: [0.58 * w, -0.52, 0], mat: 'joint', bevel: 0.05, seg: 12, panel: 0 });
        piston(b, [0.28 * w, -0.2, 0.34], [0.62 * w, -0.62, 0.24], 0.06);
        if (p.skirt > 0.05) {
          const s = p.skirt;
          b.joint(`frontSkirt${side}`, { at: [0.55 * w, -0.24, 0.46], axis: 'x', min: -80, max: 10, rest: -10, label: 'Front plate', sway: [0.7, 0.3, 0.1] }, () => {
            b.prism([[-0.27, 0.04], [0.32, 0.04], [0.38, -0.3 * s], [0.34, -0.82 * s], [-0.14, -0.82 * s], [-0.29, -0.62 * s]], 0.16, { mat: 'primary', bevel: 0.05 });
            hatch(b, [0.38, 0.36 * s], { at: [0.04, -0.4 * s, 0.08], mat: 'secondary' });
            if (p.hazard) b.decal('stripes', [0.46, 0.11], { at: [0.09, -0.735 * s, 0.085], mat: 'hazard' });
            bolts(b, [[-0.2, -0.05], [0.24, -0.05]], 0.035, { at: [0, 0, 0.09] });
          });
        }
        // Ready racks: tank rounds nose-out behind each hip.
        if (p.racks > 0.1) {
          const s = p.racks;
          b.group({ at: [0.62 * w, -0.24, -0.54], rot: [-14, 18, 0], scale: s }, () => {
            b.box([0.62, 0.66, 0.5], { at: [0, 0, -0.1], mat: 'secondary', bevel: 0.04 });
            b.box([0.7, 0.1, 0.62], { at: [0, 0.32, -0.1], mat: 'tertiary', bevel: 0.02, panel: 0 });
            for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
              b.lathe([[0.11, 0], [0.11, 0.16], [0.09, 0.3], [0.02, 0.48]], { axis: 'z', rot: [0, 180, 0], at: [-0.15 + x * 0.3, -0.16 + y * 0.29, -0.3], seg: 9, mat: (x + y) % 2 ? 'hazard' : 'gold', panel: 0 });
            }
          });
        }
      });
      vent(b, [0.5, 0.32], { at: [0, -0.34, -0.45], rot: [0, 180, 0], slats: 3, mat: 'joint' });
      b.decal('warning', [0.24, 0.24], { at: [0.28 * w, -0.62, 0.447], mat: 'hazard' });
      b.mirror((s) => b.socket(`leg.${s}`, { at: [0.72 * w, -0.52, 0], accepts: 'leg', label: `Leg ${s}`, default: 'leg.bastion', optional: false }));
      b.mirror((s) => b.socket(`hip.${s}`, { at: [0.96 * w, -0.2, -0.02], accepts: 'hip', label: `Side skirt ${s}`, default: 'hip.bastion' }));
      b.socket('tail', { at: [0, -0.35, -0.5], accepts: 'tail', label: 'Tail', trails: true });
    });
  },
});

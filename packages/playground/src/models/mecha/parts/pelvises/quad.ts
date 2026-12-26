import { PROFILE, bellows, definePart, hose, hub, piston, range, squircle, strip, toggle, vent } from '#engine';
import { shell, sweep } from '../torsos/_shapes.ts';
import { waist } from './_waist.ts';

export const quadPelvis = definePart({
  id: 'pelvis.quad',
  kind: 'pelvis',
  name: 'ARACHNE',
  blurb: 'Spider body with four hips on outriggers. Takes any leg you own, twice.',
  tags: ['vulture', 'relic', 'bastion'],
  stats: { mass: 13, armor: 16, mobility: 14 },
  params: {
    span: range('Hip span', 0.8, 1.4, 1),
    splay: range('Leg splay', 0, 32, 15, 1),
    turn: range('Leg turnout', 10, 60, 38, 1),
    abdomen: range('Abdomen', 0, 1.6, 1),
    spikes: toggle('Dorsal spikes', true),
  },
  build(b, p) {
    const s = p.span, A = p.abdomen;
    waist(b, () => {
      bellows(b, 0.32, 0.34, 4, { at: [0, -0.06, 0.04], mat: 'dark' });
      b.torus(0.36, 0.06, { at: [0, 0.03, 0.02], mat: 'joint', seg: 16, tube: 5, panel: 0 });
      // Thorax: low, wide wedge with a jutting prow.
      b.loft(squircle(3, 14), [[-1.0 * s, 0.7, 0.5, 0, -0.46], [-0.4 * s, 1.3 * s, 0.74, 0, -0.5], [0.35 * s, 1.34 * s, 0.72, 0, -0.5], [0.95 * s, 0.8, 0.48, 0, -0.54], [1.36 * s, 0.24, 0.2, 0, -0.6]], { axis: 'z', mat: 'primary', crease: 42 });
      b.prism([[-0.5 * s, -0.12], [0.3 * s, -0.08], [1.16 * s, -0.34], [1.54 * s, -0.62], [1.1 * s, -0.56], [0.2 * s, -0.3]], 0.44, { axis: 'x', mat: 'secondary', bevel: 0.06 });
      b.mirror(() => {
        // Fangs and spare eyes under the prow.
        sweep(b, [[0.16, -0.66, 1.1 * s, 0.09], [0.24, -0.82, 1.32 * s, 0.08], [0.14, -1.12, 1.4 * s, 0.008]], { mat: 'steel', k: 1.2, seg: 6 });
        b.sphere(0.06, { at: [0.17, -0.47, 1.18 * s], mat: 'glow', seg: 7, rows: 5, panel: 0 });
        b.sphere(0.04, { at: [0.29, -0.45, 1.04 * s], mat: 'glow', seg: 6, rows: 4, panel: 0 });
        vent(b, [0.44, 0.24], { at: [0.66 * s, -0.46, 0], rot: [0, 90, 0], slats: 3, mat: 'joint' });
      });
      b.box([0.9 * s, 0.24, 1.3 * s], { at: [0, -0.86, 0], mat: 'frame', bevel: 0.05 });

      // Abdomen slung behind on its own hinge.
      if (A > 0.1) b.joint('abdomen', { at: [0, -0.46, -0.9 * s], axis: 'x', min: -30, max: 40, rest: 10, deploy: 26, sway: [2, 0.2, 0], label: 'Abdomen' }, () => {
        b.sphere(0.24, { mat: 'joint', seg: 10, rows: 7, panel: 0 });
        b.loft(squircle(2.3, 14), [[-0.1, 0.3 * A, 0.3 * A], [-0.5 * A, 0.92 * A, 0.84 * A, 0, 0.06], [-1.05 * A, 1.02 * A, 0.94 * A, 0, 0.08], [-1.6 * A, 0.6 * A, 0.56 * A, 0, 0], [-1.95 * A, 0.1, 0.1, 0, -0.1]], { axis: 'z', mat: 'secondary', crease: 60, circuit: 0.8 });
        for (let i = 0; i < 4; i++) {
          const t = i / 3, r = (0.5 - Math.abs(t - 0.4) * 0.26) * A;
          b.group({ at: [0, 0.07, (-0.42 - t * 1.05) * A], rot: [-90, 0, 0] }, () => shell(b, r * 0.92, r * 1.1, 0.16 * A, -0.2 * A, { arc: 196, turn: 180, seg: 8, squash: 0.94, t: 0.05, dip: 0.08, mat: i % 2 ? 'white' : 'primary', panel: 0 }));
          if (p.spikes) sweep(b, [[0, 0.46 * A, (-0.4 - t * 1.0) * A, 0.09, 0.11], [0, 0.72 * A, (-0.56 - t * 1.02) * A, 0.06], [0, (1.0 - t * 0.2) * A, (-0.84 - t * 1.02) * A, 0.006]], { mat: 'trim', k: 1, seg: 4 });
        }
        b.mirror(() => strip(b, [0.05, 0.4 * A], { at: [0.485 * A, -0.06, -1.0 * A], rot: [90, 0, 90] }));
      });

      // Outriggers. Rear hips are the front pair reflected, so any leg stands facing outward.
      const hip = (id: string, dir: 1 | -1) => b.mirror((side) => b.group({ scale: [1, 1, dir] }, () => {
        const x = 1.02 * s, z = 0.78 * s, y = -0.44;
        b.loft(PROFILE.plate, [[0.36 * s, 0.6, 0.5, 0.3 * s, -0.5], [0.72 * s, 0.5, 0.46, 0.56 * s, -0.4], [x - 0.02, 0.46, 0.5, z - 0.04, y + 0.02]], { axis: 'x', mat: 'primary' });
        b.group({ at: [x, y, z], rot: [0, p.turn, 0] }, () => {
          hub(b, 0.38, 0.36, { cap: 'secondary' });
          shell(b, 0.42, 0.52, 0.36, -0.1, { arc: 170, turn: 60, seg: 8, t: 0.07, mat: 'white', panel: 0 });
        });
        piston(b, [0.4 * s, -0.8, 0.34 * s], [x - 0.12, y - 0.24, z - 0.1], 0.07);
        hose(b, [0.44 * s, -0.2, 0.3 * s], [x - 0.1, y + 0.3, z - 0.24], [0, 0.18, 0], 0.045, 'dark');
        b.socket(`${id}.${side}`, { at: [x, y, z], rot: [-p.splay * 0.6, p.turn, p.splay], accepts: 'leg', label: `${dir > 0 ? 'Front' : 'Rear'} leg ${side}`, group: 'legs', optional: false, default: { part: 'leg.vulture', params: { length: 0.8, bulk: 1.15 } } });
      }));
      hip('leg', 1);
      hip('rearleg', -1);

      b.mirror((k) => b.socket(`hip.${k}`, { at: [0.72 * s, -0.3, 0], accepts: 'hip', label: `Side skirt ${k}` }));
      b.socket('tail', { at: [0, -0.24, -0.96 * s], accepts: 'tail', label: 'Tail', trails: true });
    }, { pitch: 10 });
  },
});

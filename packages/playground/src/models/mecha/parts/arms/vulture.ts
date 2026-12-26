import { antenna, bellows, choice, definePart, hose, hub, piston, range } from '#engine';
import { hand } from './_hand.ts';
import { armRig } from './_rig.ts';

export const vultureArm = definePart({
  id: 'arm.vulture',
  kind: 'arm',
  name: 'VULTURE',
  blurb: 'Salvaged crane arm. Half the plating is from another machine.',
  tags: ['vulture'],
  stats: { mass: 2, armor: 2, mobility: 14, strength: 8, sensors: 4 },
  params: {
    length: range('Length', 0.85, 1.5, 1.08),
    gap: range('Strut gap', 0.7, 1.6, 1.15),
    plating: choice('Plating', ['bare', 'patched', 'full'], 'patched'),
    cables: range('Loose cables', 0, 4, 3),
  },
  build(b, p) {
    const up = 1.5 * p.length, low = 1.6 * p.length, g = 0.17 * p.gap;
    armRig(b, {
      up,
      pauldron: null,
      shoulder: () => {
        b.sphere(0.24, { mat: 'joint', panel: 0 });
        b.torus(0.25, 0.05, { axis: 'x', at: [0.05, 0, 0], mat: 'gold', tube: 4, seg: 16, panel: 0 });
      },
      upper: () => {
        // Ladder frame: two rails and a zigzag.
        for (const z of [-g, g]) b.box([0.15, up - 0.12, 0.12], { at: [0.02, -up / 2 - 0.02, z], mat: 'joint', bevel: 0.02, panel: 0 });
        for (let i = 0; i < 4; i++) {
          const y = -0.26 - (i * (up - 0.5)) / 4, s = i % 2 ? 1 : -1;
          b.tube([[0.02, y, g * s], [0.02, y - (up - 0.5) / 4, -g * s]], 0.032, { smooth: false, mat: 'steel', seg: 5, panel: 0 });
        }
        piston(b, [-0.04, -0.14, 0], [-0.04, -up + 0.08, 0], 0.055, { mat: 'dark' });
        for (let i = 0; i < p.cables; i++) hose(b, [0.04 - i * 0.05, -0.12, -0.14 - i * 0.02], [0.04 - i * 0.06, -up - 0.24, -0.12], [0.02, -0.05 + i * 0.06, -0.26 - i * 0.1], 0.035, i === 1 ? 'tertiary' : 'dark');
        if (p.plating !== 'bare') {
          b.prism([[-0.32, -0.22], [0.2, -0.16], [0.38, -0.42], [0.3, -1.0], [-0.06, -1.12], [-0.28, -0.8]], 0.16, { axis: 'x', at: [0.2, 0, 0], rot: [0, 0, 3], mat: 'tertiary', bevel: 0.02 });
          b.box([0.05, 0.12, 0.2], { at: [0.29, -0.38, -0.02], mat: 'hazard', bevel: 0.01, panel: 0 });
        }
        if (p.plating === 'full') b.prism([[-0.2, -0.3], [0.2, -0.3], [0.16, -up + 0.3], [-0.12, -up + 0.4]], 0.06, { at: [0.02, 0, g + 0.09], mat: 'primary', bevel: 0.02 });
      },
      fore: () => {
        hub(b, 0.2, 0.36, { cap: 'gold' });
        b.box([0.14, low - 0.24, 0.15], { at: [0.03, -low / 2, -g * 0.7], rot: [-2, 0, 0], mat: 'joint', bevel: 0.02, panel: 0 });
        b.box([0.08, low * 0.62, 0.07], { at: [0.03, -low * 0.42, g * 1.05], rot: [5, 0, 0], mat: 'steel', bevel: 0.02, panel: 0 });
        b.row(3, [0, -0.3, 0], () => b.box([0.07, 0.05, g * 2], { at: [0.03, -0.62, 0.02], mat: 'steel', bevel: 0.01, panel: 0 }));
        // Elbow actuator sits proud of the frame, behind the joint.
        piston(b, [0.03, 0.14, -0.26], [0.03, -low * 0.52, -0.24], 0.07, { mat: 'frame' });
        bellows(b, 0.11, 0.4, 5, { at: [0.03, -low + 0.28, 0] });
        if (p.cables > 0) hose(b, [0.1, -0.2, 0.14], [0.06, -low + 0.08, 0.1], [0.1, 0, 0.2], 0.03, 'dark');
        if (p.cables > 1) hose(b, [-0.06, -0.1, 0.1], [-0.04, -low + 0.08, 0.08], [-0.16, 0.05, 0.06], 0.03, 'tertiary');
        if (p.plating !== 'bare') {
          b.prism([[-0.44, 0.16], [-0.06, -0.08], [0.32, -0.28], [0.4, -0.78], [0.18, -low + 0.34], [-0.14, -low + 0.18], [-0.36, -0.74]], 0.2, { axis: 'x', at: [0.24, 0, 0], rot: [0, 0, -3], mat: 'primary', bevel: 0.03 });
          b.prism([[-0.24, -0.3], [0.22, -0.42], [0.24, -0.66], [-0.24, -0.54]], 0.1, { axis: 'x', at: [0.315, 0, 0], rot: [0, 0, -3], mat: 'white', bevel: 0.02, panel: 0 });
        }
        if (p.plating === 'full') b.prism([[-0.16, -0.26], [0.16, -0.26], [0.12, -low * 0.6], [-0.08, -low * 0.7]], 0.06, { at: [0.02, 0, g * 1.4], mat: 'secondary', bevel: 0.02 });
        antenna(b, 0.8, 0.022, { at: [0.2, 0.0, -0.3], rot: [-38, 0, 0], tip: true });
        b.socket('forearm', { at: [0.28, -0.74, 0], accepts: 'forearm', label: 'Forearm mount' });
        b.group({ at: [0.02, -low, 0] }, () => hand(b, { size: 1, plate: 'tertiary' }));
      },
    });
  },
});

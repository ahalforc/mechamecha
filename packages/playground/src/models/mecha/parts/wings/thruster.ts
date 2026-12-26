import { PROFILE, definePart, hub, nozzle, piston, range, strip, toggle, type PartBuilder } from '#engine';

export const thrusterWing = definePart({
  id: 'wing.thruster',
  kind: 'wing',
  name: 'GIMBAL BINDER',
  blurb: 'Engine pods on two-stage arms. They aim themselves, mostly.',
  tags: ['bastion', 'vulture'],
  stats: { mass: 8, thrust: 58, mobility: 16, power: -8 },
  params: {
    pods: range('Pods', 1, 3, 2),
    reach: range('Arm reach', 0.7, 1.8, 1.35),
    length: range('Pod length', 0.7, 1.6, 1.1),
    bells: range('Bells per pod', 1, 3, 2),
    shroud: toggle('Armour shroud', true),
  },
  build(b, p) {
    b.cyl(0.18, 0.5, { mat: 'joint', seg: 10, bevel: 0.04, panel: 0 });
    const L = 1.75 * p.length;
    const pod = (b: PartBuilder, k: number) => {
      // Pod hangs from a pivot a third of the way down.
      b.group({ scale: k }, () => {
        b.box([0.26, 0.34, 0.3], { mat: 'joint', bevel: 0.05, panel: 0 });
        b.loft(PROFILE.plate, [[L * 0.52, 0.12, 0.2, 0.24, -0.02], [L * 0.38, 0.4, 0.46, 0.25, 0], [L * 0.02, 0.6, 0.66, 0.27, 0], [-L * 0.3, 0.58, 0.62, 0.27, 0], [-L * 0.42, 0.44, 0.48, 0.26, 0]], { mat: 'primary' });
        if (p.shroud) {
          b.prism([[-0.3, L * 0.3], [0.1, L * 0.56], [0.24, L * 0.3], [0.32, -L * 0.1], [0.1, -L * 0.5], [-0.26, -L * 0.34], [-0.38, -L * 0.02]], 0.13, { axis: 'x', at: [0.6, 0, 0], mat: 'secondary', bevel: 0.05 });
          b.prism([[0.04, L * 0.42], [0.46, L * 0.46], [0.56, L * 0.08], [0.4, -L * 0.18], [0.1, -L * 0.12], [-0.02, L * 0.12]], 0.12, { at: [0, 0, 0.34], mat: 'white', bevel: 0.04, panel: 0 });
          b.prism([[0.12, L * 0.3], [0.38, L * 0.32], [0.42, L * 0.14], [0.14, L * 0.12]], 0.16, { at: [0, 0, 0.35], mat: 'tertiary', bevel: 0.03, panel: 0 });
        }
        strip(b, [0.05, L * 0.26], { at: [p.shroud ? 0.672 : 0.575, 0, 0.02], rot: [0, 90, 0] });
        b.prism([[0.4, L * 0.32], [0.64, L * 0.36], [0.98, L * 0.82], [0.9, L * 0.88], [0.62, L * 0.66]], 0.08, { at: [0, 0, -0.1], mat: 'primary', bevel: 0.02 });
        b.row(p.bells, [0.3, 0, 0], () => nozzle(b, p.bells > 2 ? 0.15 : 0.2, 0.36, { at: [0.27, -L * 0.38, 0], rot: [-90, 0, 0], flame: 2.3, petals: 6 }));
        nozzle(b, 0.12, 0.2, { at: [0.3, L * 0.1, -0.32], flame: 0.9, seg: 10 });
      });
    };
    // Root angles fan the arms out: up, level, down.
    const slots = p.pods === 1 ? [[24, 1.1]] as const : p.pods === 2 ? [[38, 1.05], [-34, 0.9]] as const : [[56, 1], [8, 0.92], [-40, 0.84]] as const;
    slots.forEach(([a, k], i) => {
      const R = (1.05 + (i === 1 && p.pods === 3 ? 0.35 : 0)) * p.reach;
      b.joint(`boom${i}`, { at: [0, 0.12 - i * 0.12, 0], rot: [0, 16, 0], axis: 'z', min: -90, max: 100, rest: a, deploy: a + (a > 0 ? 14 : -12), sway: [1.2, 0.2, i * 0.3], label: `Arm ${i + 1}` }, () => {
        b.box([R, 0.17, 0.2], { at: [R / 2, 0, -0.04 * i], mat: 'frame', bevel: 0.04, taper: [1, 1] });
        piston(b, [0.12, -0.14, 0.08], [R * 0.8, -0.12, 0.08], 0.05);
        b.prism([[0.2, 0.06], [R * 0.86, 0.06], [R * 0.76, 0.2], [0.3, 0.22]], 0.26, { mat: 'tertiary', bevel: 0.04 });
        b.joint(`pod${i}`, { at: [R, 0, 0], axis: 'z', min: -120, max: 120, rest: -a - (a > 0 ? 20 : -14), deploy: -a - (a > 0 ? 48 : -34), sway: [2, 0.26, i * 0.4], label: `Pod ${i + 1} roll` }, () => {
          hub(b, 0.17, 0.34, { cap: 'gold', rot: [0, 90, 0] });
          b.joint(`tilt${i}`, { axis: 'x', min: -40, max: 100, rest: 8, deploy: 38, label: `Pod ${i + 1} tilt` }, () => pod(b, k));
        });
      });
    });
  },
});

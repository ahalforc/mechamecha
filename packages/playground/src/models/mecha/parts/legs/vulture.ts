import { bolts, choice, definePart, hose, hub, piston, range, toggle, type V3 } from '#engine';

/**
 * Reverse-joint leg. The bird stance is baked into the geometry: with every channel at
 * zero the thigh already points forward, the shin back and the cannon bone down, so the
 * usual poses only add to it.
 */
export const vultureLeg = definePart({
  id: 'leg.vulture',
  kind: 'leg',
  name: 'STORKWALKER',
  blurb: 'Backward knees, springy hocks. Outruns anything it cannot outshoot, which is everything.',
  tags: ['vulture'],
  stats: { mass: 5, armor: 5, mobility: 30 },
  params: {
    length: range('Length', 0.75, 1.35, 1),
    stance: range('Crouch', 0.6, 1.35, 1),
    bulk: range('Bulk', 0.75, 1.5, 1),
    toes: choice('Toes', ['splay', 'claw', 'pad'], 'splay'),
    plates: toggle('Scrap plating', true),
  },
  build(b, p) {
    const L = p.length, k = p.bulk, rad = Math.PI / 180;
    const [A, B, C] = [1.4 * L, 1.95 * L, 1.5 * L];
    const [a, bk, c] = [42 * p.stance, 38 * p.stance, 12 * p.stance];
    const kneeAt: V3 = [0, -A * Math.cos(a * rad), A * Math.sin(a * rad)];
    const hockAt: V3 = [0, -B * Math.cos(bk * rad), -B * Math.sin(bk * rad)];
    const toeAt: V3 = [0, -C * Math.cos(c * rad), C * Math.sin(c * rad)];
    b.joint('hipPitch', { axis: 'x', min: -110, max: 60, label: 'Hip swing' }, () => {
      b.joint('hipRoll', { axis: 'z', min: -20, max: 70, rest: 5, label: 'Hip spread' }, () => {
        b.joint('hipTwist', { axis: 'y', min: -45, max: 60, rest: 6, label: 'Hip turnout' }, () => {
          hub(b, 0.32 * k, 0.5 * k, { cap: 'secondary' });
          // Thigh: twin rails, ram between them, one honest armour plate.
          b.group({ rot: [-a, 0, 0] }, () => {
            for (const x of [-0.17, 0.17]) b.prism([[-0.2, 0.1], [0.18, 0.12], [0.24, -A * 0.4], [0.14, -A - 0.1], [-0.12, -A - 0.1], [-0.3, -A * 0.45]], 0.09, { axis: 'x', at: [x * k, 0, 0], mat: 'joint', bevel: 0.02, panel: 0 });
            b.box([0.26 * k, A * 0.66, 0.22 * k], { at: [0, -A * 0.5, 0], mat: 'frame', bevel: 0.03 });
            piston(b, [0, -0.1, -0.3], [0, -A + 0.1, -0.26], 0.07);
            if (p.plates) {
              b.prism([[-0.34, 0.16], [0.26, 0.24], [0.4, -0.1], [0.3, -A * 0.62], [0.02, -A * 0.84], [-0.4, -A * 0.4]], 0.1, { axis: 'x', at: [0.3 * k, 0, 0], mat: 'primary', bevel: 0.03 });
              b.prism([[-0.1, 0.02], [0.24, 0.06], [0.26, -A * 0.3], [-0.12, -A * 0.36]], 0.06, { axis: 'x', at: [0.37 * k, 0, 0], mat: 'white', bevel: 0.015, panel: 0 });
              bolts(b, [[0.02, -0.02], [-0.18, -0.04], [0.04, -A * 0.26], [-0.18, -A * 0.22]], 0.035, { at: [0.41 * k, 0, 0], rot: [0, 90, 0] });
            }
          });
          hose(b, [-0.06, -0.1, -0.24], [-0.1, kneeAt[1] - 0.1, kneeAt[2] - 0.3], [-0.1, -0.22, -0.3], 0.04, 'hazard');

          b.joint('knee', { at: kneeAt, axis: 'x', min: -10, max: 110, rest: 12, label: 'Knee' }, () => {
            // Tendon gear: pointing the toe pulls the shin straight again, as it does on a real bird.
            b.joint('tendon', { axis: 'x', min: -56, max: 0, follow: ['ankle', -1.65], hidden: true }, () => {
              hub(b, 0.23 * k, 0.46 * k, { cap: 'tertiary' });
              b.box([0.2 * k, 0.24, 0.12], { at: [0, 0.04, 0.24 * k], rot: [-20, 0, 0], mat: 'dark', bevel: 0.03, panel: 0 });
              b.socket('knee', { at: [0, 0.02, 0.28 * k], rot: [-10, 0, 0], accepts: 'knee', label: 'Knee mount' });
              b.group({ rot: [bk, 0, 0] }, () => {
                // Shin: long tapered fork around a spring.
                b.prism([[-0.16, 0.08], [0.18, 0.06], [0.26, -B * 0.25], [0.12, -B + 0.02], [-0.1, -B + 0.02], [-0.2, -B * 0.3]], 0.2 * k, { axis: 'x', mat: 'secondary', bevel: 0.05 });
                b.prism([[0.06, -0.08], [0.34, -B * 0.14], [0.4, -B * 0.34], [0.2, -B * 0.8], [0.06, -B * 0.82]], 0.34 * k, { axis: 'x', mat: 'primary', bevel: 0.05 });
                b.mirror(() => b.tube([[0.14 * k, -0.06, -0.12], [0.17 * k, -B * 0.5, -0.16], [0.13 * k, -B + 0.06, -0.06]], 0.035, { mat: 'steel', panel: 0 }));
                if (p.plates) b.prism([[-0.12, -0.16], [0.22, -0.1], [0.3, -B * 0.36], [0.06, -B * 0.62], [-0.18, -B * 0.4]], 0.07, { axis: 'x', at: [0.18 * k, 0, 0], mat: 'tertiary', bevel: 0.02 });
                for (let i = 0; i < 6; i++) b.torus(0.085 * k, 0.026, { at: [0, -B * 0.3 - i * B * 0.075, -0.22 * k], seg: 10, tube: 4, mat: 'gold', panel: 0 });
                b.cyl(0.045 * k, B * 0.6, { at: [0, -B * 0.5, -0.22 * k], mat: 'steel', seg: 6, panel: 0 });
              });
              b.socket('calf', { at: [0, hockAt[1] * 0.45, hockAt[2] * 0.45 - 0.3 * k], accepts: 'calf', label: 'Calf mount' });

              b.joint('ankle', { at: hockAt, axis: 'x', min: -60, max: 20, rest: -8, label: 'Hock' }, () => {
                hub(b, 0.18 * k, 0.38 * k);
                b.prism([[-0.06, 0.24], [0.08, 0.1], [0.04, -0.14], [-0.22, -0.06], [-0.26, 0.12]], 0.16 * k, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0 });
                b.group({ rot: [-c, 0, 0] }, () => {
                  b.prism([[-0.12, 0], [0.12, 0], [0.14, -C * 0.3], [0.08, -C + 0.1], [-0.08, -C + 0.1], [-0.12, -C * 0.3]], 0.19 * k, { axis: 'x', mat: 'secondary', bevel: 0.03, panel: 0 });
                  b.mirror(() => piston(b, [0.13 * k, -0.16, 0.06], [0.12 * k, -C + 0.2, 0.1], 0.05));
                  if (p.plates) b.prism([[0.08, -0.14], [0.27, -0.32], [0.24, -C * 0.62], [0.08, -C * 0.78]], 0.26 * k, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0 });
                });
                // Foot stays level because its angle is the sum of all three joints.
                b.group({ at: toeAt }, () => {
                  b.sphere(0.15 * k, { mat: 'joint', seg: 9, rows: 6, panel: 0 });
                  b.cyl(0.19 * k, 0.1, { at: [0, -0.12, 0], mat: 'frame', seg: 10, bevel: 0.02, panel: 0 });
                  if (p.toes === 'pad') {
                    b.cyl(0.46 * k, 0.14, { at: [0, -0.24, 0.04], r2: 0.34 * k, seg: 10, bevel: 0.03, mat: 'secondary', panel: 0 });
                    b.cyl(0.5 * k, 0.08, { at: [0, -0.33, 0.04], seg: 10, mat: 'dark', panel: 0 });
                  } else {
                    const s = p.toes === 'claw' ? 0.78 : 1;
                    for (const [turn, len] of [[-26, 0.86], [2, 1.0], [32, 0.86], [184, 0.56]] as const) b.group({ rot: [0, turn, 0] }, () => {
                      b.prism([[0.04, -0.02], [0.3 * len, 0.0], [0.62 * len * s, -0.16], [0.7 * len * s, -0.32], [0.3 * len, -0.26], [0.04, -0.2]], 0.15 * k, { axis: 'x', mat: 'primary', bevel: 0.035, panel: 0 });
                      if (p.toes === 'claw') b.blade([[-0.06, -0.07, 0.07, 0.09], [0.16, -0.08, 0.05, 0.07], [0.42, 0.06, 0.07, 0.01]], { at: [0, -0.14, 0.44 * len], rot: [126, 0, 0], mat: 'steel', panel: 0 });
                      else b.prism([[0.52 * len, -0.18], [1.0 * len, -0.26], [1.06 * len, -0.36], [0.5 * len, -0.36]], 0.21 * k, { axis: 'x', mat: 'dark', bevel: 0.03, panel: 0 });
                      b.cyl(0.05, 0.19 * k, { axis: 'x', at: [0, -0.04, 0.32 * len], mat: 'gold', seg: 6, panel: 0 });
                    });
                  }
                });
              });
            });
          });
        });
      });
    });
  },
});

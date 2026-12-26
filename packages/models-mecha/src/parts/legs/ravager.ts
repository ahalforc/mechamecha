import { choice, definePart, hose, hub, piston, range, strip, toggle, type V3 } from '#engine';

/** Digitigrade, like STORKWALKER: the bent stance is in the geometry, so the usual poses only add to it. */
export const ravagerLeg = definePart({
  id: 'leg.ravager',
  kind: 'leg',
  name: 'RAVAGER',
  blurb: 'Goat’s leg, cat’s temper. The hoof is split so that it can hold on to what it lands on.',
  tags: ['ravager'],
  stats: { mass: 5, armor: 8, mobility: 27, thrust: 4 },
  params: {
    length: range('Length', 0.8, 1.35, 1.04),
    stance: range('Crouch', 0.6, 1.35, 1.05),
    bulk: range('Bulk', 0.75, 1.4, 1),
    spur: range('Knee spur', 0, 1.8, 1),
    hoof: choice('Hoof', ['cloven', 'talon'], 'cloven'),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const L = p.length, k = p.bulk, rad = Math.PI / 180;
    const [A, B, C] = [1.62 * L, 1.6 * L, 1.72 * L], [a, bk, c] = [34 * p.stance, 40 * p.stance, 10 * p.stance];
    const kneeAt: V3 = [0, -A * Math.cos(a * rad), A * Math.sin(a * rad)];
    const hockAt: V3 = [0, -B * Math.cos(bk * rad), -B * Math.sin(bk * rad)];
    const toeAt: V3 = [0, -C * Math.cos(c * rad), C * Math.sin(c * rad)];
    b.joint('hipPitch', { axis: 'x', min: -110, max: 60, label: 'Hip swing' }, () => {
      b.joint('hipRoll', { axis: 'z', min: -20, max: 70, rest: 8, label: 'Hip spread' }, () => {
        b.joint('hipTwist', { axis: 'y', min: -45, max: 60, rest: 10, label: 'Hip turnout' }, () => {
          b.sphere(0.27 * k, { mat: 'joint', panel: 0 });
          // Thigh: a wide leaf of armour round a thin bone.
          b.group({ rot: [-a, 0, 0] }, () => {
            b.loft([[-0.4, -0.4], [0.3, -0.5], [0.5, 0], [0.3, 0.5], [-0.4, 0.4]], [[-0.06, 0.36 * k, 0.44 * k], [-A * 0.36, 0.56 * k, 0.76 * k, 0.02, 0], [-A * 0.76, 0.36 * k, 0.46 * k], [-A + 0.08, 0.24 * k, 0.28 * k]], { mat: 'frame', crease: 30 });
            b.prism([[-0.36 * k, 0.1], [0.3 * k, 0.18], [0.5 * k, -A * 0.26], [0.3 * k, -A * 0.7], [0.02, -A * 0.94], [-0.3 * k, -A * 0.66], [-0.52 * k, -A * 0.3]], 0.14, { axis: 'x', at: [0.3 * k, 0, 0], rot: [0, 0, 2], mat: 'primary', bevel: 0.05 });
            b.prism([[-0.18 * k, -0.06], [0.16 * k, -0.02], [0.26 * k, -A * 0.28], [0.02, -A * 0.62], [-0.26 * k, -A * 0.3]], 0.19, { axis: 'x', at: [0.3 * k, 0, 0], rot: [0, 0, 2], mat: 'secondary', bevel: 0.03, panel: 0 });
            if (p.seams) strip(b, [0.05, A * 0.4], { at: [0.3 * k + 0.1, -A * 0.34, 0.02], rot: [0, 90, 0] });
            b.prism([[-0.16 * k, -0.04], [0.18 * k, -0.04], [0.22 * k, -A * 0.4], [0.0, -A * 0.86], [-0.2 * k, -A * 0.4]], 0.12, { at: [0.02, 0, 0.36 * k], rot: [3, 0, 0], mat: 'primary', bevel: 0.04, panel: 0 });
          });
          b.joint('knee', { at: kneeAt, axis: 'x', min: -10, max: 110, rest: 10, label: 'Knee' }, () => {
            // Tendon gear: pointing the hoof pulls the shin straight again.
            b.joint('tendon', { axis: 'x', min: -56, max: 0, follow: ['ankle', -1.65], hidden: true }, () => {
              hub(b, 0.21 * k, 0.42 * k, { cap: 'tertiary' });
              b.socket('knee', { at: [0, 0.02, 0.26 * k], rot: [-10, 0, 0], accepts: 'knee', label: 'Knee mount' });
              if (p.spur > 0.05) b.prism([[0.12, -0.16], [0.26, 0.02], [0.3 + 0.12 * p.spur, 0.3 + 0.4 * p.spur], [0.1, 0.22], [-0.04, 0.1]], 0.13 * k, { axis: 'x', mat: 'tertiary', bevel: 0.03, panel: 0 });
              b.group({ rot: [bk, 0, 0] }, () => {
                b.prism([[-0.14, 0.06], [0.16, 0.04], [0.22, -B * 0.3], [0.1, -B + 0.02], [-0.1, -B + 0.02], [-0.18, -B * 0.34]], 0.18 * k, { axis: 'x', mat: 'frame', bevel: 0.04, panel: 0 });
                b.prism([[0.08, -0.12], [0.3, -B * 0.2], [0.28, -B * 0.56], [0.1, -B * 0.9]], 0.24 * k, { axis: 'x', mat: 'primary', bevel: 0.05, panel: 0 });
                piston(b, [0, -0.08, -0.2 * k], [0, -B + 0.1, -0.16 * k], 0.05);
                b.mirror(() => b.prism([[-0.12, -0.14], [0.12, -0.16], [0.16, -B * 0.4], [0.0, -B * 0.76], [-0.14, -B * 0.4]], 0.06, { axis: 'x', at: [0.13 * k, 0, 0], mat: 'secondary', bevel: 0.02, panel: 0 }));
              });
              hose(b, [-0.06, -0.06, -0.14], [-0.05, hockAt[1] + 0.1, hockAt[2] - 0.1], [-0.02, 0.02, -0.18], 0.03, 'dark');
              b.socket('calf', { at: [0, hockAt[1] * 0.45, hockAt[2] * 0.45 - 0.28 * k], accepts: 'calf', label: 'Calf mount' });
              b.joint('ankle', { at: hockAt, axis: 'x', min: -60, max: 20, rest: -8, label: 'Hock' }, () => {
                hub(b, 0.17 * k, 0.34 * k, { cap: 'tertiary' });
                // Hock spike points back and up.
                b.prism([[0.04, 0.12], [-0.14, 0.2], [-0.42, 0.46], [-0.24, 0.02], [-0.1, -0.2]], 0.11 * k, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0 });
                b.group({ rot: [-c, 0, 0] }, () => {
                  b.loft([[-0.4, -0.5], [0.4, -0.5], [0.5, 0.1], [0.2, 0.5], [-0.2, 0.5], [-0.5, 0.1]], [[-0.02, 0.22 * k, 0.3 * k], [-C * 0.24, 0.32 * k, 0.4 * k, 0, 0.02], [-C + 0.2, 0.22 * k, 0.26 * k]], { mat: 'primary', crease: 30, panel: 0 });
                  if (p.seams) b.box([0.07, C * 0.46, 0.05], { at: [0, -C * 0.46, 0.19 * k], rot: [2.4, 0, 0], mat: 'glow', bevel: 0.01, panel: 0 });
                  b.mirror(() => b.prism([[-0.1, -0.2], [0.1, -0.16], [0.12, -C * 0.4], [0.0, -C * 0.7], [-0.12, -C * 0.4]], 0.05, { axis: 'x', at: [0.15 * k, 0, 0], mat: 'tertiary', bevel: 0.015, panel: 0 }));
                });
                b.group({ at: toeAt }, () => {
                  b.sphere(0.14 * k, { mat: 'joint', seg: 9, rows: 6, panel: 0 });
                  for (const s of [-1, 1]) b.group({ at: [s * 0.1 * k, 0, 0], rot: [0, s * 7, 0] }, () => {
                    if (p.hoof === 'cloven') {
                      b.prism([[-0.12, 0.08], [0.16, 0.1], [0.42, -0.12], [0.62, -0.36], [0.02, -0.36], [-0.14, -0.14]], 0.16 * k, { axis: 'x', mat: 'primary', bevel: 0.035, panel: 0 });
                      b.prism([[0.2, 0.02], [0.44, -0.18], [0.58, -0.34], [0.34, -0.2]], 0.07 * k, { axis: 'x', at: [0, 0.03, 0.02], mat: 'glow', bevel: 0.01, panel: 0 });
                    } else {
                      b.prism([[-0.06, 0.06], [0.2, 0.04], [0.48, -0.14], [0.9, -0.36], [0.4, -0.3], [0.0, -0.22]], 0.13 * k, { axis: 'x', mat: 'primary', bevel: 0.03, panel: 0 });
                      b.prism([[0.46, -0.13], [0.98, -0.37], [0.5, -0.26]], 0.08 * k, { axis: 'x', mat: 'tertiary', bevel: 0.01, panel: 0 });
                    }
                  });
                  b.prism([[-0.04, 0.02], [-0.3, -0.1], [-0.46, -0.36], [-0.24, -0.26], [-0.04, -0.14]], 0.12 * k, { axis: 'x', mat: 'secondary', bevel: 0.03, panel: 0 });
                });
              });
            });
          });
        });
      });
    });
  },
});

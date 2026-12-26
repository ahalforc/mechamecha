import { bolts, definePart, piston, range, toggle, vent } from '#engine';

export const missileRack = definePart({
  id: 'mount.missile-rack',
  kind: 'mount',
  name: 'CONGREGATION',
  blurb: 'Shoulder missile box. Everybody inside leaves at once.',
  tags: ['bastion', 'gun'],
  stats: { mass: 7, firepower: 34, heat: 6 },
  params: {
    rows: range('Rows', 1, 4, 3),
    cols: range('Columns', 2, 5, 3),
    depth: range('Box depth', 0.7, 1.9, 1.2),
    tilt: range('Launch angle', 0, 60, 24, 1),
    doors: toggle('Armoured doors', true),
  },
  build(b, p) {
    const c = 0.25, w = p.cols * c + 0.12, h = p.rows * c + 0.12, D = p.depth;
    // Grows away from the head: the inner wall stays put and the bracket leans out to meet the box.
    const out = w / 2 - 0.16;
    b.box([0.5, 0.16, 0.6], { at: [0, 0.04, 0], taper: [0.8, 0.8], mat: 'frame', bevel: 0.04, panel: 0 });
    b.prism([[-0.2, 0.06], [0.24, 0.06], [out + 0.24, 0.36], [out - 0.24, 0.36]], 0.36, { at: [0, 0, -0.08], mat: 'secondary', bevel: 0.04, panel: 0 });
    b.group({ at: [out, 0, 0] }, () => b.mirror(() => {
      b.prism([[-0.3, 0.24], [-0.22, 0.42], [-0.04, 0.42], [0.2, 0.24]], 0.1, { axis: 'x', at: [0.22, 0, -0.06], mat: 'joint', bevel: 0.02, panel: 0 });
      piston(b, [0.12, 0.2, 0.12], [0.12, 0.44, 0.2], 0.045);
    }));
    b.joint('rackTilt', { at: [out, 0.34, -0.2], axis: 'x', min: -70, max: 10, rest: 0, deploy: -p.tilt, label: 'Rack tilt' }, () => {
      b.group({ at: [0, h / 2 + 0.04, 0.1] }, () => {
        // Casing steps out toward the mouth.
        b.box([w, h, D], { mat: 'primary', bevel: 0.05 });
        b.box([w + 0.1, h + 0.1, 0.26], { at: [0, 0, D / 2 - 0.14], mat: 'secondary', bevel: 0.05 });
        b.box([w + 0.06, h * 0.4, D * 0.4], { at: [0, h * 0.12, -D * 0.18], mat: 'tertiary', bevel: 0.04, panel: 0 });
        b.box([w * 0.5, 0.12, D * 0.6], { at: [0, h / 2 + 0.03, -0.05], mat: 'secondary', bevel: 0.03 });
        b.mirror(() => bolts(b, [[D * 0.3, h * 0.3], [D * 0.3, -h * 0.3], [-D * 0.18, -h * 0.34]], 0.04, { at: [w / 2, 0, 0], rot: [0, 90, 0], mat: 'steel' }));
        b.decal('warning', [0.24, 0.24], { at: [w / 2 + 0.034, h * 0.12, -D * 0.18], rot: [0, 90, 0], mat: 'hazard' });
        vent(b, [w * 0.7, h * 0.6], { at: [0, 0, -D / 2 - 0.01], rot: [0, 180, 0], slats: 4, glow: 'heat' });
        b.box([w * 0.94, h * 0.92, 0.06], { at: [0, 0, D / 2 - 0.01], mat: 'joint', bevel: 0.01, panel: 0 });
        for (let i = 0; i < p.rows; i++) for (let j = 0; j < p.cols; j++) {
          const x = (j - (p.cols - 1) / 2) * c, y = (i - (p.rows - 1) / 2) * c;
          b.cyl(0.108, 0.08, { axis: 'z', at: [x, y, D / 2 + 0.03], mat: 'white', bias: 0.5, seg: 8, panel: 0 });
          b.cyl(0.085, 0.13, { axis: 'z', at: [x, y, D / 2 + 0.12], r2: 0.02, mat: 'hazard', bias: 0.6, seg: 8, panel: 0 });
          b.muzzle({ at: [x, y, D / 2 + 0.2], shot: 'missile', rate: 0.6, delay: ((i * 7 + j * 4) % (p.rows * p.cols)) * 0.11, size: 0.7 });
        }
        if (p.doors) for (const s of [1, -1] as const) b.group({ scale: [1, s, 1] }, () => {
          b.joint(s > 0 ? 'doorUp' : 'doorDown', { at: [0, h / 2 + 0.04, D / 2 - 0.02], axis: 'x', min: -140, max: 5, rest: 0, deploy: s > 0 ? -112 : -96, label: s > 0 ? 'Upper door' : 'Lower door' }, () => {
            b.prism([[0, 0.02], [0.2, -0.02], [0.27, -h * 0.3], [0.2, -h * 0.52], [0.16, -h * 0.52], [0.18, -0.06], [0, -0.06]], w + 0.08, { axis: 'x', mat: 'primary', bevel: 0.02 });
            b.box([w * 0.7, h * 0.24, 0.05], { at: [0, -h * 0.28, 0.25], rot: [-6, 0, 0], mat: 'hazard', bevel: 0.015, panel: 0 });
          });
        });
      });
    });
  },
});

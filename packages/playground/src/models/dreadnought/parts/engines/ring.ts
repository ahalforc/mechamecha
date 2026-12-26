import { definePart, greeble, lens, range, squircle, strip } from '#engine';

export const ringDrive = definePart({
  id: 'engine.ring',
  kind: 'engine',
  name: 'HALO DRIVE',
  blurb: 'Space goes in the front of the ring. Something quieter comes out of the back.',
  tags: ['cathedral', 'alien'],
  stats: { mass: 54, thrust: 270, power: -80 },
  params: { radius: range('Ring radius', 1.3, 3.4, 2.2), width: range('Ring width', 0.5, 2, 1), segments: range('Segments', 4, 14, 8), pylons: range('Pylons', 2, 6, 3), rotors: range('Rotors', 1, 3, 2) },
  build(b, p) {
    const R = p.radius, W = p.width, z = -1.1 - W * 0.6;
    b.loft(squircle(3.4, 16), [[0.15, 3.2, 2.0], [-0.5, 2.6, 2.0], [-1.0, 1.5, 1.4], [z - 0.3, 0.9, 0.9], [z - 1.2, 0.12, 0.12]], { axis: 'z', mat: 'secondary', crease: 40, panel: 0.7 });
    for (let i = 0; i < 3; i++) b.torus(0.72 - i * 0.12, 0.06, { axis: 'z', at: [0, 0, z + 0.4 - i * 0.36], seg: 18, tube: 5, mat: 'gold', panel: 0 });
    b.radial(p.pylons, () => {
      b.prism([[-0.35, 0.7], [-0.95, 0.6], [z - W * 0.3, R - 0.2], [z + W * 0.45, R - 0.2]], 0.34, { axis: 'x', mat: 'primary', bevel: 0.08, panel: 0.8 });
      greeble(b, [0.6, 0.26], { at: [0.18, (R + 0.6) / 2, (z - 0.65) / 2], rot: [0, 90, 0], unit: 0.16, height: 0.1, density: 0.7 });
    }, { axis: 'z', start: 90 });
    // Fixed housing: two hoops with the live gap between them.
    for (const s of [1, -1]) {
      b.lathe([[R - 0.2, z + s * W * 0.2], [R + 0.24, z + s * W * 0.2], [R + 0.3, z + s * W * 0.34], [R + 0.1, z + s * W * 0.56], [R - 0.16, z + s * W * 0.5]], { axis: 'z', seg: 36, closed: true, mat: 'primary', crease: 26, panel: 0.6 });
      b.torus(R + 0.12, 0.05, { axis: 'z', at: [0, 0, z + s * W * 0.56], seg: 36, tube: 4, mat: 'trim', panel: 0 });
    }
    b.torus(R, 0.06, { axis: 'z', at: [0, 0, z], band: [0.12, W * 0.42], seg: 36, mat: 'glow', bias: -0.5, panel: 0 });
    for (let k = 0; k < p.rotors; k++) b.joint(`rotor${k}`, { at: [0, 0, z], axis: 'z', spin: (k % 2 ? -1 : 1) * (26 + k * 18), hidden: true }, () => {
      const r = R + 0.2 - k * 0.42;
      b.radial(p.segments, (i) => {
        b.torus(r, 0.1, { axis: 'z', band: [k ? 0.1 : 0.2, W * (k ? 0.2 : 0.34)], arc: (360 / p.segments) * 0.58, seg: 40, mat: k ? 'gold' : i % 4 === 0 ? 'white' : 'steel', panel: 0 });
        if (!k) b.box([0.14, 0.22, W * 0.26], { at: [0, r + 0.12, 0], mat: 'joint', bevel: 0, panel: 0 });
      }, { axis: 'z' });
      if (k) b.torus(r + 0.07, 0.035, { axis: 'z', seg: 36, tube: 4, mat: 'joint', panel: 0 });
      if (k) b.radial(3, () => b.box([0.05, 0.36, 0.05], { at: [0, r - 0.2, 0], mat: 'gold', bevel: 0, panel: 0 }), { axis: 'z' });
    });
    lens(b, 0.34, { at: [0, 0, z - 0.72], color: 'glow' });
    b.halo({ at: [0, 0, z - W * 0.5], r: R * 0.72, w: 0.06, color: 'glow', dashes: 18, speed: 0.3 });
    b.flame({ at: [0, 0, z - 0.6], r: R * 0.42, len: R * 3.2, color: 'glow' });
    b.radial(p.pylons, () => { b.flame({ at: [0, R, z - W * 0.5], r: 0.13, len: 1.5, color: 'glow' }); strip(b, [0.05, W * 0.8], { at: [0, R + 0.31, z], rot: [-90, 0, 0] }); }, { axis: 'z', start: 90 });
  },
});

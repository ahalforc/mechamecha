import { PROFILE, antenna, bellows, bolts, choice, definePart, hose, hub, piston, range, squircle, toggle, vent, type PartBuilder, type Slot, type V3 } from '#engine';

/** Welded tube frame between two square ends, with zigzag bracing on each face. */
export function truss(b: PartBuilder, from: V3, to: V3, w0: number, w1: number, bays: number, r = 0.035, d = 0.8, rail: Slot = 'primary') {
  const at = (t: number, sx: number, sz: number): V3 => {
    const w = (w0 + (w1 - w0) * t) / 2;
    return [from[0] + (to[0] - from[0]) * t + sx * w, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t + sz * w * d];
  };
  const c: [number, number][] = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (const [x, z] of c) b.tube([at(0, x, z), at(1, x, z)], r, { smooth: false, seg: 5, mat: rail, panel: 0 });
  for (let i = 0; i < bays; i++) {
    for (let k = 0; k < 4; k++) {
      const [p, q] = [c[k]!, c[(k + 1) % 4]!], flip = (i + k) % 2;
      b.tube([at(i / bays, ...(flip ? p : q)), at((i + 1) / bays, ...(flip ? q : p))], r * 0.75, { smooth: false, seg: 4, mat: 'joint', panel: 0 });
      b.tube([at((i + 1) / bays, ...p), at((i + 1) / bays, ...q)], r * 0.8, { smooth: false, seg: 4, mat: 'joint', panel: 0 });
    }
  }
}

export const vultureTorso = definePart({
  id: 'torso.vulture',
  kind: 'torso',
  name: 'GALLOWS BIRD',
  blurb: 'Open crane frame with a stolen crop-duster cockpit slung off one side. The pilot kept the autocannon.',
  tags: ['vulture'],
  stats: { mass: 9, armor: 12, mobility: 24, sensors: 8, firepower: 10 },
  params: {
    chest: range('Spar width', 0.85, 1.4, 1),
    waist: range('Mast length', 0.75, 1.7, 1.15),
    offset: range('Cockpit offset', 0, 0.6, 0.42),
    pod: choice('Cockpit', ['bubble', 'cage'], 'bubble'),
    cables: range('Loose cables', 0, 8, 5, 1),
    patch: toggle('Scrap plates', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.55 - p.waist;

    // Mast: open lattice tower with a ram down the back.
    truss(b, [0, wy, 0], [0, -0.42, -0.06], 0.5, 0.74 * w, 3, 0.048);
    bellows(b, 0.13, p.waist * 0.86, 7, { at: [0, wy + p.waist * 0.52, -0.02], mat: 'dark' });
    piston(b, [0.3, wy + 0.02, -0.3], [0.44 * w, -0.24, -0.42], 0.055);
    b.cyl(0.3, 0.12, { at: [0, wy + 0.02, 0], mat: 'joint', seg: 10, bevel: 0.03, panel: 0 });
    b.box([0.8 * w, 0.1, 0.62], { at: [0, -0.4, -0.06], mat: 'frame', bevel: 0.03, panel: 0 });

    // Shoulder spar: two lattice girders meeting at a keel box.
    b.mirror(() => {
      b.group({ at: [0, 0.72, -0.12], rot: [0, 0, -90] }, () => truss(b, [0, 0.1, 0], [0, 1.12 * w, 0.08], 0.62, 0.36, 3, 0.046, 0.9));
      b.tube([[0.4 * w, -0.36, -0.1], [0.98 * w, 0.6, -0.06]], 0.05, { smooth: false, seg: 6, mat: 'joint', panel: 0 });
      hub(b, 0.27, 0.24, { at: [1.06 * w, 0.72, -0.02] });
    });
    b.loft(PROFILE.block, [[-0.42, 0.5, 0.5, 0, -0.2], [0.2, 0.62, 0.56, 0, -0.26], [0.98, 0.5, 0.44, 0, -0.2]], { mat: 'frame' });
    b.box([0.34, 1.0, 0.2], { at: [0, 0.32, -0.56], mat: 'tertiary', bevel: 0.04 });
    b.prism([[-0.3, -0.38], [0.3, -0.38], [0.36, -0.1], [0.24, 0.1], [-0.36, 0.06]], 0.2, { at: [0, -0.1, 0.16], mat: 'secondary', bevel: 0.04 });

    // Cockpit pod slung off to one side.
    const x = 0.12 + p.offset * w;
    b.group({ at: [x, 0.5, 0.34], rot: [6, 8, -4] }, () => {
      b.loft(squircle(2.6, 14), [[-0.62, 0.3, 0.34, 0, 0.06], [-0.3, 0.72, 0.76], [0.16, 0.86, 0.84], [0.44, 0.7, 0.62, 0, -0.06], [0.62, 0.42, 0.34, 0, -0.12]], { axis: 'z', mat: 'primary', crease: 50 });
      if (p.pod === 'bubble') {
        b.sphere(0.38, { at: [0, 0.12, 0.28], squash: [0.98, 0.98, 1.1], mat: 'glass', seg: 14, rows: 8, panel: 0 });
        b.torus(0.385, 0.03, { at: [0, 0.12, 0.28], axis: 'x', seg: 18, tube: 4, mat: 'trim', panel: 0 });
        b.torus(0.375, 0.03, { at: [0, 0.12, 0.34], axis: 'z', seg: 18, tube: 4, mat: 'trim', panel: 0 });
      } else {
        b.box([0.44, 0.36, 0.44], { at: [0, 0.18, 0.34], mat: 'dark', bevel: 0.04, panel: 0 });
        b.box([0.14, 0.05, 0.04], { at: [0.05, 0.14, 0.58], mat: 'light', bevel: 0, panel: 0 });
        for (const k of [-0.27, -0.09, 0.09, 0.27]) b.tube([[k, -0.1, 0.56], [k * 1.05, 0.2, 0.7], [k * 0.9, 0.5, 0.36], [k * 0.8, 0.46, 0]], 0.026, { mat: 'trim', seg: 5, panel: 0 });
        b.tube([[-0.3, 0.2, 0.66], [0.3, 0.2, 0.66]], 0.028, { mat: 'trim', seg: 5, smooth: false, panel: 0 });
      }
      b.box([0.42, 0.12, 0.34], { at: [0, -0.32, 0.36], rot: [18, 0, 0], mat: 'secondary', bevel: 0.03, panel: 0 });
      // Pilot's autocannon.
      b.box([0.24, 0.24, 0.5], { at: [0.42, -0.24, 0.2], mat: 'tertiary', bevel: 0.04, panel: 0 });
      b.pipe(0.07, 0.04, 0.66, { at: [0.44, -0.24, 0.68], axis: 'z', mat: 'steel', panel: 0, seg: 8 });
      b.pipe(0.1, 0.05, 0.14, { at: [0.44, -0.24, 0.98], axis: 'z', mat: 'hazard', panel: 0, seg: 8 });
      b.muzzle({ at: [0.44, -0.24, 1.14], rot: [-6, -8, 0], shot: 'shell', rate: 5, size: 0.45, color: 'heat' });
      b.decal('number', [0.26, 0.26], { at: [0.432, 0, 0.0], rot: [0, 90, 0], mat: 'white' });
    });

    // Counterweight: scavenged fan cooler and a dented fuel bottle.
    b.group({ at: [-0.56 * w, 0.52, 0.22], rot: [0, -10, 0] }, () => {
      b.pipe(0.42, 0.33, 0.34, { axis: 'z', mat: 'tertiary', seg: 16 });
      b.torus(0.4, 0.04, { axis: 'z', at: [0, 0, 0.17], seg: 16, tube: 4, mat: 'white', panel: 0 });
      b.joint('fan', { axis: 'z', spin: 420, hidden: true }, () => {
        b.radial(5, () => b.box([0.13, 0.3, 0.025], { at: [0, 0.18, 0], rot: [0, 38, 0], mat: 'steel', bevel: 0, panel: 0 }), { axis: 'z' });
        b.cyl(0.1, 0.12, { axis: 'z', mat: 'tertiary', bevel: 0.03, seg: 8, panel: 0 });
      });
      b.radial(3, () => b.box([0.045, 0.7, 0.03], { at: [0, 0, 0.17], mat: 'trim', bevel: 0, panel: 0 }), { axis: 'z', arc: 120 });
      b.cyl(0.3, 0.04, { axis: 'z', at: [0, 0, -0.14], mat: 'dark', panel: 0 });
    });
    b.group({ at: [-0.66 * w, -0.2, 0.1], rot: [0, 0, 12] }, () => {
      b.lathe([[0.05, -0.46], [0.18, -0.4], [0.22, -0.28], [0.22, 0.2], [0.17, 0.32], [0.06, 0.38]], { seg: 12, mat: 'hazard', crease: 40 });
      b.torus(0.225, 0.028, { at: [0, 0.06, 0], seg: 12, tube: 4, mat: 'joint', panel: 0 });
      b.torus(0.225, 0.028, { at: [0, -0.2, 0], seg: 12, tube: 4, mat: 'joint', panel: 0 });
      b.box([0.1, 0.1, 0.1], { at: [0, 0.42, 0], mat: 'gold', bevel: 0.02, panel: 0 });
    });

    // Hardpoints on the spar.
    b.mirror(() => b.box([0.46, 0.16, 0.42], { at: [0.84 * w, 0.92, -0.32], taper: [0.8, 0.8], mat: 'frame', bevel: 0.03, panel: 0 }));

    // Whatever plate was lying around.
    if (p.patch) {
      b.prism([[-0.34, -0.2], [0.24, -0.3], [0.36, 0.1], [0.2, 0.34], [-0.28, 0.3]], 0.07, { at: [0.74 * w, 0.98, 0.18], rot: [-52, 12, 8], mat: 'white', bevel: 0.02 });
      b.decal('emblem', [0.32, 0.32], { at: [0.74 * w, 1.01, 0.21], rot: [-52, 12, 8], mat: 'secondary' });
      b.prism([[-0.3, -0.24], [0.3, -0.18], [0.26, 0.26], [-0.2, 0.2]], 0.07, { at: [-0.72 * w, 1.0, 0.1], rot: [-64, -8, -6], mat: 'hazard', bevel: 0.02 });
      b.decal('stripes', [0.4, 0.2], { at: [-0.72 * w, 1.04, 0.125], rot: [-64, -8, -6], mat: 'dark' });
      b.prism([[-0.26, -0.34], [0.2, -0.24], [0.24, 0.24], [-0.2, 0.3]], 0.06, { at: [0.2, -0.24, 0.34], rot: [4, 10, -8], mat: 'primary', bevel: 0.02 });
      bolts(b, [[-0.16, -0.2], [0.12, -0.16], [0.14, 0.14], [-0.12, 0.18]], 0.03, { at: [0.2, -0.24, 0.39], rot: [4, 10, -8] });
    }

    // Reactor hangs in a claw bracket under the pod.
    b.mirror(() => b.prism([[0.24, -0.1], [0.42, -0.16], [0.46, 0.1], [0.3, 0.16]], 0.5, { at: [0, 0.02, 0.52], mat: 'joint', bevel: 0.03, panel: 0 }));
    b.cyl(0.24, 0.3, { at: [0, 0.02, 0.4], axis: 'z', mat: 'dark', panel: 0, seg: 12 });

    // Cables: every one a different length, none of them labelled.
    const cable: [V3, V3, V3][] = [
      [[-0.3 * w, 0.2, 0.2], [0.16, wy + 0.16, 0.2], [-0.22, -0.1, 0.24]],
      [[0.86 * w, 0.6, 0.1], [0.3, -0.36, 0.26], [0.2, -0.3, 0.1]],
      [[-0.92 * w, 0.62, 0.06], [-0.24, wy + 0.24, 0.16], [-0.34, -0.2, 0.06]],
      [[0.5 * w, 0.2, -0.36], [0.22, wy + 0.1, -0.2], [0.3, -0.1, -0.2]],
      [[-0.2, 1.0, -0.3], [-0.98 * w, 0.76, -0.24], [-0.1, 0.3, -0.12]],
      [[x + 0.1, 0.2, 0.2], [0.2, wy + 0.3, 0.24], [0.24, -0.1, 0.18]],
      [[0.16, 1.02, -0.36], [0.98 * w, 0.8, -0.2], [0.06, 0.26, -0.2]],
      [[-0.5 * w, 0.2, -0.3], [0.2, -0.42, -0.4], [-0.1, -0.34, -0.2]],
    ];
    const paint = ['joint', 'hazard', 'dark', 'joint', 'dark', 'gold', 'dark', 'tertiary'] as const;
    for (let i = 0; i < p.cables; i++) hose(b, ...cable[i]!, i % 3 ? 0.038 : 0.055, paint[i]);

    b.cyl(0.18, 0.34, { at: [0, 1.08, -0.08], mat: 'joint', seg: 10, bevel: 0.03, panel: 0 });
    antenna(b, 0.9, 0.022, { at: [-0.24, 1.0, -0.42], rot: [-14, 0, 16] });
    vent(b, [0.26, 0.3], { at: [0, 0.56, -0.67], rot: [0, 180, 0], glow: 'heat', slats: 3 });

    b.socket('head', { at: [0, 1.24, 0], accepts: 'head', label: 'Head', default: 'head.vulture' });
    b.socket('core', { at: [0, 0.02, 0.66], accepts: 'core', label: 'Energy core', default: 'core.turbine' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.24 * w, 0.72, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.vulture' }));
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.84 * w, 1.02, -0.34], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8] }));
    b.socket('back', { at: [0, 0.45, -0.72], accepts: 'backpack', label: 'Backpack', default: null });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.quad', optional: false });
  },
});

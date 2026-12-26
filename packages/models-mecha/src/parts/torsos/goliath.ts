import { PROFILE, bolts, choice, definePart, hatch, hose, lens, piston, range, squircle, toggle, vent } from '#engine';
import { shell } from './_shapes.ts';

export const goliathTorso = definePart({
  id: 'torso.goliath',
  kind: 'torso',
  name: 'GOLIATH',
  blurb: 'A pressure hull between two shoulders. There is no head to aim at, only cameras that look back.',
  tags: ['goliath'],
  stats: { mass: 24, armor: 60, mobility: 0 },
  params: {
    chest: range('Hull width', 0.85, 1.4, 1.08),
    waist: range('Waist length', 0.7, 1.3, 0.9),
    deck: range('Deck height', 0.5, 1.5, 1),
    eyes: choice('Cameras', ['pair', 'cluster', 'single'], 'pair'),
    cables: range('Loose cables', 0, 6, 4, 1),
    marks: toggle('Unit stripes', true),
  },
  build(b, p) {
    const w = p.chest, wy = -0.55 - p.waist, h = p.deck, dome = squircle(3.2, 20);
    // Belly: pipes and a grey core that the hull sits on.
    b.loft(PROFILE.block, [[wy - 0.1, 0.74, 0.66], [wy + 0.34, 0.86, 0.72], [-0.36, 1.1 * w, 0.84]], { mat: 'frame' });
    b.prism([[-0.34, 0.22], [0.34, 0.22], [0.42, -0.06], [0.26, -0.44], [-0.26, -0.44], [-0.42, -0.06]], 0.32, { at: [0, wy + 0.62, 0.36], rot: [6, 0, 0], mat: 'white', bevel: 0.06, panel: 0.8 });
    b.box([0.34, 0.1, 0.1], { at: [0, wy + 0.72, 0.54], mat: 'dark', bevel: 0.02, panel: 0 });
    b.mirror(() => {
      piston(b, [0.4, wy + 0.06, 0.1], [0.7 * w, -0.36, 0.16], 0.08);
      for (let i = 0; i < 3; i++) b.tube([[0.34 + i * 0.09, wy + 0.1, -0.16], [0.52 + i * 0.1, wy + 0.5, 0.1 - i * 0.12], [0.5 + i * 0.12, -0.28, 0.06 - i * 0.1]], 0.05, { mat: i === 1 ? 'joint' : 'dark', panel: 0 });
    });

    // Hull: one cast shell, wide and low, that rolls over at the front.
    b.loft(dome, [[-0.42, 1.24 * w, 0.96, 0, 0], [-0.2, 1.76 * w, 1.3, 0, 0.04], [0.3, 1.98 * w, 1.44, 0, 0.04], [0.3 + 0.5 * h, 1.84 * w, 1.32, 0, -0.02], [0.3 + 0.76 * h, 1.4 * w, 1.0, 0, -0.08], [0.3 + 0.84 * h, 0.9 * w, 0.66, 0, -0.12]], { mat: 'primary', crease: 44 });
    b.loft(dome, [[-0.34, 1.5 * w, 1.16, 0, 0.06], [-0.24, 1.88 * w, 1.4, 0, 0.06], [-0.12, 1.94 * w, 1.46, 0, 0.05], [-0.04, 1.9 * w, 1.42, 0, 0.04]], { mat: 'secondary', crease: 44, panel: 0.6 });
    // Brow: the camera box pushed out of the front.
    b.prism([[0.3, 0.08], [0.84, 0.14], [0.98, 0.34], [0.94, 0.62], [0.72, 0.82], [0.2, 0.9]], 1.02 * w, { axis: 'x', mat: 'primary', bevel: 0.12, bias: 0.3 });
    b.box([0.8 * w, 0.3, 0.12], { at: [0, 0.44, 0.93], mat: 'dark', bevel: 0.05, panel: 0 });
    if (p.eyes === 'pair') b.mirror((s) => lens(b, s === 'L' ? 0.13 : 0.09, { at: [0.22 * w, 0.45, 0.99] }));
    else if (p.eyes === 'single') lens(b, 0.17, { at: [0.1, 0.45, 0.99] });
    else for (const [x, y, r] of [[-0.24, 0.48, 0.11], [0.02, 0.4, 0.07], [0.2, 0.5, 0.06], [0.28, 0.38, 0.05]] as const) lens(b, r, { at: [x * w, y, 0.99], flare: r > 0.1 });
    b.group({ at: [-0.3 * w, 0.86, 0.6], rot: [-30, 0, 0] }, () => { b.cyl(0.05, 0.16, { mat: 'gold', seg: 8, panel: 0 }); b.cyl(0.075, 0.05, { at: [0, 0.09, 0], mat: 'dark', seg: 10, panel: 0 }); });
    // Reactor port under the brow.
    b.pipe(0.32, 0.24, 0.14, { axis: 'z', at: [0, -0.02, 0.76], mat: 'joint', seg: 16, panel: 0 });
    b.cyl(0.25, 0.1, { axis: 'z', at: [0, -0.02, 0.72], mat: 'dark', seg: 16, panel: 0 });

    b.mirror((s) => {
      // Shoulder trunnions, exposed machinery between hull and arm.
      b.cyl(0.44, 0.34, { axis: 'x', at: [1.0 * w, 0.68, -0.02], mat: 'joint', seg: 16, bevel: 0.06, panel: 0 });
      b.cyl(0.3, 0.44, { axis: 'x', at: [1.0 * w, 0.68, -0.02], mat: 'gold', seg: 12, bevel: 0.03, panel: 0 });
      for (let i = 0; i < 3; i++) b.tube([[0.66 * w, 0.18 - i * 0.12, 0.66 - i * 0.12], [0.94 * w, 0.24 - i * 0.12, 0.66 - i * 0.12], [1.1 * w, 0.5 - i * 0.06, 0.34 - i * 0.12]], 0.055, { mat: i === 1 ? 'steel' : 'dark', panel: 0 });
      hatch(b, [0.42, 0.34], { at: [0.62 * w, 0.62, 0.68], rot: [-14, 20, 0], mat: 'primary' });
      bolts(b, [[-0.1, -0.2], [0.1, -0.2]], 0.03, { at: [0.72 * w, 0.4, 0.71], rot: [0, 20, 0] });
      vent(b, [0.5, 0.4], { at: [0.5 * w, 0.24, -0.69], rot: [0, 180, 0], slats: 5, glow: 'heat' });
      if (p.marks) b.group({ at: [0.42 * w, 0.3 + 0.62 * h, 0.5], rot: [-52, 0, 0] }, () => { for (const x of [0, 0.13]) b.box([0.06, 0.24, 0.08], { at: [x, 0, 0], rot: [0, 0, -14], mat: 'hazard', bevel: 0.01, panel: 0 }); });
      if (s === 'L') b.decal('number', [0.36, 0.36], { at: [0.62 * w, 0.08, 0.725], rot: [2, 18, 0], mat: 'white' });
    });
    for (let i = 0; i < p.cables; i++) {
      const x = 0.34 + i * 0.09;
      hose(b, [x * w, -0.02 - i * 0.03, 0.74], [(0.96 + i * 0.03) * w, 0.36, 0.44], [0.1, -0.34 - i * 0.09, 0.2], 0.022, i % 3 === 1 ? 'hazard' : 'dark');
    }
    // Deck: hatch, coaming, rear plate.
    shell(b, 0.4, 0.46, 0.3 + 0.94 * h, 0.3 + 0.7 * h, { arc: 360, seg: 16, t: 0.1, at: [0, 0, -0.12], mat: 'secondary', panel: 0 });
    b.cyl(0.33, 0.1, { at: [0, 0.3 + 0.86 * h, -0.12], mat: 'frame', seg: 16, panel: 0 });
    b.box([1.24 * w, 0.74, 0.22], { at: [0, 0.28, -0.64], mat: 'secondary', bevel: 0.07 });

    b.socket('head', { at: [0, 0.3 + 0.86 * h, -0.12], accepts: 'head', label: 'Head', default: 'head.periscope' });
    b.socket('core', { at: [0, -0.02, 0.8], accepts: 'core', label: 'Energy core', default: 'core.furnace' });
    b.mirror((s) => b.socket(`arm.${s}`, { at: [1.24 * w, 0.68, -0.02], accepts: 'arm', label: `Arm ${s}`, default: 'arm.goliath' }));
    b.mirror((s) => b.socket(`mount.${s}`, { at: [0.72 * w, 0.24 + 0.76 * h, -0.3], accepts: 'mount', label: `Shoulder mount ${s}`, room: [2.8, 5, 3.8], ...(s === 'L' ? { default: 'mount.scope-cannon' } : {}) }));
    b.socket('back', { at: [0, 0.45, -0.74], accepts: 'backpack', label: 'Backpack', default: 'backpack.reactor' });
    b.socket('waist', { at: [0, wy, 0], accepts: 'pelvis', label: 'Lower body', default: 'pelvis.goliath', optional: false });
  },
});

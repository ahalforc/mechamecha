import { PROFILE, bolts, definePart, hose, hub, piston, range, toggle, vent } from '#engine';

export const arsenalPack = definePart({
  id: 'backpack.arsenal',
  kind: 'backpack',
  name: 'GUNSMITH RACK',
  blurb: 'Two powered booms, two blade clamps and enough hardpoints to start an argument.',
  tags: ['bastion', 'gun'],
  stats: { mass: 8, armor: 6, power: -6, firepower: 4 },
  params: {
    reach: range('Boom reach', 0.7, 1.5, 1),
    rise: range('Boom height', 0.6, 1.5, 1),
    magazines: range('Magazines', 0, 3, 2),
    mast: toggle('Range mast', true),
  },
  build(b, p) {
    b.loft(PROFILE.plate, [[-0.76, 0.56, 0.34, 0, -0.18], [-0.4, 1.0, 0.46, 0, -0.22], [0.56, 1.12, 0.48, 0, -0.22], [0.84, 0.8, 0.3, 0, -0.16]], { mat: 'primary' });
    b.prism([[-0.34, 0.86], [0.34, 0.86], [0.46, 0.5], [0.3, -0.5], [-0.3, -0.5], [-0.46, 0.5]], 0.16, { at: [0, 0, -0.5], mat: 'tertiary', bevel: 0.05 });
    vent(b, [0.42, 0.32], { at: [0, 0.42, -0.585], rot: [0, 180, 0], slats: 4 });
    b.decal('warning', [0.32, 0.32], { at: [0, -0.02, -0.585], rot: [0, 180, 0], mat: 'white' });
    bolts(b, [[-0.3, 0.7], [0.3, 0.7], [-0.24, -0.4], [0.24, -0.4]], 0.04, { at: [0, 0, -0.59], mat: 'dark' });
    // Gantry across the shoulders.
    b.box([1.5, 0.2, 0.26], { at: [0, 0.78, -0.46], mat: 'frame', bevel: 0.04 });
    if (p.mast) {
      b.cyl(0.05, 0.9, { at: [0.0, 1.3, -0.5], mat: 'joint', seg: 6, panel: 0 });
      b.joint('mast', { at: [0, 1.76, -0.5], axis: 'y', spin: 50, hidden: true }, () => {
        b.box([0.62, 0.12, 0.1], { mat: 'primary', bevel: 0.03, panel: 0 });
        b.box([0.5, 0.06, 0.03], { at: [0, 0, 0.055], mat: 'glow', panel: 0, bevel: 0 });
      });
    }
    b.mirror((s) => {
      const X = 1.02 * p.reach, Y = 0.62 * p.rise;
      b.joint(`boom${s}`, { at: [0.72, 0.8, -0.46], axis: 'x', min: -50, max: 40, rest: 0, deploy: 10, label: `Boom ${s}` }, () => {
        hub(b, 0.2, 0.4, { cap: 'gold' });
        b.prism([[-0.14, -0.1], [0.16, -0.12], [X - 0.5, Y - 0.14], [X - 0.46, Y + 0.1], [X - 0.86, Y + 0.08]], 0.24, { mat: 'secondary', bevel: 0.05 });
        piston(b, [0.12, -0.2, 0.1], [X - 0.56, Y - 0.08, 0.14], 0.06);
        b.box([0.52, 0.16, 0.6], { at: [X - 0.6, Y + 0.12, 0.04], mat: 'primary', bevel: 0.05 });
        b.box([0.4, 0.06, 0.48], { at: [X - 0.6, Y + 0.22, 0.04], mat: 'dark', bevel: 0.01, panel: 0 });
        b.box([0.56, 0.08, 0.1], { at: [X - 0.6, Y + 0.12, 0.34], mat: 'hazard', bevel: 0.01, panel: 0 });
        b.socket(`mount.${s}`, { at: [X - 0.6, Y + 0.24, 0.04], accepts: 'mount', label: `Rack mount ${s}`, group: 'rack', room: [2.8, 5, 3.8] });
      });
      for (let i = 0; i < p.magazines; i++) {
        const y = 0.36 - i * 0.44;
        b.box([0.42, 0.38, 0.42], { at: [0.74, y, -0.4], rot: [0, 0, 6], mat: i % 2 ? 'secondary' : 'primary', bevel: 0.05 });
        b.box([0.05, 0.3, 0.1], { at: [0.96, y + 0.02, -0.4], rot: [0, 0, 6], mat: i % 2 ? 'hazard' : 'white', bevel: 0.01, panel: 0 });
      }
      if (p.magazines) hose(b, [0.84, 0.5, -0.56], [0.9, 0.94, -0.5], [0.3, 0.02, -0.12], 0.07, 'joint');
      // Blade clamp: holds a stowed weapon point up, crossed behind the head.
      b.group({ at: [0.24, -0.14, -0.74], rot: [0, 0, -24] }, () => {
        b.box([0.3, 0.16, 0.2], { at: [0, 0.34, 0.06], mat: 'joint', bevel: 0.03, panel: 0 });
        b.box([0.3, 0.16, 0.2], { at: [0, -0.34, 0.06], mat: 'joint', bevel: 0.03, panel: 0 });
      });
      b.socket(`rack.${s}`, { at: [0.24, -0.14, -0.82], rot: [-90, 0, -24], accepts: 'weapon', label: `Stowed weapon ${s}` });
      b.box([0.3, 0.3, 0.26], { at: [0.66, -0.52, -0.36], rot: [0, 0, 20], mat: 'joint', bevel: 0.05, panel: 0 });
      b.socket(`wing.${s}`, { at: [0.8, -0.46, -0.5], accepts: 'wing', label: `Wing ${s}` });
    });
  },
});

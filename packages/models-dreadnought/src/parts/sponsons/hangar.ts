import { PROFILE, definePart, greeble, range, strip, vent, windows, type V2 } from '#engine';

export const hangar = definePart({
  id: 'sponson.hangar',
  kind: 'sponson',
  name: 'HANGAR POD',
  blurb: 'Doors open on a red light. Everyone runs.',
  tags: ['industrial', 'naval'],
  stats: { mass: 46, crew: 260, armor: 18, defense: 6 },
  params: { length: range('Length', 3.4, 10, 6), height: range('Height', 1.2, 3.2, 1.9), depth: range('Depth', 1.2, 3.4, 2.1), reach: range('Pylon', 0.1, 2, 0.5) },
  build(b, p) {
    const L = p.length, H = p.height, D = p.depth, x0 = p.reach, x1 = x0 + D, ow = L * 0.66, y = -0.1;
    b.prism([[0, y - 0.42], [x0 + 0.4, y - 0.36], [x0 + 0.4, y + 0.36], [0, y + 0.42]], L * 0.5, { mat: 'frame', bevel: 0.08 });
    greeble(b, [Math.max(0.3, x0), L * 0.44], { at: [x0 * 0.5, y + 0.4, 0], rot: [-90, 0, 0], unit: 0.2, height: 0.16 });
    b.group({ at: [0, y, 0] }, () => {
      // Two armoured ends and two slabs, so the bay between them is genuinely empty.
      const end: V2[] = [[x0, -H / 2], [x1 - 0.3, -H / 2], [x1, -H / 2 + 0.34], [x1, H / 2 - 0.34], [x1 - 0.3, H / 2], [x0, H / 2]];
      for (const s of [1, -1]) {
        const z0 = s * ow / 2, z1 = s * L / 2;
        b.prism(end, Math.abs(z1 - z0) * 0.72, { at: [0, 0, z0 + (z1 - z0) * 0.36], mat: 'primary', bevel: 0.07, panel: 0.7 });
        b.loft(PROFILE.plate, [[z0 + (z1 - z0) * 0.7, D * 0.96, H * 0.94, (x0 + x1) / 2 - 0.02, 0], [z1, D * 0.6, H * 0.5, (x0 + x1) / 2 - D * 0.14, 0]], { axis: 'z', mat: 'secondary', panel: 0.8 });
        b.box([0.1, H * 0.8, 0.12], { at: [x1 + 0.02, 0, z0 + s * 0.1], mat: 'hazard', bevel: 0, panel: 0 });
        b.box([0.08, 0.14, 0.14], { at: [x1 + 0.05, H * 0.36, z0 + s * 0.32], mat: 'light', bevel: 0, panel: 0 });
      }
      b.box([D, 0.3, ow + 0.1], { at: [(x0 + x1) / 2, H / 2 - 0.15, 0], mat: 'primary', bevel: 0.05, panel: 0.7 });
      b.box([D, 0.3, ow + 0.1], { at: [(x0 + x1) / 2, -H / 2 + 0.15, 0], mat: 'secondary', bevel: 0.05, panel: 0.7 });
      b.box([0.2, H - 0.4, ow], { at: [x0 + 0.1, 0, 0], mat: 'dark', bevel: 0, panel: 0 });
      windows(b, [ow * 0.9, H * 0.3], Math.round(ow * 3.4), 2, { at: [x0 + 0.21, H * 0.14, 0], rot: [0, 90, 0], lit: 0.7 });
      const bays = Math.max(1, Math.round(ow / 1.25));
      b.row(bays, [0, 0, ow / bays], (i) => {
        b.box([D * 0.8, 0.05, 0.08], { at: [(x0 + x1) / 2, H / 2 - 0.32, 0], mat: 'light', bevel: 0, panel: 0 });
        b.box([D * 0.9, H - 0.5, 0.09], { at: [(x0 + x1) / 2 - 0.1, 0, ow / bays / 2], mat: 'joint', bevel: 0, panel: 0 });
        // One small craft per stall, nose out.
        b.group({ at: [x0 + D * 0.52, -H / 2 + 0.44, 0], rot: [0, 90, 0], panel: 0 }, () => { b.prism([[0, 0.52], [0.13, 0.05], [0.42, -0.34], [-0.42, -0.34], [-0.13, 0.05]], 0.16, { axis: 'y', mat: i % 2 ? 'white' : 'tertiary', bevel: 0.02 }); b.box([0.1, 0.12, 0.18], { at: [0, 0.12, 0.05], mat: 'glass', bevel: 0 }); });
      });
      // Doors: the upper leaf swings up as an awning, the lower one drops to make a deck.
      b.joint('doorUpper', { at: [x1 - 0.04, H / 2 - 0.24, 0], axis: 'z', min: 0, max: 105, rest: 54, deploy: 98, label: 'Upper door' }, () => {
        b.box([0.12, H * 0.46, ow * 0.98], { at: [0.02, -H * 0.23, 0], mat: 'primary', bevel: 0.03, panel: 1 });
        b.row(3, [0, 0, ow * 0.3], () => b.box([0.18, H * 0.4, 0.1], { at: [0.04, -H * 0.23, 0], mat: 'joint', bevel: 0, panel: 0 }));
      });
      b.joint('doorLower', { at: [x1 - 0.04, -H / 2 + 0.26, 0], axis: 'z', min: -100, max: 0, rest: -58, deploy: -92, label: 'Landing deck' }, () => {
        b.box([0.12, H * 0.48, ow * 0.98], { at: [0.02, H * 0.24, 0], mat: 'secondary', bevel: 0.03, panel: 1 });
        b.row(Math.round(ow * 2), [0, 0, 0.44], () => b.box([0.05, 0.08, 0.1], { at: [-0.05, H * 0.44, 0], mat: 'glow', bevel: 0, panel: 0 }));
        b.box([0.05, 0.1, ow * 0.9], { at: [-0.05, H * 0.2, 0], mat: 'hazard', bevel: 0, panel: 0 });
      });
      vent(b, [L * 0.12, H * 0.4], { at: [x1 + 0.01, 0, -L * 0.42 + 0.02], rot: [0, 90, 0], slats: 4 });
      b.decal('number', [0.7, 0.6], { at: [x1 + 0.02, 0, L * 0.41], rot: [0, 90, 0] });
      greeble(b, [D * 0.7, ow * 0.5], { at: [(x0 + x1) / 2, H / 2, -ow * 0.24], rot: [-90, 0, 0], unit: 0.24, height: 0.22, density: 0.65, lights: 0.1 });
      strip(b, [ow, 0.05], { at: [x1 + 0.01, H / 2 - 0.1, 0], rot: [0, 90, 0] });
      b.flare({ at: [x1, H / 2 + 0.1, ow / 2 + 0.2], r: 0.3, color: 'hazard', blink: 1 });
      b.flare({ at: [x1, H / 2 + 0.1, -ow / 2 - 0.2], r: 0.3, color: 'hazard', blink: 1 });
      b.socket('gun', { at: [x1 - 0.45, H / 2, ow * 0.26], rot: [0, 70, 0], accepts: ['battery', 'flak'], label: 'Roof gun', default: 'flak.twin', group: 'flak', scale: 1.1 });
    });
  },
});

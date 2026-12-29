import { definePart, range, type Slot, type V2 } from '#engine';
import { horn } from '../monsters/_kit.ts';
import { facade } from './town.ts';

/** What stands on worlds that nobody has drawn a map of: farms, mines, harbours and nests. One bone each, like the landmarks. */
const walls = (style: Parameters<typeof facade>[0], own = 0.5) => ({ circuit: facade(style, own), panel: 1, bevel: 0 });

export const silo = definePart({
  id: 'scene.silo', kind: 'scene', name: 'Grain silos', blurb: 'Full until spring.',
  params: { height: range('Height', 8, 26, 16), count: range('Count', 1, 5, 3) },
  build(b, p) {
    const n = Math.round(p.count), h = p.height, r = 2.5;
    b.group({ panel: 0 }, () => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, out = n > 1 ? r * 1.12 * Math.max(1, n / 3.4) : 0, x = Math.sin(a) * out, z = Math.cos(a) * out, tall = h * (0.86 + 0.14 * Math.cos(i * 2.4));
        b.cyl(r, tall + 3, { seg: 12, at: [x, tall / 2 - 1.5, z], mat: i % 3 ? 'white' : 'steel', bias: -0.5 });
        for (let y = 2; y < tall; y += 2.6) b.cyl(r * 1.02, 0.18, { seg: 12, at: [x, y, z], mat: 'joint' });
        b.cyl(r * 1.04, r * 0.7, { r2: 0.3, seg: 12, at: [x, tall + r * 0.35, z], mat: 'steel' });
      }
      b.box([0.5, h * 1.06, 0.5], { at: [0, h * 0.53, n > 1 ? 0 : r + 0.4], mat: 'hazard', bevel: 0 });
      if (n > 1) b.box([r * 3.2, 0.7, 0.9], { at: [0, h * 1.06, 0], mat: 'hazard', bevel: 0 });
    });
  },
});

export const barn = definePart({
  id: 'scene.barn', kind: 'scene', name: 'Barn', blurb: 'Smells the same on every planet.',
  params: { size: range('Size', 8, 20, 13) },
  build(b, p) {
    const w = p.size * 0.72, d = p.size * 1.16, h = p.size * 0.42;
    b.group({ panel: 0 }, () => {
      const front: V2[] = [[-w / 2, -2], [w / 2, -2], [w / 2, h], [w * 0.3, h * 1.55], [0, h * 1.86], [-w * 0.3, h * 1.55], [-w / 2, h]];
      b.prism(front, d, { at: [0, 0, 0], mat: 'hazard', bevel: 0 });
      const roof: V2[] = [[-w * 0.54, h * 0.98], [-w * 0.32, h * 1.58], [0, h * 1.92], [w * 0.32, h * 1.58], [w * 0.54, h * 0.98], [w * 0.52, h * 1.14], [w * 0.31, h * 1.7], [0, h * 2.06], [-w * 0.31, h * 1.7], [-w * 0.52, h * 1.14]];
      b.prism(roof, d * 1.06, { mat: 'frame', bevel: 0 });
      for (const s of [-1, 1]) { b.box([w * 0.42, h * 0.86, 0.16], { at: [0, h * 0.43, (s * d) / 2], mat: 'white', bevel: 0 }); b.box([w * 0.36, h * 0.8, 0.2], { at: [0, h * 0.4, (s * d) / 2], mat: 'hazard', bias: -1, bevel: 0 }); }
      b.box([0.9, 1, 0.9], { at: [0, h * 2.2, 0], mat: 'white', bevel: 0 });
    });
  },
});

export const windmill = definePart({
  id: 'scene.windmill', kind: 'scene', name: 'Windmill', blurb: 'Pumps water. Has done so for four hundred years.',
  params: { height: range('Height', 8, 22, 14) },
  build(b, p) {
    const h = p.height;
    b.group({ panel: 0 }, () => {
      b.cyl(h * 0.2, h + 1.5, { r2: h * 0.13, seg: 8, at: [0, h / 2 - 0.75, 0], mat: 'white', bias: -0.3 });
      b.cyl(h * 0.15, h * 0.16, { r2: 0.1, seg: 8, at: [0, h * 1.08, 0], mat: 'hazard' });
      b.cyl(0.2, h * 0.14, { axis: 'z', seg: 5, at: [0, h * 0.98, h * 0.16], mat: 'dark' });
      b.group({ at: [0, h * 0.98, h * 0.23], rot: [0, 0, 18] }, () => b.radial(4, () => { b.box([0.16, h * 0.56, 0.1], { at: [0, h * 0.28, 0], mat: 'frame', bevel: 0 }); b.box([h * 0.1, h * 0.44, 0.06], { at: [h * 0.05, h * 0.33, 0], mat: 'white', bevel: 0 }); }, { axis: 'z' }));
    });
  },
});

export const turbine = definePart({
  id: 'scene.turbine', kind: 'scene', name: 'Wind turbine', blurb: 'There is always enough wind when you do not need it.',
  params: { height: range('Height', 16, 44, 30) },
  build(b, p) {
    const h = p.height;
    b.group({ panel: 0 }, () => {
      b.cyl(0.8, h + 2, { r2: 0.42, seg: 8, at: [0, h / 2 - 1, 0], mat: 'white' });
      b.box([1.2, 1.2, 3.2], { at: [0, h + 0.3, 0.4], mat: 'white', bevel: 0.2 });
      b.group({ at: [0, h + 0.3, 2.2], rot: [0, 0, 25] }, () => { b.radial(3, () => b.loft([[-0.5, 0.1], [0.5, 0.1], [0.5, -0.1], [-0.5, -0.1]], [[0.3, 1, 1], [h * 0.12, 1.5, 1], [h * 0.46, 0.3, 0.6]], { mat: 'white' }), { axis: 'z' }); b.sphere(0.7, { seg: 8, rows: 5, mat: 'hazard' }); });
      b.box([0.4, 0.4, 0.4], { at: [0, h + 1.2, -0.6], mat: 'heat', bevel: 0 });
    });
  },
});

export const greenhouse = definePart({
  id: 'scene.greenhouse', kind: 'scene', name: 'Greenhouse', blurb: 'Summer, eleven months a year.',
  params: { length: range('Length', 12, 60, 40), height: range('Height', 3, 9, 5) },
  build(b, p) {
    const w = 8, h = p.height, arch: V2[] = [[-w, -1.5], [w, -1.5], [w, h * 0.4], [w * 0.8, h * 0.76], [w * 0.4, h], [-w * 0.4, h], [-w * 0.8, h * 0.76], [-w, h * 0.4]];
    b.group({ panel: 0 }, () => {
      b.prism(arch, p.length, { mat: 'glass', bevel: 0, bias: 1.2 });
      for (let z = -p.length / 2; z <= p.length / 2 + 0.1; z += p.length / 8) b.prism(arch.map(([x, y]) => [x * 1.02, y * 1.04]), 0.3, { at: [0, 0, z], mat: 'white', bevel: 0 });
      b.box([1.2, 0.2, p.length * 0.96], { at: [0, h * 1.02, 0], mat: 'light', bevel: 0 });
      for (const x of [-1, 1]) b.box([0.3, 0.5, p.length], { at: [x * w, 0.2, 0], mat: 'joint', bevel: 0 });
    });
  },
});

export const tank = definePart({
  id: 'scene.tank', kind: 'scene', name: 'Storage tank', blurb: 'Do not shoot this.',
  params: { size: range('Radius', 3, 10, 6), height: range('Height', 4, 14, 9) },
  build(b, p) {
    const r = p.size, h = p.height;
    b.group({ panel: 0 }, () => {
      b.cyl(r, h + 2, { seg: 18, at: [0, h / 2 - 1, 0], mat: 'white', bias: -0.4 });
      b.cyl(r * 1.02, 0.5, { seg: 18, at: [0, h * 0.62, 0], mat: 'hazard' });
      b.cyl(r, r * 0.22, { r2: r * 0.2, seg: 18, at: [0, h + r * 0.11, 0], mat: 'steel' });
      for (let i = 0; i < 9; i++) b.box([1.4, 0.14, 0.5], { at: [Math.sin(i * 0.22) * (r + 0.4), (i + 0.5) * (h / 9), Math.cos(i * 0.22) * (r + 0.4)], rot: [0, i * 12.6, 0], mat: 'joint', bevel: 0 });
      b.tube([[r * 0.8, 1, 0], [r * 1.6, 1, 0], [r * 1.6, -1.5, 0]], 0.36, { mat: 'steel', seg: 6 });
    });
  },
});

export const derrick = definePart({
  id: 'scene.derrick', kind: 'scene', name: 'Drill tower', blurb: 'It is not oil that they are after.',
  params: { height: range('Height', 14, 40, 26) },
  build(b, p) {
    const h = p.height, w = h * 0.15;
    b.group({ panel: 0 }, () => {
      b.box([w * 3, 2.4, w * 3], { at: [0, 0, 0], mat: 'joint', bevel: 0.1 });
      const at = (y: number) => w * (1 - 0.78 * (y / h));
      for (let i = 0; i < 6; i++) { const [y0, y1] = [(i / 6) * h, ((i + 1) / 6) * h], [a, c] = [at(y0), at(y1)]; b.radial(4, () => { b.tube([[a, y0, a], [c, y1, c]], 0.3, { mat: 'hazard', seg: 4, smooth: false }); b.tube([[-a, y0, a], [c, y1, c]], 0.14, { mat: 'steel', seg: 3, smooth: false }); b.box([c * 2, 0.22, 0.22], { at: [0, y1, c], mat: 'steel', bevel: 0 }); }); }
      b.cyl(0.5, h * 0.96, { seg: 6, at: [0, h * 0.48, 0], mat: 'steel' });
      b.box([w * 0.8, 1.6, w * 0.8], { at: [0, h + 0.4, 0], mat: 'frame', bevel: 0 }); b.box([0.5, 0.5, 0.5], { at: [0, h + 1.6, 0], mat: 'heat', bevel: 0 });
      b.box([w * 1.4, 3.4, w * 1.6], { at: [w * 1.8, 1.7, 0], mat: 'white', ...walls('shack', 0.4) });
    });
  },
});

export const crane = definePart({
  id: 'scene.crane', kind: 'scene', name: 'Crane', blurb: 'Lifts a hundred tons, or one mech that ran out of power.',
  params: { height: range('Height', 18, 46, 32) },
  build(b, p) {
    const h = p.height, l = h * 0.8, brace = (x0: number, x1: number, y: number) => { const n = Math.round((x1 - x0) / 2.4); for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, c = x0 + ((x1 - x0) * (i + 1)) / n; b.tube([[0, y, a], [0, y + 1.6, (a + c) / 2]], 0.1, { mat: 'hazard', seg: 3, smooth: false }); b.tube([[0, y + 1.6, (a + c) / 2], [0, y, c]], 0.1, { mat: 'hazard', seg: 3, smooth: false }); } };
    b.group({ panel: 0 }, () => {
      b.box([5, 2.4, 5], { at: [0, -0.2, 0], mat: 'joint', bevel: 0.1 });
      b.radial(4, () => b.box([0.36, h, 0.36], { at: [1, h / 2, 1], mat: 'hazard', bevel: 0 }));
      for (let y = 2; y < h; y += 2.4) b.radial(4, () => b.tube([[-1, y - 2, 1], [1, y, 1]], 0.12, { mat: 'hazard', seg: 3, smooth: false }));
      for (const x of [-0.8, 0.8]) b.box([0.3, 0.3, l * 1.36], { at: [x, h, l * 0.32], mat: 'hazard', bevel: 0 });
      brace(-l * 0.34, l, h);
      b.box([0.3, 0.3, l * 1.2], { at: [0, h + 1.6, l * 0.28], mat: 'hazard', bevel: 0 });
      b.box([2.6, 2.4, 2.6], { at: [0, h - 1.4, -l * 0.3], mat: 'joint', bevel: 0.1 });
      b.box([1.8, 2, 1.8], { at: [1.6, h - 1, 1.6], mat: 'white', ...walls('glass', 0.8) });
      b.box([0.12, h * 0.44, 0.12], { at: [0, h * 0.78, l * 0.8], mat: 'dark', bevel: 0 }); b.box([4, 1.8, 1.8], { at: [0, h * 0.52, l * 0.8], mat: 'primary', bevel: 0.05 });
      b.box([0.5, 0.5, 0.5], { at: [0, h + 2.4, 0], mat: 'heat', bevel: 0 });
    });
  },
});

export const dish = definePart({
  id: 'scene.dish', kind: 'scene', name: 'Radio telescope', blurb: 'It was built to listen. It heard them first.',
  params: { size: range('Radius', 4, 18, 9) },
  build(b, p) {
    const r = p.size;
    b.group({ panel: 0 }, () => {
      b.cyl(r * 0.34, r * 0.7 + 1, { r2: r * 0.24, seg: 10, at: [0, r * 0.35 - 0.5, 0], mat: 'joint' });
      b.group({ at: [0, r * 1.05, 0], rot: [48, 0, 0] }, () => {
        b.lathe([[0.02, 0], [r * 0.4, r * 0.06], [r * 0.75, r * 0.22], [r, r * 0.42], [r * 0.98, r * 0.47], [r * 0.72, r * 0.28], [r * 0.38, r * 0.12], [0.02, r * 0.06]], { seg: 20, mat: 'white' });
        b.radial(3, () => b.tube([[0, r * 0.36, r * 0.86], [0, r * 0.95, 0.1]], 0.12, { mat: 'steel', seg: 4, smooth: false }));
        b.sphere(r * 0.09, { at: [0, r * 0.95, 0], seg: 8, rows: 5, mat: 'heat' });
        b.box([r * 0.5, r * 0.3, r * 0.5], { at: [0, -r * 0.12, 0], mat: 'frame', bevel: 0.1 });
      });
    });
  },
});

export const habitat = definePart({
  id: 'scene.habitat', kind: 'scene', name: 'Habitat dome', blurb: 'Six thousand people, and one air filter.',
  params: { size: range('Radius', 6, 24, 13) },
  build(b, p) {
    const r = p.size, seg = 14;
    b.group({ panel: 0 }, () => {
      b.cyl(r * 1.08, 4, { r2: r * 1.02, seg, at: [0, -0.4, 0], mat: 'joint' });
      b.lathe([[r, 1.4], [r * 0.94, r * 0.36], [r * 0.76, r * 0.64], [r * 0.48, r * 0.86], [r * 0.18, r * 0.96], [0.02, r * 0.98]], { seg, mat: 'glass', bias: 1 });
      // The bones of it, on the outside.
      b.radial(seg / 2, () => b.tube([[0, 1.4, r * 1.01], [0, r * 0.37, r * 0.95], [0, r * 0.65, r * 0.77], [0, r * 0.875, r * 0.49], [0, r * 0.98, r * 0.16]], 0.22, { mat: 'white', seg: 4 }));
      for (const [y, k] of [[0.37, 0.95], [0.65, 0.77]] as const) b.torus(r * k, 0.18, { axis: 'y', at: [0, r * y, 0], seg: 20, tube: 4, mat: 'white' });
      b.cyl(r * 0.14, r * 0.12, { seg: 8, at: [0, r, 0], mat: 'steel' }); b.box([0.5, 0.5, 0.5], { at: [0, r * 1.08, 0], mat: 'heat', bevel: 0 });
      b.box([r * 0.34, 4, r * 0.5], { at: [0, 1.4, r * 1.06], mat: 'white', ...walls('office', 0.7) });
      b.radial(3, () => b.box([1.6, 0.5, 0.3], { at: [0, 1.8, r * 1.06], mat: 'light', bevel: 0 }), { start: 60 });
    });
  },
});

export const spike = definePart({
  id: 'scene.spike', kind: 'scene', name: 'Brood spire', blurb: 'It was not there last week.',
  params: { height: range('Height', 10, 54, 30), lean: range('Lean', 0, 1, 0.4) },
  build(b, p) {
    const h = p.height, r = h * 0.1, bend = h * 0.26 * p.lean;
    b.group({ panel: 0, crease: 40 }, () => {
      horn(b, [[0, -3, 0, r * 1.5], [bend * 0.1, h * 0.28, 0, r], [bend * 0.5, h * 0.66, bend * 0.3, r * 0.56], [bend, h, bend * 0.4, r * 0.05]], { mat: 'secondary', seg: 9 });
      for (let i = 0; i < 6; i++) { const a = i * 2.4, k = 0.42 + 0.1 * (i % 3), y = h * k; horn(b, [[Math.sin(a) * r * 1.6, -2, Math.cos(a) * r * 1.6, r * 0.6], [Math.sin(a) * r * 1.5, y * 0.6, Math.cos(a) * r * 1.5, r * 0.34], [Math.sin(a) * r * 2.4, y, Math.cos(a) * r * 2.4, r * 0.03]], { mat: i % 2 ? 'primary' : 'tertiary', seg: 6 }); }
      for (let i = 0; i < 7; i++) { const y = h * (0.12 + i * 0.09), a = i * 2.1, k = r * (1.15 - i * 0.1); b.sphere(r * 0.24, { at: [Math.sin(a) * k + bend * 0.1, y, Math.cos(a) * k], seg: 6, rows: 4, mat: 'glow' as Slot }); }
    });
  },
});

export const pod = definePart({
  id: 'scene.pod', kind: 'scene', name: 'Egg', blurb: 'Warm to the touch.',
  params: { size: range('Radius', 2, 9, 5) },
  build(b, p) {
    const r = p.size;
    b.group({ panel: 0, crease: 50 }, () => {
      b.sphere(r, { at: [0, r * 0.8, 0], squash: [1, 1.25, 1], seg: 12, rows: 8, mat: 'tertiary' });
      b.radial(5, () => b.sphere(r * 0.2, { at: [0, r * 1.05, r * 0.9], squash: [0.7, 2.2, 0.6], seg: 7, rows: 5, mat: 'glow' }));
      b.radial(6, () => horn(b, [[0, -1, r * 1.5, r * 0.22], [0, r * 0.4, r * 1.25, r * 0.16], [0, r * 1.2, r * 1.02, r * 0.03]], { mat: 'secondary', seg: 6 }));
    });
  },
});

export const shroom = definePart({
  id: 'scene.shroom', kind: 'scene', name: 'Giant mushroom', blurb: 'Not a tree. It will tell you so.',
  params: { height: range('Height', 6, 30, 16) },
  build(b, p) {
    const h = p.height, r = h * 0.44;
    b.group({ panel: 0, crease: 50 }, () => {
      b.tube([[0, -2, 0], [h * 0.05, h * 0.4, 0], [0, h * 0.84, h * 0.03]], h * 0.075, { mat: 'white', seg: 8 });
      b.lathe([[0.02, h * 0.8], [r * 0.6, h * 0.76], [r, h * 0.72], [r * 0.98, h * 0.79], [r * 0.74, h * 0.94], [r * 0.34, h * 1.02], [0.02, h * 1.04]], { seg: 14, mat: 'trim' });
      b.radial(7, (i) => b.sphere(r * (0.09 + (i % 3) * 0.03), { at: [0, h * (0.95 - (i % 2) * 0.05), r * (0.52 + (i % 2) * 0.22)], squash: [1, 0.5, 1], seg: 7, rows: 4, mat: 'glow' }));
      b.torus(r * 0.7, h * 0.012, { axis: 'y', at: [0, h * 0.745, 0], seg: 14, tube: 3, mat: 'glow' });
    });
  },
});

export const vent = definePart({
  id: 'scene.vent', kind: 'scene', name: 'Vent', blurb: 'The planet breathing out.',
  params: { size: range('Size', 1.5, 7, 3.5) },
  build(b, p) {
    const s = p.size;
    b.group({ panel: 0, crease: 0 }, () => {
      b.lathe([[s, -1.5], [s * 0.86, s * 0.2], [s * 0.5, s * 0.72], [s * 0.36, s], [s * 0.26, s * 0.94], [s * 0.2, s * 0.6]], { seg: 8, mat: 'secondary' });
      b.cyl(s * 0.26, 0.2, { seg: 8, at: [0, s * 0.72, 0], mat: 'heat' });
      b.radial(3, () => b.sphere(s * 0.2, { at: [0, s * 0.1, s * 0.98], seg: 6, rows: 4, mat: 'primary' }));
    });
  },
});

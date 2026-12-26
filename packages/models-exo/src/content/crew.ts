import { definePart, type PartBuilder, type Slot } from '#engine';

/** An exo is twice as tall as a person, so next to an exo of 8.5 units a person is drawn 4.2 units tall. */
const TALL = 4.2;

function person(b: PartBuilder, x: number, z: number, turn: number, o: { coat?: Slot; phase?: number; slate?: boolean; look?: number } = {}) {
  const f = o.phase ?? 0, coat = o.coat ?? 'white';
  b.group({ at: [x, 0, z], rot: [0, turn, 0], scale: TALL / 4.2, panel: 0 }, () => {
    b.mirror((s) => {
      const step = s === 'L' ? 0.14 : -0.08;
      b.prism([[-0.16, 0], [0.4, 0], [0.42, 0.1], [0.14, 0.26], [-0.16, 0.26]], 0.24, { axis: 'x', at: [0.24, 0, step], mat: 'dark', bevel: 0.04 });
      b.loft([[-0.5, -0.4], [0, -0.5], [0.5, -0.4], [0.5, 0.4], [0, 0.5], [-0.5, 0.4]], [[0.2, 0.26, 0.28, 0.24, step], [1.0, 0.32, 0.36, 0.22, step * 0.8 + 0.03], [1.95, 0.42, 0.46, 0.18, 0]], { mat: 'frame', crease: 50 });
    });
    b.loft([[-0.5, -0.36], [0, -0.5], [0.5, -0.36], [0.5, 0.36], [0, 0.5], [-0.5, 0.36]], [[1.5, 0.98, 0.62], [2.0, 0.8, 0.52], [2.6, 0.98, 0.6, 0, 0.02], [3.12, 1.06, 0.5], [3.3, 0.5, 0.36]], { mat: coat, crease: 46 });
    b.box([0.84, 0.12, 0.56], { at: [0, 1.98, 0], mat: 'tertiary', bevel: 0.03 });
    b.box([0.24, 0.3, 0.1], { at: [0.24, 2.76, 0.3], mat: 'hazard', bevel: 0.02 });
    b.cyl(0.13, 0.24, { at: [0, 3.36, 0], mat: 'white', seg: 10 });
    b.joint(`head${f}`, { at: [0, 3.42, 0.02], axis: 'x', min: -50, max: 30, rest: o.look ?? -26, sway: [5, 0.07, f] }, () => {
      b.sphere(0.29, { at: [0, 0.36, 0.02], squash: [0.86, 1.1, 1], mat: 'white', seg: 14, rows: 9 });
      b.sphere(0.31, { at: [0, 0.44, -0.04], squash: [0.9, 0.96, 1], mat: 'dark', seg: 14, rows: 9 });
      b.box([0.44, 0.1, 0.08], { at: [0, 0.38, 0.27], mat: 'glow', bevel: 0.02 });
    });
    b.group({ at: [-0.56, 3.06, 0], rot: o.slate ? [-34, 0, -8] : [4, 0, -7] }, () => {
      b.cyl(0.13, 0.78, { at: [0, -0.4, 0], mat: coat, seg: 8 });
      b.group({ at: [0, -0.8, 0], rot: o.slate ? [-62, 0, 24] : [-12, 0, 4] }, () => { b.cyl(0.11, 0.68, { at: [0, -0.32, 0], mat: coat, seg: 8 }); b.box([0.14, 0.26, 0.2], { at: [0, -0.76, 0], mat: 'white', bevel: 0.04 }); });
    });
    b.joint(`arm${f}`, { at: [0.56, 3.06, 0], axis: 'x', min: -170, max: 20, rest: o.slate ? -40 : -6, sway: [2, 0.2, f] }, () => {
      b.cyl(0.13, 0.78, { at: [0, -0.4, 0], mat: coat, seg: 8 });
      b.group({ at: [0, -0.8, 0], rot: o.slate ? [-58, 0, -24] : [-14, 0, -4] }, () => {
        b.cyl(0.11, 0.68, { at: [0, -0.32, 0], mat: coat, seg: 8 });
        b.box([0.14, 0.26, 0.2], { at: [0, -0.76, 0], mat: 'white', bevel: 0.04 });
        if (o.slate) { b.box([0.76, 0.06, 0.52], { at: [-0.3, -0.92, 0.0], rot: [60, 0, 0], mat: 'dark', bevel: 0.02 }); b.box([0.64, 0.07, 0.42], { at: [-0.3, -0.91, 0.02], rot: [60, 0, 0], mat: 'glow', bevel: 0 }); }
      });
    });
  });
}

/** An armourer with a slate and a squire next to a tool chest. They stand clear of the feet and show how small the unit is. */
export const crew = definePart({
  id: 'scene.crew', kind: 'scene', name: 'Armourers', blurb: 'People for scale.',
  build(b) {
    b.joint('reach', { slide: [-1, 0, 0], min: 1.6, max: 9, rest: 1.6 }, () => b.group({ at: [1.6, 0, 0] }, () => person(b, -5.4, -0.6, 74, { phase: 0.1, slate: true, look: -30 })));
    b.joint('reachRight', { slide: [1, 0, 0], min: 1.6, max: 9, rest: 0, follow: ['reach', 1] }, () => b.group({ at: [-1.6, 0, 0] }, () => {
      person(b, 5.6, -1.4, -66, { phase: 0.6, coat: 'secondary', look: -22 });
      b.group({ at: [7.0, 0, 0.5], rot: [0, -58, 0] }, () => {
        b.box([1.9, 1.5, 1.0], { at: [0, 0.96, 0], mat: 'secondary', bevel: 0.07 });
        for (let i = 0; i < 3; i++) { b.box([1.7, 0.4, 0.06], { at: [0, 0.5 + i * 0.46, 0.5], mat: 'primary', bevel: 0.03 }); b.box([0.6, 0.05, 0.08], { at: [0, 0.58 + i * 0.46, 0.55], mat: 'gold', bevel: 0.02 }); }
        b.mirror(() => { for (const z of [-0.3, 0.3]) b.cyl(0.16, 0.12, { axis: 'x', at: [0.8, 0.16, z], mat: 'dark', seg: 10 }); });
        b.box([1.9, 0.08, 1.0], { at: [0, 1.76, 0], mat: 'steel', bevel: 0.02 });
        b.cyl(0.05, 0.9, { axis: 'x', at: [-0.2, 1.86, 0.14], mat: 'gold', seg: 6 });
        b.box([0.3, 0.2, 0.2], { at: [0.34, 1.88, 0.14], mat: 'dark', bevel: 0.03 });
        b.box([0.12, 0.05, 0.03], { at: [0.8, 1.6, 0.52], mat: 'light', bevel: 0 });
      });
    }));
  },
});

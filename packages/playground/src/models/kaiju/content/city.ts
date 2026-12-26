import { definePart, type PartBuilder } from '#engine';

/** One tower block. Windows are a lit strip or two, which is all that reads at this size. */
function block(b: PartBuilder, x: number, z: number, w: number, h: number, d: number, o: { turn?: number; broken?: boolean } = {}) {
  b.group({ at: [x, 0, z], rot: [0, o.turn ?? 0, 0] }, () => {
    b.box([w, h, d], { at: [0, h / 2, 0], mat: 'steel', bevel: 0.04, ...(o.broken ? { taper: [0.9, 1] as const, shift: [w * 0.12, 0] as const } : {}) });
    for (let i = 1; i < Math.floor(h / 0.7); i++) {
      b.box([w * 0.86, 0.16, 0.04], { at: [0, i * 0.7, d / 2 + 0.01], mat: i % 3 === 1 ? 'light' : 'dark', bevel: 0, panel: 0 });
      b.box([0.04, 0.16, d * 0.86], { at: [w / 2 + 0.01, i * 0.7, 0], mat: i % 4 === 2 ? 'light' : 'dark', bevel: 0, panel: 0 });
    }
    b.box([w * 0.5, 0.3, d * 0.4], { at: [0, h + 0.14, 0], mat: 'frame', bevel: 0.03 });
    if (h > 3) { b.cyl(0.03, 0.9, { at: [w * 0.2, h + 0.7, 0], mat: 'dark', seg: 5 }); b.flare({ at: [w * 0.2, h + 1.2, 0], r: 0.5, color: 'heat', blink: 0.6 }); }
  });
}

/** A tank, which is as long as one toe. */
function tank(b: PartBuilder, x: number, z: number, turn: number) {
  b.group({ at: [x, 0, z], rot: [0, turn, 0], panel: 0 }, () => {
    b.mirror(() => b.box([0.22, 0.24, 1.0], { at: [0.27, 0.12, 0], mat: 'dark', bevel: 0.05 }));
    b.box([0.5, 0.2, 0.92], { at: [0, 0.27, 0], mat: 'tertiary', bevel: 0.05 });
    b.box([0.38, 0.17, 0.42], { at: [0, 0.44, -0.05], mat: 'tertiary', bevel: 0.05 });
    b.cyl(0.035, 0.6, { axis: 'z', rot: [-24, 0, 0], at: [0, 0.6, 0.4], mat: 'dark', seg: 6 });
  });
}

/** What is left of a waterfront. It keeps clear of the feet and shows how big the thing is. */
export const city = definePart({
  id: 'scene.city', kind: 'scene', name: 'Waterfront', blurb: 'Buildings for scale.',
  build(b) {
    b.joint('reach', { slide: [-1, 0, 0], min: 5, max: 22, rest: 5 }, () => {
      block(b, -3.0, 2.5, 1.7, 4.6, 1.7, { turn: 8 });
      block(b, -5.4, 0.4, 2.0, 7.2, 1.8, { turn: -6 });
      block(b, -4.2, -3.2, 1.5, 3.2, 2.0, { turn: 4, broken: true });
      block(b, -2.6, 5.4, 1.4, 2.4, 1.2, { turn: 20, broken: true });
      tank(b, -1.0, 6.6, 150);
      tank(b, -2.4, 7.8, 132);
    });
    b.joint('reachRight', { slide: [1, 0, 0], min: 5, max: 22, rest: 0, follow: ['reach', 1] }, () => {
      block(b, 3.4, 1.2, 1.9, 5.6, 1.6, { turn: -10 });
      block(b, 5.6, -2.0, 1.6, 3.8, 1.6, { turn: 5 });
      block(b, 3.2, 4.4, 1.3, 1.8, 1.7, { turn: -18, broken: true });
      tank(b, 1.4, 6.9, -140);
    });
  },
});

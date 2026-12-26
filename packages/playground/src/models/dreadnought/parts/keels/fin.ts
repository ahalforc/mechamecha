import { definePart, greeble, range, strip } from '#engine';

export const keelFin = definePart({
  id: 'keel.fin',
  kind: 'keel',
  name: 'BALLAST FIN',
  blurb: 'Deep ventral fin packed with coolant and counterweight.',
  tags: ['leviathan', 'naval'],
  stats: { mass: 24, mobility: 8, cooling: 30 },
  params: { depth: range('Depth', 0.6, 4, 1.8), length: range('Length', 1.5, 6, 3.4) },
  build(b, p) {
    const D = p.depth, L = p.length;
    b.box([1.0, 0.4, L * 0.9], { at: [0, -0.12, 0], mat: 'frame', bevel: 0.08 });
    b.prism([[L * 0.5, 0], [L * 0.2, -D], [-L * 0.34, -D], [-L * 0.5, -D * 0.6], [-L * 0.5, 0]], 0.42, { axis: 'x', mat: 'primary', bevel: 0.14, panel: 0.6 });
    b.prism([[L * 0.36, -0.1], [L * 0.16, -D * 0.6], [-L * 0.3, -D * 0.6], [-L * 0.38, -0.1]], 0.62, { axis: 'x', mat: 'secondary', bevel: 0.08 });
    b.mirror(() => { greeble(b, [L * 0.5, D * 0.36], { at: [0.31, -D * 0.32, -L * 0.04], rot: [0, 90, 0], unit: 0.24, height: 0.14 }); strip(b, [L * 0.4, 0.05], { at: [0.215, -D * 0.86, -L * 0.06], rot: [0, 90, 0] }); });
    b.flare({ at: [0, -D - 0.05, -L * 0.06], r: 0.4, color: 'hazard', blink: 0.6 });
  },
});

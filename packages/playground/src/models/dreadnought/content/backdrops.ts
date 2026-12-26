import { BACKGROUNDS } from '#engine';

/**
 * Backdrops of this package. Each is one GLSL function called `bg_` plus its key.
 * `frag` is the art pixel, `rd` the view ray, `by` a dither value from -0.5 to 0.5.
 * Also there: uRes, uTime, uAccent, uAccent2, uCamF (where the camera points),
 * hash1, hash2, noise3, fbm2, and deck(ro, rd, by) for the holographic floor.
 */
BACKGROUNDS.rings = {
  label: 'ICE RING',
  glsl: /* glsl */ `
vec3 bg_rings(vec2 frag, vec3 ro, vec3 rd, float by){
  vec2 uv = (frag - uRes * .5) / uRes.y;
  vec3 side = normalize(cross(uCamF, vec3(0.,1.,0.))), up = cross(side, uCamF);
  vec3 d = normalize(uCamF + side * uv.x * .9 + up * uv.y * .9 + vec3(0., uOrtho > .5 ? .5 : 0., 0.));
  vec3 col = vec3(0.);
  vec2 st = floor(vec2(atan(d.x, d.z) * 110., d.y * 120.));
  if (hash2(st) > .988) col += vec3(.6,.75,1.) * step(length(fract(vec2(atan(d.x, d.z) * 110., d.y * 120.)) - .5), .22) * (.4 + .6 * hash2(st + 3.));
  // A tilted sheet of ice, seen from just above. The planet is far off to one side.
  float lean = d.y + d.x * .16 + .16;
  if (lean < -.004) {
    float t = 1. / -lean, r = length(vec2(d.x * t + 26., d.z * t - 9.));
    // Ringlets: three widths of band, the narrow ones only where they are wide enough to draw.
    float fine = smoothstep(40., 8., t);
    float band = noise3(vec3(r * 1.3, 1., 3.)) * .5 + mix(.5, noise3(vec3(r * 6., 5., 1.)), smoothstep(90., 20., t)) * .3 + mix(.5, noise3(vec3(r * 26., 2., 7.)), fine) * .2;
    float gap = smoothstep(.1, .5, abs(r - 21.)) * smoothstep(.05, .3, abs(r - 31.)) * smoothstep(.05, .25, abs(r - 26.5));
    float ice = floor(smoothstep(.34, .72, band) * gap * 5. + by) / 5.;
    col = mix(vec3(.008,.012,.022), vec3(.13,.175,.23), ice) * smoothstep(1.5, 12., t);
    // The planet's shadow falls across the ring.
    col *= mix(.15, 1., smoothstep(-2., 1.5, d.x * t * .35 + d.z * t * .15 + 6.));
    // Boulders that catch the sun, a pixel or two each.
    vec2 q = vec2(d.x, d.z) * t * 7. + vec2(uTime * .1, 0.), rock = floor(q);
    float big = hash2(rock);
    if (big > .97 && length(fract(q) - .5) < .06 + t * .02) col += vec3(.3,.38,.46) * smoothstep(2., 5., t) * smoothstep(26., 10., t) * fract(big * 971.);
  }
  col += vec3(.35,.5,.7) * floor(exp(-abs(lean) * 90.) * 4. + by) / 4. * .16;
  return col;
}`,
};

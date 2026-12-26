import { BACKGROUNDS } from '#engine';

/**
 * Backdrops of this package. Each is one GLSL function called `bg_` plus its key.
 * `frag` is the art pixel, `rd` the view ray, `by` a dither value from -0.5 to 0.5.
 * Also there: uRes, uTime, uAccent, uAccent2, uCamF (where the camera points),
 * hash1, hash2, noise3, fbm2, and deck(ro, rd, by) for the holographic floor.
 */
BACKGROUNDS.murmuration = {
  label: 'MURMURATION',
  glsl: /* glsl */ `
vec3 bg_murmuration(vec2 frag, vec3 ro, vec3 rd, float by){
  vec2 uv = (frag - uRes * .5) / uRes.y;
  float dusk = floor(smoothstep(.5, -.42, uv.y) * 9. + by) / 9.;
  vec3 col = mix(vec3(.016,.022,.05), vec3(.2,.1,.13), dusk * dusk);
  col += vec3(.3,.15,.08) * floor(exp(-length(uv - vec2(.32,-.3)) * 3.) * 6. + by) / 6.;
  // Thousands of them, in sheets that fold through each other. One art pixel each.
  for (int k = 0; k < 3; k++) {
    float f = float(k), t = uTime * (.05 + f * .02) + f * 9.;
    vec2 q = uv * (1.3 + f * .5) + vec2(sin(t * 1.7), cos(t)) * .12;
    q += vec2(noise3(vec3(q * 2.2, t)) - .5, noise3(vec3(q * 2.2 + 7., t)) - .5) * .7;
    float sheet = smoothstep(.2, .02, abs(q.y - .06 + sin(q.x * 3.1 + t * 2.) * .15)) * smoothstep(1.1, .3, abs(q.x));
    vec2 st = floor(frag / (1. + f)) + floor(uTime * 6. + f) * vec2(1., 0.);
    if (hash2(st + f * 31.) < sheet * .34) col *= .25 + f * .1;
  }
  return col + deck(ro, rd, by);
}`,
};

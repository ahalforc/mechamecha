import { BACKGROUNDS } from '#engine';

/**
 * Backdrops of this package. Each is one GLSL function called `bg_` plus its key.
 * `frag` is the art pixel, `rd` the view ray, `by` a dither value from -0.5 to 0.5.
 * Also there: uRes, uTime, uAccent, uAccent2, uCamF (where the camera points),
 * hash1, hash2, noise3, fbm2, and deck(ro, rd, by) for the holographic floor.
 */
BACKGROUNDS.skyline = {
  label: 'BURNING BAY',
  glsl: /* glsl */ `
vec3 bg_skyline(vec2 frag, vec3 ro, vec3 rd, float by){
  vec2 uv = (frag - uRes * .5) / uRes.y;
  float turn = atan(uCamF.x, uCamF.z) - uv.x * .8, tilt = uv.y + uCamF.y * .8;
  // Smoke lit from below by the fires.
  float smoke = fbm2(vec2(turn * 2.4 + uTime * .01, tilt * 3.2 - uTime * .03));
  vec3 fire = mix(vec3(.9,.22,.06), uAccent, .35);
  vec3 col = vec3(.012,.010,.024) + fire * floor(exp(-abs(tilt + .16) * 4.2) * (3. + smoke * 5.) + by) / 8. * .2;
  col += fire * floor(smoothstep(.52, .8, smoke) * smoothstep(.5, -.2, tilt) * 4. + by) / 4. * .05;
  // Two rows of towers against it, with a few windows still lit.
  for (int i = 0; i < 2; i++) {
    float k = float(i), n = 74. - k * 30., u = turn * n / 6.2832 + k * .4, id = mod(floor(u), n), x = fract(u);
    float h1 = hash1(id * 1.7 + k * 31.), tall = -.13 + .3 * h1 * h1 * (1. - k * .2) - k * .05;
    float torn = hash1(id * 5.1 + k) > .7 ? (x - .5) * .09 : 0.;
    if (tilt > tall + torn || x < .06 + .1 * hash1(id + 9.)) continue;
    col = vec3(.008,.007,.016) * (1.6 - k * .7) + fire * .02 * (1. - k);
    float lit = hash2(vec2(id * 7. + floor(x * 11.), floor(tilt * (120. - k * 40.))));
    if (lit > .955 && tilt < tall - .02) col += mix(vec3(1.,.7,.35), uAccent2, step(.985, lit)) * .2;
    if (tall > .06 && tilt > tall - .007 && abs(x - .5) < .025) col += vec3(1.,.15,.1) * step(.5, fract(uTime * .5 + h1 * 7.)) * .7;
  }
  return col + deck(ro, rd, by);
}`,
};

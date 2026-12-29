import { BACKGROUNDS } from '#engine';

/**
 * Backdrops of this package. Each is one GLSL function called `bg_` plus its key.
 * `frag` is the art pixel, `rd` the view ray, `by` a dither value from -0.5 to 0.5.
 * Also there: uRes, uTime, uAccent, uAccent2, uCamF (where the camera points),
 * hash1, hash2, noise3, fbm2, and deck(ro, rd, by) for the holographic floor.
 */
BACKGROUNDS.savanna = {
  label: 'LAST LIGHT',
  glsl: /* glsl */ `
vec3 bg_savanna(vec2 frag, vec3 ro, vec3 rd, float by){
  vec2 uv = (frag - uRes * .5) / uRes.y;
  float turn = atan(uCamF.x, uCamF.z) - uv.x * .8, tilt = uv.y + uCamF.y * .8;
  // A sun that is almost gone, with bars of cloud across it.
  vec3 fire = mix(vec3(1., .38, .12), uAccent, .25);
  vec3 col = mix(vec3(.02, .016, .05), fire * .34, floor(exp(-abs(tilt + .06) * 5.) * 9. + by) / 9.);
  vec2 s = vec2(sin(turn - .5) * 1.1, tilt - .03);
  float d = length(s), cut = step(.35, fract((tilt - .2) * 22. - (tilt - .2) * (tilt - .2) * 30.));
  if (cos(turn - .5) > 0. && d < .19 && (tilt > .05 || cut > .5)) col = mix(fire, vec3(1., .82, .45), floor(smoothstep(-.12, .2, tilt) * 5. + by) / 5.) * .8;
  float cloud = fbm2(vec2(turn * 1.6 + uTime * .004, tilt * 14.));
  col += fire * floor(smoothstep(.56, .8, cloud) * smoothstep(.55, .0, abs(tilt - .15)) * 4. + by) / 4. * .12;
  // Hills, and flat trees on them.
  float hill = -.05 + .028 * sin(turn * 3.) + .016 * sin(turn * 7. + 1.);
  for (int i = 0; i < 2; i++) {
    float k = float(i), n = 15. - k * 4., u = turn * n / 6.2832 + k * .37, id = mod(floor(u), n), x = fract(u) - .5, h = hash1(id * 3.1 + k * 17.);
    if (h < .45) continue;
    float base = hill + k * -.012, size = (.05 + .07 * h) * (1. + k * .5), y = (tilt - base) / size, crown = abs(x) * n / (3.4 + h * 2.);
    if (y > 0. && y < 1.06 && (abs(x + .015 * y) < .012 || (y > .74 + crown * .22 + .06 * hash1(floor(x * 60.) + id) && crown < 1. && y < 1.06 - crown * crown * .16))) col = vec3(.012, .009, .02);
  }
  if (tilt < hill) col = mix(vec3(.012, .009, .02), fire * .07, smoothstep(hill, -.5, tilt) * .4);
  return col + deck(ro, rd, by);
}`,
};

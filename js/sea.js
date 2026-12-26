/* The ball of the Earth (dark, with a thin light around it), the rings when you touch the water, and the water itself:
   light from the surface, slow rays, small things drifting up. Two inks only, like the rest. */
export const SEA = {
  vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `precision highp float; uniform vec2 uSize; uniform float uTime, uDpr, uRing, uWater; uniform vec3 uGrey, uOrange, uBack; uniform vec4 uBall; // ball: middle, radius, how solid
    float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float wave(float x) { return sin(x * 7. + uTime * .21) * .5 + sin(x * 17. - uTime * .33) * .3 + sin(x * 31. + uTime * .27) * .2; }
    float drift(vec2 p, float cell, float speed) { // one soft speck in some of the cells, going up
      p.y -= uTime * speed; vec2 c = floor(p / cell), f = p - (c + .5) * cell; float s = rnd(c);
      f += (vec2(rnd(c + 3.), rnd(c + 7.)) - .5) * cell * .7 + vec2(sin(uTime * .5 + s * 40.) * 5., 0.); float r = 1. + s * 2.2;
      return step(.62, s) * smoothstep(r + 1.2, r * .3, length(f)) * (.3 + .7 * rnd(c + 1.)); }
    void main() {
      vec2 p = gl_FragCoord.xy / uDpr - uSize * .5; vec3 ink = vec3(0.); float a = 0.; // ink is already multiplied by a
      if (uBall.w > 0.) {
        vec2 d = p - uBall.xy; float l = length(d), r = uBall.z, side = dot(d / max(l, 1.), normalize(vec2(-.75, .66)));
        float inside = smoothstep(r + .7, r - .7, l), edge = pow(min(l / r, 1.), 9.) * inside * .3 + exp(-max(l - r, 0.) / (r * .07 + 1.)) * (1. - inside) * .42;
        vec3 rim = mix(uOrange, uGrey, smoothstep(-.35, .7, side)); edge *= .35 + .65 * abs(side);
        a = inside; ink = uBack * inside; ink = mix(ink, rim, edge); a = a + edge * (1. - a);
        ink *= uBall.w; a *= uBall.w;
      }
      if (uRing > .3 && uRing < 1.) { // rings on the surface as you go through it
        float l = length(p * vec2(1., 1.25)) / uSize.y, ring = 0.;
        for (float i = 0.; i < 4.; i++) { float r = (uRing - .42 - i * .07) * 2.1; if (r > 0.) ring += smoothstep(.003 + r * .022, 0., abs(l - r)) * smoothstep(0., .12, r) * (1. - smoothstep(.25, 1.1, r)) * (1. - i * .2); }
        ring *= .34 * (1. - smoothstep(.9, 1., uRing)); vec3 c = mix(uGrey, uOrange, smoothstep(.1, .8, l)); ink = mix(ink, c, ring); a = a + ring * (1. - a);
      }
      if (uWater > 0.) {
        vec2 q = p / uSize.y; float depth = .5 - q.y, angle = (q.x - .12) / (depth + .55); // rays come from a point above the screen
        float rays = smoothstep(.05, .95, wave(angle * .8) * .5 + .5) * exp(-depth * 1.7), glow = exp(-depth * 2.6) * .55;
        float top = pow(.5 + .5 * sin(q.x * 26. + sin(uTime * .6 + q.x * 9.) * 1.6 + uTime * .5), 3.) * exp(-depth * 13.) * .35; // the surface moving
        float light = (rays * .22 + glow * .3 + top) * uWater; vec3 c = mix(uGrey, uOrange, clamp(.25 + .5 * wave(angle * .3 + 2.) + depth * .35, 0., 1.));
        light += (rnd(gl_FragCoord.xy) - .5) / 160.; // no visible steps in the dark
        light = clamp(light, 0., 1.); ink = mix(ink, c, light); a = a + light * (1. - a);
        float specks = (drift(p, 74., 9.) * .5 + drift(p + 40., 43., 5.) * .28) * uWater; ink = mix(ink, uGrey, specks); a = a + specks * (1. - a);
      }
      if (a < .002) discard; gl_FragColor = vec4(ink / a, a); }`,
};

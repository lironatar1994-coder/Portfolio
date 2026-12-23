// The finale: "the blue thread resembles the sea, and the sea resembles the sky" (Menachot 43b).
// One surface and one camera. The surface is ruled into threads from the first frame to the last: close up they are
// dyed yarn on linen, from above they are the wave lines, near the horizon they are the dashes of light on the water.
// One full-screen fragment shader over two small tiles baked once at start. No library.
// The cloth is always in the same light. As it becomes the sea, the light becomes that of the real hour (setMoment).
// World units: 1 = the distance between two blue threads. x runs right, y up, z away from the viewer.

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const AW = 32, AH = 56;         // the table of the clear sky: directions round the horizon, heights

const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;            // device pixels
uniform float uTan, uTime;    // tan of half the field of view, seconds
uniform vec3 uCam;            // x, height, z
uniform vec2 uTilt;           // sin, cos. 0 looks straight down
uniform vec3 uSun;            // toward the light on the water: the sun, at night the moon
uniform vec2 uFrom;           // the compass direction of the real sun
uniform vec4 uGlow;           // glare round the light; a: stars
uniform vec4 uDisc;           // the disc of the sun or the moon, and its angular radius
uniform vec4 uBeam;           // light on the crests; a: how soft the edge of the disc is
uniform vec4 uDepth;          // light in the water; a: how much of the sky's own colour the mirror keeps
uniform vec4 uFar;            // what distance leaves of the sky's colour on the sea; a: how much of the disc shows
uniform vec3 uCloudA, uCloudB;// clouds toward the light and away from it
uniform vec4 uMorph;          // run of the threads, swell, roundness of a thread, water
uniform vec2 uAir;            // haze and warmth, clouds
uniform float uGlint;         // how bright a facet must be to show: high sun, few sparks
uniform float uGround;        // threads of the white cloth to one blue thread
uniform sampler2D uWave;      // slope x, slope z, height, squared slope
uniform sampler2D uNoise;     // two soft noises, a fine one, a combed one
uniform sampler2D uAirs;      // the clear sky: angle from the sun across, height up
out vec4 o;

const vec3 DYE = vec3(.072, .255, .640);

float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
vec3 lin(vec3 c){ return c * c * (.75 + .25 * c); }
vec3 disp(vec3 c){ return pow(max(c, 0.), vec3(.4545)); }

// ---------------------------------------------------------------- sky
// The clear sky in one direction, from the table that lookOf() below fills for this moment.
const vec2 AIRS = vec2(${AW}, ${AH});
vec3 air(vec3 d){
  float away = .5 - .5 * dot(d.xz, uFrom) / max(length(d.xz), .001);
  return textureLod(uAirs, (vec2(away, sqrt(clamp(d.y, 0., 1.))) * (AIRS - 1.) + .5) / AIRS, 0.).rgb;
}

// Few and small, more of them overhead, none in the haze.
float stars(vec3 d){
  float cell = uTan * .058;
  vec2 q = d.xy / d.z / cell, id = floor(q);
  float lot = h1(dot(id, vec2(1., 61.7))), mag = h1(lot * 91.7);
  if (lot > mix(.03, .34, smoothstep(.04, .52, d.y))) return 0.;
  vec2 at = id + .5 + (vec2(h1(lot * 17.3), h1(lot * 53.1)) - .5) * .8;
  float r = length(q - at) * cell * uRes.y / (2. * uTan), size = uRes.y / 900. * (.58 + .42 * mag * mag * mag);
  float bright = .15 + .70 * mag * mag * mag * mag;
  return exp(-r * r / (size * size)) * bright * (1. + .12 * sin(uTime * (.7 + mag) + lot * 90.)) * smoothstep(.03, .22, d.y);
}

vec3 sky(vec3 d){
  float sun = dot(d, uSun);
  vec3 c = air(d);
  if (uGlow.a > 0.) c += stars(d) * uGlow.a * vec3(.92, .96, 1.);
  // Light scattered in the haze round the sun. It fills what is left of the way to white, so it has no edge.
  c = 1. - (1. - c) * exp(-(.42 * exp((sun - 1.) * 26.) + .75 * exp((sun - 1.) * 240.) + 2. * exp((sun - 1.) * 2200.)) * uAir.x * uGlow.rgb);
  float off = length(d - uSun), blur = 1.6 * uTan / uRes.y + uBeam.a;
  vec3 face = uDisc.rgb;
  if (uGlow.a > 0. && off < uDisc.a * 1.2) face *= 1. - uGlow.a * .22 * smoothstep(.42, .62, textureLod(uNoise, (d - uSun).xy * 13. + .2, 0.).r);
  c = mix(c, face, uAir.x * uFar.a * smoothstep(uDisc.a + blur, uDisc.a - blur, off));
  // Uneven haze lying on the horizon.
  float lie = texture(uNoise, vec2(d.x * .34 + uTime * .0004, d.y * 1.9 + .33)).r - .5 + (texture(uNoise, vec2(d.x * .21, d.y * 1.3)).a - .5) * .8;
  c = mix(c, c * vec3(.962, .980, .996), clamp(lie * 3.4 + .25, 0., 1.) * exp(-d.y * 13.) * uAir.x);

  // Cirrus: fibres combed by one wind on a high plane, in loose tufts.
  vec2 q = d.xz / (d.y + .20);
  q = vec2(q.x * .955 + q.y * .296, q.y * .955 - q.x * .296);
  q.x += uTime * .0014;
  vec2 bend = texture(uNoise, q * vec2(.060, .085) + .21).rg - .5;
  q += vec2(bend.y * 1.1, bend.x * 1.9);
  float tuft = texture(uNoise, q * vec2(.085, .17) + vec2(.43, .62)).g;
  float comb = texture(uNoise, q * vec2(.13, .62) + bend * .3).a;
  float fine = texture(uNoise, q * vec2(.41, 2.3)).a;
  float cloud = smoothstep(-.02, .42, tuft - .50 + .085 * max(0., uAir.y - 1.) + (comb - .5) * .62 + (fine - .5) * .42);
  cloud *= smoothstep(.02, .16, d.y) * min(uAir.y, 1.) * (.45 + 1.1 * bend.y + .55 * fine);

  // The cloud is cloth too: a very faint plain weave that only shows where there is something to weave.
  vec2 w = vec2(d.x / d.z, d.y) / (uTan * .0112);
  vec2 wc = floor(w), wf = fract(w) - .5;
  float over = mod(wc.x + wc.y, 2.);
  float weave = mix(cos(wf.x * 6.283), cos(wf.y * 6.283), over) * .5 + (h1(over > .5 ? wc.y : wc.x + 77.) - .5) * .9;
  float seen = smoothstep(2.4, 4.5, .0112 * uRes.y * .5);
  c = mix(c, mix(uCloudB, uCloudA, smoothstep(.72, 1., sun)), cloud * .72);
  c *= 1. + weave * seen * (.0035 + .020 * cloud);
  return c;
}

// ---------------------------------------------------------------- the wave field, shared by cloth and water
const mat2 R2 = mat2(.956, .292, -.292, .956);
const mat2 R3 = mat2(.978, -.208, .208, .978);

// Slopes (xy), slope variance lost to the pixel (z) and height (w) at a point of the surface.
vec4 waves(vec2 p, float foot){
  float l = log2(max(foot, .0001)) + 8.;
  float t = uTime;
  vec4 a = textureLod(uWave, (p + vec2(1.1, 7.0) * t) / 397., l - 8.63);
  vec4 b = textureLod(uWave, (R2 * p + vec2(-2.2, 5.1) * t) / 171., l - 7.42);
  vec4 c = textureLod(uWave, (R3 * p + vec2(1.4, 3.3) * t) / 61., l - 5.93);
  const vec3 A = vec3(.085, .095, .120);
  vec2 s = A.x * a.xy + A.y * (b.xy * R2) + A.z * (c.xy * R3);
  float v = A.x * A.x * (a.w - dot(a.xy, a.xy)) + A.y * A.y * (b.w - dot(b.xy, b.xy)) + A.z * A.z * (c.w - dot(c.xy, c.xy));
  float h = A.x * 397. * a.z + A.y * 171. * b.z;
  return vec4(s, max(v, 0.), h);
}

vec3 water(vec3 V, vec2 s, float var, float h, float lot, float spark){
  vec3 n = normalize(vec3(-s.x, 1., -s.y));
  float nv = max(dot(n, V), .012);
  float sig = sqrt(var);
  float F = .02 + .90 * pow(1. - nv, 5. * exp(-2.69 * sig)) / (1. + 22.7 * sig * sqrt(sig));
  vec3 R = reflect(-V, n); R.y = abs(R.y) + .05 + sig * 1.1; R = normalize(R);
  vec3 up = lin(air(R)) * mix(vec3(.66, .91, 1.04), vec3(1.), uDepth.a);
  float lit = .40 - dot(s, normalize(uSun.xz)) * 1.9 + h * .085 + lot;
  vec3 body = mix(vec3(.0030, .046, .188), vec3(.010, .175, .470), clamp(lit, 0., 1.4)) * uDepth.rgb;
  vec3 c = mix(body, up, F);
  c += uBeam.rgb * (uDepth.a * F * 1.5 * exp((dot(R, uSun) - 1.) * 24.));     // a low sun gilds the water on both sides of its path
  // Sun on the facets: how many of the slopes inside this pixel happen to mirror it.
  vec3 H = normalize(uSun + V);
  vec2 ds = s + H.xz / max(H.y, .05);
  float s2 = var + .00045;
  float g = exp(-dot(ds, ds) / (2. * s2)) / s2;
  c += uBeam.rgb * clamp(g * spark * .0105 * (.25 + F * 3.) - uGlint, 0., 2.5);
  return c;
}

// ---------------------------------------------------------------- threads
// How far to the right thread j has been drawn. The first few lie there like the stripes of a tallit.
float reach(float j){
  float a = abs(j), h = h1(j + 3.7);
  float base = (a < 1.5 || abs(a - 3.) < .5) ? -1.35 + (h - .5) * 1.9 : -11.5 - 5. * h;
  float k = clamp((uMorph.x - h1(j + 19.) * .42) / .58, 0., 1.);
  return base + 460. * k * k * k;
}

struct Line { vec3 c; float a; };

// One thread, or one line of the sea. pitch is its width in world units: far away several threads are read as one.
Line line(vec2 p, float pitch, float level, float footX, float footZ, vec3 V, float gust){
  float id = floor(p.y / pitch), f = p.y / pitch - id - .5;
  float lot = h1(id * 1.7 + 2. + level * 31.);
  float px = pitch / footZ;
  vec4 w = vec4(0.);
  Line r; r.a = 0.; r.c = vec3(0.);
  float left = 1e3;
  if (uMorph.x < 1. && level < .5) { left = reach(id) - p.x; if (left < -1.2) return r; }
  r.a = 1.;
  if (uMorph.y > 0.) {
    float squeeze = exp2(-level * .55);
    float at = mix((id + .5) * pitch, p.y, .25 * uMorph.w);
    w = waves(vec2(p.x * squeeze + lot * 9. * level, at), max(footX * squeeze, .018 * (pitch - 1.)));
    w *= vec4(uMorph.yy, uMorph.y * uMorph.y, uMorph.y);
  }
  vec2 s = w.xy;
  float relief = uMorph.z * smoothstep(1.6, 4., px);

  if (uMorph.w < 1.) {
    float x = p.x, near = level > .5 ? 0. : smoothstep(9., 26., px);
    float rad = mix(.465, .395, near * (1. - uMorph.x));
    float open = near * smoothstep(1.3, -.5, left);          // the end of a cut thread opens up
    float y = f / (rad * (1. + .30 * open));
    float turn = asin(clamp(y, -.999, .999));

    // Three plies wound round each other, each a bundle of fibres that run almost along the thread.
    float tw = x * 1.18 + turn * .43 + lot * 7. + .16 * sin(x * .7 + lot * 20.);
    float ply = fract(tw), pc = ply * 2. - 1.;
    float shut = mix(1., smoothstep(-.04, .24, min(ply, 1. - ply)), 1. - open * .8);
    float groove = mix(1., shut, near);
    float fibres = 0.;
    if (near > 0.) {
      vec2 fuv = vec2(x * .052 + floor(tw) * .37, turn * .34 - pc * .10 - x * .035 + lot * 5.);
      float fine = max(0., log2(110. / px));
      fibres = (textureLod(uNoise, fuv, fine).a - .5) * 2.6 + (textureLod(uNoise, fuv * vec2(3.1, 2.7) + .4, fine + 1.4).a - .5) * 2.6;
      fibres *= near;
    }

    float aa = 1.5 / (px * rad);
    float edge = 1. - near * .10 * pc * pc - abs(y) + fibres * .035;
    r.a = smoothstep(-aa * .5, aa * .5, edge);
    float strand = 0.;
    if (near > 0. && left < 4.) {
      // Loose fibres at the end: two layers of strands, each with a length and a drift of its own.
      float drift = (textureLod(uNoise, vec2(x * .06 + lot, y * .13), 0.).r - .5) * 5. * open;
      vec2 k = y * vec2(8., 13.) + drift * vec2(1., -1.4) + lot * 9.;
      vec2 kf = fract(k) * 2. - 1., ki = floor(k);
      vec2 len = vec2(h1(ki.x * 3.1 + lot * 50.), h1(ki.y * 5.3 + lot * 90.)) * 1.55 - .55;
      vec2 wide = mix(vec2(1.3), vec2(.10, .06), smoothstep(-.1, 1., (1. - left - len) * .62 + .10));
      vec2 on = smoothstep(wide + aa * 9., wide - aa * 3., abs(kf)) * smoothstep(-.02, .22, left + len);
      strand = (on.x > on.y ? kf.x : kf.y) * open;
      r.a *= mix(1., max(on.x, on.y), smoothstep(1.7, .9, left));
    }

    vec3 L = normalize(vec3(-.45, .72, .62));
    vec3 n = vec3(-s.x * 2.3, .75, -s.y * 2.3 + y * 1.05 * relief);
    n.x += near * pc * .30; n.z += near * (pc * .26 + fibres * .42 + strand * .5);
    n = normalize(n);
    float d = max(0., dot(n, L));
    vec3 dye = DYE * (.86 + lot * .30) + vec3(0., .02, .05) * lot;
    float twist = sin((p.x * .9 + p.y * 2.6) * 11. + lot * 20.) * .5 + .5;
    float body = (.50 + .78 * d) * mix(1., .955 + .07 * twist, (1. - near) * smoothstep(3., 7., px)) * (1. - .20 * near);
    body *= mix(.52, 1., groove) * (1. + fibres * .34);
    vec3 H = normalize(L + vec3(0., 1., 0.));
    float gloss = pow(max(0., dot(n, H)), 26.) * (.30 - .16 * near + max(fibres, 0.) * .34);
    vec3 cloth = dye * body + gloss * vec3(.62, .78, 1.) * groove;
    // Up close the fibres that stand off the thread catch the light: cotton, not plastic.
    cloth += near * vec3(.066, .096, .110) * (.35 + .65 * abs(y)) * (.7 + fibres * .8) * groove;
    cloth = mix(cloth, vec3(dot(cloth, vec3(.25, .5, .25))), .12 * near);
    if (near > 0.) {
      vec2 loose = textureLod(uNoise, vec2(x * .13 + lot * 7., y > 0. ? .2 : .7), 0.).br;
      float hair = smoothstep(aa * 1.1, 0., abs(abs(y) - .72 - loose.x * .72)) * step(0., left - .2) * near * .5 * smoothstep(.50, .62, loose.y);
      cloth = mix(dye * 1.15 + .06, cloth, r.a); r.a = max(r.a, hair);
    }
    // Between two threads there is shadow, not linen, once they lie side by side.
    float joined = level > .5 ? 1. : smoothstep(.72, 1., uMorph.x) * smoothstep(0., .5, left);
    if (joined > 0.) { cloth = mix(dye * .40, cloth, mix(1., r.a, joined)); r.a = mix(r.a, 1., joined); }
    float lift = smoothstep(.10, .55, w.w * .16) * uMorph.y;
    r.c = mix(cloth, cloth * 1.10 + vec3(.02, .07, .10), lift * .6);
  }

  if (uMorph.w > 0.) {
    // Far out a pixel holds whole waves. What is left to see is short dashes along the line, so draw those.
    float far = smoothstep(2., 5.5, level), dash = 0.;
    if (far > 0.) dash = textureLod(uNoise, vec2(p.x / (footX * 460.), id * .1373 + level * .31 + uTime * .035), 0.).b - .5;
    vec3 c = disp(water(V, s + vec2(0., -f * .32 * relief), w.z, w.w, (lot - .5) * .22 / (1. + level) + gust + dash * far * 1.1,
      mix(1., 2.4 * smoothstep(-.12, .16, dash), far)));
    r.c = mix(r.c, c, uMorph.w);
    r.a = mix(r.a, 1., uMorph.w);
  }
  return r;
}

vec2 folds(vec2 p, float t){
  vec2 g = vec2(0.);
  vec2 q = p;
  q += .55 * vec2(sin(q.y * 1.9 + t * .15), cos(q.x * 1.4 - t * .12));
  float a = dot(q, vec2(.88, .47)) * 4.6 + t * .22;
  g += vec2(.88, .47) * (cos(a) + .45 * cos(a * 2. + 1.1)) * .62;
  g += vec2(-.38, .92) * cos(dot(q, vec2(-.38, .92)) * 3.1 - t * .18) * .42;
  return g;
}

// One point of plain weave, in threads: how much light it returns.
float weave(vec2 u, float slub){
  vec2 c = floor(u), f = u - c - .5;
  float over = mod(c.x + c.y, 2.);
  float a = over > .5 ? f.y : f.x, b = over > .5 ? f.x : f.y;
  float dip = smoothstep(.12, .5, abs(b));
  vec3 n = over > .5 ? vec3(dip * sign(b) * .9, .75, a * 2.1) : vec3(a * 2.1, .75, dip * sign(b) * .9);
  float d = max(0., dot(normalize(n), vec3(-.428, .684, .589)));
  return (.815 + .235 * d) * mix(1., .955, dip) * mix(1., .93, smoothstep(.36, .5, abs(a) + slub * .10 - .05));
}

// White plain weave, the same cloth as the loom, with the shadows of the threads that lie on it.
vec3 linen(vec2 p, float footZ, vec2 screen){
  float Q = 1. / uGround;
  float px = Q / footZ;
  vec2 u = p / Q;
  u.x += (textureLod(uNoise, p.yx * vec2(.017, .029) + .6, 0.).r - .5) * 14.;
  vec2 c = floor(u);
  float over = mod(c.x + c.y, 2.);
  float id = over > .5 ? c.y + 41. : c.x + 17.;
  float slub = textureLod(uNoise, over > .5 ? vec2(p.x * .05, c.y * .137) : vec2(c.x * .171, p.y * .05), 0.).b;
  slub = mix(.5, slub, smoothstep(2.6, 6., px));
  float fibre = sin((over > .5 ? p.x * .9 + p.y * 2.6 : p.y * .9 - p.x * 2.6) * 120. + h1(id) * 20.);
  // Four samples in the pixel. With one, the whole cloth would blink each time a thread is exactly n pixels wide.
  vec2 e = vec2(.125, .375) / px;
  float tone = (weave(u + e, slub) + weave(u - e, slub) + weave(u + vec2(e.y, -e.x), slub) + weave(u + vec2(-e.y, e.x), slub)) * .25;
  tone *= 1. + .014 * fibre;
  float seen = smoothstep(2.6, 7.2, px);                  // gone before it can shimmer
  tone = mix(.962, tone, .85 * seen) * (1. + (.035 * h1(id) - .0175) * seen) * (.955 + .05 * slub);
  vec3 col = vec3(tone);
  vec2 g = folds(screen, uTime);
  float fold = dot(g, vec2(-.62, .78));
  col *= 1. + min(fold, 0.) * .085 + max(fold, 0.) * .03;
  col = mix(col, col * vec3(.90, .95, 1.015), smoothstep(-.1, 1.3, -fold) * .75);

  // Light comes from the upper left, so shadows fall down and to the right. A soft one and a tight one.
  vec2 q = p + vec2(-.20, .27);
  float row = floor(p.y), dark = 0., tight = 0.;
  if (uMorph.x > 0. || p.x < 1.6) for (int i = -1; i <= 1; i++) {
    float j = row + float(i), end = reach(j);
    dark = max(dark, smoothstep(-.55, .75, end - q.x) * smoothstep(.62, .16, abs(q.y - j - .5)));
    tight = max(tight, smoothstep(-.35, .35, end - p.x) * smoothstep(.55, .40, abs(p.y + .07 - j - .5)));
  }
  col *= mix(vec3(1.), vec3(.56, .63, .76), dark * .78);
  col *= mix(vec3(1.), vec3(.50, .58, .74), tight * .55);
  return col;
}

void main(){
  vec2 q = (gl_FragCoord.xy * 2. - uRes) / uRes.y * uTan;
  float s = uTilt.x, c = uTilt.y;
  vec3 d = vec3(q.x, q.y * s - c, s + q.y * c);
  float a = 2. * uTan / uRes.y;
  float under = -d.y;                                     // above zero: this ray meets the surface
  float isSea = clamp(under / (a * 1.2) + .5, 0., 1.);
  float len = length(d);
  vec3 col = vec3(0.);

  if (isSea < 1.) col = sky(vec3(d.x, max(d.y, 0.), d.z) / len);

  if (isSea > 0.) {
    float down = max(under, a * .35);
    float t = uCam.y / down;
    float footX = t * a, footZ = t * t * a / uCam.y;
    vec3 V = -vec3(d.x, -down, d.z) / len;
    vec2 p = uCam.xz + d.xz * t;

    // The swell lifts the surface. Threads bunch up and spread with it, and near crests hide what is behind them.
    float slack = texture(uNoise, vec2(p.x * .012, p.y * .021)).r - .5;
    p.y += slack * 1.5 * (1. - uMorph.w);
    if (uMorph.y > 0.) {
      float h = waves(p, max(footX, min(footZ, 30.) * .5)).w * uMorph.y;
      p.y -= h * min(d.z / down, 7.) * smoothstep(60., 8., footZ);
      p.y += h * 1.7 * smoothstep(12., 2., footZ);
    }

    float L = max(0., log2(footZ * 5.2));
    float l0 = floor(L), k = smoothstep(.25, 1., L - l0);
    // Wind: broad darker and lighter fields on the water.
    float gust = uMorph.w > 0. ? (textureLod(uNoise, p * vec2(.00021, .00052) + .3, 0.).r - .5) * 1.1 * uMorph.w : 0.;
    Line r; r.c = vec3(0.); r.a = 0.;
    for (int i = 0; i < 2; i++) {
      float l = l0 + float(i), much = i == 0 ? 1. - k : k;
      if (much > 0.) { Line one = line(p, exp2(l), l, footX, footZ, V, gust); r.c += one.c * much; r.a += one.a * much; }
    }
    if (r.a < 1.) r.c = mix(linen(p, footZ, q / uTan * .72 + vec2(.2, 0.)), r.c, r.a);

    float far = 1. - exp(-t * len / (uCam.y * 130.));
    vec3 haze = air(vec3(d.x, 0., d.z)) * uFar.rgb;
    float sun = dot(d.xz, normalize(uSun.xz)) / length(d.xz);
    haze = 1. - (1. - haze) * exp(-exp((sun - 1.) * 90.) * uAir.x * uGlow.rgb);
    r.c = mix(r.c, haze, far * .60 * uMorph.w);
    col = mix(col, r.c, isSea);
  }

  // A little noise, so long soft gradients never band.
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  o = vec4(clamp(col, 0., 1.) + (n - .5) / 255., 1.);
}`;

const SIZE = 256;

function random(seed) {
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// A tile of open sea: a sum of waves that repeat over the tile, mostly rolling toward the viewer. Sines are split into
// per-row and per-column tables, so the whole sum is multiplications.
function bakeWaves() {
  const n = SIZE, rnd = random(7), h = new Float32Array(n * n), out = new Float32Array(n * n * 4);
  const cx = new Float32Array(n), sx = new Float32Array(n);
  for (let w = 0; w < 56; w++) {
    const k = 2 * Math.pow(26, w / 55), gauss = (rnd() + rnd() + rnd() + rnd() - 2) * .95;
    const kx = Math.round(k * Math.sin(gauss)), kz = Math.max(1, Math.round(k * Math.cos(gauss)));
    const amp = 1 / Math.hypot(kx, kz) / (1 + k * .012), phase = rnd() * 6.2832, T = 2 * Math.PI / n;
    for (let i = 0; i < n; i++) { cx[i] = Math.cos(i * kx * T + phase) * amp; sx[i] = Math.sin(i * kx * T + phase) * amp; }
    for (let j = 0; j < n; j++) {
      const c = Math.cos(j * kz * T), s = Math.sin(j * kz * T);
      for (let i = 0, o = j * n; i < n; i++, o++) h[o] += cx[i] * c - sx[i] * s;
    }
  }
  // Pull the surface toward its crests: water has sharp tops and wide hollows.
  const at = (i, j) => h[(j & n - 1) * n + (i & n - 1)], sharp = new Float32Array(n * n), chop = 5.5;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i + (at(i + 1, j) - at(i - 1, j)) * chop + n, v = j + (at(i, j + 1) - at(i, j - 1)) * chop + n;
    const a = Math.floor(u), b = Math.floor(v), fx = u - a, fy = v - b;
    sharp[j * n + i] = (at(a, b) * (1 - fx) + at(a + 1, b) * fx) * (1 - fy) + (at(a, b + 1) * (1 - fx) + at(a + 1, b + 1) * fx) * fy;
  }
  const to = (i, j) => sharp[(j & n - 1) * n + (i & n - 1)];
  let power = 0;
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) {
    out[o] = (to(i + 1, j) - to(i - 1, j)) * n / 2; out[o + 1] = (to(i, j + 1) - to(i, j - 1)) * n / 2; out[o + 2] = sharp[j * n + i];
    power += out[o] ** 2 + out[o + 1] ** 2;
  }
  const g = 1 / Math.sqrt(power / (n * n));
  for (let o = 0; o < out.length; o += 4) { out[o] *= g; out[o + 1] *= g; out[o + 2] *= g; out[o + 3] = out[o] ** 2 + out[o + 1] ** 2; }
  return out;
}

// Tiling noise: two soft clouds, a fine one, and one combed along x for fibres and cirrus.
function bakeNoise() {
  const n = SIZE, out = new Float32Array(n * n * 4), rnd = random(23);
  const layer = (ch, cellsX, cellsY, gain) => {
    const g = new Float32Array(cellsX * cellsY).map(rnd), ease = t => t * t * (3 - 2 * t);
    for (let j = 0; j < n; j++) {
      const v = j * cellsY / n, b = Math.floor(v), fy = ease(v - b), r0 = b * cellsX, r1 = (b + 1) % cellsY * cellsX;
      for (let i = 0; i < n; i++) {
        const u = i * cellsX / n, a = Math.floor(u), fx = ease(u - a), a1 = (a + 1) % cellsX;
        out[(j * n + i) * 4 + ch] += gain * ((g[r0 + a] * (1 - fx) + g[r0 + a1] * fx) * (1 - fy) + (g[r1 + a] * (1 - fx) + g[r1 + a1] * fx) * fy);
      }
    }
  };
  for (const ch of [0, 1]) [[4, .5], [8, .27], [16, .13], [32, .07], [64, .03]].forEach(([c, g]) => layer(ch, c, c, g));
  [[16, .5], [32, .3], [64, .2]].forEach(([c, g]) => layer(2, c, c, g));
  [[3, 16, .30], [4, 32, .30], [7, 64, .25], [12, 128, .15]].forEach(([c, r, g]) => layer(3, c, r, g));
  return out;
}

// A smooth curve through [progress, value] points that never overshoots them.
function curve(points) {
  const n = points.length, m = [], d = [];
  for (let i = 0; i < n - 1; i++) d.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0; while (x > points[i + 1][0]) i++;
    const w = points[i + 1][0] - points[i][0], t = (x - points[i][0]) / w, t2 = t * t, t3 = t2 * t;
    return points[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * w * (t3 - 2 * t2 + t) + points[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * w * (t3 - t2);
  };
}

// ---------------------------------------------------------------- the air
// The colour of a clear sky, worked out from what makes it: sunlight scattered by air and haze on its way to the eye, and
// swallowed by ozone. That is where the red of a sunset, the pink band opposite it and the blue of dusk come from.
// Lengths in kilometres, three wavelengths: 630, 550 and 460 nm.
const EARTH = 6360, TOP = 60, SCATTER = [.0079, .0136, .0275], OZONE = [.0031, .0021, .0002], HAZE = .0055;
const thin = h => Math.exp(-Math.max(h, -8) / 8), murk = h => Math.exp(-Math.max(h, -8) / 1.2), ozone = h => Math.max(0, 1 - Math.abs(h - 25) / 15);

// A table over height (squared steps) and the sine of the sun's elevation above the horizon seen from there, finest at it.
const HS = 25, MS = 65, dip = h => Math.sqrt(1 - (EARTH / (EARTH + h)) ** 2), sineAt = (j, h) => { const s = 2 * j / (MS - 1) - 1; return s * Math.abs(s) * (s < 0 ? .45 : 1.15) - dip(h); };
function read(table, h, sine, out) {
  const y = Math.min(HS - 1.001, Math.sqrt(Math.max(0, h) / TOP) * (HS - 1)), s = sine + dip(Math.max(0, h));
  const x = Math.min(MS - 1.001, Math.max(0, (Math.sign(s) * Math.sqrt(Math.abs(s) / (s < 0 ? .45 : 1.15)) + 1) / 2 * (MS - 1)));
  const j = y | 0, i = x | 0, fy = y - j, fx = x - i, a = (j * MS + i) * 3, b = a + MS * 3;
  for (let c = 0; c < 3; c++) out[c] = (table[a + c] * (1 - fx) + table[a + c + 3] * fx) * (1 - fy) + (table[b + c] * (1 - fx) + table[b + c + 3] * fx) * fy;
}
// With a step of 2 only every other point is worked out, and the ones between are averages.
function fill(one, step = 1) {
  const t = new Float32Array(HS * MS * 3), v = [0, 0, 0];
  for (let j = 0; j < HS; j += step) for (let i = 0; i < MS; i += step) { const h = TOP * (j / (HS - 1)) ** 2; one(h, Math.min(1, sineAt(i, h)), v); t.set(v, (j * MS + i) * 3); }
  if (step > 1) for (let j = 0; j < HS; j++) for (let i = 0; i < MS; i++) if (j % 2 || i % 2) {
    const o = (j * MS + i) * 3, d = (j % 2 * MS + i % 2) * 3;
    for (let c = 0; c < 3; c++) t[o + c] = (t[o - d + c] + t[o + d + c]) / 2;
  }
  return t;
}

// How much is lost between a point and the sun. Below the ground the air only gets thicker, so the earth's shadow has a soft edge.
function losses(h, sine, out) {
  const r = EARTH + h, end = -r * sine + Math.sqrt(Math.max(0, (EARTH + TOP) ** 2 - r * r * (1 - sine * sine))), n = 40;
  let a = 0, m = 0, o = 0;
  for (let i = 0; i < n; i++) { const t = (i + .5) / n * end, k = Math.sqrt(r * r + t * t + 2 * r * t * sine) - EARTH; a += thin(k); m += murk(k); o += ozone(k); }
  for (let c = 0; c < 3; c++) out[c] = (SCATTER[c] * a + HAZE * 1.11 * m + OZONE[c] * o) * end / n;
}

// Light that reaches a point along one ray. toward: cosine between the ray and the sun, high: sine of the sun's elevation.
const LOSS = [0, 0, 0], BOUNCE = [0, 0, 0];
function gather(sun, bounce, h0, rise, toward, high, steps, even, out) {
  const r0 = EARTH + h0, under = r0 * r0 * (1 - rise * rise) < EARTH * EARTH && rise < 0;
  const end = under ? -r0 * rise - Math.sqrt(EARTH * EARTH - r0 * r0 * (1 - rise * rise)) : -r0 * rise + Math.sqrt((EARTH + TOP) ** 2 - r0 * r0 * (1 - rise * rise));
  const g = .55, air = even ? .0796 : .0597 * (1 + toward * toward), mie = even ? .0796 : .0796 * (1 - g * g) / (1 + g * g - 2 * g * toward) ** 1.5;
  let lost0 = 0, lost1 = 0, lost2 = 0, back = 0;
  out[0] = out[1] = out[2] = out[3] = 0;
  for (let i = 0; i < steps; i++) {
    const from = end * (i / steps) ** 2, dt = end * ((i + 1) / steps) ** 2 - from, t = from + dt / 2;
    const r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * t * rise), h = r - EARTH, a = thin(h), m = murk(h) * HAZE, o = ozone(h);
    read(sun, h, (r0 * high + t * toward) / r, LOSS);
    if (bounce) read(bounce, h, (r0 * high + t * toward) / r, BOUNCE);
    for (let c = 0; c < 3; c++) {
      const loss = (SCATTER[c] * a + m * 1.11 + OZONE[c] * o) * dt, before = c ? c > 1 ? lost2 : lost1 : lost0, s = SCATTER[c] * a;
      const through = Math.exp(-before) * (1 - Math.exp(-loss)) / Math.max(loss, 1e-9) * dt;
      out[c] += through * (Math.exp(-LOSS[c]) * (s * air + m * mie) + (bounce ? BOUNCE[c] * (s + m) : 0));
      if (c === 1) back += through * (s + m);
      if (c === 0) lost0 += loss; else if (c === 1) lost1 += loss; else lost2 += loss;
    }
  }
  out[3] = back;
}
let tables;
function prepareAir() {
  const sun = fill(losses), one = [0, 0, 0, 0], N = 24;
  // Light that has been scattered more than once: the glow inside the earth's shadow.
  const bounce = fill((h, high, out) => {
    let back = 0; out[0] = out[1] = out[2] = 0;
    for (let i = 0; i < N; i++) {
      const rise = 1 - 2 * (i + .5) / N, turn = i * 2.39996;
      gather(sun, null, h, rise, rise * high + Math.sqrt((1 - rise * rise) * (1 - high * high)) * Math.cos(turn), high, 8, true, one);
      for (let c = 0; c < 3; c++) out[c] += one[c] / N; back += one[3] / N;
    }
    for (let c = 0; c < 3; c++) out[c] /= 1 - Math.min(.9, back);
  }, 2);
  return tables = { sun, bounce };
}

// ---------------------------------------------------------------- the light of one moment
// A look is one row of numbers, so two of them can be mixed: the sky table, then what the shader is told, in fours.
// 0 glare, stars. 1 disc, its radius. 2 crests, softness of the disc. 3 water, mirror. 4 distance, how much of the disc
// shows. 5 and 6 clouds. 7 elevation of the light, how far it and the sun are turned from their place in the picture, clouds.
const AIR = AW * AH * 4, LOOK = AIR + 32, DEG = Math.PI / 180;
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const curves = points => { const each = points[0][1].map((_, c) => curve(points.map(([x, v]) => [x, v[c]]))); return x => each.map(f => f(x)); };

// How the photographer would expose it: brightness of the middle of the sky, contrast, colour, tint. Between -3.6 and -3.5
// the exposure drops on purpose. A sky halfway between them would carry neither dark letters nor white ones.
const SWITCH = -3.55;
const GRADE = {
  down: { light: curves([[SWITCH, [.42, .42, 1.05, 1.10, .94, 1.04]], [-2, [.43, .50, 1.25, 1.18, .915, 1.02]], [0, [.47, .58, 1.35, 1.21, .905, 1]], [3, [.52, .58, 1.2, 1.15, .94, 1]], [8, [.50, .60, 1.05, 1.08, .98, 1]], [20, [.46, .72, 1.2, .98, 1, 1.04]], [34, [.45, .76, 1.35, .93, 1.01, 1.06]]]),
    dark: curves([[-13.5, [0, .8, 1.2, 1, 1, 1]], [-11, [.0038, .85, 1.3, 1, 1, 1.1]], [-9, [.013, .85, 1.3, 1.05, .98, 1.1]], [-6, [.043, .85, 1.4, 1.14, .925, 1.14]], [SWITCH, [.080, .72, 1.35, 1.14, .915, 1.14]]]) },
  up: { light: curves([[SWITCH, [.40, .38, .95, 1.03, .98, 1.05]], [-2, [.44, .40, 1, 1.07, .95, 1.06]], [0, [.48, .38, 1.1, 1.11, .92, 1.15]], [3, [.49, .48, 1.2, 1.09, .94, 1.14]], [8, [.48, .62, 1.3, 1.03, .97, 1.10]], [20, [.475, .74, 1.35, .95, 1, 1.05]], [34, [.45, .76, 1.35, .93, 1.01, 1.06]]]),
    dark: curves([[-14, [0, .8, 1.2, 1, 1, 1]], [-11, [.008, .8, 1.2, .94, .97, 1.12]], [-9, [.018, .6, 1.2, .97, .94, 1.12]], [-6, [.045, .5, 1.45, .92, .97, 1.14]], [SWITCH, [.070, .42, 1.6, .82, .98, 1.22]]]) },
};
const SEA = curves([[-14, [.05, .07, .10]], [-6, [.09, .12, .16]], [SWITCH - .1, [.14, .17, .22]], [SWITCH, [.32, .36, .42]], [0, [.45, .45, .48]], [8, [.80, .80, .78]], [20, [1, 1, 1]]]);
const FAR = curves([[-14, [.55, .62, .72]], [-4, [.62, .64, .70]], [1, [.74, .72, .74]], [8, [.62, .74, .84]], [20, [.50, .757, .946]]]);
const GLOW = curves([[-3, [0, 0, 0]], [-.6, [.6, .24, .07]], [.5, [1.3, .60, .22]], [3, [1.6, 1.05, .55]], [8, [1.7, 1.3, .78]], [20, [1.35, 1.2, .95]]]);
const DISC = curves([[-1, [1, .86, .58]], [.5, [1, .95, .74]], [3, [1, .99, .90]], [8, [1, 1, .95]], [20, [1, 1, 1]]]);
const BEAM = curves([[-1, [.6, .27, .10]], [.5, [1.1, .62, .26]], [3, [1.25, .84, .44]], [8, [1.2, 1.05, .76]], [20, [1, .95, .85]], [40, [.95, .97, 1]]]);
const TURN = { down: curve([[0, 0], [8, -3], [20, -14], [34, -42]]), up: curve([[0, -176], [8, -168], [20, -120], [34, -42]]) };
const CLOUDS = { down: curve([[-14, .35], [-4, 1], [-2, 2], [1, 1.9], [8, 1.2], [20, 1]]), up: curve([[-14, .35], [-4, .8], [8, .8], [34, 1]]) };
const NIGHT = [[.0055, .012, .042], [.019, .037, .088]];     // overhead, and near the horizon

const lum = (a, o = 0) => .2126 * a[o] + .7152 * a[o + 1] + .0722 * a[o + 2];

function lookOf(alt, rising) {
  const { sun, bounce } = tables || prepareAir(), out = new Float32Array(LOOK), v = [0, 0, 0, 0], way = rising ? 'up' : 'down';
  const white = alt < SWITCH, turn = TURN[way](Math.max(0, alt)), moon = ramp(-8, -13, alt), deep = ramp(-5, -12, alt);
  // Deeper than this the colours stay, and there is only less and less of them.
  const from = Math.max(alt, -7.5), high = Math.sin(from * DEG), flat = Math.cos(from * DEG);
  for (let j = 0, o = 0; j < AH; j++) for (let i = 0; i < AW; i++, o += 4) {
    const up = (j / (AH - 1)) ** 2, round = 1 - 2 * i / (AW - 1);
    gather(sun, bounce, .05, up, up * high + Math.sqrt(1 - up * up) * flat * round, high, 20, false, v);
    out[o] = v[0]; out[o + 1] = v[1]; out[o + 2] = v[2];
  }
  // The meter reads the part of the sky that is in the picture.
  let meter = 0, n = 0;
  for (let j = 14; j < AH * .78; j += 2) for (const az of [-15, -5, 5, 20, 40]) {
    const i = Math.round((.5 - .5 * Math.cos((az - turn) * DEG)) * (AW - 1));
    meter += Math.log(lum(out, (j * AW + i) * 4) + 1e-12); n++;
  }
  meter = Math.exp(meter / n);

  const [key, contrast, vivid, ...tint] = GRADE[way][white ? 'dark' : 'light'](alt);
  // Light to a colour on the screen. most and floor keep it readable under letters, low is how much of the tint it takes.
  function show(rgb, o, into, at, { night, low = .7, colour, glow = 1, most = 9, floor = 0 }) {
    const y = lum(rgb, o) + 1e-12, stop = Math.log(y / meter), full = key * Math.exp(contrast * stop + (white ? .14 : 0) * stop * stop) * glow;
    const to = Math.max(floor, most * (1 - Math.exp(-full / most)));
    // Colour is never pushed until a channel runs dry: that is what neon is.
    const push = Math.min(colour, .86 / Math.max(.01, 1 - Math.min(rgb[o], rgb[o + 1], rgb[o + 2]) / y));
    for (let c = 0; c < 3; c++) {
      const x = Math.max(0, to * (1 + (tint[c] - 1) * low) * (1 + (rgb[o + c] / y - 1) * push)) + night[c] * deep;
      into[at + c] = (x < .55 ? x : .55 + .45 * (1 - Math.exp((.55 - x) / .45))) ** .4545;
    }
  }
  for (let j = 0, o = 0; j < AH; j++) {
    const up = (j / (AH - 1)) ** 2, low = 1 - .8 * ramp(.03, .5, up);
    const row = {
      night: mix3(NIGHT[1], NIGHT[0], Math.min(1, j / AH * 1.45)), low,
      colour: rising ? vivid * (1 - .4 * low * (1 - ramp(12, 34, alt))) : vivid,     // opposite the sun the horizon is only tinted
      // White letters stand in the sky at dusk, so what glows stays in a band close to the horizon, below them.
      glow: white && !rising ? 1 + 2.4 * Math.exp(-up * 32) * ramp(-9, -5, alt) : 1,
      most: white ? .105 - .065 * deep + .6 * Math.exp(-up * 42) : 9,
    };
    for (let i = 0; i < AW; i++, o += 4) show(out, o, out, o, row);
  }

  const set = (n, rgb, a) => out.set([...rgb, a], AIR + n * 4), loss = [0, 0, 0], glow = [0, 0, 0];
  const seen = rising ? 0 : ramp(-1.4, -.5, alt), dark = alt < -5;     // in the morning the sun is behind the viewer
  set(0, mix3(GLOW(alt).map(g => g * (rising ? ramp(10, 34, alt) : 1)), [.115, .135, .16], moon), moon);
  set(1, mix3(DISC(alt), [.98, .95, .86], moon), dark ? .0088 : .0108);
  set(2, dark ? [.60 * moon, .60 * moon, .55 * moon] : BEAM(alt).map(c => c * (rising ? ramp(16, 34, alt) : seen)), alt < 0 ? 0 : .016 * ramp(1, 8, alt));
  set(3, SEA(rising && !white ? alt + 6 : alt), rising ? 0 : ramp(-6, -1, alt) - ramp(4, 20, alt));
  set(4, FAR(alt), dark ? ramp(-8, -9.2, alt) : seen);
  // The clouds stand nine kilometres up and are lit for a while after the sun is gone from the beach.
  const over = Math.sin((alt - (rising ? 0 : .3 + ramp(-2.4, -.4, alt) - 1.3 * ramp(3, 12, alt))) * DEG);
  read(sun, 9, over, loss); read(bounce, 9, over, glow);
  for (const [n, k, least] of [[5, 1.5, 1.12], [6, .8, .98]]) {
    const lit = loss.map((l, c) => Math.exp(-l) * .09 * k + glow[c] * .5);
    show(lit, 0, out, AIR + n * 4, { night: NIGHT[1].map(c => c * 1.5), colour: vivid * .72, most: white ? .115 : 9, floor: white ? 0 : key * least });
  }
  out.set([dark ? 2.4 : alt + .28, (dark ? 0 : rising ? TURN.up(90) : turn) * DEG, turn * DEG, CLOUDS[way](alt)], AIR + 28);
  return { look: out, tone: white ? 'white' : 'ink' };
}

// The light in which the cloth becomes the sea, whatever the hour.
const NOON = new Float32Array(LOOK);
for (let j = 0, o = 0; j < AH; j++) {
  const e = (j / (AH - 1)) ** 2;
  const c = mix3(mix3(mix3([.925, .957, .978], [.775, .880, .974], ramp(0, .22, e)), [.585, .765, .945], ramp(.08, .58, e)), [.33, .54, .84], ramp(.5, 1, e));
  for (let i = 0; i < AW; i++, o += 4) NOON.set(c, o);
}
NOON.set([1.35, 1.2, .95, 0, 1, 1, 1, .0108, .91, .95, .95, .012, 1, 1, 1, 0, .497, .757, .946, 0, .992, .994, .996, 1, .992, .994, .996, 1, 4.6, 0, 0, 1], AIR);

function tile(gl, unit, data) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  let n = SIZE, level = 0;
  for (;;) {
    gl.texImage2D(gl.TEXTURE_2D, level++, gl.RGBA16F, n, n, 0, gl.RGBA, gl.FLOAT, data);
    if (n === 1) break;
    const m = n / 2, half = new Float32Array(m * m * 4);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) for (let c = 0; c < 4; c++) {
      const o = (j * 2 * n + i * 2) * 4 + c;
      half[(j * m + i) * 4 + c] = (data[o] + data[o + 4] + data[o + n * 4] + data[o + n * 4 + 4]) / 4;
    }
    data = half; n = m;
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
}

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
  return s;
}

/**
 * createSky(canvas, { maxDpr }) -> { size, render(nowMs, progress), setMoment, tone, slower, lost }, or null without WebGL2.
 * progress 0 thread on linen, .25 to .6 the threads become the sea, 1 the sky.
 * setMoment({ altitude, rising }) takes what moment() in sun.js returns. The first call sets the light, later ones ease
 * to it over two seconds of rendering. Without it: a bright morning.
 * tone 'ink' or 'white': the text colour that reads at 4.5:1 or better over the upper two thirds of the last frame.
 */
export function createSky(canvas, { maxDpr = 1.5 } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) { console.warn('sky', error); return null; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uRes', 'uTan', 'uTime', 'uCam', 'uTilt', 'uSun', 'uMorph', 'uAir', 'uGlint', 'uGround', 'uWave', 'uNoise', 'uAirs', 'uFrom', 'uGlow', 'uDisc', 'uBeam', 'uDepth', 'uFar', 'uCloudA', 'uCloudB'].map(n => [n, gl.getUniformLocation(program, n)]));
  tile(gl, 0, bakeWaves()); tile(gl, 1, bakeNoise());
  gl.uniform1i(u.uWave, 0); gl.uniform1i(u.uNoise, 1); gl.uniform1i(u.uAirs, 2);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, AW, AH);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  const s = { w: 0, h: 0, quality: 1, shot: null };
  // The light: where it was, where it is going, where it is, and what is on the graphics card.
  const light = { was: null, next: null, now: new Float32Array(LOOK), mix: new Float32Array(LOOK), since: 0, drawn: -1, tone: 'ink', key: '' };

  // Everything the camera does, for this shape of screen.
  function direct() {
    const tall = s.w < s.h, half = (tall ? 25 : 20) * Math.PI / 180, tan = Math.tan(half);
    const height = px => Math.log(s.h / (2 * tan * px));           // so that one thread is px CSS pixels wide
    const thick = tall ? Math.max(40, s.w * .115) : Math.max(56, s.h * .098);
    const wide = s.w / s.h * tan * 2, sea = tall ? .765 : .755;     // where the horizon comes to rest, from the top
    const end = 90 + Math.atan((sea * 2 - 1) * tan) * 180 / Math.PI;
    s.shot = {
      tan, wide, ground: Math.round(thick / (tall ? 3.8 : 4.9)),    // the pitch of the loom, so it is the same cloth
      height: curve([[0, height(thick)], [.25, height(thick * .62)], [.36, height(16)], [.46, height(6.6)], [.62, height(4.6)], [1, height(3.6)]]),
      tilt: curve([[0, 0], [.37, 0], [.46, 11], [.53, 36], [.60, 90 - half * 57.3 - 2.5], [.72, 90 - half * 57.3 * .28], [1, end]]),
      x: curve([[0, tall ? -2.35 : 0], [.45, 0], [1, 0]]),
      z: curve([[0, tall ? s.h / thick * .20 + .5 : .5], [.42, 0], [1, 0]]),
      run: curve([[0, 0], [.24, 0], [.40, 1], [1, 1]]),
      swell: curve([[0, 0], [.25, 0], [.44, .92], [.56, 1], [1, 1]]),
      round: curve([[0, 1], [.40, 1], [.58, .62], [1, .20]]),
      water: curve([[0, 0], [.36, 0], [.58, 1], [1, 1]]),
      warm: curve([[0, 0], [.55, .1], [.85, 1], [1, 1]]),
      cloud: curve([[0, 0], [.6, .6], [1, 1]]),
      glint: curve([[0, 5], [.44, 4], [.52, 1.4], [.64, .16], [1, .05]]),
      sunX: tall ? .36 : .30,
      hour: curve([[0, 0], [.40, 0], [.62, 1], [1, 1]]),            // how much of the real hour is in the light yet
      sunUp: curve([[0, 1], [.5, .85], [.72, .22], [1, 0]]),        // the sun comes down to its place as the camera lifts
    };
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    s.w = w; s.h = h;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * s.quality;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    direct();
  }
  function setMoment({ altitude, rising }) {
    const alt = Math.max(-16, altitude), key = alt + (alt > -16 && rising ? 'up' : 'down');     // the depth of the night is all one
    if (key === light.key) return;
    const { look, tone } = lookOf(alt, rising);
    if (light.key) { light.was = light.now.slice(); light.next = look; light.since = -1; } else light.now.set(look);
    light.key = key; light.tone = tone; light.drawn = -1;
  }
  // Moves the light on, and hands it to the shader when it changed.
  function shine(now, hour) {
    if (!light.key) setMoment({ altitude: 30, rising: true });
    if (light.next) {
      if (light.since < 0) light.since = now;
      const t = Math.min(1, (now - light.since) / 2000), k = t * t * (3 - 2 * t);
      for (let i = 0; i < LOOK; i++) light.now[i] = light.was[i] + (light.next[i] - light.was[i]) * k;
      if (t === 1) light.next = null;
      light.drawn = -1;
    }
    if (hour === light.drawn) return;
    const L = light.mix, four = n => L.subarray(AIR + n * 4, AIR + n * 4 + 4);
    for (let i = 0; i < LOOK; i++) L[i] = NOON[i] + (light.now[i] - NOON[i]) * hour;
    gl.activeTexture(gl.TEXTURE2); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, AW, AH, gl.RGBA, gl.FLOAT, L);
    [u.uGlow, u.uDisc, u.uBeam, u.uDepth, u.uFar].forEach((to, n) => gl.uniform4fv(to, four(n)));
    gl.uniform3fv(u.uCloudA, four(5).subarray(0, 3)); gl.uniform3fv(u.uCloudB, four(6).subarray(0, 3));
    light.drawn = hour;
  }
  function render(now, progress) {
    if (!s.w) return;
    const p = Math.min(1, Math.max(0, progress)), k = s.shot, tilt = k.tilt(p) * Math.PI / 180;
    shine(now, k.hour(p));
    const [high, lightTurn, sunTurn, clouds] = light.mix.subarray(AIR + 28), side = Math.atan((k.sunX - .5) * k.wide);
    const H = Math.exp(k.height(p)), up = (high + (52 - high) * k.sunUp(p)) * Math.PI / 180, az = side + lightTurn, from = side + sunTurn;
    gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform1f(u.uTan, k.tan); gl.uniform1f(u.uTime, now / 1000 % 3600);
    gl.uniform3f(u.uCam, k.x(p), H, k.z(p)); gl.uniform2f(u.uTilt, Math.sin(tilt), Math.cos(tilt));
    gl.uniform3f(u.uSun, Math.sin(az) * Math.cos(up), Math.sin(up), Math.cos(az) * Math.cos(up)); gl.uniform2f(u.uFrom, Math.sin(from), Math.cos(from));
    gl.uniform4f(u.uMorph, k.run(p), k.swell(p), k.round(p), k.water(p));
    gl.uniform2f(u.uAir, k.warm(p), k.cloud(p) * clouds); gl.uniform1f(u.uGlint, k.glint(p)); gl.uniform1f(u.uGround, k.ground);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return {
    size, render, setMoment,
    get tone() { return light.tone; },
    slower() { if (s.quality > .55) { s.quality -= .15; size(); return true; } return false; },
    lost: () => gl.isContextLost(),
  };
}

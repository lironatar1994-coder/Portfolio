// The finale: "the blue thread resembles the sea, and the sea resembles the sky" (Menachot 43b).
// One surface and one camera. The surface is ruled into threads from the first frame to the last: close up they are
// dyed yarn on linen, from above they are the wave lines, near the horizon they are the dashes of light on the water.
// One full-screen fragment shader over two small tiles baked once at start. No library.
// World units: 1 = the distance between two blue threads. x runs right, y up, z away from the viewer.

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;            // device pixels
uniform float uTan, uTime;    // tan of half the field of view, seconds
uniform vec3 uCam;            // x, height, z
uniform vec2 uTilt;           // sin, cos. 0 looks straight down
uniform vec3 uSun;
uniform vec4 uMorph;          // run of the threads, swell, roundness of a thread, water
uniform vec2 uAir;            // haze and warmth, clouds
uniform float uGlint;         // how bright a facet must be to show: high sun, few sparks
uniform float uGround;        // threads of the white cloth to one blue thread
uniform sampler2D uWave;      // slope x, slope z, height, squared slope
uniform sampler2D uNoise;     // two soft noises, a fine one, a combed one
out vec4 o;

const vec3 DYE = vec3(.072, .255, .640);

float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
vec3 lin(vec3 c){ return c * c * (.75 + .25 * c); }
vec3 disp(vec3 c){ return pow(max(c, 0.), vec3(.4545)); }

// ---------------------------------------------------------------- sky
// up: sine of the elevation. sun: cosine of the angle to the sun.
vec3 air(float up, float sun){
  float e = clamp(up, 0., 1.);
  vec3 c = mix(vec3(.925, .957, .978), vec3(.775, .880, .974), smoothstep(0., .22, e));
  c = mix(c, vec3(.585, .765, .945), smoothstep(.08, .58, e));
  c = mix(c, vec3(.33, .54, .84), smoothstep(.5, 1., e));
  float low = exp(-e * 9.);
  c = mix(c, vec3(1., .940, .845), low * uAir.x * (.16 + .66 * exp((sun - 1.) * 9.)));
  // Light scattered in the haze round the sun. It fills what is left of the way to white, so it has no edge.
  float veil = .42 * exp((sun - 1.) * 26.) + .75 * exp((sun - 1.) * 240.);
  return 1. - (1. - c) * exp(-veil * uAir.x * vec3(1.35, 1.2, .95));
}

vec3 sky(vec3 d){
  float sun = dot(d, uSun);
  vec3 c = air(d.y, sun);
  c = 1. - (1. - c) * exp(-3.2 * exp((sun - 1.) * 2600.) * uAir.x);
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
  float cloud = smoothstep(-.02, .42, tuft - .50 + (comb - .5) * .62 + (fine - .5) * .42);
  cloud *= smoothstep(.02, .16, d.y) * uAir.y * (.45 + 1.1 * bend.y + .55 * fine);

  // The cloud is cloth too: a very faint plain weave that only shows where there is something to weave.
  vec2 w = vec2(d.x / d.z, d.y) / (uTan * .0112);
  vec2 wc = floor(w), wf = fract(w) - .5;
  float over = mod(wc.x + wc.y, 2.);
  float weave = mix(cos(wf.x * 6.283), cos(wf.y * 6.283), over) * .5 + (h1(over > .5 ? wc.y : wc.x + 77.) - .5) * .9;
  float seen = smoothstep(2.4, 4.5, .0112 * uRes.y * .5);
  c = mix(c, vec3(.992, .994, .996), cloud * .72);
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
  vec3 up = lin(air(R.y, dot(R, uSun) - .02)) * vec3(.66, .91, 1.04);
  float lit = .40 - dot(s, normalize(uSun.xz)) * 1.9 + h * .085 + lot;
  vec3 body = mix(vec3(.0030, .046, .188), vec3(.010, .175, .470), clamp(lit, 0., 1.4));
  vec3 c = mix(body, up, F);
  // Sun on the facets: how many of the slopes inside this pixel happen to mirror it.
  vec3 H = normalize(uSun + V);
  vec2 ds = s + H.xz / max(H.y, .05);
  float s2 = var + .00045;
  float g = exp(-dot(ds, ds) / (2. * s2)) / s2;
  c += mix(vec3(.9, .96, 1.), vec3(1., .89, .64), uAir.x) * clamp(g * spark * .0105 * (.25 + F * 3.) - uGlint, 0., 2.5);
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
    float sun = dot(vec3(d.x, 0., d.z) / length(d.xz), normalize(vec3(uSun.x, 0., uSun.z)));
    vec3 haze = mix(vec3(.46, .725, .925), vec3(1., .96, .88), exp((sun - 1.) * 90.) * .85 * uAir.x);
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

/**
 * createSky(canvas, { maxDpr }) -> { size, render(nowMs, progress), slower, lost }, or null without WebGL2.
 * progress 0 thread on linen, .25 to .6 the threads become the sea, 1 the sky.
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
  const u = Object.fromEntries(['uRes', 'uTan', 'uTime', 'uCam', 'uTilt', 'uSun', 'uMorph', 'uAir', 'uGlint', 'uGround', 'uWave', 'uNoise'].map(n => [n, gl.getUniformLocation(program, n)]));
  tile(gl, 0, bakeWaves()); tile(gl, 1, bakeNoise());
  gl.uniform1i(u.uWave, 0); gl.uniform1i(u.uNoise, 1);

  const s = { w: 0, h: 0, quality: 1, shot: null };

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
      sunUp: curve([[0, 52], [.5, 46], [.72, 13], [1, 4.6]]),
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
  function render(now, progress) {
    if (!s.w) return;
    const p = Math.min(1, Math.max(0, progress)), k = s.shot, tilt = k.tilt(p) * Math.PI / 180, up = k.sunUp(p) * Math.PI / 180;
    const H = Math.exp(k.height(p)), az = Math.atan((k.sunX - .5) * k.wide);
    gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform1f(u.uTan, k.tan); gl.uniform1f(u.uTime, now / 1000 % 3600);
    gl.uniform3f(u.uCam, k.x(p), H, k.z(p)); gl.uniform2f(u.uTilt, Math.sin(tilt), Math.cos(tilt));
    gl.uniform3f(u.uSun, Math.sin(az) * Math.cos(up), Math.sin(up), Math.cos(az) * Math.cos(up));
    gl.uniform4f(u.uMorph, k.run(p), k.swell(p), k.round(p), k.water(p));
    gl.uniform2f(u.uAir, k.warm(p), k.cloud(p)); gl.uniform1f(u.uGlint, k.glint(p)); gl.uniform1f(u.uGround, k.ground);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return {
    size, render,
    slower() { if (s.quality > .55) { s.quality -= .15; size(); return true; } return false; },
    lost: () => gl.isContextLost(),
  };
}

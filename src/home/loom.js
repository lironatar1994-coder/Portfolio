// The loom: a sheet of dark cloth drawn thread by thread on the GPU. A name is woven into it in scarlet as it is
// typed, and the threads can be pulled out to uncover whatever sits behind the canvas.
// One full-screen fragment shader. No library. All lengths are CSS pixels, y runs down.
// The parts under ENDLESS are for the shared cloth at /cloth/: many names, and a camera that moves over them.

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform float uDpr, uPitch, uTime, uWeave, uOpen, uMix, uCalm;
uniform vec2 uBox;            // first and last row of the name, for the order it is woven in
uniform vec4 uPtr;            // x, y, push, radius
uniform sampler2D uMask;      // one texel per thread crossing. r = name before, g = name now
out vec4 o;
#ifdef ENDLESS
uniform vec4 uCam;            // the thread at the top left corner of the screen: whole threads in xy, the rest in zw
uniform vec4 uNew;            // the name being woven now, in threads: left, top, right, bottom
#endif

const vec3 LINEN = vec3(.150, .086, .084);
const vec3 GAP   = vec3(.052, .026, .027);
const vec3 DYE   = vec3(.900, .090, .075);         // shani, scarlet

float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// Slow air under the cloth. Returns the height gradient, used both to bend the threads and to light the folds.
vec2 folds(vec2 p, float t){
  vec2 g = vec2(0.);
  vec2 q = p / 620.;
  q += .55 * vec2(sin(q.y * 1.9 + t * .15), cos(q.x * 1.4 - t * .12));
  float a = dot(q, vec2(.88, .47)) * 4.6 + t * .22;
  g += vec2(.88, .47) * (cos(a) + .45 * cos(a * 2. + 1.1)) * .62;
  g += vec2(-.38, .92) * cos(dot(q, vec2(-.38, .92)) * 3.1 - t * .18) * .42;
  g += vec2(.64, -.77) * cos(dot(q, vec2(.64, -.77)) * 8.3 + t * .27) * .16;
  return g;
}

#ifdef ENDLESS
// The mask is a window that wraps round, so moving the cloth only paints what comes into view.
vec4 texel(vec2 c){ return texelFetch(uMask, ivec2(mod(c, vec2(textureSize(uMask, 0)))), 0); }
// A new name is woven the way it is on a loom: one thread that goes back and forth, row after row.
// x = 1 where it has already been, y = 1 on the loose end that runs ahead of it.
vec2 shuttle(vec2 c){
  float run = uMix * (uNew.w - uNew.y), row = c.y - uNew.y, along = (c.x - uNew.x) / (uNew.z - uNew.x);
  along = mod(c.y, 2.) > .5 ? 1. - along : along;
  float ahead = row + along - run;
  return vec2(step(ahead, 0.), step(0., ahead) * step(ahead, .34) * step(abs(row - floor(run)), .1) * step(0., along) * step(along, 1.));
}
// Up close a thread is either dyed or bare. Farther away the edge of a letter falls between two, so it stays smooth.
float dyed(float v){ float soft = .34 * (1. - smoothstep(2.4, 4.4, uPitch * uDpr)); return smoothstep(.499 - soft, .5 + soft, v); }
float nameAt(vec2 c){
  vec4 m = texel(c);
  if (uMix >= 1.) return dyed(m.g);
  vec2 s = shuttle(c);
  return max(dyed(mix(m.r, m.g, s.x)), s.y);
}
#else
float nameAt(vec2 c){
  ivec2 size = textureSize(uMask, 0);
  ivec2 i = ivec2(c);
  if (i.x < 0 || i.y < 0 || i.x >= size.x || i.y >= size.y) return 0.;
  vec2 m = texelFetch(uMask, i, 0).rg;
  float order = clamp((c.y - uBox.x) / max(1., uBox.y - uBox.x), 0., 1.) * .72 + h2(c) * .2;
  return step(.5, mix(m.r, m.g, step(order, uMix)));
}
#endif

// 1 when the horizontal thread passes over the vertical one. Plain weave for the ground, a satin for the name,
// which is how a real jacquard lets one colour cover the other.
float weftOver(vec2 c, float inked){
  float plain = mod(c.x + c.y, 2.);
  float satin = step(.5, mod(c.x + c.y * 2., 5.));
  return mix(plain, satin, inked);
}

// How far each thread has been pulled out: horizontal ones first, sideways, then the vertical ones, upwards.
float weftThere(float row, float x, float rows){
  float inserted = clamp(uWeave * (rows * 1.12) - row, 0., 1.);
  float shown = step(uRes.x * (1. - inserted), x);
  float delay = h1(row + 3.) * .30 + row / rows * .16;
  float e = smoothstep(delay, delay + .34, uOpen);
  e *= e;
  float away = mod(row, 2.) > .5 ? step(x, uRes.x * (1. - e) + 1.) : step(uRes.x * e - 1., x);
  return shown * mix(1., away * step(e, .995), step(.0001, uOpen));
}
float warpThere(float col, float y){
  float delay = .40 + h1(col + 11.) * .26;
  float e = smoothstep(delay, delay + .34, uOpen);
  return mix(1., step(y, uRes.y * (1. - e * e) + 1.), step(.0001, uOpen));
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  float t = uTime;

#ifdef ENDLESS
  vec2 g = folds((uCam.xy + uCam.zw + px / uPitch) * 2.6, t) * uCalm;      // the folds belong to the cloth and travel with it
#else
  vec2 g = folds(px, t) * uCalm;
#endif
  vec2 d = px - uPtr.xy;
  float push = uPtr.z * exp(-dot(d, d) / (uPtr.w * uPtr.w));
  vec2 bulge = d / uPtr.w * push;
  vec2 p = px + g * 5. - bulge * 26.;

  float P = uPitch;
#ifdef ENDLESS
  p = px + g * 5. * min(1., P / 2.6) - bulge * 26.;
  vec2 th = p / P + uCam.zw, cell = floor(th) + uCam.xy, f = fract(th) - .5;
  p = (mod(cell, 64.) + f + .5) * P;                                      // and so do the fibres
  float row = cell.y - uCam.y, along = p.x;
#else
  vec2 cell = floor(p / P);
  vec2 f = fract(p / P) - .5;
  float row = cell.y, along = px.x;
#endif
  float rows = ceil(uRes.y / P);

  float inked = nameAt(cell);
  float over = weftOver(cell, inked);
  float wf = weftThere(row, px.x, rows);
  float wp = warpThere(cell.x, px.y);

  // Neighbours along each thread, so a thread that stays on top for several crossings keeps its height.
  float oL = weftOver(cell - vec2(1., 0.), nameAt(cell - vec2(1., 0.)));
  float oR = weftOver(cell + vec2(1., 0.), nameAt(cell + vec2(1., 0.)));
  float oU = weftOver(cell - vec2(0., 1.), nameAt(cell - vec2(0., 1.)));
  float oD = weftOver(cell + vec2(0., 1.), nameAt(cell + vec2(0., 1.)));

  float aa = 1. / (P * uDpr);
  float slubW = .478 + .03 * h1(cell.y + 7.) + .010 * sin(along * .05 + cell.y * 9.);
  float slubV = .472 + .03 * h1(cell.x + 29.);
  float inWeft = wf * smoothstep(slubW, slubW - aa * 1.4, abs(f.y));
  float inWarp = wp * smoothstep(slubV, slubV - aa * 1.4, abs(f.x));

  // Light from the upper left, over the round body of whichever thread is on top.
  vec3 L = normalize(vec3(-.45, -.62, .72));
  float endL = mix(1., oL, step(f.x, 0.)), endR = mix(1., oR, step(0., f.x));
  float dipW = 1. - (1. - endL * endR) * smoothstep(.12, .5, abs(f.x));
  float endU = mix(1., 1. - oU, step(f.y, 0.)), endD = mix(1., 1. - oD, step(0., f.y));
  float dipV = 1. - (1. - endU * endD) * smoothstep(.12, .5, abs(f.y));

  vec3 nW = normalize(vec3((1. - dipW) * sign(f.x) * .9, f.y / slubW * 1.05, .75));
  vec3 nV = normalize(vec3(f.x / slubV * 1.05, (1. - dipV) * sign(f.y) * .9, .75));
  vec2 tilt = -g * .13 + bulge * .85;
  nW.xy += tilt; nV.xy += tilt;
  float dW = max(0., dot(normalize(nW), L)), dV = max(0., dot(normalize(nV), L));

  // Twisted fibres.
  float fibW = sin((p.x * .9 + p.y * 2.6) * 2.4 + h1(cell.y) * 20.) * .5 + .5;
  float fibV = sin((p.y * .9 - p.x * 2.6) * 2.4 + h1(cell.x) * 20.) * .5 + .5;

  float lot = h1(cell.y * 1.7 + 2.);                     // every dyed thread took the dye a little differently
  vec3 dye = DYE * (.86 + lot * .30) + vec3(.03, .015, .0) * lot;
#ifdef ENDLESS
  vec4 here = texel(cell);                               // and every name came from a vat of its own
  float vat = here.g > .3 ? mix(.80, 1.16, min(1., here.b / here.g)) : 1.;
  dye *= vat;
#endif
  vec3 cW = mix(LINEN * (.976 + .024 * h1(cell.y + 41.)), dye, inked);
  vec3 cV = mix(LINEN * (.972 + .028 * h1(cell.x + 17.)), dye * .90, inked);

  float shW = mix(.815 + .235 * dW, .50 + .78 * dW, inked) * mix(mix(.935, .80, inked), 1., dipW) * mix(1., .965 + .05 * fibW, .8);
  float shV = mix(.815 + .235 * dV, .50 + .70 * dV, inked) * mix(mix(.935, .80, inked), 1., dipV) * mix(1., .97 + .04 * fibV, .8);
  vec3 H = normalize(L + vec3(0., 0., 1.));
  float gloss = pow(max(0., dot(normalize(nW), H)), 26.) * inked * .30 * dipW;

  vec3 weft = cW * shW + gloss * vec3(1., .66, .56);
  vec3 warp = cV * shV;

  float topW = inWeft * mix(over, 1., 1. - inWarp);
  vec3 col = mix(warp, weft, topW);
  float solid = max(inWeft, inWarp);

  // Folds: broad, cool shade in the valleys.
  float fold = dot(g, vec2(-.62, -.78));
  col *= 1. + min(fold, 0.) * .115 + max(fold, 0.) * .035;
  col *= mix(1. + min(fold, 0.) * .22 + max(fold, 0.) * .34, 1., inked * .7);

  float ground = 1. - smoothstep(0., .05, uOpen);
  vec3 under = mix(GAP, dye * .55, inked) * (1. + min(fold, 0.) * .12);
  col = mix(under, col, solid);
#ifdef ENDLESS
  // From afar a thread is thinner than a pixel. The eye then sees the colour of the cloth, not the threads.
  float afar = 1. - smoothstep(1.3, 4., P * uDpr);
  if (afar > 0.) {
    vec2 size = vec2(textureSize(uMask, 0)), q = th + uCam.xy, e = vec2(.27, -.27) / (P * uDpr);
    vec4 m = .25 * (texture(uMask, (q + e.xx) / size) + texture(uMask, (q + e.xy) / size) + texture(uMask, (q + e.yx) / size) + texture(uMask, (q + e.yy) / size));
    float ink = uMix < 1. ? mix(m.r, m.g, shuttle(cell).x) : m.g;
    vec3 flatDye = DYE * 1.02 * mix(.80, 1.16, m.b / max(.02, m.g));
    vec3 flatCol = mix(vec3(.128, .073, .072), flatDye, smoothstep(.12, .88, ink));
    flatCol *= 1. + min(fold, 0.) * .115 + max(fold, 0.) * .035;
    flatCol *= mix(1. + min(fold, 0.) * .22 + max(fold, 0.) * .34, 1., ink * .7);
    col = mix(col, flatCol, afar * wf);
  }
#endif
  float alpha = max(solid, ground);

  // A thread that is still there throws a small shadow on the page behind it.
  if (uOpen > .0001 && alpha < 1.) {
    vec2 s = p - vec2(3., 4.5);
    vec2 sc = floor(s / P); vec2 sf = abs(fract(s / P) - .5);
    float sh = max(weftThere(sc.y, px.x - 3., rows) * step(sf.y, .46), warpThere(sc.x, px.y - 4.5) * step(sf.x, .45));
    float a = sh * .26 * (1. - alpha);
    col = mix(vec3(.04, .01, .01), col, alpha / max(.0001, alpha + a));
    alpha += a;
  }
  o = vec4(clamp(col, 0., 1.) * alpha, alpha);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
  return s;
}

/**
 * createLoom(canvas, { font, nameArea }) -> loom, or null when WebGL2 is missing.
 * nameArea(width, height) returns { right, top, width, height } in CSS pixels: where a name may be woven.
 * With paint instead of nameArea the cloth has no edges and shows whatever paint() draws on it: see endless() below.
 */
export function createLoom(canvas, { font = "700 100px 'Miriam Libre'", nameArea, pitch = 6, maxDpr = 1.75, paint, farthest = () => .6 }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, paint ? FRAG.replace('es\n', 'es\n#define ENDLESS\n') : FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) { console.warn('loom', error); return null; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uRes', 'uDpr', 'uPitch', 'uTime', 'uWeave', 'uOpen', 'uMix', 'uBox', 'uPtr', 'uMask', 'uCalm'].map(n => [n, gl.getUniformLocation(program, n)]));
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  if (paint) return endless({ gl, canvas, program, u, paint, farthest, maxDpr });

  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const s = { w: 0, h: 0, dpr: 1, cols: 0, rows: 0, before: null, now: null, text: '', mix: 1, mixFrom: 0, mixMs: 700, weave: 0, open: 0, calm: 1, box: [0, 1], ptr: { x: -999, y: -999, push: 0, want: 0, tx: 0, ty: 0 }, quality: 1 };
  const [, weight, , family] = font.match(/^(\d+) (\d+)px (.+)$/) || [];

  // Draw the name at one pixel per thread crossing: the largest size that fits, on one line or two.
  function draw(text) {
    const out = new Uint8Array(s.cols * s.rows);
    let top = s.rows, bottom = 0;
    if (text) {
      const area = nameArea(s.w, s.h);
      const W = area.width / s.p, H = area.height / s.p, right = area.right / s.p, y0 = area.top / s.p;
      pen.canvas.width = s.cols; pen.canvas.height = s.rows;
      const measure = (line, size) => { pen.font = `${weight} ${size}px ${family}`; return pen.measureText(line).width; };
      const splits = [[text]];
      const words = text.split(' ');
      for (let i = 1; i < words.length; i++) splits.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
      let best = { size: 0, lines: [text] };
      for (const lines of splits) {
        const widest = Math.max(...lines.map(l => measure(l, 100)));
        const size = Math.min(W / widest * 100, H / (lines.length === 1 ? .92 : 1.86), (area.max || 999) / s.p);
        if (size > best.size * (lines.length > 1 ? 1.12 : 1)) best = { size, lines };
      }
      const { size, lines } = best;
      pen.font = `${weight} ${size}px ${family}`;
      pen.direction = 'rtl'; pen.textAlign = 'right'; pen.textBaseline = 'alphabetic';
      pen.fillStyle = pen.strokeStyle = '#fff'; pen.lineJoin = 'miter'; pen.lineWidth = size * .028;
      const leading = size * .94, block = leading * (lines.length - 1) + size * .74;
      const first = y0 + (H - block) * (area.align ?? .5) + size * .72;
      lines.forEach((line, i) => { pen.strokeText(line, right, first + i * leading); pen.fillText(line, right, first + i * leading); });
      const data = pen.getImageData(0, 0, s.cols, s.rows).data;
      for (let i = 0; i < out.length; i++) { out[i] = data[i * 4 + 3]; if (out[i] > 127) { const r = i / s.cols | 0; if (r < top) top = r; if (r > bottom) bottom = r; } }
    }
    if (bottom >= top) s.box = [top, bottom];
    return out;
  }
  function upload() {
    const rg = new Uint8Array(s.cols * s.rows * 2);
    for (let i = 0; i < s.now.length; i++) { rg[i * 2] = s.before[i]; rg[i * 2 + 1] = s.now[i]; }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, s.cols, s.rows, 0, gl.RG, gl.UNSIGNED_BYTE, rg);
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    s.w = w; s.h = h; s.p = typeof pitch === 'function' ? pitch(w) : pitch;
    s.dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * s.quality;
    canvas.width = Math.round(w * s.dpr); canvas.height = Math.round(h * s.dpr);
    s.cols = Math.ceil(w / s.p) + 2; s.rows = Math.ceil(h / s.p) + 2;
    s.now = draw(s.text); s.before = s.now; s.mix = 1;
    upload();
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function name(text, { ms = 700 } = {}) {
    text = text.replace(/\s+/g, ' ').trim();
    if (text === s.text || !s.now) { s.text = text; return; }
    s.text = text;
    // A new letter finishes the ones before it at once, so the name grows letter by letter however fast it is typed.
    s.before = s.now;
    const old = s.box; s.now = draw(text);
    s.box = text ? [Math.min(old[0], s.box[0]), Math.max(old[1], s.box[1])] : old;
    s.mix = 0; s.mixFrom = performance.now(); s.mixMs = ms;
    upload();
  }
  function render(now) {
    if (!s.w) return;
    if (s.mix < 1) s.mix = Math.min(1, (now - s.mixFrom) / s.mixMs);
    const P = s.ptr;
    P.push += (P.want - P.push) * .07; P.x += (P.tx - P.x) * .14; P.y += (P.ty - P.y) * .14;
    gl.uniform2f(u.uRes, s.w, s.h); gl.uniform1f(u.uDpr, canvas.width / s.w); gl.uniform1f(u.uPitch, s.p);
    gl.uniform1f(u.uTime, now / 1000 % 3600); gl.uniform1f(u.uWeave, s.weave); gl.uniform1f(u.uOpen, s.open);
    gl.uniform1f(u.uMix, s.mix >= 1 ? 2 : s.mix); gl.uniform2f(u.uBox, s.box[0], s.box[1]); gl.uniform1f(u.uCalm, s.calm);
    gl.uniform4f(u.uPtr, P.x, P.y, P.push, Math.max(120, s.w * .11)); gl.uniform1i(u.uMask, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return {
    size, name, render, state: s,
    pointer(x, y) { const P = s.ptr; if (P.want === 0) { P.x = x; P.y = y; } P.tx = x; P.ty = y; P.want = 1; },
    release() { s.ptr.want = 0; },
    slower() { if (s.quality > .55) { s.quality -= .15; size(); return true; } return false; },
    lost: () => gl.isContextLost(),
  };
}

/**
 * The cloth without edges. The caller owns the drawing and the camera, in threads:
 *   paint(pen, { x, y, cols, rows })  draw what lies in that window. One unit is one thread, and the pen is already moved
 *                                     there. Red is what is woven, green what is woven once weaveIn() ends, blue the vat.
 *   farthest(width)                   the thinnest a thread will ever be drawn, in pixels
 *   loom.look(x, y, pitch)            the thread at the top left corner, and how thick a thread is, in pixels
 *   loom.weaveIn(box, ms, done)       weave what is green but not red inside box { x0, y0, x1, y1 }
 *   loom.repaint(box)                 something changed there; without a box, everywhere
 */
function endless({ gl, canvas, program, u, paint, farthest, maxDpr }) {
  const TILE = 256, blank = new Uint8Array(TILE * TILE * 4);
  for (const name of ['uCam', 'uNew']) u[name] = gl.getUniformLocation(program, name);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const pen = document.createElement('canvas').getContext('2d', { alpha: false, willReadFrequently: true });
  pen.canvas.width = pen.canvas.height = TILE;
  const s = { w: 0, h: 0, x: 0, y: 0, p: 4, cols: 0, rows: 0, weave: 0, calm: 1, mix: 1, mixFrom: 0, mixMs: 1, fresh: { x0: 0, y0: 0, x1: 1, y1: 1 }, done: null, quality: 1, ptr: { x: -999, y: -999, push: 0, want: 0, tx: 0, ty: 0 } };
  let held = [];            // which tile of the cloth each part of the mask holds: 'x,y', '~x,y' when it changed since, '' for bare cloth
  const wrap = (v, n) => (v % n + n) % n;
  const slot = (x, y) => wrap(y, s.rows) * s.cols + wrap(x, s.cols);
  const put = (x, y, pixels) => gl.texSubImage2D(gl.TEXTURE_2D, 0, wrap(x, s.cols) * TILE, wrap(y, s.rows) * TILE, TILE, TILE, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    s.w = w; s.h = h;
    s.dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * s.quality;
    canvas.width = Math.round(w * s.dpr); canvas.height = Math.round(h * s.dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    // Room for the farthest view, one tile that is half in, and one more that is painted before it is needed.
    const room = length => Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) / TILE | 0, Math.ceil((length + 90) / farthest(w) / TILE) + 2);
    const cols = room(w), rows = room(h);
    if (cols === s.cols && rows === s.rows) return;
    s.cols = cols; s.rows = rows; held = new Array(cols * rows).fill(null);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols * TILE, rows * TILE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }
  function weaveTile(x, y) {
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = '#000'; pen.fillRect(0, 0, TILE, TILE);
    pen.setTransform(1, 0, 0, 1, -x * TILE, -y * TILE);
    paint(pen, { x: x * TILE, y: y * TILE, cols: TILE, rows: TILE });
    put(x, y, pen.canvas); held[slot(x, y)] = `${x},${y}`;
  }
  // Paint what is in view, nearest to the middle first. What does not fit in this frame is bare cloth for a moment.
  function fill(budget) {
    const t0 = performance.now(), over = 45 / s.p;
    const x0 = Math.floor((s.x - over) / TILE), y0 = Math.floor((s.y - over) / TILE), x1 = Math.floor((s.x + s.w / s.p + over) / TILE), y1 = Math.floor((s.y + s.h / s.p + over) / TILE);
    const missing = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (held[slot(x, y)] !== `${x},${y}`) missing.push([x, y, Math.abs(x - (x0 + x1) / 2) + Math.abs(y - (y0 + y1) / 2)]);
    missing.sort((a, b) => a[2] - b[2]);
    for (const [x, y] of missing) {
      if (performance.now() - t0 < budget) weaveTile(x, y);
      else if (held[slot(x, y)] !== '' && held[slot(x, y)] !== `~${x},${y}`) { put(x, y, blank); held[slot(x, y)] = ''; }
    }
    if (missing.length || x1 - x0 + 3 > s.cols || y1 - y0 + 3 > s.rows) return;
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (held[slot(x, y)] !== `${x},${y}`) { weaveTile(x, y); return; }
  }
  function render(now, budget = 4) {
    if (!s.w) return;
    fill(budget);
    if (s.mix < 1) s.mix = Math.min(1, Math.max(0, now - s.mixFrom) / s.mixMs);
    const P = s.ptr, x = Math.floor(s.x), y = Math.floor(s.y), n = s.fresh;
    P.push += (P.want - P.push) * .07; P.x += (P.tx - P.x) * .14; P.y += (P.ty - P.y) * .14;
    gl.uniform2f(u.uRes, s.w, s.h); gl.uniform1f(u.uDpr, canvas.width / s.w); gl.uniform1f(u.uPitch, s.p);
    gl.uniform1f(u.uTime, now / 1000 % 3600); gl.uniform1f(u.uWeave, s.weave); gl.uniform1f(u.uOpen, 0); gl.uniform1f(u.uCalm, s.calm);
    gl.uniform1f(u.uMix, s.mix >= 1 ? 2 : s.mix); gl.uniform4f(u.uNew, n.x0, n.y0, n.x1, n.y1); gl.uniform4f(u.uCam, x, y, s.x - x, s.y - y);
    gl.uniform4f(u.uPtr, P.x, P.y, P.push, Math.max(120, s.w * .11)); gl.uniform1i(u.uMask, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (s.mix >= 1 && s.done) { const done = s.done; s.done = null; done(); }
  }
  return {
    size, render, state: s,
    look(x, y, p) { s.x = x; s.y = y; s.p = p; },
    weaveIn(box, ms, done) { s.fresh = box; s.mix = 0; s.mixFrom = performance.now(); s.mixMs = ms; s.done = done; },
    repaint(box) {
      held = held.map(name => {
        if (!name || name[0] === '~') return name;
        const [x, y] = name.split(',').map(v => v * TILE);
        return !box || (x < box.x1 && y < box.y1 && x + TILE > box.x0 && y + TILE > box.y0) ? `~${name}` : name;
      });
    },
    pointer(x, y) { const P = s.ptr; if (P.want === 0) { P.x = x; P.y = y; } P.tx = x; P.ty = y; P.want = 1; },
    release() { s.ptr.want = 0; },
    slower() { if (s.quality > .55) { s.quality -= .15; size(); return true; } return false; },
    lost: () => gl.isContextLost(),
  };
}

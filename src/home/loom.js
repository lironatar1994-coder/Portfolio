// The loom: a sheet of white cloth drawn thread by thread on the GPU. A name is woven into it in tekhelet as it is
// typed, and the threads can be pulled out to uncover whatever sits behind the canvas.
// One full-screen fragment shader. No library. All lengths are CSS pixels, y runs down.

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

const vec3 LINEN = vec3(1., 1., 1.);
const vec3 GAP   = vec3(.80, .86, .94);
const vec3 DYE   = vec3(.072, .255, .640);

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

float nameAt(vec2 c){
  ivec2 size = textureSize(uMask, 0);
  ivec2 i = ivec2(c);
  if (i.x < 0 || i.y < 0 || i.x >= size.x || i.y >= size.y) return 0.;
  vec2 m = texelFetch(uMask, i, 0).rg;
  float order = clamp((c.y - uBox.x) / max(1., uBox.y - uBox.x), 0., 1.) * .72 + h2(c) * .2;
  return step(.5, mix(m.r, m.g, step(order, uMix)));
}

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

  vec2 g = folds(px, t) * uCalm;
  vec2 d = px - uPtr.xy;
  float push = uPtr.z * exp(-dot(d, d) / (uPtr.w * uPtr.w));
  vec2 bulge = d / uPtr.w * push;
  vec2 p = px + g * 5. - bulge * 26.;

  float P = uPitch;
  vec2 cell = floor(p / P);
  vec2 f = fract(p / P) - .5;
  float rows = ceil(uRes.y / P);

  float inked = nameAt(cell);
  float over = weftOver(cell, inked);
  float wf = weftThere(cell.y, px.x, rows);
  float wp = warpThere(cell.x, px.y);

  // Neighbours along each thread, so a thread that stays on top for several crossings keeps its height.
  float oL = weftOver(cell - vec2(1., 0.), nameAt(cell - vec2(1., 0.)));
  float oR = weftOver(cell + vec2(1., 0.), nameAt(cell + vec2(1., 0.)));
  float oU = weftOver(cell - vec2(0., 1.), nameAt(cell - vec2(0., 1.)));
  float oD = weftOver(cell + vec2(0., 1.), nameAt(cell + vec2(0., 1.)));

  float aa = 1. / (P * uDpr);
  float slubW = .478 + .03 * h1(cell.y + 7.) + .010 * sin(px.x * .05 + cell.y * 9.);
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
  vec3 dye = DYE * (.86 + lot * .30) + vec3(.0, .02, .05) * lot;
  vec3 cW = mix(LINEN * (.976 + .024 * h1(cell.y + 41.)), dye, inked);
  vec3 cV = mix(LINEN * (.972 + .028 * h1(cell.x + 17.)), dye * .90, inked);

  float shW = mix(.815 + .235 * dW, .50 + .78 * dW, inked) * mix(mix(.935, .80, inked), 1., dipW) * mix(1., .965 + .05 * fibW, .8);
  float shV = mix(.815 + .235 * dV, .50 + .70 * dV, inked) * mix(mix(.935, .80, inked), 1., dipV) * mix(1., .97 + .04 * fibV, .8);
  vec3 H = normalize(L + vec3(0., 0., 1.));
  float gloss = pow(max(0., dot(normalize(nW), H)), 26.) * inked * .30 * dipW;

  vec3 weft = cW * shW + gloss * vec3(.62, .78, 1.);
  vec3 warp = cV * shV;

  float topW = inWeft * mix(over, 1., 1. - inWarp);
  vec3 col = mix(warp, weft, topW);
  float solid = max(inWeft, inWarp);

  // Folds: broad, cool shade in the valleys.
  float fold = dot(g, vec2(-.62, -.78));
  col *= 1. + min(fold, 0.) * .115 + max(fold, 0.) * .035;
  col = mix(col, col * vec3(.90, .95, 1.015), smoothstep(-.1, 1.3, -fold) * .85);

  float ground = 1. - smoothstep(0., .05, uOpen);
  vec3 under = mix(GAP, dye * .55, inked) * (1. + min(fold, 0.) * .12);
  col = mix(under, col, solid);
  float alpha = max(solid, ground);

  // A thread that is still there throws a small shadow on the page behind it.
  if (uOpen > .0001 && alpha < 1.) {
    vec2 s = p - vec2(3., 4.5);
    vec2 sc = floor(s / P); vec2 sf = abs(fract(s / P) - .5);
    float sh = max(weftThere(sc.y, px.x - 3., rows) * step(sf.y, .46), warpThere(sc.x, px.y - 4.5) * step(sf.x, .45));
    float a = sh * .26 * (1. - alpha);
    col = mix(vec3(.03, .08, .18), col, alpha / max(.0001, alpha + a));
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
 */
export function createLoom(canvas, { font = "700 100px 'Miriam Libre'", nameArea, pitch = 6, maxDpr = 1.75 }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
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
    // Freeze whatever is on the cloth right now, so fast typing never jumps.
    if (s.mix < 1) { const seen = new Uint8Array(s.now.length); const cut = s.mix; for (let i = 0; i < seen.length; i++) { const r = i / s.cols | 0; const order = Math.min(1, Math.max(0, (r - s.box[0]) / Math.max(1, s.box[1] - s.box[0]))) * .9; seen[i] = order < cut ? s.now[i] : s.before[i]; } s.before = seen; } else s.before = s.now;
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

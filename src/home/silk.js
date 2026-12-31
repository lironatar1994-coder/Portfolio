// The scarlet thread, grown into silk: one long ribbon that turns in space behind (and, at the edges, in front of) the
// wall of sites. A plain mesh and one light, so it costs far less than a full-screen shader and stays smooth on a phone.
const VERT = `#version 300 es
precision highp float;
in vec2 a;                      // along 0..1, across -1..1
uniform float uT, uAsp, uWide, uLift, uPull;
uniform vec2 uPtr;
out vec3 vN, vP; out vec2 vA;
vec3 at(vec2 q){
  float u = q.x, v = q.y, t = uT;
  float x = mix(1.28, -1.28, u) * uAsp;
  float s = u * 6.2831;
  // the road the ribbon takes: down from the right, under the middle, and up again on the left
  vec3 c = vec3(x, mix(.74, -.46, smoothstep(.02, .92, u)) + .15 * sin(s * .95 + 2.6 + t * .15) + .09 * sin(s * 1.8 - t * .19), mix(.55, -.62, smoothstep(.1, .95, u)) + .16 * sin(s * 1.3 + t * .17));
  c.y += uLift;
  float turn = 1.05 * sin(s * .8 + 1.9 + t * .16) + .55 * sin(s * 1.9 - t * .21) + .25;
  vec3 w = vec3(.16 * sin(s * 1.3 + t * .1), cos(turn), sin(turn));
  float wide = uWide * (.82 + .24 * sin(s * 1.25 + .7));
  // folds run along the cloth, and slide slowly
  float f = .070 * sin(v * 5.2 + s * 1.6 + t * .34) + .021 * sin(v * 10.5 - s * 2.6 + t * .27) + .004 * sin(v * 19. + s * 5.1 - t * .5);
  f *= .55 + .45 * sin(s * .9 + 2.2);
  vec3 p = c + w * v * wide + vec3(.25, -w.z, w.y) * f;
  // the hand of the visitor pushes it aside
  vec2 d = p.xy - uPtr; float near = exp(-dot(d, d) * 7.);
  p.z -= near * .30 * uPull; p.xy += d * near * .55 * uPull;
  p.y += .03 * sin(x * 3. + t * .6);
  return p;
}
void main(){
  vec3 p = at(a), du = at(a + vec2(.004, 0.)) - p, dv = at(a + vec2(0., .02)) - p;
  vN = cross(dv, du); vP = p; vA = a;
  float far = 1. / (1. + p.z * .34 + .34);
  gl_Position = vec4(p.x / uAsp * far * 1.34, p.y * far * 1.34, clamp(p.z * .4, -.99, .99), 1.);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec3 vN, vP; in vec2 vA;
uniform float uSide, uFade;
out vec4 o;
void main(){
  // The front canvas holds only the end that comes over the wall, and slips into the shadow of the wall where it begins.
  float near = uSide > .5 ? smoothstep(.70, .77, vA.x + .02 * sin(vA.y * 4.)) : 1.;
  if (near < .01) discard;
  vec3 n = normalize(vN); if (n.z > 0.) n = -n; n.z = -n.z; n.xy = -n.xy;
  vec3 key = normalize(vec3(.50, .78, .46)), kick = normalize(vec3(-.86, -.12, .42));
  float d = max(dot(n, key), 0.), wrap = .5 + .5 * dot(n, key);
  vec3 h = normalize(key + vec3(0., 0., 1.)), h2 = normalize(kick + vec3(0., 0., 1.));
  float sheen = pow(max(dot(n, h), 0.), 16.), line = pow(max(dot(n, h), 0.), 90.);
  float cool = pow(max(dot(n, h2), 0.), 22.), edge = pow(1. - abs(n.z), 3.);
  vec3 c = mix(vec3(.030, .000, .003), vec3(.40, .004, .010), wrap * wrap);
  c += vec3(.66, .020, .014) * d * d;
  c += vec3(1., .22, .13) * sheen * .52 + vec3(1., .74, .62) * line * .42 * smoothstep(.12, .5, abs(n.z));
  c += vec3(.34, .30, .52) * cool * .13 + vec3(.42, .01, .02) * edge * .12;
  // the weave shows only where the cloth is close enough to be read
  float w = vA.y * 210., fw = fwidth(w);
  c *= 1. - .10 * (.5 + .5 * sin(w * 6.2831)) * smoothstep(.45, .12, fw);
  c *= 1. - .55 * smoothstep(.2, 1.3, vP.z);
  c *= mix(.55, 1., smoothstep(1., .965, abs(vA.y)));
  c = c / (1. + c * .16);
  o = vec4(pow(c * mix(.25, 1., near), vec3(.4545)), 1.) * uFade * near;
}`;

/** Draws the ribbon on `back`, and the end of it that comes over the wall on `front` (may be null). */
function engine(back, front, small) {
  const views = [[back, front ? 0 : -1], [front, 1]].filter(([c]) => c).map(([canvas, side]) => {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program);
    // The driver compiles on the side. Asking for anything before it is done would hold up the whole page.
    const ext = gl.getExtension('KHR_parallel_shader_compile'), view = { canvas, gl, side, ready: false };
    view.finish = () => {
      if (ext && !gl.getProgramParameter(program, ext.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('silk', gl.getProgramInfoLog(program)); view.finish = () => false; return false; }
      const U = small ? 150 : 260, V = small ? 26 : 44, points = new Float32Array((U + 1) * (V + 1) * 2), index = new Uint16Array(U * V * 6);
      for (let i = 0, k = 0; i <= U; i++) for (let j = 0; j <= V; j++) { points[k++] = i / U; points[k++] = j / V * 2 - 1; }
      for (let i = 0, k = 0; i < U; i++) for (let j = 0; j < V; j++) { const p = i * (V + 1) + j; index[k++] = p; index[k++] = p + 1; index[k++] = p + V + 1; index[k++] = p + 1; index[k++] = p + V + 2; index[k++] = p + V + 1; }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
      gl.useProgram(program); const a = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
      const u = Object.fromEntries(['uT', 'uAsp', 'uWide', 'uLift', 'uPull', 'uPtr', 'uSide', 'uFade'].map(n => [n, gl.getUniformLocation(program, n)]));
      Object.assign(view, { u, n: index.length, ready: true }); gl.viewport(0, 0, canvas.width, canvas.height);
      return true;
    };
    return view;
  });
  if (!views[0]) return null;
  let W = 1, H = 1, ratio = 1, px = 9, py = 9, pull = 0, want = 0;
  const fit = () => { for (const v of views) if (v) { v.canvas.width = Math.round(W * ratio); v.canvas.height = Math.round(H * ratio); v.gl.viewport(0, 0, v.canvas.width, v.canvas.height); } };
  const api = {
    fade: 0, lift: 0,
    size(w, h, dpr) { W = w || 1; H = h || 1; ratio = Math.min(dpr || 1, small ? 1.5 : 1.6); fit(); },
    slower() { ratio *= .7; fit(); },
    pointer(x, y) { px = (x / W * 2 - 1) * W / H * .9; py = (1 - y / H * 2) * .9; want = 1; },
    release() { want = 0; },
    render(now) {
      pull += (want - pull) * .05;
      for (const v of views) if (v && (v.ready || v.finish())) {
        const { gl, u } = v;
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform1f(u.uT, now / 1000 + 40); gl.uniform1f(u.uAsp, W / H); gl.uniform1f(u.uWide, .40); gl.uniform1f(u.uLift, api.lift);
        gl.uniform1f(u.uPull, pull); gl.uniform2f(u.uPtr, px, py); gl.uniform1f(u.uSide, v.side); gl.uniform1f(u.uFade, api.fade);
        gl.drawElements(gl.TRIANGLES, v.n, gl.UNSIGNED_SHORT, 0);
      }
      return views[0].ready;
    },
  };
  return api;
}

/** Runs the ribbon by itself: the page only says where it should be (near: how far into the site we are) and when to rest. */
function reel(silk, small) {
  let on = false, near = 0, born = 0, last = 0, slow = 0, count = 0, odd = false;
  const soft = t => t * t * (3 - 2 * t), clamp = v => Math.min(1, Math.max(0, v));
  const step = now => {
    if (!on) return;
    requestAnimationFrame(step);
    if (small && (odd = !odd)) return;                                 // a phone draws every second frame: the cloth is slow, and the battery lasts
    silk.fade = born ? soft(clamp((now - born) / 1500)) * (1 - clamp(near * 1.7)) : 0; silk.lift = near * .5;
    if (silk.render(now) && !born) born = now;
    // a slow machine gets fewer pixels, never fewer frames
    const dt = now - last; last = now;
    if (dt < 250) { slow = slow * .92 + dt * .08; if (slow > (small ? 46 : 30) && ++count > 60) { slow = 16; count = 0; silk.slower(); } }
  };
  return { to(value, run) { near = value; if (run && !on) { on = true; last = performance.now(); requestAnimationFrame(step); } on = run; } };
}

// In its own thread this file is the whole program; on a page it is a module that starts that thread.
if (typeof document === 'undefined') {
  let silk = null, film = null;
  onmessage = ({ data }) => {
    if (data.back) { silk = engine(data.back, data.front, data.small); if (!silk) return; film = reel(silk, data.small); }
    if (!silk) return;
    if (data.size) silk.size(...data.size);
    if (data.pointer) silk.pointer(...data.pointer); else if (data.release) silk.release();
    if ('near' in data) film.to(data.near, data.on);
  };
}

export function createSilk(back, front) {
  const small = innerWidth < 900, size = () => [back.clientWidth, back.clientHeight, devicePixelRatio];
  let send;
  try {
    const worker = new Worker(import.meta.url, { type: 'module' }), a = back.transferControlToOffscreen(), b = front?.transferControlToOffscreen() || null;
    worker.postMessage({ back: a, front: b, small, size: size() }, b ? [a, b] : [a]); send = data => worker.postMessage(data);
  } catch {
    // an older browser: the same ribbon on the page itself
    const silk = engine(back, front, small); if (!silk) return null;
    const film = reel(silk, small); silk.size(...size());
    send = data => { if (data.size) silk.size(...data.size); if (data.pointer) silk.pointer(...data.pointer); else if (data.release) silk.release(); if ('near' in data) film.to(data.near, data.on); };
  }
  let told = '';
  return {
    size() { send({ size: size() }); },
    pointer(x, y) { send({ pointer: [x, y] }); }, release() { send({ release: true }); },
    to(near, on) { const key = `${near.toFixed(3)}|${on}`; if (key !== told) { told = key; send({ near, on }); } },
  };
}

// The rope the logo is written with, and the weaving of the visitor's site. The line they write on runs to the edge of the
// screen, turns down and becomes the L: one rope from their caret to the end of the s. Every key pulls on it. When the
// trade is chosen its free end leaves the letters, lays the frame of the card, and goes back and forth over it along the
// real lines of the real site underneath, dyeing one band of it with every pass, while the letters run out after it.
// Drawn with WebGL: a ribbon a few pixels wide, rounded and twisted in the shader, so a frame costs next to nothing.
import { logoRope, trace } from './logo.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const KEYS = 6, BANDS = 12, HANG = 60, PITCH = 1.02;                             // how far one strand goes along the rope, in halves of its thickness

/* ---------- colours ---------- */
const reader = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d', { willReadFrequently: true });
const rgb = c => { reader.fillStyle = '#000'; reader.fillStyle = c; const v = reader.fillStyle; return v[0] === '#' ? [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255) : (v.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(n => n / 255); };
const lum = ([r, g, b]) => .25 * r + .62 * g + .13 * b;
const DYE = rgb?.call && reader ? [[.88, .12, .115], [.90, .145, .13], [.78, .075, .09]] : [];
const SCARLET = { strands: DYE, glow: [1, .2, .14], cloth: [[.55, .04, .07], [.9, .15, .12], [.3, .02, .04]] };
/** The rope of a trade: the most vivid of its three colours, in one clean dye, as the scarlet one is. Its other colours are in the cloth. Dark colours are lifted, so they show on the dark stage. */
export function dyeOf(wall, ink, accent) {
  const all = [accent, wall, ink].map(rgb), spread = c => Math.max(...c) - Math.min(...c), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const lit = c => { const l = lum(c), up = l > .28 ? 1 : .3 / Math.max(.035, l); return c.map(v => clamp(v * Math.min(up, 3.4) + (up > 1 ? .035 : 0))); }, vivid = c => spread(c) * (.35 + Math.max(...c)) + lum(c) * .12;
  const [first, ...rest] = all.map(lit).sort((a, b) => vivid(b) - vivid(a)), other = rest.find(c => spread(c) > .2 && far(c, first) > .3) || first.map(v => v * .52);
  return { strands: [first, first.map(v => Math.min(1, v * 1.04 + .01)), first.map(v => v * .84)], glow: first.map((v, i) => mix(v, SCARLET.glow[i], .2)), cloth: [all[1], first, other] };
}

/* ---------- shaders ---------- */
const ROPE_V = `#version 300 es
precision highp float;
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec3 a2;
uniform vec2 uRes; uniform float uT,uPad,uSway,uShift,uTwist; uniform vec4 uKey[${KEYS}]; uniform vec4 uHand;
uniform float uSmall; out vec4 vA; out vec2 vN; out float vG;
void main(){
  float s=a1.x,w=a1.y,off=uSway*(sin(s*.011+uT*1.5)*1.5+sin(s*.027-uT*1.1)*.7),g=0.;
  for(int i=0;i<${KEYS};i++){ float d=s-uKey[i].x,e=exp(-d*d/(uKey[i].z*uKey[i].z)); off+=uKey[i].y*e*sin(d*.06); g+=e*uKey[i].w; }
  vec2 p=a0.xy+a0.zw*off*a2.y; p.y+=uShift*a2.x;
  vec2 h=p-uHand.xy; float f=exp(-dot(h,h)/(uHand.w*uHand.w))*uHand.z*a2.y; p+=h/(length(h)+1.)*f*14.; g+=f*.35;
  float wide=w*(1.+g*.1)+uPad; if(uSmall<=0.) p+=a0.zw*a1.w*min(wide,a2.z);                      // on the inside of a tight bend the rope is squeezed, not folded
  vA=vec4(s,a1.w*wide,w*(1.+g*.1),a1.z+uTwist*a2.y); vN=a0.zw; vG=g;
  gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); gl_PointSize=uSmall>0.?(w+uPad)*2./uSmall:1.;
}`;
const ROPE_F = `#version 300 es
precision highp float;
in vec4 vA; in vec2 vN; in float vG; out vec4 o;
uniform vec2 uEnds,uLa; uniform float uFrom,uTo,uFront,uGlint,uPx; uniform vec3 uOld[3],uNew[3]; uniform vec2 uBone;
void main(){
  float s=vA.x,w=vA.z,v=vA.y/w,av=abs(v),dyed=smoothstep(uFront,uFront-110.,s)*smoothstep(uFrom,uFrom+70.,s)*smoothstep(uTo+360.,uTo,s),toHead=uEnds.y-s,toTail=s-uEnds.x;
  if(toHead<-w||toTail<-w) discard;
  float shine=exp(-pow((s-uGlint)/(70.+w*3.),2.));
  // round ends
  float cap=max(max(1.-toHead/w,1.-toTail/w),0.),r=length(vec2(v,cap)),aa=1.2*uPx/w;
  float body=1.-smoothstep(1.-aa,1.+aa*.2,r),edge=(1.-smoothstep(1.,1.+2.6*uPx/w+.04,r))*.72;
  if(edge<.004&&body<.004) discard;
  float c=clamp(v,-1.,1.),z=sqrt(1.-c*c),thick=smoothstep(2.2,6.5,w);
  float q=vA.w+asin(c)*.78,id=mod(floor(q),3.),st=fract(q)*2.-1.,soft=clamp(fwidth(vA.w)*3.,.02,.5),sz=sqrt(max(0.,1.-st*st));
  vec3 a=id<.5?uOld[0]:id<1.5?uOld[1]:uOld[2],b=id<.5?uNew[0]:id<1.5?uNew[1]:uNew[2]; float la=smoothstep(uLa.x-24.,uLa.x+24.,s)*smoothstep(uLa.y+24.,uLa.y-24.,s); vec3 bone=vec3(1.,.90,.80)*(id<.5?1.:id<1.5?1.03:.90);
  a=mix(a,bone,la*uBone.x); b=mix(b,bone,la*uBone.y); vec3 base=mix(a,b,dyed);
  base=mix(mix(mix(mix(uOld[0],vec3(1.,.27,.21),.45),bone,la*uBone.x),uNew[0],dyed*.8),base,thick);
  vec2 t=normalize(vec2(vN.y,-vN.x)-vN*.62);                                                    // across the strands, which lie at a slant
  vec3 n=normalize(vec3(vN*c*.95-t*st*(1.-smoothstep(1.-soft,1.,abs(st)))*.78*thick,z*mix(1.,sz,.75*thick)+.12)),L=normalize(vec3(-.42,-.78,.55));
  float lit=max(dot(n,L),0.),groove=mix(1.,smoothstep(0.,.55,sz),thick*.85),fibre=1.+thick*(.10*sin(st*13.+c*3.+id*2.)+.05*sin(st*29.+s*.9));
  vec3 col=base*(.22+1.02*lit)*mix(.3,1.,groove)*fibre;
  col+=mix(base,vec3(.95,.16,.10),la*.75*max(uBone.x*(1.-dyed),uBone.y*dyed))*.26*max(dot(n,vec3(.35,.8,.2)),0.);                                           // light that comes back from the floor
  float sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),22.);
  col+=mix(base,vec3(1.,.9,.86),.62)*sp*(.34+shine*.9+vG*.3)*groove;
  col+=base*(shine*.55+vG*.38)*(.35+z*.65);
  col*=mix(1.,.55,smoothstep(.72,1.,r));
  col=mix(base*(1.06+shine*.5+vG*.3),col,.3+.7*thick);                                       // a thin thread is a line of light, like the one they write on
  float alpha=max(body,edge); o=vec4(mix(vec3(.05,.01,.015),col,body/max(alpha,.001))*alpha,alpha);
}`;
// The glow: soft round dots along the rope, the brightest one wins. So it is the true distance to the rope, without seams.
// Drawn into a buffer a few times smaller than the screen and stretched over it.
const GLOW_F = `#version 300 es
precision highp float;
in vec4 vA; in vec2 vN; in float vG; out vec4 o;
uniform vec2 uEnds,uLa,uBone; uniform float uFrom,uTo,uFront,uGlint,uLit,uPad; uniform vec3 uGlowOld,uGlowNew;
void main(){
  float s=vA.x,w=vA.z,toHead=uEnds.y-s,toTail=s-uEnds.x; if(toHead<0.||toTail<0.) discard;
  float r=length(gl_PointCoord*2.-1.)*(w+uPad),d=max(r-w,0.); if(r>w+uPad) discard;
  float g=(exp(-d/(uPad*.10))*.34+exp(-d/(uPad*.30))*.30)*(1.-smoothstep(.5,1.,r/(w+uPad)));
  g*=(.4+.6*smoothstep(1.5,8.,w))*uLit*(1.+vG*1.2+exp(-pow((s-uGlint)/(70.+w*3.),2.))*.6+1.3*exp(-toHead/110.)*step(toHead,500.));
  float la=smoothstep(uLa.x-24.,uLa.x+24.,s)*smoothstep(uLa.y+24.,uLa.y-24.,s); vec3 bone=vec3(1.,.47,.38);
  o=vec4(mix(mix(uGlowOld,bone,la*uBone.x),mix(uGlowNew,bone,la*uBone.y),smoothstep(uFront,uFront-110.,s)*smoothstep(uFrom,uFrom+70.,s)*smoothstep(uTo+360.,uTo,s))*g*(1.-.35*la*uBone.x),g);
}`;
const OVER_F = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o; uniform vec4 uRect; uniform sampler2D uTex;
void main(){ vec2 q=vP/uRect.zw; vec4 g=texture(uTex,vec2(q.x,1.-q.y)); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(max(g.rgb+n/255.*step(.002,g.a),0.),g.a*.3); }`;
const QUAD_V = `#version 300 es
precision highp float;
uniform vec4 uRect; uniform vec2 uRes; out vec2 vP;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vP=c*uRect.zw; vec2 p=uRect.xy+vP; gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); }`;
// The card: the bare stage with the warp strung over it, then cloth in the colours of the trade, then the site itself.
const CLOTH_F = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o;
uniform vec4 uRect; uniform float uHead,uRound,uStrung,uRun,uSince,uT; uniform int uN; uniform vec4 uBand[${BANDS}]; uniform vec3 uCloth[3]; uniform vec3 uGlow;
float luck(float n){ return fract(sin(n*127.1+311.7)*43758.5453); }
void main(){
  vec2 h=uRect.zw*.5,c=abs(vP-h)-h+uRound; float box=length(max(c,0.))+min(max(c.x,c.y),0.)-uRound; if(box>.5) discard;
  float age=-1e5; for(int i=0;i<uN;i++){ vec4 b=uBand[i]; if(vP.y>=b.x&&vP.y<b.y) age=uHead-(b.z+(b.w>0.?vP.x:uRect.z-vP.x)); }
  float row=floor(vP.y/4.),rr=luck(row),col=floor(vP.x/8.),tx=fract(vP.x/8.)*2.-1.,ty=fract(vP.y/4.)*2.-1.;
  age=(age-rr*rr*190.*uRun)/uRun; float since=uSince/uRun;
  vec3 night=vec3(.047,.024,.027);
  float string=smoothstep(.8,0.,abs(tx)*1.6)*smoothstep(0.,1.,uStrung*1.6-luck(col)*.6)*step(vP.y,uRect.w*clamp(uStrung*1.8-luck(col+9.)*.5,0.,1.));
  if(age<0.){ float warm=exp(age/120.); o=vec4(night+uGlow*string*(.10+.5*warm)+uGlow*warm*.05,1.); return; }
  float over=mod(row+col,2.),round=sqrt(1.-ty*ty*.94),pick=luck(row*1.7+3.);
  vec3 weft=pick<.62?uCloth[0]:pick<.84?uCloth[1]:uCloth[2];
  vec3 cloth=mix(weft*(.42+.72*round),uCloth[1]*(.35+.6*sqrt(1.-tx*tx)),(1.-over)*.34);
  cloth+=uGlow*.9*exp(-age/46.)+vec3(1.,.85,.8)*exp(-age/12.)*.55;
  float sheen=exp(-pow(fract((vP.x*.6+vP.y)/1400.-uT*.55)*6.-3.,2.)); cloth*=1.+sheen*.2*smoothstep(300.,700.,age);                     // light goes over it while it waits
  float leave=200.+luck(row*3.3)*420.,a=1.-smoothstep(leave,leave+210.,min(age,since));
  if(a<.003) discard;
  o=vec4(cloth*a,a);
}`;
const SPARK_F = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o; uniform vec4 uRect; uniform vec3 uGlow; uniform float uLit;
void main(){ float r=length(vP/uRect.zw-.5)*2.; if(r>1.) discard; float a=exp(-r*r*70.)*1.1+exp(-r*9.)*.5+exp(-r*3.6)*.12; a*=uLit*(1.-smoothstep(.6,1.,r)); o=vec4(mix(uGlow,vec3(1.,.96,.93),exp(-r*r*40.))*a,a*.3); }`;

function program(gl, vertex, fragment) {
  const p = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getShaderInfoLog(gl.getAttachedShaders(p)[1]));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name.replace('[0]', '')] = gl.getUniformLocation(p, name); }
  return { p, u };
}

/* ---------- the rope itself ---------- */
export function createRope(theatre, { logo, canvas }) {
  let gl = null; try { gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch { /* the still picture stays */ }
  if (!gl) return null;
  let rope, glow, over, cloth, spark; try { rope = program(gl, ROPE_V, ROPE_F); glow = program(gl, ROPE_V, GLOW_F); over = program(gl, QUAD_V, OVER_F); cloth = program(gl, QUAD_V, CLOTH_F); spark = program(gl, QUAD_V, SPARK_F); } catch (error) { console.warn(error); return null; }
  const vao = gl.createVertexArray(), dots = gl.createVertexArray(), none = gl.createVertexArray(), buffer = gl.createBuffer(), soft = gl.createTexture(), into = gl.createFramebuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  // the same numbers twice: both edges of the ribbon, and one dot for every second point of it
  for (const [list, stride] of [[vao, 44], [dots, 176]]) { gl.bindVertexArray(list); for (const [i, size, at] of [[0, 4, 0], [1, 4, 16], [2, 3, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, at); } }
  gl.bindTexture(gl.TEXTURE_2D, soft); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  let W = 0, H = 0, less = 4, gw = 0, gh = 0, ratio = 1, scale = 1, small = true, box = { x: 0, y: 0 }, shape = null, pts = [], count = 0, long = 0, first = 0;
  let live = false, lost = false, visible = true, looping = false, last = 0, born = 0, odd = false;
  let shift = 0, drop = 0, speed = 0, lift = 0, twist = 0, front = 1e6, old = SCARLET, now = SCARLET, keys = Array.from({ length: KEYS }, () => ({ s: 1e6, a: 0, g: 0 })), turn = 0;
  let hand = { x: -999, y: -999, k: 0, to: 0 }, glint = -999, ends = [-1e6, 1e6], job = null, writing = null;
  let pose = 0, rise = 0, hung = 0;                                     // 1: it hangs from the line they write on. 0: the first screen, higher up, from above. rise: how much higher
  const wire = { y: 0, left: 0 };                                       // where the line of the page ends and the rope begins

  /* ---------- laying it out ---------- */
  /** Points to a ribbon. Every point: x, y, half thickness, does it move with the logo, does it sway. s0: the length at the first one. */
  function load(list, s0, part = list.length) {
    const all = list.length, n = part, data = new Float32Array(n * 22); let s = s0, tw = 0;
    for (let i = 0; i < n; i++) {
      const p = list[i], a = list[Math.max(0, i - 1)], b = list[Math.min(all - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      if (i) { const far = Math.hypot(p[0] - a[0], p[1] - a[1]); s += far; tw += far / (PITCH * Math.max(3, p[2])); }
      p[5] = s;
      const q = list[Math.max(0, i - 3)], z = list[Math.min(all - 1, i + 3)], ux = p[0] - q[0], uy = p[1] - q[1], vx = z[0] - p[0], vy = z[1] - p[1], la = Math.hypot(ux, uy), lb = Math.hypot(vx, vy), bend = la && lb ? (ux * vy - uy * vx) / (la * lb) : 0, round = Math.abs(bend) > .02 ? (la + lb) / 2 / Math.abs(Math.asin(clamp(bend, -1, 1))) : 1e4;
      for (const side of [0, 1]) data.set([p[0], p[1], nx, ny, s, p[2], tw, side ? 1 : -1, p[3], p[4], (side ? bend > 0 : bend < 0) ? Math.max(1.5, round * .97) : 1e4], (i * 2 + side) * 11);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); if (part < all) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); first = s0; return s; }
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); pts = list; count = n * 2; first = s0; return s;
  }
  /** Equal steps along a path, as points of the rope. */
  const along = (d, r, step, k = 0, flex = 0) => { const raw = trace(d), out = []; let rest = 0; for (let i = 1; i < raw.length; i++) { const [x, y] = raw[i - 1], [X, Y] = raw[i], far = Math.hypot(X - x, Y - y); for (let t = rest; t < far; t += step) out.push([x + (X - x) * t / far, y + (Y - y) * t / far, r, k, flex]); rest = far ? (step - (far - rest) % step) % step : rest; } out.push([...raw.at(-1), r, k, flex]); return out; };
  /** The same number of points on any path, so one can turn into another. */
  const even = d => { const raw = trace(d), at = [0]; for (let i = 1; i < raw.length; i++) at.push(at[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); let i = 0; return Array.from({ length: HANG }, (_, n) => { const d = at.at(-1) * n / (HANG - 1); while (i < raw.length - 2 && at[i + 1] < d) i++; const f = (d - at[i]) / (at[i + 1] - at[i] || 1); return [mix(raw[i][0], raw[i + 1][0], f), mix(raw[i][1], raw[i + 1][1], f)]; }); };
  /** Only the thread the logo hangs from has changed. */
  function rehang() { const [fall] = letters(); for (let i = 0; i < hung; i++) pts[i] = fall[i]; drop = measureLong(fall) + Math.hypot(pts[hung][0] - fall.at(-1)[0], pts[hung][1] - fall.at(-1)[1]); load(pts, -drop, hung); }
  const measureLong = list => list.reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - list[i - 1][0], p[1] - list[i - 1][1]) : 0, 0);

  function letters() {
    const k = scale, top = box.y, x = box.x + shape.stem * k, r = shape.thin * k * .56, R = small ? 26 : 40, y = wire.y;
    // from the end of the written line: round the corner and down to the L
    const end = top + shape.points[0][1] * k, low = even(`M${x + R} ${y}Q${x} ${y} ${x} ${y + R}V${end}`), up = end + rise;
    // and on the first screen: straight down from above on a phone, in from the side under the menu on a large screen
    const high = pose === 1 ? low : even(small ? `M${x} -30V${up}` : `M-30 ${up - 52}H${x - 40}Q${x} ${up - 52} ${x} ${up - 12}V${up}`);
    const fall = low.map(([a, b], i) => { const u = i / (HANG - 1), t = clamp((b - y) / Math.max(1, top - y)), w = mix(u, t, pose); return [mix(high[i][0], a, pose), mix(high[i][1] - rise * u, b, pose), r, w, t * pose]; });
    hung = HANG; return [fall, shape.points.map(([px, py, pr]) => [box.x + px * k, top + py * k, pr * k, 1, 1])];
  }
  function layout() {
    if (lost) return;
    const pic = [...logo.querySelectorAll('svg')].find(s => s.getBoundingClientRect().width > 0), base = theatre.getBoundingClientRect(); if (!pic) return;
    const r = pic.getBoundingClientRect(), pen = theatre.querySelector('.pen').getBoundingClientRect();
    W = theatre.clientWidth; H = theatre.clientHeight; small = W < 900; ratio = clamp(devicePixelRatio || 1, 1.5, small ? 2 : 1.6);                              // never below one and a half, or the strands have steps on a plain screen
    const cw = Math.round(W * ratio), ch = Math.round(H * ratio); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; less = small ? 4 : 6; gw = Math.ceil(W / less); gh = Math.ceil(H / less); gl.bindTexture(gl.TEXTURE_2D, soft); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, soft, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    const kind = pic.classList.contains('logo-wide') ? 'wide' : 'tall'; if (shape?.kind !== kind) shape = { kind, ...logoRope(kind, kind === 'wide' ? 3.4 : 2.2) };
    const sheet = getComputedStyle(logo), lift0 = parseFloat(sheet.getPropertyValue('--lifted')) || 0;
    scale = r.width / shape.w; rise = lift0; box = { x: r.left - base.left, y: r.top - base.top - rise * (1 - pose) }; wire.y = pen.top - base.top + pen.height / 2;
    const [fall, word] = letters(); drop = measureLong(fall);
    if (job) { job.lay(); } else { long = load([...fall, ...word], -drop); }
    shape.end = measureLong(word); draw(performance.now());
  }

  /* ---------- one frame ---------- */
  function draw(time) {
    if (lost || !count) return;
    const t = time / 1000, px = 1 / ratio, c3 = list => list.flat();
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND);
    if (job) {
      const { u } = cloth, f = job.frame; gl.useProgram(cloth.p); gl.bindVertexArray(none); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(u.uRes, W, H); gl.uniform4f(u.uRect, f.x - 1, f.y - 1, f.w + 2, f.h + 2); gl.uniform1f(u.uHead, job.clock); gl.uniform1f(u.uSince, job.since); gl.uniform1f(u.uT, t); gl.uniform1f(u.uRound, f.r); gl.uniform1f(u.uStrung, job.strung); gl.uniform1f(u.uRun, job.run); gl.uniform1i(u.uN, job.bands.length);
      gl.uniform4fv(u.uBand, c3(job.bands)); gl.uniform3fv(u.uCloth, c3(now.cloth)); gl.uniform3fv(u.uGlow, now.glow); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    const calm = clamp((time - born) / 1400), shown = !job?.dark;
    const dress = ({ p, u }) => {
      gl.useProgram(p); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uT, t); gl.uniform1f(u.uSway, calm * (small ? .75 : 1)); gl.uniform1f(u.uShift, shift + lift + rise * (1 - pose)); gl.uniform1f(u.uTwist, 0);
      gl.uniform4fv(u.uKey, keys.flatMap(k => [k.s, k.a, small ? 74 : 120, k.g])); gl.uniform4f(u.uHand, hand.x, hand.y, hand.k, small ? 70 : 130);
      gl.uniform2f(u.uEnds, ends[0], ends[1]); gl.uniform1f(u.uFront, front); gl.uniform1f(u.uFrom, -drop); gl.uniform1f(u.uTo, job ? job.red : 1e7); gl.uniform1f(u.uGlint, glint); gl.uniform2f(u.uLa, 0, shape.la * scale); gl.uniform2f(u.uBone, old === SCARLET ? 1 : 0, now === SCARLET ? 1 : 0);
    };
    if (shown) {
      dress(glow); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, gw, gh); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindVertexArray(dots); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform1f(glow.u.uPad, small ? 76 : 120); gl.uniform1f(glow.u.uSmall, less); gl.uniform1f(glow.u.uLit, (1 + .12 * Math.sin(t * 1.3) * calm) * (job ? job.lit : 1)); gl.uniform3fv(glow.u.uGlowOld, old.glow); gl.uniform3fv(glow.u.uGlowNew, now.glow); gl.drawArrays(gl.POINTS, 0, count >> 2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(over.p); gl.bindVertexArray(none); gl.uniform2f(over.u.uRes, W, H); gl.uniform4f(over.u.uRect, 0, 0, W, H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      dress(rope); gl.bindVertexArray(vao); gl.uniform1f(rope.u.uPx, px); gl.uniform1f(rope.u.uPad, 3); gl.uniform1f(rope.u.uSmall, 0); gl.uniform3fv(rope.u.uOld, c3(old.strands)); gl.uniform3fv(rope.u.uNew, c3(now.strands)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);
    }
    const tip = !shown ? null : (job && job.head < job.end) || writing ? at(ends[1]) : null;
    if (tip) { const size = small ? 190 : 300; gl.useProgram(spark.p); gl.bindVertexArray(none); gl.uniform2f(spark.u.uRes, W, H); gl.uniform4f(spark.u.uRect, tip[0] - size / 2, tip[1] - size / 2 + (tip[3] ? shift + rise * (1 - pose) : 0), size, size); gl.uniform3fv(spark.u.uGlow, now.glow); gl.uniform1f(spark.u.uLit, 1); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  /** The point of the rope at a length. */
  function at(s) { let a = 0, b = pts.length - 1; if (s <= pts[0][5]) return pts[0]; if (s >= pts[b][5]) return pts[b]; while (b - a > 1) { const m = (a + b) >> 1; pts[m][5] <= s ? a = m : b = m; } return pts[a]; }

  function tick(time) {
    if (!visible || document.hidden || lost || !live) { looping = false; return; }
    requestAnimationFrame(tick);
    const dt = Math.min(.25, (time - last) / 1000), busy = time - stirred < 200 || job || writing || front < long || Math.abs(speed) > 1 || Math.abs(target - shift) > .3 || hand.k > .01 || keys.some(k => k.a > .05);
    if (!busy && small && (odd = !odd)) return;                         // at rest a phone draws every second frame
    last = time; step(dt, time); draw(time);
  }
  let target = 0, stirred = 0;
  function step(dt, time) {
    for (const k of keys) if (k.a > .02) { k.s += dt * (small ? 2300 : 3900); k.a *= Math.exp(-dt * 1.5); k.g *= Math.exp(-dt * 1.7); if (k.s > shape.end + 200) k.a = k.g = 0; }
    speed += (-lift * 210 - speed * 11) * dt; lift += speed * dt;
    shift += (target - shift) * (1 - Math.exp(-dt * 9)); hand.k += (hand.to - hand.k) * (1 - Math.exp(-dt * 8)); hand.to *= Math.exp(-dt * 2.2);
    if (front < 1e5) front += dt * (small ? 3300 : 5600);
    const wave = (time - born) / 1000 % 5.6; glint = mix(-120, shape.end + 160, clamp(wave / 3.1)); if (wave > 3.1) glint = -9999;
    if (writing) { writing.t += dt; const p = clamp(writing.t / writing.ms * 1000); ends[1] = mix(-drop, shape.end, 1 - (1 - p) ** 2.4); if (p === 1) { ends[1] = 1e6; writing = null; } }
    job?.step(dt);
  }
  const loop = () => { if (!looping && visible && !document.hidden && live && !lost) { looping = true; last = performance.now(); requestAnimationFrame(tick); } };

  /* ---------- the weaving ---------- */
  /**
   * plan() measures the page and returns { pen, frame, stops, button, caret, parts }, all in pixels of the stage.
   * The path after the letters: a way out, three sides of the frame, the passes from the top down, the button, and up to
   * the end of the name, where the rope stands as a caret and is gone. The cloth is woven at once. It turns into the site
   * as soon as the pictures are here, and the rope does not leave the card before that.
   */
  function weave(plan, arrived, { onWoven = () => {} } = {}) {
    return new Promise(done => {
      let here = false; arrived.then(() => { here = true; });
      const thick = small ? 3.7 : 5.4; let t = 0, woven = false, over = 0, extra = 0, places = null, parts = [], most = 1;
      const stop = () => { if (!job) return; job = null; canvas.style.visibility = 'hidden'; live = false; parts.forEach(q => q.ran || q.run()); if (!woven) onWoven(); done(); };
      job = {
        head: 0, clock: 0, since: 0, run: 1, strung: 0, bands: [], frame: null, end: 0, red: 1e7, lit: 1, stop,
        lay() {
          const before = places, p = plan(), f = p.frame, X0 = f.x, X1 = f.x + f.w, Y0 = f.y, Y1 = f.y + f.h, R = f.r, [fall, word] = letters(), [cx, cy] = p.pen;
          for (const q of [...fall, ...word]) q[1] += (shift + lift + rise * (1 - pose)) * q[3]; shift = target = lift = speed = 0;
          const line = along(`M${cx} ${cy}V${wire.y}H${fall[0][0]}`, small ? 2.5 : 3.5, 5), list = [...line, ...fall, ...word], s0 = -measureLong([...line, ...fall]);
          const out = word.at(-1), sway = small ? 70 : 190, E = X1 - R - 30, add = d => { list.push(...along(d, thick, small ? 5 : 7).slice(1)); return measureLong(list) + s0; };
          const s = { start: s0, logo: measureLong(list) + s0 }; s.out = add(`M${out[0]} ${out[1]}C${out[0] + sway * .7} ${out[1] - 40} ${X1 + sway} ${Y1} ${E} ${Y1}`);
          s.a = add(`M${E} ${Y1}H${X0 + R}Q${X0} ${Y1} ${X0} ${Y1 - R}V${Y0 + R}Q${X0} ${Y0} ${X0 + R} ${Y0}H${X1 - R}Q${X1} ${Y0} ${X1} ${Y0 + R}`);
          // back and forth, along the lines of the site
          this.bands = []; let from = Y0, side = 1, y = Y0 + R; const ys = [...p.stops.slice(0, BANDS - 1), Y1];
          ys.forEach((to, i) => {
            const end = i === ys.length - 1, r = Math.max(2, Math.min(end ? R : 12, (to - y) * .5)), a1 = side ? X1 : X0, b1 = side ? X0 : X1, sg = side ? -1 : 1, start = add(`M${a1} ${y}V${to - r}`);
            add(`M${a1} ${to - r}Q${a1} ${to} ${a1 + sg * r} ${to}H${b1 - sg * 12}`); this.bands.push([from - Y0, to - Y0 + (end ? 2 : 0), start, sg]);
            if (!end) add(`M${b1 - sg * 12} ${to}Q${b1} ${to} ${b1} ${to + 12}`); from = to; y = to + 12; side = 1 - side;
          });
          s.c = measureLong(list) + s0;
          // round the button, and up to the name. side says at which corner the last pass ended.
          const g = p.button, k = p.caret; let [qx, qy] = list.at(-1);
          if (g) {
            const gr = Math.min(g.r + 5, g.h / 2 + 5), U = g.y - 5, D = g.y + g.h + 5, m = (U + D) / 2, near = side ? g.x + g.w + 5 : g.x - 5, far = side ? g.x - 5 : g.x + g.w + 5, n = side ? -1 : 1, edge = side ? X1 : X0;
            add(`M${qx} ${qy}Q${edge} ${qy} ${edge} ${mix(qy, m, .5)}Q${edge} ${m} ${near} ${m}`);
            s.d = add(`M${near} ${m}V${D - gr}Q${near} ${D} ${near + n * gr} ${D}H${far - n * gr}Q${far} ${D} ${far} ${D - gr}V${U + gr}Q${far} ${U} ${far - n * gr} ${U}H${near + n * gr}Q${near} ${U} ${near} ${U - 20}`); [qx, qy] = list.at(-1);
          }
          const lean = Math.max(40, Math.abs(qy - k[2]) * .45); const leave = list.length; s.e = add(`M${qx} ${qy}C${qx} ${qy - lean} ${k[0]} ${k[2] + lean} ${k[0]} ${k[2]}`); const until = list.length; add(`M${k[0]} ${k[2]}V${k[1]}`); list.forEach((q, i) => { if (i > leave) q[2] = mix(thick, small ? 2.9 : 3.4, clamp((i - leave) / (until - leave))); });
          s.end = this.end = long = load(list, s0); places = s; this.frame = f; this.red = s.d ?? s.c; most = (s.end - s.logo) / (small ? 1.95 : 2.1); this.run = most / 2900;
          const ran = new Set(parts.filter(q => q.ran).map(q => q.run)); parts = p.parts.map(q => { const b = this.bands.find(b => q.y - Y0 < b[1]) || this.bands.at(-1); return { run: q.run, ran: ran.has(q.run), s: b[2] + (b[3] > 0 ? q.x - X0 : X1 - q.x) + 50 * this.run }; });
          // measured again on the way (a keyboard that closed, a phone that turned): the same place on the new path
          if (before) { const names = Object.keys(before).filter(n => n in s).sort((a, b) => before[a] - before[b]), put = v => { for (let i = 1; i < names.length; i++) if (v <= before[names[i]]) { const a = names[i - 1], b = names[i]; return mix(s[a], s[b], clamp((v - before[a]) / (before[b] - before[a] || 1))); } return s.end; }; this.head = put(this.head); ends = [put(ends[0]), this.head]; } else { this.head = s.logo; ends = [s0, s.logo]; }
        },
        step(dt) {
          t += dt; const s = places, v = most * clamp((t - .14) / .4) ** 1.5; let next = this.head + v * dt;
          if (here) this.since += most * dt; else if (next > s.c) next = s.c;
          next = Math.min(next, s.end); extra += next === this.head ? v * dt : 0; this.head = next; this.clock = next + extra; this.strung = clamp((next - s.out) / (s.a - s.out));
          for (const q of parts) if (!q.ran && next > q.s) { q.ran = true; q.run(); }
          // the letters run out after it: the written line and the L while the frame is laid, the rest while the cloth is woven
          const table = [[s.logo, s.start], [mix(s.out, s.a, .2), -drop], [s.a, s.logo * .3], [mix(s.a, s.c, .6), s.logo], [s.c, mix(s.a, s.c, .5)], [s.end, (s.d ?? s.c) - 40]];
          let goal = s.end; for (let i = 1; i < table.length; i++) if (next <= table[i][0]) { const [a, A] = table[i - 1], [b, B] = table[i]; goal = mix(A, B, clamp((next - a) / (b - a || 1))); break; }
          ends[0] = Math.max(ends[0], mix(ends[0], goal, 1 - Math.exp(-dt * 18))); ends[1] = next + 9;
          if (!woven && here && next > s.c + 200 * this.run && this.since > 760 * this.run) { woven = true; onWoven(); }
          if (next < s.end) return;
          // the caret: the rest of the rope is drawn up into it, it blinks as it did when they wrote, and is gone
          over += dt; this.lit = mix(1, .3, clamp(over / .3)); ends[0] = Math.max(ends[0], mix(ends[0], s.e, 1 - Math.exp(-dt * 12))); if (over > .34) ends[0] = s.e;
          this.dark = (over > .55 && over < .72) || over > 1; if (over > 1.05 && woven) stop();
        },
      };
      old = SCARLET; front = 1e6;                                       // dyed all along by now; its last stretch is the studio's scarlet again, as the caret was
      job.lay(); loop();
    });
  }
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); lost = true; job?.stop(); logo.classList.remove('is-drawn'); canvas.style.visibility = 'hidden'; });
  document.addEventListener('visibilitychange', loop);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; loop(); }).observe(theatre);

  return {
    layout, weave,
    get dead() { return lost; },
    /** Take over from the still picture, on the same points. */
    wake() { if (live || lost) return; live = true; born = performance.now(); canvas.style.visibility = 'visible'; layout(); canvas.classList.add('is-on'); logo.classList.add('is-drawn'); loop(); },
    /** A key: the rope is pulled at the caret, and the pull runs through the letters. */
    key(force = 1) { const k = keys[turn++ % KEYS]; k.s = -drop - 60; k.a = (small ? 5.6 : 9) * force; k.g = Math.min(1.3, force); speed -= (small ? 95 : 150) * force; loop(); },
    dye(next) { next ||= SCARLET; if (next === now || JSON.stringify(next) === JSON.stringify(now)) return; old = now === SCARLET || front > 400 ? now : old; now = next; front = -drop; loop(); },
    /** Lower the letters on their thread, to make room for what is written above them. */
    lower(y) { target = y; loop(); },
    /** The way between the two screens, 0 to 1. */
    pose(to) { if (Math.abs(to - pose) < 1e-4) return; pose = to; if (!job && !lost && count) rehang(); last -= 20; stirred = performance.now(); loop(); },
    touch(x, y, force = 1) { hand.x = x; hand.y = y; hand.to = force; loop(); },
    /** Written again from the beginning, when they come back for another name. */
    write(ms = 1100) { if (lost) return; job?.stop(); canvas.classList.add('is-on'); logo.classList.add('is-drawn'); old = now = SCARLET; front = 1e6; ends = [-1e6, 1e6]; live = true; born = performance.now(); canvas.style.visibility = 'visible'; shift = target = 0; layout(); writing = { t: 0, ms }; ends[1] = -drop; loop(); },
    sleep() { canvas.style.visibility = 'hidden'; live = false; },
    stop() { job?.stop(); },
  };
}

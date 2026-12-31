// The thread. The scroll pulls one line through a world bigger than the screen; a camera follows its head and rests at
// each automation while the line makes a drawing there. The whole thing is a function of the scroll position, so scrolling
// back takes the thread out again. Only the part of the line that is on the screen is drawn, on one canvas; everything
// else is a handful of elements that move by transform and opacity.
import { thingsOf } from './automations.js';
import { tell } from './tell.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const soft = t => t * t * (3 - 2 * t);

/* ---------- the drawings, each made without lifting the thread ---------- */
const ring = x => `H${x + 14} C${x - 22} -130 ${x - 20} -214 ${x + 2} -214 C${x + 24} -214 ${x + 20} -130 ${x - 14} -130`;
const rays = (() => {
  let d = 'M700 110 C560 96 420 122 262 110'; const n = 9, at = (a, r) => `${(Math.cos(a) * r).toFixed(1)} ${(110 - Math.sin(a) * r).toFixed(1)}`;
  for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, m = (a + b) / 2; d += ` Q${at(a + .05, 236)} ${at(mix(a, m, .72), i % 2 ? 300 : 340)} Q${at(m, i % 2 ? 330 : 378)} ${at(mix(b, m, .72), i % 2 ? 300 : 340)} Q${at(b - .05, 236)} ${at(b, 262)}`; }
  return `${d} C-262 150 -190 150 -186 110 A186 186 0 0 1 186 110 C186 170 90 176 0 168 S-190 206 -300 196 S-560 176 -720 214`;
})();
const drawings = {
  under: 'M640 -40 C560 60 260 20 0 34 S-520 70 -560 10 C-580 -40 -500 -60 -490 0 C-480 60 -600 90 -700 60',
  moon: 'M60 -180 A190 190 0 1 0 60 180 A205 205 0 0 1 60 -180',
  phone: 'M85 -250 H-85 Q-125 -250 -125 -210 V210 Q-125 250 -85 250 H85 Q125 250 125 210 V-210 Q125 -250 85 -250 H62 Q46 -250 42 -238 Q38 -226 24 -226 H-24 Q-38 -226 -42 -238 Q-46 -250 -62 -250 H-85',
  calendar: `M190 -130 ${ring(96)} ${ring(-84)} H-166 Q-190 -130 -190 -106 V166 Q-190 190 -166 190 H166 Q190 190 190 166 V-44 Q190 -64 166 -64 H-60 C-150 -64 -150 20 -104 66 L-52 118 Q-38 132 -24 118 L108 -22`,
  shekel: 'M-190 176 V-112 Q-190 -152 -150 -152 H4 Q80 -152 80 -76 V56 Q76 70 71 56 V-72 Q71 -142 4 -142 H-36 Q-62 -142 -62 -116 V130 Q-62 172 -20 172 H114 Q190 172 190 96 V-176',
  star: 'M0 -210 L114 142 Q123 170 100 153 L-176 -48 Q-200 -65 -170 -65 L170 -65 Q200 -65 176 -48 L-100 153 Q-123 170 -114 142 L-4 -196',
  screen: 'M404 226 V-226 Q404 -250 380 -250 H-380 Q-404 -250 -404 -226 V226 Q-404 250 -380 250 H-74 L-92 322 H92 L74 250 H372 Q404 250 408 282 V400',
  tablet: 'M172 176 V-176 Q172 -200 148 -200 H-148 Q-172 -200 -172 -176 V176 Q-172 200 -148 200 H140 Q172 200 174 226 V300',
  sun: rays,
  // a heart that beats, stops, and beats again
  beat: 'M760 0 H590 L566 -34 L540 0 L524 0 L500 -120 L468 96 L446 0 H376 L352 -34 L326 0 H310 L286 -120 L254 96 L232 0 H196 L160 -190 L112 150 L84 0 H-250 L-274 -120 L-306 96 L-328 0 H-740',
};

/* ---------- where everything is ----------
   One unit is a pixel on a 1440 x 900 screen, or on a 390 x 700 phone. at: the middle of the place in the world.
   draw: [drawing, x, y, size, turn, mirrored]. via: points the thread passes on its way in, from the middle of the place.
   things: [left, top, width, turn, when (part of the drawing)]. title and hour: the right edge and the top. */
const WIDE = { box: [1440, 900], thick: 13, places: [
  { at: [0, 0], via: [[980, -760], [880, -260]], draw: [['under', 0, 250, 1, 0]] },
  { at: [-1620, 420], via: [[800, -386], [260, -400]], draw: [['moon', -520, -222, .80, 0], ['phone', -196, 56, 1.12, -7]], title: [650, -318], hour: [664, 40], things: [[-120, -44, 370, 3, .66], [-600, 110, 410, -3, .93]] },
  { at: [-1880, 1660], via: [[-690, -420], [-60, -404], [600, -372]], draw: [['calendar', 350, 40, 1.3, 3]], title: [-26, -300], hour: [-10, 40], things: [[400, -190, 300, 4, .34], [6, 66, 262, -6, .97]] },
  { at: [-160, 1980], via: [[-900, 330], [-640, 360]], draw: [['shekel', -340, -10, 1.36, -3]], title: [652, -300], hour: [664, 40], things: [[-690, 20, 330, -4, .46], [-70, 100, 280, 6, .96]] },
  { at: [260, 3180], via: [[-400, -640], [-300, -480], [180, -420]], draw: [['star', 350, 20, 1.42, 4]], title: [-26, -300], hour: [-10, 40], things: [[424, -330, 280, 4, .30], [60, 130, 440, -4, .95]] },
  { at: [-1360, 3440], via: [[900, -400], [980, -100]], draw: [['sun', -150, 20, 1, 0]], title: [652, -386], hour: [-80, -392], things: [[-500, 116, 700, 0, .80]] },
  { at: [-3060, 3760], via: [[620, 520]], draw: [['screen', -250, -20, 1.06, 0]], title: [652, -330], hour: [668, 80], things: [[-664, -271, 828, 0, .58]] },
  { at: [-3000, 4960], via: [[640, -560], [980, -120]], draw: [['beat', 0, 322, 1, 0]], title: [652, -386], hour: [668, -90], things: [[-670, -386, 690, 0, .10], [96, -96, 380, 4, .56], [240, 50, 380, -3, .84]], cues: [[.44, 'is-down'], [.72, 'is-up']] },
] };
const TALL = { box: [390, 700], thick: 8, places: [
  { at: [0, 0], via: [[150, -560], [190, -250]], draw: [['under', 0, 118, .27, 0]] },
  { at: [-70, 900], via: [[-190, -560], [-70, -420]], draw: [['moon', -118, -254, .29, 0], ['phone', 14, 52, .88, -4, 1]], title: [176, -318], hour: [184, -200], things: [[-70, -70, 250, 3, .66], [-180, 84, 290, -3, .93]] },
  { at: [60, 1800], via: [[-178, -380], [-170, -210]], draw: [['calendar', 20, -20, .78, 3]], title: [176, -318], hour: [184, -200], things: [[-60, -188, 240, 3, .34], [-160, 40, 200, -5, .97]] },
  { at: [-60, 2700], via: [[-186, -380], [-184, 0], [-170, 150]], draw: [['shekel', 6, -78, .66, -3]], title: [176, -318], hour: [184, -200], things: [[-184, -10, 250, -3, .46], [-8, 128, 186, 5, .96]] },
  { at: [60, 3600], via: [[-150, -470], [-178, -300], [-120, -190]], draw: [['star', 62, -26, .70, 4]], title: [176, -318], hour: [184, -200], things: [[-186, -184, 196, -3, .30], [-160, 92, 300, -3, .95]] },
  { at: [0, 4500], via: [[-186, -420], [-190, -240], [120, -190], [230, -40]], draw: [['sun', 0, -26, .47, 0]], title: [176, -318], hour: [184, -200], things: [[-176, 70, 352, 0, .80]] },
  { at: [-20, 5420], via: [[-190, -380], [-184, 40], [-178, 262]], draw: [['tablet', 14, 28, .98, 0, 1]], title: [186, -324], hour: [194, -200], things: [[-148, -159, 324, 0, .58]] },
  { at: [0, 6320], via: [[170, -470], [230, -120]], draw: [['beat', 0, 252, .27, 0]], title: [176, -324], hour: [184, -210], things: [[-178, -196, 356, 0, .10], [-114, 24, 292, 3, .56], [-178, 118, 292, -2, .84]], cues: [[.44, 'is-down'], [.72, 'is-up']] },
] };

/* ---------- the road: one list of points, a step apart ---------- */
const STEP = 5;
function road({ places, box }) {
  const X = [], Y = [], marks = [], probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const add = (x, y) => { const n = X.length; if (n && Math.hypot(x - X[n - 1], y - Y[n - 1]) < STEP * .2) return; X.push(x); Y.push(y); };
  const sampled = ([name, x, y, size, turn, mirrored], [ox, oy]) => {
    probe.setAttribute('d', drawings[name]); const long = probe.getTotalLength(), n = Math.max(2, Math.round(long * size / STEP)), c = Math.cos(turn * Math.PI / 180) * size, s = Math.sin(turn * Math.PI / 180) * size;
    return Array.from({ length: n + 1 }, (_, i) => { const p = probe.getPointAtLength(long * i / n), px = mirrored ? -p.x : p.x; return [ox + x + px * c - p.y * s, oy + y + px * s + p.y * c]; });
  };
  /** A smooth way through the points, leaving along d0 and arriving along d1. */
  const through = (pts, d0, d1) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], far = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(4, Math.round(far * 1.15 / STEP));
      const ta = i ? [(b[0] - pts[i - 1][0]) / 2, (b[1] - pts[i - 1][1]) / 2] : [d0[0] * far * 1.1, d0[1] * far * 1.1];
      const tb = i + 2 < pts.length ? [(pts[i + 2][0] - a[0]) / 2, (pts[i + 2][1] - a[1]) / 2] : [d1[0] * far * 1.1, d1[1] * far * 1.1];
      for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = -2 * t3 + 3 * t2, h4 = t3 - t2; add(h1 * a[0] + h2 * ta[0] + h3 * b[0] + h4 * tb[0], h1 * a[1] + h2 * ta[1] + h3 * b[1] + h4 * tb[1]); }
    }
  };
  const way = (p, i, back) => { const a = p[clamp(i - 3, 0, p.length - 1)], b = p[clamp(i + 3, 0, p.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  let end = null, dir = [0, 1];
  places.forEach((place, k) => {
    const parts = place.draw.map(drawing => sampled(drawing, place.at)), via = place.via.map(([x, y]) => [place.at[0] + x, place.at[1] + y]);
    const first = parts[0];
    if (!end) { end = via.shift(); add(...end); }
    through([end, ...via, first[0]], dir, way(first, 0)); const from = X.length;
    parts.forEach((part, j) => { if (j) through([parts[j - 1].at(-1), part[0]], way(parts[j - 1], parts[j - 1].length - 1), way(part, 0)); part.forEach(p => add(...p)); });
    end = parts.at(-1).at(-1); dir = way(parts.at(-1), parts.at(-1).length - 1); marks.push([from, X.length - 1]);
  });
  // it leaves the last picture on its own
  through([end, [end[0] - box[0] * .8, end[1] + box[1] * .1]], dir, [-1, .1]);
  const N = X.length, NX = new Float32Array(N), NY = new Float32Array(N), D = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy) || 1; NX[i] = -dy / l; NY[i] = dx / l; if (i) D[i] = D[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); }
  return { X: Float32Array.from(X), Y: Float32Array.from(Y), NX, NY, D, N, marks };
}

/* ---------- the clock: how much scroll each part takes, in screens ---------- */
const MORNING = 5;                                          // the place where the sun is
const ENTER = .75, OPEN = .55, LEG = .84, GO = .40, MAKE = .84;      // of a leg: until GO on the way, until MAKE drawing, then rest

export function startThread({ still }) {
  const root = document.querySelector('.journey'), stage = root.querySelector('.j-stage'), canvas = stage.querySelector('canvas'), glow = stage.querySelector('.j-glow'), dawn = stage.querySelector('.j-dawn');
  const stations = [...stage.querySelectorAll('.st')].map(el => ({ el, things: [...el.querySelectorAll('.thing')], on: null, here: null }));
  let biz = '';
  function dress({ name, field }) {
    if (biz === `${field}|${name}`) return; biz = `${field}|${name}`;
    stations.forEach((s, k) => { if (k) thingsOf(k - 1, { name, field }).forEach(([, html], i) => { if (s.html?.[i] !== html) { s.things[i].innerHTML = html; (s.html ||= [])[i] = html; } }); });
  }
  if (still) return { dress };
  root.classList.add('is-live');

  const ctx = canvas.getContext('2d'), probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden;height:100vh;height:100svh'; stage.append(probe);
  let plan, way, W = 0, H = 0, S = 0, k = 1, ratio = 1, p = -1, seen = false, lit = -1, frames = 0, lastP = -9, spark = null;
  function measure() {
    if (stage.clientHeight < 200) return;                    // its styles are still on the way
    W = stage.clientWidth; H = stage.clientHeight; S = Math.min(H, probe.offsetHeight || H);
    const next = W < 900 ? TALL : WIDE;
    if (next !== plan) { plan = next; way = road(plan); place(); }
    k = Math.min(W / plan.box[0], (plan === TALL ? S - 46 : S) / plan.box[1]);
    ratio = Math.min(devicePixelRatio || 1, plan === TALL ? 1.5 : 1.75);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    root.style.setProperty('--u', `${k}px`); spark = makeSpark(plan.thick * k * ratio); lastP = -9; paint(performance.now(), true);
  }
  /** Put the words and the things of every place where the plan wants them, in units. */
  function place() {
    stations.forEach((s, n) => {
      const spot = plan.places[n], set = (el, x, y) => { el.style.setProperty('--x', x); el.style.setProperty('--y', y); };
      if (spot.title) { set(s.el.querySelector('h3'), ...spot.title); set(s.el.querySelector('.st-hour'), ...spot.hour); }
      s.things.forEach((el, i) => { const [x, y, w, r] = spot.things[i]; set(el, x, y); el.style.setProperty('--w', w); el.style.setProperty('--r', `${r}deg`); });
    });
  }
  function makeSpark(size) {
    const c = document.createElement('canvas'), r = size * 7; c.width = c.height = r * 2; const g = c.getContext('2d'), f = g.createRadialGradient(r, r, 0, r, r, r);
    f.addColorStop(0, '#fff'); f.addColorStop(.085, '#fff'); f.addColorStop(.12, 'rgba(255,170,150,.95)'); f.addColorStop(.22, 'rgba(255,74,54,.6)'); f.addColorStop(.5, 'rgba(255,50,36,.16)'); f.addColorStop(1, 'rgba(255,40,30,0)');
    g.fillStyle = f; g.fillRect(0, 0, r * 2, r * 2); return c;
  }

  /** Where the head and the camera are at time t (in screens). */
  function moment(t) {
    const { places } = plan, { marks } = way;
    if (t < OPEN) { const q = clamp((t + ENTER) / (OPEN + ENTER)); return { head: marks[0][1] * soft(q), x: 0, y: 0, z: 1, turn: 0, leg: 0, make: 1 }; }
    const legs = places.length - 1, u = clamp((t - OPEN) / LEG, 0, legs), n = Math.min(legs - 1, Math.floor(u)), v = u - n, a = places[n].at, b = places[n + 1].at;
    const go = ease(clamp(v / GO)), make = clamp((v - GO) / (MAKE - GO)), [from, to] = marks[n + 1], start = marks[n][1], mid = Math.sin(Math.PI * clamp(v / GO));
    const past = n === legs - 1 ? soft(clamp((v - MAKE) / (1 - MAKE))) * (way.N - 1 - to) : 0;
    return { head: v < GO ? mix(start, from, go) : mix(from, to, make) + past, x: mix(a[0], b[0], go), y: mix(a[1], b[1], go), z: 1 - .15 * mid - .035 * (1 - make) * clamp(v / GO), turn: (b[0] < a[0] ? 1 : -1) * .05 * mid, leg: n + (v < GO * .5 ? 0 : 1), make: v < GO ? 0 : make };
  }

  function paint(now, force) {
    const target = clamp(-root.getBoundingClientRect().top / H, -ENTER, OPEN + LEG * (plan.places.length - 1));
    p += (target - p) * (force ? 1 : .15); if (Math.abs(target - p) < .0004) p = target;
    const m = moment(p), { X, Y, NX, NY, D } = way, h = Math.min(way.N - 1, m.head), i1 = Math.floor(h), f = h - i1;
    const live = (i, t = now / 1000) => (Math.sin(D[i] * .0105 + t * 1.5) * 1.5 + Math.sin(D[i] * .027 - t * 1.1) * .7) * plan.thick * .11;
    const i2 = Math.min(way.N - 1, i1 + 1), hx = mix(X[i1], X[i2], f), hy = mix(Y[i1], Y[i2], f);
    // the camera leans a little towards the head, so even the drawing is a movement
    const lean = plan === TALL ? 5 : 20, cx = m.x + clamp((hx - m.x) * .04, -lean, lean), cy = m.y + clamp((hy - m.y) * .04, -lean, lean), z = m.z * k, c = Math.cos(m.turn) * z, s = Math.sin(m.turn) * z, mx = W / 2, my = S / 2 - (plan === TALL ? 18 : 0);      // on a phone the button keeps the bottom
    const sx = (x, y) => (x - cx) * c - (y - cy) * s + mx, sy = (x, y) => (x - cx) * s + (y - cy) * c + my;

    stations.forEach((st, n) => {
      const [ax, ay] = plan.places[n].at, x = sx(ax, ay), y = sy(ax, ay), show = Math.abs(x - mx) < W * 1.1 && Math.abs(y - my) < H * 1.1;
      if (show !== st.on) { st.on = show; st.el.style.visibility = show ? 'visible' : 'hidden'; }
      const here = n === m.leg && (n > 0 || p > -ENTER * .9);
      if (here !== st.here) { st.here = here; st.el.classList.toggle('is-here', here); st.el.inert = !here; }
      if (show) st.el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${m.turn.toFixed(5)}rad) scale(${m.z.toFixed(4)})`;
      (plan.places[n].cues || []).forEach(([when, name]) => st.el.classList.toggle(name, (n < m.leg ? 1 : n > m.leg ? 0 : m.make) >= when));
      const part = n < m.leg ? 1 : n > m.leg ? 0 : m.make;
      st.things.forEach((el, i) => { const on = part >= plan.places[n].things[i][4]; if (el.on !== on) { el.on = on; el.classList.toggle('is-on', on); if (on && !force && i === st.things.length - 1) tell('stop', { n: Math.min(4, n - 1) }); } });
    });
    lit = m.leg;
    glow.style.transform = `translate(${sx(hx, hy).toFixed(1)}px,${sy(hx, hy).toFixed(1)}px)`;
    dawn.style.opacity = (soft(clamp((p - OPEN - LEG * (MORNING - 1)) / (LEG * .8))) * (1 - soft(clamp((p - OPEN - LEG * MORNING) / (LEG * .4))))).toFixed(3);

    /* ---------- the thread ---------- */
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(c * ratio, s * ratio, -s * ratio, c * ratio, (mx - cx * c + cy * s) * ratio, (my - cx * s - cy * c) * ratio);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const T = plan.thick, reachX = (W / 2 + 60) / z * 1.06, reachY = (Math.max(S / 2, H - S / 2) + 60) / z * 1.08, line = new Path2D(), shade = new Path2D(), light = new Path2D(), CH = 24;
    let open = false, t = now / 1000;
    for (let i = 0; i <= i1; i += 2) {
      // leave out whole stretches that are far from the screen
      if (i % CH === 0 && !open && (Math.abs(X[i] - cx) > reachX + CH * STEP * 1.3 || Math.abs(Y[i] - cy) > reachY + CH * STEP * 1.3) && i + CH < i1) { i += CH - 2; continue; }
      const off = live(i, t), x = X[i] + NX[i] * off, y = Y[i] + NY[i] * off, inside = Math.abs(x - cx) < reachX + 40 && Math.abs(y - cy) < reachY + 40;
      if (!inside) { if (open) { line.lineTo(x, y); open = false; } continue; }
      if (!open) { line.moveTo(x, y); open = true; } else line.lineTo(x, y);
      // two plies laid round each other: slanted strokes across the thread, a lit one and a dark one in turn
      const tx = NY[i], ty = -NX[i], a = T * .40, b = T * .34, nx = NX[i], ny = NY[i];
      light.moveTo(x - nx * a - tx * b, y - ny * a - ty * b); light.quadraticCurveTo(x - nx * a * .1 + tx * b * .1, y - ny * a * .1 + ty * b * .1, x + nx * a * .8 + tx * b, y + ny * a * .8 + ty * b);
      const jx = x + tx * STEP, jy = y + ty * STEP;
      shade.moveTo(jx - nx * a * 1.15 - tx * b, jy - ny * a * 1.15 - ty * b); shade.lineTo(jx + nx * a * 1.15 + tx * b, jy + ny * a * 1.15 + ty * b);
    }
    if (open) line.lineTo(hx + NX[i1] * live(i1, t), hy + NY[i1] * live(i1, t));
    ctx.save(); ctx.translate(T * .35, T * 1.1); ctx.strokeStyle = 'rgba(0,0,0,.34)'; ctx.lineWidth = T * 1.1; ctx.stroke(line); ctx.restore();
    for (const [w, a] of [[6.4, .022], [4.6, .028], [3, .04]]) { ctx.strokeStyle = `rgba(255,56,40,${a})`; ctx.lineWidth = T * w; ctx.stroke(line); }
    ctx.strokeStyle = '#7c0810'; ctx.lineWidth = T; ctx.stroke(line);
    ctx.strokeStyle = '#dc1f1e'; ctx.lineWidth = T * .74; ctx.stroke(line);
    ctx.strokeStyle = '#8a0a12'; ctx.lineWidth = T * .17; ctx.stroke(shade);
    ctx.strokeStyle = '#ff7a66'; ctx.lineWidth = T * .16; ctx.stroke(light);
    const pulse = 1 + .07 * Math.sin(t * 3), r = spark.width / 2 * pulse;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(spark, sx(hx, hy) * ratio - r, sy(hx, hy) * ratio - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over';
  }

  function tick(now) {
    if (!seen) return;
    requestAnimationFrame(tick);
    if (!way) return;
    // at rest the thread only breathes, and every second frame is enough for that
    const y = root.getBoundingClientRect().top; frames++;
    if (y === lastP && Math.abs(clamp(-y / H, -ENTER, 99) - p) < .001 && frames % 2) return;
    lastP = y; paint(now);
  }
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(tick); if (!seen && was) tell('quiet'); }, { rootMargin: '10%' }).observe(root);
  // the browser bar of a phone changes the height a little all the time; only a real change is measured again
  new ResizeObserver(() => { if (!way || stage.clientWidth !== W || Math.abs(stage.clientHeight - H) > 120) measure(); }).observe(stage);
  document.fonts?.ready.then(() => way && paint(performance.now(), true));
  return { dress };
}

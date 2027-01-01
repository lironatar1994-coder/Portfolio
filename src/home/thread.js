// The thread. The scroll pulls one line through a world bigger than the screen; a camera follows its head and rests at
// each place while the line makes a drawing there. The whole thing is a function of the scroll position, so scrolling back
// takes the thread out again. Only the part of the line that is on the screen is drawn, on one canvas, together with the
// crowds: dozens of messages, letters and days, stamped from a few small pictures. Everything else is a handful of
// elements that move by transform and opacity.
import { thingOf, wordsOf, names, automations } from './automations.js';
import { ads } from './ads.js';
import { tell } from './tell.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const soft = t => t * t * (3 - 2 * t);
const span = (v, a, b) => clamp((v - a) / (b - a));
const pop = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const luck = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- the drawings, each made without lifting the thread ---------- */
const rays = (() => {
  let d = 'M700 110 C560 96 420 122 262 110'; const n = 9, at = (a, r) => `${(Math.cos(a) * r).toFixed(1)} ${(110 - Math.sin(a) * r).toFixed(1)}`;
  for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, m = (a + b) / 2; d += ` Q${at(a + .05, 236)} ${at(mix(a, m, .72), i % 2 ? 300 : 340)} Q${at(m, i % 2 ? 330 : 378)} ${at(mix(b, m, .72), i % 2 ? 300 : 340)} Q${at(b - .05, 236)} ${at(b, 262)}`; }
  return `${d} C-262 150 -190 150 -186 110 A186 186 0 0 1 186 110 C186 170 90 176 0 168 S-190 206 -300 196 S-560 176 -720 214`;
})();
const drawings = {
  under: 'M640 -40 C560 60 260 20 0 34 S-520 70 -560 10 C-580 -40 -500 -60 -490 0 C-480 60 -600 90 -700 60',
  // a face with an aerial: down its left side, round, and down the same side again
  bot: 'M-178 -62 V66 Q-178 96 -148 96 H148 Q178 96 178 66 V-66 Q178 -96 148 -96 H13 V-118 C50 -164 -50 -164 -13 -118 V-96 H-150 Q-186 -96 -186 -60 V96',
  botwide: 'M-290 -100 V106 Q-290 140 -256 140 H256 Q290 140 290 106 V-106 Q290 -140 256 -140 H17 V-164 C52 -212 -52 -212 -17 -164 V-140 H-258 Q-300 -140 -300 -98 V110',
  rise: 'M-96 84 C-30 104 0 70 0 20 V-40',
  envelope: 'M-140 -84 V76 Q-140 92 -124 92 H124 Q140 92 140 76 V-84 L8 14 Q0 20 -8 14 L-140 -84 L-10 -178 Q0 -185 10 -178 L150 -76 V60',
  bell: 'M-106 62 C-72 40 -74 8 -70 -30 C-66 -78 -42 -102 -14 -108 C-22 -136 22 -136 14 -108 C42 -102 66 -78 70 -30 C74 8 72 40 106 62 H28 C28 92 -28 92 -28 63 H-104',
  shekel: 'M-190 176 V-112 Q-190 -152 -150 -152 H4 Q80 -152 80 -76 V56 Q76 70 71 56 V-72 Q71 -142 4 -142 H-36 Q-62 -142 -62 -116 V130 Q-62 172 -20 172 H114 Q190 172 190 96 V-176',
  sun: rays,
  screen: 'M404 226 V-226 Q404 -250 380 -250 H-380 Q-404 -250 -404 -226 V226 Q-404 250 -380 250 H-74 L-92 322 H92 L74 250 H372 Q404 250 408 282 V400',
  tablet: 'M172 176 V-176 Q172 -200 148 -200 H-148 Q-172 -200 -172 -176 V176 Q-172 200 -148 200 H140 Q172 200 174 226 V300',
  beat: 'M760 0 H590 L566 -34 L540 0 L524 0 L500 -120 L468 96 L446 0 H376 L352 -34 L326 0 H310 L286 -120 L254 96 L232 0 H196 L160 -190 L112 150 L84 0 H-250 L-274 -120 L-306 96 L-328 0 H-740',
};

/* ---------- where everything is ----------
   One unit is a pixel on a 1440 x 900 screen, or on a 390 x 700 phone. at: the middle of the place in the world.
   draw: [drawing, x, y, size, turn, mirrored]. via: points the thread passes on its way in, from the middle of the place.
   say: the right edge, the top and the size of the title. thing: [left, top, width, turn, when (part of the drawing)].
   many: what the crowd of that place needs to know (see "the crowds"). */
const WIDE = { box: [1440, 900], thick: 13, places: [
  { at: [0, 0], via: [[980, -760], [880, -260]], draw: [['under', 0, 250, 1, 0]] },
  { at: [-1620, 420], via: [[800, -386], [200, -420], [-560, -330]], draw: [['botwide', -336, 190, 1, 0]], say: [660, -300, 152], thing: [-606, 72, 540, 0, .30], many: { x: [-760, -20], y: [-400, -20], near: .92, wide: 168, fade: 120 } },
  { at: [-1880, 1660], via: [[-700, -420], [-90, -410], [20, 300]], draw: [['rise', 330, 270, 1.4, 0]], say: [-70, -310, 158], thing: [110, 196, 440, 0, .05], many: { from: [330, 196], x: [20, 700], y: [-400, 110], n: 90, size: 1 } },
  { at: [-160, 1980], via: [[-860, 300], [-700, -60]], draw: [['envelope', -330, 210, 1.5, 0]], say: [660, -310, 158], thing: [-460, -326, 260, -3, .72], many: { mouth: [-330, 90], half: 205, top: -430, side: [-760, 20], n: 22, size: 1.5 } },
  { at: [260, 3180], via: [[-240, -640], [260, -470], [640, -330], [620, -110]], draw: [['bell', 300, -214, 1.34, 0, 1]], run: [[560, -92], [690, 0], [600, 62], [0, 62], [-720, 50], [-900, -60]], say: [-70, -330, 158], thing: [80, 308, 440, -2, .90], many: { line: 62, x: 300, size: 1.3, far: 470, rope: [-760, 760] } },
  { at: [-1360, 3440], via: [[420, -420], [-300, -440], [-690, -240], [-690, 260]], draw: [['shekel', -340, -60, 1.55, 0]], say: [660, -310, 158], thing: [110, 70, 560, 0, .30], many: { gap: 196, size: 1.15, turn: .84, back: [.315, .56] } },
  { at: [-1360, 4640], via: [[700, -620], [980, -60]], draw: [['sun', -230, -14, 1, 0]], say: [660, -380, 132], thing: [-640, 70, 820, 0, .74] },
  { at: [-3060, 4960], via: [[620, 520]], draw: [['screen', -250, -20, 1.06, 0]], say: [652, -320, 112], thing: [-664, -271, 828, 0, .58] },
  { at: [-3000, 6160], via: [[640, -560], [980, -120]], draw: [['beat', 0, 322, 1, 0]], say: [652, -350, 132], thing: [-640, 74, 720, 0, .12], cues: [[.44, 'is-down'], [.74, 'is-up']], many: { x: [-760, 720], y: [-420, 24], near: 1, wide: 190, hit: -3, clear: [-40, -400, 720, -40] } },
] };
const TALL = { box: [390, 700], thick: 8, places: [
  { at: [0, 0], via: [[150, -560], [190, -250]], draw: [['under', 0, 118, .27, 0]] },
  { at: [0, 900], via: [[-188, -420], [-184, 20]], draw: [['bot', 4, 162, 1, 0]], say: [178, -326, 77], thing: [-164, 78, 336, 0, .30], many: { x: [-215, 215], y: [-196, 14], near: .74, wide: 150, fade: 0 } },
  { at: [0, 1800], via: [[-190, -420], [-186, 120]], draw: [['rise', 0, 244, .9, 0]], say: [178, -326, 86], thing: [-160, 186, 320, 0, .05], many: { from: [0, 190], x: [-186, 186], y: [-118, 128], n: 42, size: .70 } },
  { at: [0, 2700], via: [[-188, -380], [-176, 60]], draw: [['envelope', 0, 168, .92, 0]], say: [178, -326, 86], thing: [-82, -112, 164, -3, .72], many: { mouth: [0, 92], half: 126, top: -128, side: [-200, 200], n: 15, size: .92 } },
  { at: [0, 3600], via: [[186, -420], [188, -190]], draw: [['bell', -14, -112, .76, 0, 1]], run: [[138, -72], [188, -38], [150, 2], [0, -2], [-240, 0]], say: [178, -326, 82], thing: [-158, 176, 320, -2, .90], many: { line: 0, x: 0, size: .88, far: 152, rope: [-215, 215] } },
  { at: [0, 4500], via: [[-192, -420], [-194, 20], [-178, 160]], draw: [['shekel', 6, -54, .78, 0]], say: [178, -326, 82], thing: [-164, 140, 344, 0, .30], many: { gap: 120, size: .78, turn: .84, back: [.315, .56] } },
  { at: [0, 5400], via: [[196, -430], [224, -220]], draw: [['sun', 0, -42, .50, 0]], say: [172, -326, 72], thing: [-180, 52, 360, 0, .74] },
  { at: [-20, 6320], via: [[-190, -380], [-184, 40], [-178, 262]], draw: [['tablet', 14, 54, .98, 0, 1]], say: [178, -336, 72], thing: [-148, -133, 324, 0, .58] },
  { at: [0, 7220], via: [[-120, -478], [150, -452], [226, -300], [232, 90]], draw: [['beat', 0, 250, .27, 0]], say: [178, -326, 72], thing: [-176, 86, 352, 0, .12], cues: [[.44, 'is-down'], [.74, 'is-up']], many: { x: [-205, 205], y: [-130, 56], near: .62, wide: 120, hit: 0 } },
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
    const cuts = [];
    parts.forEach((part, j) => { if (j) through([parts[j - 1].at(-1), part[0]], way(parts[j - 1], parts[j - 1].length - 1), way(part, 0)); const a = X.length; part.forEach(p => add(...p)); cuts.push([a, X.length - 1]); });
    end = parts.at(-1).at(-1); dir = way(parts.at(-1), parts.at(-1).length - 1);
    // some drawings are followed by a stretch that belongs to the picture: the line the days hang from
    if (place.run) { const run = place.run.map(([x, y]) => [place.at[0] + x, place.at[1] + y]); through([end, ...run], dir, [Math.sign(run.at(-1)[0] - run.at(-2)[0]), 0]); end = run.at(-1); const last = run.slice(-2), long = Math.hypot(last[1][0] - last[0][0], last[1][1] - last[0][1]); dir = [(last[1][0] - last[0][0]) / long, (last[1][1] - last[0][1]) / long]; }
    marks.push([from, X.length - 1, cuts]);
  });
  // it leaves the last picture on its own
  through([end, [end[0] - box[0] * .8, end[1] + box[1] * .1]], dir, [-1, .1]);
  const N = X.length, NX = new Float32Array(N), NY = new Float32Array(N), D = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy) || 1; NX[i] = -dy / l; NY[i] = dx / l; if (i) D[i] = D[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); }
  return { X: Float32Array.from(X), Y: Float32Array.from(Y), NX, NY, D, N, marks };
}

/* ---------- the clock: how much scroll each part takes, in screens ---------- */
const ENTER = .75, OPEN = .45, LEG = .78, GO = .36, MAKE = .84;      // of a leg: until GO on the way, until MAKE drawing, then rest
const at = id => automations.findIndex(a => a.id === id) + 1, MORNING = at('morning');

export function startThread({ still }) {
  const root = document.querySelector('.journey'), stage = root.querySelector('.j-stage'), canvas = stage.querySelector('canvas'), glow = stage.querySelector('.j-glow'), dawn = stage.querySelector('.j-dawn');
  const stations = [...stage.querySelectorAll('.st')].map(el => ({ el, say: el.querySelector('.st-say'), thing: el.querySelector('.thing'), on: null, here: null, lit: null, since: 0 }));
  let biz = { name: '', field: 'food' }, known = '';
  function dress({ name, field }) {
    if (known === `${field}|${name}`) return; known = `${field}|${name}`; biz = { name, field };
    stations.forEach((s, n) => { if (!n) return; const [, html] = thingOf(n - 1, biz); if (s.html !== html) { s.thing.innerHTML = html; s.html = html; } });
    const a = ads[field] || ads.food; root.style.setProperty('--c', a.bg); root.style.setProperty('--k', a.fg);
    pictures = {}; counted = -1; rung = -1;
  }
  let pictures = {}, counted = -1, rung = -1;
  if (still) return { dress };
  root.classList.add('is-live');

  const ctx = canvas.getContext('2d'), probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden;height:100vh;height:100svh'; stage.append(probe);
  let plan, way, W = 0, H = 0, S = 0, k = 1, ratio = 1, p = -1, seen = false, frames = 0, lastP = -9, spark = null;
  function measure() {
    if (stage.clientHeight < 200) return;                    // its styles are still on the way
    W = stage.clientWidth; H = stage.clientHeight; S = Math.min(H, probe.offsetHeight || H);
    const next = W < 900 ? TALL : WIDE;
    if (next !== plan) { plan = next; way = road(plan); place(); }
    k = Math.min(W / plan.box[0], (plan === TALL ? S - 46 : S) / plan.box[1]);
    ratio = Math.min(devicePixelRatio || 1, plan === TALL ? 1.6 : 1.75);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); pictures = {};
    root.style.setProperty('--u', `${k}px`); spark = makeSpark(plan.thick * k * ratio); lastP = -9; paint(performance.now(), true);
  }
  /** Put the words and the thing of every place where the plan wants them, in units. */
  function place() {
    stations.forEach((s, n) => {
      const spot = plan.places[n], set = (el, all) => { for (const [key, value] of Object.entries(all)) el.style.setProperty(`--${key}`, value); };
      if (spot.say) set(s.say, { x: spot.say[0], y: spot.say[1], big: spot.say[2] });
      if (spot.thing) set(s.thing, { x: spot.thing[0], y: spot.thing[1], w: spot.thing[2], r: `${spot.thing[3]}deg` });
    });
  }
  function makeSpark(size) {
    const c = document.createElement('canvas'), r = size * 7; c.width = c.height = r * 2; const g = c.getContext('2d'), f = g.createRadialGradient(r, r, 0, r, r, r);
    f.addColorStop(0, '#fff'); f.addColorStop(.085, '#fff'); f.addColorStop(.12, 'rgba(255,170,150,.95)'); f.addColorStop(.22, 'rgba(255,74,54,.6)'); f.addColorStop(.5, 'rgba(255,50,36,.16)'); f.addColorStop(1, 'rgba(255,40,30,0)');
    g.fillStyle = f; g.fillRect(0, 0, r * 2, r * 2); return c;
  }

  /* ---------- small pictures, drawn once and stamped many times ---------- */
  function picture(key, w, h, draw, big = 1) {
    if (pictures[key]) return pictures[key];
    const pad = 14, z = k * ratio * big, c = document.createElement('canvas'); c.width = Math.ceil((w + pad * 2) * z); c.height = Math.ceil((h + pad * 2) * z);
    const g = c.getContext('2d'); g.scale(z, z); g.translate(pad, pad); g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'middle'; draw(g, w, h);
    return pictures[key] = { c, w: w + pad * 2, h: h + pad * 2 };
  }
  const sheet = (g, x, y, w, h, r, fill, shade = true) => { g.save(); if (shade) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10 * k * ratio; g.shadowOffsetY = 4 * k * ratio; } g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore(); };
  const words = (g, text, x, y, size, color, weight = 700, face = 'Assistant') => { g.font = `${weight} ${size}px '${face}', Arial, sans-serif`; g.fillStyle = color; g.fillText(text, x, y); };
  const fit = (g, text, x, y, size, color, room, face) => { g.font = `700 ${size}px '${face}'`; words(g, text, x, y, size * Math.min(1, room / g.measureText(text).width), color, 700, face); };
  const asks = i => picture(`q${i}`, 118, 42, (g, w, h) => { sheet(g, 0, 0, w, h, [14, 3, 14, 14], '#fff'); words(g, names[i], w - 11, 14, 14, '#d5191b', 800); g.fillStyle = '#d9cbc6'; g.beginPath(); g.roundRect(18 + i * 3 % 26, 26, w - 29 - i * 3 % 26, 7, 4); g.fill(); });
  const check = (g, x, y, s) => { g.strokeStyle = '#1f8a56'; g.lineWidth = s * .3; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * .35, y + s * .6); g.lineTo(x + s * .8, y - s * .7); g.moveTo(x + s * .25, y + s * .6); g.lineTo(x + s * 1.4, y - s * .7); g.stroke(); };
  const says = i => picture(`a${i}`, 104, 34, (g, w, h) => { sheet(g, 0, 0, w, h, [14, 14, 14, 3], '#bff0b2'); g.fillStyle = '#7fbf8b'; g.beginPath(); g.roundRect(32, 10, w - 44 - i * 9, 6, 3); g.roundRect(32, 20, w - 62 + i * 8, 6, 3); g.fill(); check(g, 15, 18, 6); });
  const note = i => picture(`n${i}`, 112, 46, (g, w, h) => { sheet(g, 0, 0, w, h, [14, 14, 14, 3], '#c9f4bd'); words(g, names[i], w - 12, 16, 17, '#123a22', 800); g.fillStyle = '#86c592'; g.beginPath(); g.roundRect(34, 30, w - 46, 6, 3); g.fill(); check(g, 16, 33, 6); });
  const colours = () => ads[biz.field] || ads.food;
  let photo = null;
  function letter() {
    const a = colours(), src = `/images/gen/${ads[biz.field] ? biz.field : 'food'}-hero-480.webp`;
    if (photo?.src !== src) { const img = new Image(); photo = { src, img }; img.onload = () => { delete pictures.letter; }; img.src = src; }
    return picture('letter', 100, 128, (g, w, h) => {
      sheet(g, 0, 0, w, h, 4, a.bg); const { img } = photo;
      if (img.complete && img.naturalWidth) { g.save(); g.beginPath(); g.roundRect(0, 0, w, 62, [4, 4, 0, 0]); g.clip(); g.drawImage(img, img.naturalWidth * .06, 0, img.naturalHeight * 1.28, img.naturalHeight * .8, 0, 0, w, 62); g.restore(); }
      fit(g, biz.name || 'העסק שלכם', w - 8, 78, 20, a.fg, w - 16, 'Miriam Libre');
      g.globalAlpha = .55; g.fillStyle = a.fg; g.fillRect(20, 92, w - 28, 3.5); g.fillRect(38, 99, w - 46, 3.5); g.globalAlpha = 1; g.beginPath(); g.roundRect(w - 48, 108, 40, 12, 6); g.fill();
    }, 1.35);
  }
  const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי'], HOURS = ['10:00', '12:30', '09:15', '17:00', '16:30', '11:00'];
  const day = (i, done) => picture(`d${i}${done}`, 150, 150, (g, w, h) => {
    sheet(g, 0, 0, w, h, 14, '#fff4ef'); g.fillStyle = '#d5191b'; g.beginPath(); g.roundRect(0, 0, w, 42, [14, 14, 0, 0]); g.fill(); g.textAlign = 'center'; words(g, DAYS[i], w / 2, 22, 24, '#fff', 800);
    words(g, HOURS[i], w / 2, 84, 50, '#1a0c0d', 700, 'Miriam Libre'); if (done) { g.fillStyle = '#c9f4bd'; g.beginPath(); g.roundRect(34, 114, w - 68, 25, 12); g.fill(); check(g, w / 2 - 2, 127, 8); } else { g.fillStyle = '#ead7d2'; g.beginPath(); g.roundRect(44, 123, w - 88, 7, 4); g.fill(); }
  }, 1.1);
  const ticket = (sum, paid) => picture(`t${sum}${paid}`, 92, 36, (g, w, h) => { sheet(g, 0, 0, w, h, 18, paid ? '#1f9a5c' : '#fff4ef'); g.textAlign = 'center'; words(g, paid ? 'שולם' : `${sum.toLocaleString('en-US')} ₪`, w / 2, h / 2 + 1, 19, paid ? '#fff' : '#1a0c0d', 800); });
  function stamp(pic, x, y, size = 1, alpha = 1, turn = 0, lean = 1) {
    if (alpha <= .01 || size <= .01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    if (turn || lean !== 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size * lean, size); ctx.drawImage(pic.c, -pic.w / 2, -pic.h / 2, pic.w, pic.h); ctx.restore(); }
    else ctx.drawImage(pic.c, x - pic.w / 2 * size, y - pic.h / 2 * size, pic.w * size, pic.h * size);
    ctx.globalAlpha = 1;
  }

  /* ---------- the crowds: behind the thread (back) or in front of it (front), from the middle of their place ---------- */
  /** Places for n messages, far ones small and high, none of them on top of another of its own size. */
  function spread(c) {
    const out = [];
    for (let i = 0; i < c.n; i++) {
      const z = 1 - .70 * ((i + .5) / c.n) ** .62, half = 62 * z * c.size; let best = null, far = -1;
      for (let j = 0; j < 40; j++) { const x = mix(c.x[0] + half * .7, c.x[1] - half * .7, luck(i * 41 + j)), y = mix(c.y[0], c.y[1], clamp((z - .30) / .70 * .86 + (luck(i * 53 + j + 9) - .36) * .40)), near = Math.min(1e6, ...out.map(o => Math.hypot((o.x - x) / 1.9, o.y - y) / (o.z + z))); if (near > far) { far = near; best = { i, z, x, y }; } }
      out.push(best);
    }
    return out.sort((a, b) => a.z - b.z);
  }
  const WEEK = 2.1;                                         // seconds between two days
  const crowds = {
    // Everyone writes at once, row behind row to the horizon, and every one of them is answered a moment later.
    bot: { back(c, make, t) {
      const rows = plan === TALL ? 5 : 6, last = 1 / (1 + .40 * (rows - 1));
      for (let r = rows - 1; r >= 0; r--) {
        const z = c.near / (1 + .40 * r), y = mix(c.y[0], c.y[1], (z / c.near - last) / (1 - last)), gap = c.wide * z, n = Math.ceil((c.x[1] - c.x[0]) / gap / 2);
        for (let i = -n; i <= n; i++) {
          const key = r * 31 + i + 40, mid = (c.x[0] + c.x[1]) / 2, x = mid + (i + (r % 2 ? 0 : .5)) * gap + (luck(key) - .5) * gap * .16; if (x < c.x[0] || x > c.x[1]) continue;
          const order = (Math.abs(x - mid) / (c.x[1] - c.x[0]) + r * .09), come = pop((make - order * .42) * 9), beat = (t * .16 + luck(key + 7)) % 1, back = pop((make - .22 - order * .5) * 9) * (beat < .2 ? 0 : pop((beat - .2) * 14));
          const far = mix(1, .30, r / rows) * (c.fade ? clamp((c.x[1] - x) / c.fade) : 1) * (beat < .05 ? beat * 20 : 1), up = y + Math.sin(t * 1.1 + key) * 1.6 * z;
          stamp(asks(key % 12), x + 9 * z, up - 21 * z, z * come, far); stamp(says(key % 3), x - 12 * z, up + 18 * z, z * back, far);
        }
      }
    } },
    // One message, and a strand of the thread to every customer.
    send: { back(c, make, t) {
      const all = c.spread ||= spread(c);
      const [fx, fy] = c.from, lines = [new Path2D(), new Path2D(), new Path2D()], ends = [], run = new Path2D();
      for (const s of all) {
        const g = soft(span(make, .06 + luck(s.i) * .34, .42 + luck(s.i) * .46)); if (g <= 0) continue;
        const sway = Math.sin(t * .9 + s.i) * 5 * s.z, ex = s.x + sway, ey = s.y + Math.cos(t * .7 + s.i * 2) * 3 * s.z + 24 * s.z * c.size, ax = mix(fx, ex, .10), ay = mix(fy, ey, .55), bx = mix(fx, ex, .96), by = mix(fy, ey, .62);
        // the first part of the curve, cut at g
        const q = (a, b) => a + (b - a) * g, x1 = q(fx, ax), y1 = q(fy, ay), mx = q(ax, bx), my = q(ay, by), x3 = q(bx, ex), y3 = q(by, ey), x2 = q(x1, mx), y2 = q(y1, my), x4 = q(mx, x3), y4 = q(my, y3), x5 = q(x2, x4), y5 = q(y2, y4), line = lines[s.z < .5 ? 0 : s.z < .75 ? 1 : 2];
        line.moveTo(fx, fy); line.bezierCurveTo(x1, y1, x2, y2, x5, y5); ends.push([s, x5, y5, pop(span(make, .36 + luck(s.i) * .42, .50 + luck(s.i) * .44))]);
        if (g >= 1 && s.i % 2) { const u = (t * .45 + luck(s.i + 3)) % 1, v = 1 - u, dx = v * v * v * fx + 3 * v * v * u * ax + 3 * v * u * u * bx + u * u * u * ex, dy = v * v * v * fy + 3 * v * v * u * ay + 3 * v * u * u * by + u * u * u * ey, r = 2.6 * s.z * plan.thick / 8; run.moveTo(dx + r, dy); run.arc(dx, dy, r, 0, 7); }
      }
      const T = plan.thick; ctx.lineCap = 'round';
      [['#4f0c12', .20], ['#8f1018', .28], ['#dc1f1e', .36]].forEach(([color, w], i) => { ctx.strokeStyle = color; ctx.lineWidth = T * w; ctx.stroke(lines[i]); });
      ctx.fillStyle = '#ffd9d1'; ctx.fill(run);
      for (const [s, x, y, big] of ends) stamp(note(s.i % 12), x, y - 24 * s.z * c.size, s.z * c.size * big, mix(.34, 1, span(s.z, .28, .72)));
    } },
    // The envelope is paper: a back, the letters that come out of it, and a pocket in front of them.
    mail: { back(c, make, t) {
      const [mx, my] = c.mouth, h = c.half, shut = span(make, .18, .44), tip = my - h * .70 * span(make, .52, .68); if (shut <= 0) return;
      ctx.globalAlpha = shut; ctx.fillStyle = '#5a0d13'; ctx.beginPath(); ctx.moveTo(mx - h, my); ctx.lineTo(mx, tip); ctx.lineTo(mx + h, my); ctx.lineTo(mx + h, my + h * 1.18); ctx.lineTo(mx - h, my + h * 1.18); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      const open = span(make, .62, .98), pic = letter(); if (open > 0) {
        const list = Array.from({ length: c.n }, (_, j) => { const u = (t * .105 + j / c.n) % 1; return [u, j]; }).sort((a, b) => a[0] - b[0]);
        for (const [u, j] of list) {
          if (luck(j + 50) > open * 1.3) continue;
          const way = (j % 2 ? 1 : -1) * (.45 + .75 * luck(j)), out = u ** 1.25, x = mx + way * (way > 0 ? c.side[1] - mx : mx - c.side[0]) * .92 * out, rise = Math.sin(Math.min(1, u * 1.25) * Math.PI * .62), y = my + h * .30 - (my + h * .30 - c.top) * .96 * rise * (.66 + .34 * luck(j + 9)) + 120 * c.size * u * u * u, z = c.size * (.34 + .86 * out);
          const fade = Math.min(1, (1 - u) * 5, u * 12, (y - c.top + 64 * z) / (50 * c.size)); stamp(pic, x, y, z, fade, (luck(j + 20) - .5) * 2.4 * out + Math.sin(t + j) * .06, .72 + .28 * Math.cos(t * .8 + j * 1.7));
        }
      }
      ctx.globalAlpha = shut; ctx.fillStyle = '#f7e6df'; ctx.beginPath(); ctx.moveTo(mx - h, my); ctx.lineTo(mx, my + h * .76); ctx.lineTo(mx + h, my); ctx.lineTo(mx + h, my + h * 1.24); ctx.lineTo(mx - h, my + h * 1.24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ecd3ca'; ctx.beginPath(); ctx.moveTo(mx - h, my + h * 1.24); ctx.lineTo(mx, my + h * .80); ctx.lineTo(mx + h, my + h * 1.24); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    } },
    // The days hang from the thread and pass by; each time one reaches the middle the bell rings and its reminder goes out.
    remind: { back(c, make, t, s) {
      const on = span(make, .62, .96); if (on <= 0) return;
      const step = Math.floor(s.beat), move = s.beat - step, pos = step + soft(span(move, .62, 1));
      for (let u = plan === TALL ? 1 : 3; u >= 0; u--) for (const side of u ? [-1, 1] : [1]) {
        const i = Math.round(pos) + u * side, d = i - pos, far = Math.abs(d), z = c.size / (1 + far * .52), x = c.x - Math.sign(d) * (1 - 1 / (1 + far * .78)) * c.far * 2.05;
        if (x < c.rope[0] - 60 || x > c.rope[1] + 60) continue;
        const come = pop(span(on, .05 + far * .1, .45 + far * .1)), swing = Math.sin(t * 1.3 + i) * .025 + (far < .6 ? Math.sin(t * 9) * .05 * Math.exp(-move * 5) : 0), y = c.line + 14 * z;
        ctx.save(); ctx.translate(x, y - 14 * z); ctx.rotate(swing); ctx.fillStyle = '#a80f14'; ctx.globalAlpha = come; ctx.fillRect(-3.5 * z, -8 * z, 7 * z, 34 * z); stamp(day(((i % 6) + 6) % 6, d <= .3), 0, 14 * z + 75 * z, z * come, far < 1.4 ? 1 : mix(.8, .3, clamp((far - 1.4) / 2.4))); ctx.restore();
      }
    } },
    // Payments run along the thread like beads, and come out of the sign paid.
    pay: { front(c, make, t, s) {
      const { X, Y, D } = way, [from, to, cuts] = way.marks[s.n], end = D[cuts[0][1]], start = D[cuts[0][0]], [ax, ay] = plan.places[s.n].at, sums = wordsOf(biz.field).sums, turn = mix(start, end, c.turn), head = D[Math.min(way.N - 1, Math.floor(s.head))], off = s.flow % c.gap, first = Math.floor(s.flow / c.gap);
      let i = cuts[0][1];
      for (let j = 0; j < 26; j++) {
        const d = end - (j + 1) * c.gap + off; if (d > head - 20) continue; if (d < start) break;
        while (i > 0 && D[i] > d) i--;
        const id = first - j, sum = sums[((id % 5) + 5) % 5], paid = d > turn, along = (d - start) / (end - start), near = clamp((end - d) / 50) * clamp((d - start) / 50) * clamp(Math.max(c.back[0] - along, along - c.back[1]) * 24), bump = paid ? 1 + .35 * clamp(1 - (d - turn) / 60) : 1;
        stamp(ticket(sum, paid), X[i] - ax, Y[i] - ay, c.size * bump, near);
      }
    } },
    // Every light is a site that answers. One goes red, and comes back.
    monitor: { back(c, make, t, s) {
      const rows = plan === TALL ? 5 : 6, down = make >= .44 && make < .74, warm = make >= .74; let it = null;
      for (let r = rows - 1; r >= 0; r--) {
        const z = c.near / (1 + .34 * r), y = mix(c.y[0], c.y[1], (z / c.near - .3) / .7), gap = c.wide * z, n = Math.ceil((c.x[1] - c.x[0]) / gap / 2), mid = (c.x[0] + c.x[1]) / 2;
        for (let i = -n; i <= n; i++) {
          const x = mid + (i + (r % 2 ? .5 : 0)) * gap; if (x < c.x[0] || x > c.x[1]) continue;
          const key = r * 17 + i + 20, on = pop((make - luck(key) * .2) * 12), blink = .72 + .28 * Math.sin(t * 1.6 + key * 2.1), hit = r === 1 && i === c.hit, hide = c.clear && x > c.clear[0] && x < c.clear[2] && y > c.clear[1] && y < c.clear[3]; if (on <= 0 || hide) continue;
          if (hit) { it = [x, y, z]; continue; }
          ctx.globalAlpha = mix(1, .35, r / rows) * blink * (down ? .45 : 1); ctx.drawImage(lamp('#8ff0b4', '60,220,130').c, x - 46 * z * on, y - 46 * z * on, 92 * z * on, 92 * z * on);
        }
      }
      if (it) { const [x, y, z] = it, wave = (t * .8) % 1, size = (down ? 118 + 18 * Math.sin(t * 7) : warm ? 74 : 50) * z; ctx.globalAlpha = 1; ctx.drawImage((down ? lamp('#ff6a58', '255,50,34') : lamp('#8ff0b4', '60,220,130')).c, x - size, y - size, size * 2, size * 2);
        if (down || warm) { ctx.globalAlpha = (1 - wave) * .8; ctx.strokeStyle = down ? '#ff4536' : '#5fe39a'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.arc(x, y, (16 + wave * 110) * z, 0, 7); ctx.stroke(); } }
      ctx.globalAlpha = 1;
    } },
  };
  const lamp = (core, glowing) => picture(`l${core}`, 72, 72, (g, w) => { const f = g.createRadialGradient(36, 36, 0, 36, 36, 46); f.addColorStop(0, '#fff'); f.addColorStop(.13, core); f.addColorStop(.2, `rgba(${glowing},.55)`); f.addColorStop(.5, `rgba(${glowing},.14)`); f.addColorStop(1, `rgba(${glowing},0)`); g.fillStyle = f; g.fillRect(-14, -14, w + 28, w + 28); });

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
    const m = moment(p), { X, Y, NX, NY, D } = way, h = Math.min(way.N - 1, m.head), i1 = Math.floor(h), f = h - i1, t = now / 1000;
    const live = i => (Math.sin(D[i] * .0105 + t * 1.5) * 1.5 + Math.sin(D[i] * .027 - t * 1.1) * .7) * plan.thick * .11;
    const i2 = Math.min(way.N - 1, i1 + 1), hx = mix(X[i1], X[i2], f), hy = mix(Y[i1], Y[i2], f);
    // the camera leans a little towards the head, so even the drawing is a movement
    const lean = plan === TALL ? 5 : 20, cx = m.x + clamp((hx - m.x) * .04, -lean, lean), cy = m.y + clamp((hy - m.y) * .04, -lean, lean), z = m.z * k, c = Math.cos(m.turn) * z, s = Math.sin(m.turn) * z, mx = W / 2, my = S / 2 - (plan === TALL ? 18 : 0);      // on a phone the button keeps the bottom
    const sx = (x, y) => (x - cx) * c - (y - cy) * s + mx, sy = (x, y) => (x - cx) * s + (y - cy) * c + my, shown = [];

    stations.forEach((st, n) => {
      const spot = plan.places[n], [ax, ay] = spot.at, x = sx(ax, ay), y = sy(ax, ay), show = Math.abs(x - mx) < W * 1.1 && Math.abs(y - my) < H * 1.1;
      if (show !== st.on) { st.on = show; st.el.style.visibility = show ? 'visible' : 'hidden'; }
      const here = n === m.leg && (n > 0 || p > -ENTER * .9);
      if (here !== st.here) { st.here = here; st.el.classList.toggle('is-here', here); st.el.inert = !here; }
      if (show) st.el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${m.turn.toFixed(5)}rad) scale(${m.z.toFixed(4)})`;
      const part = n < m.leg ? 1 : n > m.leg ? 0 : m.make;
      (spot.cues || []).forEach(([when, name]) => st.el.classList.toggle(name, part >= when));
      if (st.thing) { const on = part >= spot.thing[4]; if (st.lit !== on) { st.lit = on; st.since = t; st.thing.classList.toggle('is-on', on); if (on && !force) tell('stop', { n: (n - 1) % 5 }); } }
      if (show && part > 0 && n) shown.push([st, n, part, ax, ay]);
    });
    glow.style.transform = `translate(${sx(hx, hy).toFixed(1)}px,${sy(hx, hy).toFixed(1)}px)`;
    dawn.style.opacity = (soft(clamp((p - OPEN - LEG * (MORNING - 1)) / (LEG * .8))) * (1 - soft(clamp((p - OPEN - LEG * MORNING) / (LEG * .4))))).toFixed(3);

    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(c * ratio, s * ratio, -s * ratio, c * ratio, (mx - cx * c + cy * s) * ratio, (my - cx * s - cy * c) * ratio);
    const crowd = when => { for (const [st, n, part, ax, ay] of shown) { const act = crowds[automations[n - 1].id]?.[when]; if (!act) continue; ctx.save(); ctx.translate(ax, ay); act(plan.places[n].many, part, t, st); ctx.restore(); } };
    for (const [st, n, part] of shown) lively(st, n, part, t, m.head);
    crowd('back');

    /* ---------- the thread ---------- */
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const T = plan.thick, reachX = (W / 2 + 60) / z * 1.06, reachY = (Math.max(S / 2, H - S / 2) + 80) / z * 1.08, line = new Path2D(), shade = new Path2D(), light = new Path2D(), CH = 24, bell = ringing(shown);
    let open = false;
    for (let i = 0; i <= i1; i += 2) {
      // leave out whole stretches that are far from the screen
      if (i % CH === 0 && !open && (Math.abs(X[i] - cx) > reachX + CH * STEP * 1.3 || Math.abs(Y[i] - cy) > reachY + CH * STEP * 1.3) && i + CH < i1) { i += CH - 2; continue; }
      const off = live(i); let x = X[i] + NX[i] * off, y = Y[i] + NY[i] * off; const inside = Math.abs(x - cx) < reachX + 40 && Math.abs(y - cy) < reachY + 40;
      if (!inside) { if (open) { line.lineTo(x, y); open = false; } continue; }
      if (bell && i >= bell.from && i <= bell.to) { const a = bell.angle * clamp(Math.min(i - bell.from, bell.to - i) / 26), dx = x - bell.x, dy = y - bell.y; x = bell.x + dx * Math.cos(a) - dy * Math.sin(a); y = bell.y + dx * Math.sin(a) + dy * Math.cos(a); }
      if (!open) { line.moveTo(x, y); open = true; } else line.lineTo(x, y);
      // two plies laid round each other: slanted strokes across the thread, a lit one and a dark one in turn
      const tx = NY[i], ty = -NX[i], a = T * .40, b = T * .34, nx = NX[i], ny = NY[i];
      light.moveTo(x - nx * a - tx * b, y - ny * a - ty * b); light.quadraticCurveTo(x - nx * a * .1 + tx * b * .1, y - ny * a * .1 + ty * b * .1, x + nx * a * .8 + tx * b, y + ny * a * .8 + ty * b);
      const jx = x + tx * STEP, jy = y + ty * STEP;
      shade.moveTo(jx - nx * a * 1.15 - tx * b, jy - ny * a * 1.15 - ty * b); shade.lineTo(jx + nx * a * 1.15 + tx * b, jy + ny * a * 1.15 + ty * b);
    }
    if (open) line.lineTo(hx + NX[i1] * live(i1), hy + NY[i1] * live(i1));
    ctx.save(); ctx.translate(T * .35, T * 1.1); ctx.strokeStyle = 'rgba(0,0,0,.34)'; ctx.lineWidth = T * 1.1; ctx.stroke(line); ctx.restore();
    for (const [w, a] of [[6.4, .022], [4.6, .028], [3, .04]]) { ctx.strokeStyle = `rgba(255,56,40,${a})`; ctx.lineWidth = T * w; ctx.stroke(line); }
    ctx.strokeStyle = '#7c0810'; ctx.lineWidth = T; ctx.stroke(line);
    ctx.strokeStyle = '#dc1f1e'; ctx.lineWidth = T * .74; ctx.stroke(line);
    ctx.strokeStyle = '#8a0a12'; ctx.lineWidth = T * .17; ctx.stroke(shade);
    ctx.strokeStyle = '#ff7a66'; ctx.lineWidth = T * .16; ctx.stroke(light);
    crowd('front');
    const pulse = 1 + .07 * Math.sin(t * 3), r = spark.width / 2 * pulse;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(spark, sx(hx, hy) * ratio - r, sy(hx, hy) * ratio - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- what goes on by itself while the visitor looks ---------- */
  const TALK = 5.2;
  function lively(st, n, part, t, head) {
    const id = automations[n - 1].id, on = st.lit ? t - st.since : 0;
    if (id === 'bot' && st.lit) { const u = on % TALK, say = u < .9 ? 'ask' : u < 2 ? 'think' : 'say'; if (st.thing.dataset.talk !== say) st.thing.dataset.talk = say; }
    if (id === 'remind') {
      // the scroll brings the first two days, the clock brings the rest
      st.beat = part * 2 + (st.lit ? on / WEEK : 0); const now = Math.floor(st.beat);
      if (st.lit && now !== rung) { rung = now; const who = st.thing.querySelector('.rm-who'), hour = st.thing.querySelector('.rm-at'); who.textContent = names[((now % 12) + 12) % 12]; hour.textContent = HOURS[((now % 6) + 6) % 6]; st.thing.classList.remove('is-new'); void st.thing.offsetWidth; st.thing.classList.add('is-new'); }
    }
    if (id === 'pay') {
      const c = plan.places[n].many; st.n = n; st.head = head; st.flow = part * c.gap * 6 + (st.lit ? on * c.gap * .62 : 0);
      const now = Math.floor((st.flow + c.gap * 2) / c.gap); if (now !== counted) { counted = now; const sums = wordsOf(biz.field).sums; let sum = 0; for (let i = 0; i < now; i++) sum += sums[i % 5]; const out = st.thing.querySelector('output'); if (out) out.textContent = sum.toLocaleString('en-US'); if (st.lit) { st.thing.classList.remove('is-new'); void st.thing.offsetWidth; st.thing.classList.add('is-new'); } }
    }
  }
  /** The bell on the thread swings each time a day reaches the middle. */
  function ringing(shown) {
    const hit = shown.find(([, n]) => automations[n - 1].id === 'remind'); if (!hit) return null;
    const [st, n, part, ax, ay] = hit, [from, to] = way.marks[n][2][0], [, x, y, size] = plan.places[n].draw[0]; if (part < .55) return null;
    const u = (st.beat - Math.floor(st.beat)) * WEEK; return { from, to, x: ax + x, y: ay + y - 120 * size, angle: .30 * Math.sin(u * 15) * Math.exp(-u * 2.1) };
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
  new IntersectionObserver(all => { const was = seen; seen = all.at(-1).isIntersecting; if (seen && !was) requestAnimationFrame(tick); if (!seen && was) tell('quiet'); }, { rootMargin: '10%' }).observe(root);
  // the browser bar of a phone changes the height a little all the time; only a real change is measured again
  new ResizeObserver(() => { if (!way || stage.clientWidth !== W || Math.abs(stage.clientHeight - H) > 120) measure(); }).observe(stage);
  document.fonts?.ready.then(() => { pictures = {}; if (way) paint(performance.now(), true); });
  return { dress };
}

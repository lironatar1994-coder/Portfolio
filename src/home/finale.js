// The ending. Five thin threads come down from above, each holding one thing the page has shown. They join into one,
// and that thread stitches the words "בואו נדבר" (going behind the cloth between strokes, as embroidery does) and ties
// itself round the button. A function of the scroll position, on one canvas; at rest the thread only breathes.
import { tell } from './tell.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const soft = t => t * t * (3 - 2 * t);
const part = (p, a, b) => clamp((p - a) / (b - a));

// Letters as strokes of one thread. y runs 0 to 1 downward; x runs from the right edge of the letter to the left.
const LETTERS = {
  ב: [.72, 'M.66 0H.30Q.13 0 .13 .17V1', 'M0 1H.72'],
  ו: [.28, 'M.28 0H.20Q.06 0 .06 .14V1'],
  א: [.78, 'M.05 0V.16Q.05 .40 .33 .56', 'M.72 0L.05 1', 'M.45 .40Q.73 .52 .73 .80V1'],
  נ: [.48, 'M.32 0H.24Q.10 0 .10 .14V.86Q.10 1 .24 1H.48'],
  ד: [.70, 'M.70 0H0', 'M.14 0V1'],
  ר: [.62, 'M.62 0H.28Q.10 0 .10 .18V1'],
};
// The thread arrives from above, so the very first letter begins with its stem.
const FIRST = ['M.13 .02V1', 'M0 1H.72', 'M.13 .17Q.13 0 .30 0H.66'];
const GAP = .27, SPACE = .56, STEP = 5;
const wide = word => [...word].reduce((sum, c) => sum + LETTERS[c][0] + GAP, -GAP);
// Where the five threads hang, as parts of the screen: across, down.
const HANG = { wide: [[.86, .115], [.69, .185], [.5, .085], [.31, .185], [.14, .115]], tall: [[.84, .058], [.62, .122], [.36, .058], [.17, .122], [.52, .186]] };

const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
function sample(d, at, step = STEP) {
  probe.setAttribute('d', d); const long = probe.getTotalLength(), scale = Math.hypot(...['x', 'y'].map(k => at({ x: 1, y: 0 })[k === 'x' ? 0 : 1] - at({ x: 0, y: 0 })[k === 'x' ? 0 : 1])) || 1;
  const n = Math.max(2, Math.round(long * scale / step)); return Array.from({ length: n + 1 }, (_, i) => at(probe.getPointAtLength(long * i / n)));
}
const as = p => [p.x, p.y];
/** Points of one unbroken stretch, with its normals and length. hop: it runs behind the cloth and is not drawn. */
function stretch(pts, hop = false) {
  const n = pts.length, N = [], D = [0];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]); if (i) D.push(D[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
  return { pts, N, D, long: D[n - 1], hop };
}

export function startFinale({ still }) {
  const root = document.querySelector('.rise'), stage = root.querySelector('.fin'), canvas = stage.querySelector('canvas'), box = stage.querySelector('.fin-word'), button = stage.querySelector('.fin-go'), tags = [...stage.querySelectorAll('.fin-tags li')];
  if (still) return;
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, ratio = 1, T = 14, hang = [], main = [], total = 0, p = -1, seen = false, frames = 0, lastY = null, spark = null, done = null;

  function measure() {
    W = stage.clientWidth; H = stage.clientHeight; if (H < 200) return;
    ratio = Math.min(devicePixelRatio || 1, W < 900 ? 2 : 1.75); canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    const base = stage.getBoundingClientRect(), b = box.getBoundingClientRect(), g = button.getBoundingClientRect(), tall = W < 900, S = stage.querySelector('.fin-see').offsetHeight;
    const lines = tall ? ['בואו', 'נדבר'] : ['בואו נדבר'], span = text => text.split(' ').reduce((sum, w) => sum + wide(w) + SPACE, -SPACE), most = Math.max(...lines.map(span));
    const LEAD = 1.36, room = [b.width, b.height], h = Math.min(room[0] / (most + .1), room[1] / (1 + LEAD * (lines.length - 1) + .16)); T = h * (tall ? .135 : .13);
    const top = b.top - base.top + (room[1] - h * (1 + LEAD * (lines.length - 1))) / 2, mid = b.left - base.left + room[0] / 2;
    spark = makeSpark(T * ratio);

    // the threads that come down and join
    const J = [W * .5, S * (tall ? .262 : .252)];
    hang = HANG[tall ? 'tall' : 'wide'].map(([x, y], i) => {
      const X = x * W, Y = y * S; tags[i].style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-50%)`;
      return stretch(sample(`M${X} -40C${X} ${Y * .4} ${X} ${Y * .7} ${X} ${Y}C${X} ${mix(Y, J[1], .62)} ${mix(X, J[0], .82)} ${mix(Y, J[1], .66)} ${J[0]} ${J[1]}`, as));
    });
    // the one that writes
    main = []; let end = J;
    const run = (to, bend = 0, hop = false) => { const far = Math.hypot(to[0] - end[0], to[1] - end[1]); main.push(stretch(sample(hop ? `M${end}L${to}` : `M${end}C${end[0]} ${end[1] + far * .5} ${to[0] + bend} ${to[1] - far * (bend ? 0 : .5)} ${to}`, as), hop)); end = to; };
    const bend = (to, c1, c2) => { main.push(stretch(sample(`M${end}C${c1} ${c2} ${to}`, as))); end = to; };
    let first = true;
    lines.forEach((text, row) => {
      let x = mid + span(text) * h / 2; const y = top + row * h * LEAD;
      for (const c of text) {
        if (c === ' ') { x -= (SPACE - GAP) * h; continue; }
        const [w, ...strokes] = LETTERS[c];
        for (const d of first ? FIRST : strokes) {
          const pts = sample(d, q => [x - q.x * h, y + q.y * h]), to = pts[0], far = to[0] - end[0], fall = to[1] - end[1];
          if (end === J) bend(to, tall ? [J[0], J[1] + fall * .7] : [J[0] + far * .02, J[1] + fall * .62], tall ? [to[0], to[1] - fall * .9] : [to[0], to[1] - fall * 1.15]); else run(to, 0, true);
          main.push(stretch(pts)); end = pts.at(-1);
        }
        first = false;
        x -= (w + GAP) * h;
      }
    });
    // down to the button, and once round it
    const pad = T * .5 + 5, L = g.left - base.left - pad, R = g.right - base.left + pad, U = g.top - base.top - pad, B = g.bottom - base.top + pad, r = 16, cx = (L + R) / 2;
    // from the last letter straight down onto the button when it is under it, otherwise into its side
    if (end[0] > L + r && end[0] < R - r) {
      const x = end[0]; bend([x, U], [x, mix(end[1], U, .4)], [x, mix(end[1], U, .6)]);
      main.push(stretch(sample(`M${x} ${U}H${R - r}Q${R} ${U} ${R} ${U + r}V${B - r}Q${R} ${B} ${R - r} ${B}H${L + r}Q${L} ${B} ${L} ${B - r}V${U + r}Q${L} ${U} ${L + r} ${U}H${x}`, as)));
    } else {
      const m = (U + B) / 2; bend([L, m], [end[0], mix(end[1], m, .95)], [mix(end[0], L, .45), m]);
      main.push(stretch(sample(`M${L} ${m}V${U + r}Q${L} ${U} ${L + r} ${U}H${R - r}Q${R} ${U} ${R} ${U + r}V${B - r}Q${R} ${B} ${R - r} ${B}H${L + r}Q${L} ${B} ${L} ${B - r}V${m}`, as)));
    }
    let at = 0; for (const s of main) { s.from = at; at += s.long * (s.hop ? .3 : 1); s.to = at; } total = at;
    lastY = null; paint(performance.now(), true);
  }
  function makeSpark(size) {
    const c = document.createElement('canvas'), r = size * 4.5; c.width = c.height = r * 2; const g = c.getContext('2d'), f = g.createRadialGradient(r, r, 0, r, r, r);
    f.addColorStop(0, '#fff'); f.addColorStop(.1, '#fff'); f.addColorStop(.16, 'rgba(255,170,150,.95)'); f.addColorStop(.28, 'rgba(255,74,54,.55)'); f.addColorStop(.55, 'rgba(255,50,36,.14)'); f.addColorStop(1, 'rgba(255,40,30,0)');
    g.fillStyle = f; g.fillRect(0, 0, r * 2, r * 2); return c;
  }

  /** Lay a stretch, up to `upto` of its length, into the paths. Returns where it ends. */
  function lay(s, upto, thick, t, sway, { line, light, shade }) {
    const { pts, N, D } = s, a = thick * .40, b = thick * .34, every = Math.max(1, Math.round(thick * .56 / STEP)), reach = every * STEP * .5; let open = false, last = pts[0];
    for (let i = 0; i < pts.length; i++) {
      if (D[i] > upto) break;
      const off = sway * (Math.sin(D[i] * .011 + t * 1.5) * 1.5 + Math.sin(D[i] * .027 - t * 1.1) * .7), nx = N[i][0], ny = N[i][1], tx = ny, ty = -nx, x = pts[i][0] + nx * off, y = pts[i][1] + ny * off;
      open ? line.lineTo(x, y) : line.moveTo(x, y); open = true; last = [x, y];
      if (i % every) continue;
      light.moveTo(x - nx * a - tx * b, y - ny * a - ty * b); light.quadraticCurveTo(x - nx * a * .1 + tx * b * .1, y - ny * a * .1 + ty * b * .1, x + nx * a * .8 + tx * b, y + ny * a * .8 + ty * b);
      const jx = x + tx * reach, jy = y + ty * reach; shade.moveTo(jx - nx * a * 1.15 - tx * b, jy - ny * a * 1.15 - ty * b); shade.lineTo(jx + nx * a * 1.15 + tx * b, jy + ny * a * 1.15 + ty * b);
    }
    return last;
  }
  function dye({ line, light, shade }, thick, glow) {
    if (glow) for (const [w, a] of [[4.4, .012], [3.7, .014], [3.1, .017], [2.6, .02], [2.1, .026], [1.7, .034], [1.35, .05]]) { ctx.strokeStyle = `rgba(255,56,40,${a})`; ctx.lineWidth = thick * w; ctx.stroke(line); }
    ctx.strokeStyle = '#7c0810'; ctx.lineWidth = thick; ctx.stroke(line); ctx.strokeStyle = '#e02220'; ctx.lineWidth = thick * .76; ctx.stroke(line);
    ctx.strokeStyle = '#8a0a12'; ctx.lineWidth = thick * .15; ctx.stroke(shade); ctx.strokeStyle = '#f9543f'; ctx.lineWidth = thick * .17; ctx.stroke(light);
    if (thick < 9) return;
    // it is round: light along the upper edge, shadow along the lower one
    ctx.save(); ctx.translate(thick * .13, thick * .20); ctx.strokeStyle = 'rgba(58,0,8,.42)'; ctx.lineWidth = thick * .36; ctx.stroke(line); ctx.restore();
    ctx.save(); ctx.translate(-thick * .12, -thick * .19); ctx.strokeStyle = 'rgba(255,190,176,.34)'; ctx.lineWidth = thick * .17; ctx.stroke(line); ctx.restore();
  }
  const paths = () => ({ line: new Path2D(), light: new Path2D(), shade: new Path2D() });

  function paint(now, force) {
    const room = root.offsetHeight - H, target = clamp((-root.getBoundingClientRect().top + H * .55) / (room * .94 + H * .55));
    p += (target - p) * (force ? 1 : .14); if (Math.abs(target - p) < .0004) p = target;
    const t = now / 1000, down = soft(part(p, .04, .34)), head = part(p, .32, .95) * total;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const thin = paths(), fine = Math.max(4, T * .34);
    hang.forEach((s, i) => { const q = clamp(down * 1.35 - i * .07) * s.long; if (q > 0) lay(s, q, fine, t + i * 2, fine * .28, thin); const on = q > s.D[Math.floor(s.pts.length * .4)]; if (tags[i].on !== on) { tags[i].on = on; tags[i].classList.toggle('is-on', on); } });
    dye(thin, fine, true);
    const thick = paths(); let tip = null;
    for (const s of main) { if (head <= s.from) break; const q = clamp((head - s.from) / (s.to - s.from)) * s.long; if (!s.hop) { const e = lay(s, q, T, t, T * .035, thick); if (head < s.to) tip = e; } else if (head < s.to) tip = null; }
    if (head > 0) dye(thick, T, true);
    if (tip) { ctx.globalCompositeOperation = 'lighter'; const r = spark.width / 2 / ratio; ctx.drawImage(spark, tip[0] - r, tip[1] - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over'; }
    const tied = head >= main.at(-1).from + (main.at(-1).to - main.at(-1).from) * .5;
    if (tied !== done) { done = tied; stage.classList.toggle('is-tied', tied); if (tied && !force) tell('arrive'); }
  }
  function tick(now) {
    if (!seen) return;
    requestAnimationFrame(tick);
    const y = root.getBoundingClientRect().top; frames++;
    if (y === lastY && frames % 2) return;                             // at rest, half the frames are enough to breathe
    lastY = y; if (main.length) paint(now);
  }
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(tick); if (!seen && was) tell('quiet'); }, { rootMargin: '10%' }).observe(root);
  let w = 0, h = 0;
  new ResizeObserver(() => { if (stage.clientWidth !== w || Math.abs(stage.clientHeight - h) > 120) { w = stage.clientWidth; h = stage.clientHeight; measure(); } }).observe(stage);
  document.fonts?.ready.then(measure);
}

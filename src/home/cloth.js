// The cloth of everyone. Every name has a fixed place on one endless cloth, counted in threads; the camera moves over
// it by hand, wheel, pinch or keys, and a new name is woven in with one thread that goes back and forth.
import { createLoom } from './loom.js';

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);
const API = '/live/api/cloth', LONGEST = 28;

/* ---------- where every name goes ---------- */
const FACE = "'Miriam Libre','Assistant',Arial,sans-serif";
const tidy = text => [...String(text ?? '').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, LONGEST).join('').trim();
/** One name however it is typed. The service compares names the same way (threadOf in server/names.mjs). */
const same = text => tidy(text).toLowerCase().replace(/[^\p{L}\d]/gu, '');
/** A number between 0 and 1 that belongs to a text, so a name looks the same for everyone. */
function lot(text, salt) {
  let h = 2166136261 ^ salt;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
const FIRST = [56, 30, 40, 24, 46, 27, 34, 22, 38, 25];      // the first ten, in threads: large, and no two alike

/**
 * Sets names close together, like type in a frame. Each new name takes the free place nearest the middle and nothing
 * that is already there ever moves, so the same list always gives the same cloth.
 * tall: a cloth for a phone, higher than it is wide.
 */
export function createLayout({ tall = false } = {}) {
  const flat = tall ? .7 : 2.3, widest = tall ? 190 : 320, CELL = 32;
  const items = [], cells = new Map(), corners = [], box = { x0: 0, y0: 0, x1: 0, y1: 0 };
  const pen = document.createElement('canvas').getContext('2d');
  pen.font = `700 100px ${FACE}`; pen.direction = 'rtl'; pen.textAlign = 'right';
  const key = (x, y) => (y + 4096) * 8192 + x + 4096;
  function each(x0, y0, x1, y1, fn) {
    for (let y = Math.floor(y0 / CELL); y * CELL < y1; y++) for (let x = Math.floor(x0 / CELL); x * CELL < x1; x++) {
      const cell = cells.get(key(x, y));
      if (cell) for (const it of cell) if (it.l < x1 && it.r > x0 && it.t < y1 && it.b > y0 && fn(it)) return true;
    }
    return false;
  }
  const taken = (x, y, w, h) => each(x, y, x + w, y + h, () => true);

  // The ink of a name at its size: one line, or two when that makes a better block.
  function shape(name, n) {
    const a = lot(name, 1), b = lot(name, 2), words = name.split(' ');
    const want = n < FIRST.length ? FIRST[n] : a < .6 ? 20 + b * 5 : a < .85 ? 27 + b * 11 : a < .96 ? 42 + b * 14 : 64 + b * 16;
    const ink = line => { const m = pen.measureText(line); return { line, left: m.actualBoundingBoxLeft / 100, right: m.actualBoundingBoxRight / 100, up: m.actualBoundingBoxAscent / 100, down: m.actualBoundingBoxDescent / 100 }; };
    const wide = lines => Math.max(...lines.map(l => l.left + l.right));
    let lines = [ink(name)];
    if (words.length > 1 && (wide(lines) * want > widest || (name.length > 8 && lot(name, 3) < .3))) {
      const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')].map(ink));
      lines = splits.sort((p, q) => wide(p) - wide(q))[0];
    }
    const size = Math.round(Math.max(18, Math.min(want, widest / wide(lines))));
    const out = lines.map((l, i) => ({ text: l.line, x: 0, y: i * size * .92, l }));
    const top = Math.min(...out.map(o => o.y - o.l.up * size)), bottom = Math.max(...out.map(o => o.y + o.l.down * size));
    const right = Math.max(...out.map(o => o.l.right * size));
    return { size, w: Math.ceil(wide(lines) * size) + 2, h: Math.ceil(bottom - top) + 2, lines: out.map(o => ({ text: o.text, x: -right - 1, y: Math.round(o.y - top) + 1 })) };
  }

  function add(name) {
    const n = items.length, s = shape(name, n), padX = Math.round(2.5 + s.size * .13), padY = Math.round(2 + s.size * .06);
    const w = s.w + padX * 2, h = s.h + padY * 2, far = (x, y) => (Math.max(-x, x + w) / flat) ** 2 + Math.max(-y, y + h) ** 2;
    let best = null, nearest = Infinity;
    if (!n) best = { x: -(w >> 1), y: -(h >> 1) };
    // Corners are kept nearest first, and a name can never end up nearer than its corner, so the search stops early.
    let k = 0, kept = 0;
    for (; k < corners.length && corners[k].d < nearest; k++) {
      const c = corners[k];
      if (w < c.w || h < c.h) {                                  // otherwise something this small already failed here
        const x = c.right ? c.x : c.x - w, y = c.down ? c.y : c.y - h, d = far(x, y);
        if (d < nearest) {
          if (!taken(x, y, w, h)) { nearest = d; best = { x, y }; }
          else if (w <= c.w && h <= c.h) { c.w = w; c.h = h; }
        }
      }
      if (++c.tried < 60) corners[kept++] = c;                   // sixty names did not fit: the hole stays white
    }
    corners.splice(kept, k - kept);
    // Then it is pushed up against its neighbours, towards the middle.
    let { x, y } = best;
    for (let turn = 0; turn < 2; turn++) {
      const dy = -Math.sign(y + h / 2), dx = -Math.sign(x + w / 2);
      for (let k = 0; k < 40 && Math.abs(y + h / 2) > 1 && !taken(x, y + dy, w, h); k++) y += dy;
      for (let k = 0; k < 40 && Math.abs(x + w / 2) > 1 && !taken(x + dx, y, w, h); k++) x += dx;
    }
    const it = { name, size: s.size, vat: Math.round(lot(name, 4) * 255), woven: true, hidden: false, l: x, t: y, r: x + w, b: y + h, x0: x + padX, y0: y + padY, x1: x + padX + s.w, y1: y + padY + s.h };
    it.lines = s.lines.map(l => ({ text: l.text, x: it.x1 + l.x, y: it.y0 + l.y }));
    items.push(it);
    for (let gy = Math.floor(it.t / CELL); gy * CELL < it.b; gy++) for (let gx = Math.floor(it.l / CELL); gx * CELL < it.r; gx++) { const k = key(gx, gy); cells.has(k) ? cells.get(k).push(it) : cells.set(k, [it]); }
    for (const [cx, cy, right, down] of [[it.r, it.t, 1, 1], [it.r, it.b, 1, 0], [it.l, it.t, 0, 1], [it.l, it.b, 0, 0], [it.l, it.t, 1, 0], [it.r, it.t, 0, 0], [it.l, it.b, 1, 1], [it.r, it.b, 0, 1]]) {
      const d = (cx / flat) ** 2 + cy ** 2;
      let a = 0, b = corners.length;
      while (a < b) { const m = (a + b) >> 1; corners[m].d <= d ? a = m + 1 : b = m; }
      corners.splice(a, 0, { x: cx, y: cy, right, down, d, w: 1e9, h: 1e9, tried: 0 });
    }
    if (!n) Object.assign(box, { x0: it.x0, y0: it.y0, x1: it.x1, y1: it.y1 });
    box.x0 = Math.min(box.x0, it.x0); box.y0 = Math.min(box.y0, it.y0); box.x1 = Math.max(box.x1, it.x1); box.y1 = Math.max(box.y1, it.y1);
    return it;
  }
  const within = (x0, y0, x1, y1) => { const found = new Set(); each(x0, y0, x1, y1, it => { found.add(it); }); return found; };
  return { items, box, add, within, find: name => { const k = same(name); return items.find(it => same(it.name) === k); } };
}

/* ---------- the page ---------- */
function start() {
  const canvas = $('.bolt'), form = $('.sew'), input = $('#sew-name'), button = $('.btn', form), note = $('#sew-note'), list = $('#names'), tag = $('.tag');
  const still = document.documentElement.classList.contains('still'), promise = note.textContent;
  const names = [];
  let layout = null, loom = null, told = false, tall = false, W = 0, H = 0, S = 0, farthest = .6;

  const say = (text, kind = '') => { note.textContent = text; note.className = `sew-note ${kind}`; };
  const listed = name => { const li = document.createElement('li'); li.textContent = name; return li; };
  /** Bring in names the cloth does not have yet. Returns their places. */
  function bring(fresh) {
    const known = new Set(names.map(same)), added = [];
    for (const raw of fresh) { const name = tidy(raw?.n ?? raw), k = same(name); if (!k || known.has(k)) continue; known.add(k); names.push(name); added.push(name); }
    list.append(...added.map(listed));
    return told && loom ? added.map(name => layout.add(name)) : [];
  }

  /* ---------- drawing ---------- */
  function paint(pen, { x, y, cols, rows }) {
    pen.direction = 'rtl'; pen.textAlign = 'right'; pen.textBaseline = 'alphabetic'; pen.lineJoin = 'miter';
    for (const it of layout.within(x - 2, y - 2, x + cols + 2, y + rows + 2)) {
      if (it.hidden) continue;
      pen.font = `700 ${it.size}px ${FACE}`; pen.lineWidth = it.size * .028;
      const bold = it.size > 33;                                 // at a few threads a letter, a heavier מ would close and read as ס
      pen.fillStyle = pen.strokeStyle = `rgb(${it.woven ? 255 : 0},255,${it.vat})`;
      for (const l of it.lines) { if (bold) pen.strokeText(l.text, l.x, l.y); pen.fillText(l.text, l.x, l.y); }
    }
  }

  /* ---------- the camera ---------- */
  // x and y are the thread in the middle of the open part of the screen, p is how thick a thread is in pixels.
  const cam = { x: 0, y: 0, p: 3, vx: 0, vy: 0, zoom: 0, ax: 0, ay: 0 }, CLOSEST = 13;
  let flight = null, wake = 0, least = .6, held = false;
  const middle = () => ({ x: W / 2, y: (tag.getBoundingClientRect().bottom + S - form.offsetHeight - 24) / 2 });
  let mid = { x: 0, y: 0 };
  function home() {
    const b = layout.box, small = W < 900, w = b.x1 - b.x0, h = b.y1 - b.y0;
    const p = Math.min((W - (small ? 36 : 150)) / w, (S - form.offsetHeight - tag.offsetHeight - (small ? 90 : 120)) / h);
    // A few names fill the screen by themselves. Many run over its edges, near enough to read.
    const all = p > (small ? 1.05 : W / 760), near = all ? Math.min(p, small ? 3.4 : 5.6) : small ? 1.4 : W / 580;
    return { x: all ? (b.x0 + b.x1) / 2 : 0, y: all ? (b.y0 + b.y1) / 2 : 0, p: near, least: clamp(p * .62, farthest, near * .62) };
  }
  const spot = it => { const w = it.x1 - it.x0, h = it.y1 - it.y0; return { x: (it.x0 + it.x1) / 2, y: (it.y0 + it.y1) / 2, p: Math.min((W - 40) * (W < 900 ? .84 : .5) / w, S * .24 / h, W < 900 ? 3.6 : 6) }; };
  const land = () => { const f = flight; flight = null; f?.done(); };
  function fly(to, ms) {
    land(); cam.vx = cam.vy = 0; cam.zoom = 0;
    if (still) { Object.assign(cam, to); draw(); return Promise.resolve(); }
    const from = { x: cam.x, y: cam.y, p: cam.p }, away = Math.hypot(to.x - cam.x, to.y - cam.y) * Math.min(cam.p, to.p) / W;
    return new Promise(done => { flight = { from, to, done, t0: performance.now(), ms: ms ?? clamp(900 + away * 420, 900, 2600), dip: clamp(away * .3, 0, 1.1) }; });
  }
  function zoomBy(by, x = mid.x, y = mid.y) {
    land(); cam.vx = cam.vy = 0;
    cam.zoom = clamp((cam.zoom || cam.p) * by, least, CLOSEST); cam.ax = x; cam.ay = y;
    if (still) { hold(cam.zoom); cam.zoom = 0; draw(); }
  }
  // Change the thickness and keep the thread under the finger where it is.
  function hold(p) { cam.x += (cam.ax - mid.x) * (1 / cam.p - 1 / p); cam.y += (cam.ay - mid.y) * (1 / cam.p - 1 / p); cam.p = p; }
  function bounds() {
    const b = layout.box, mx = Math.max(20, W * .28 / cam.p), my = Math.max(20, S * .22 / cam.p);
    return [b.x0 - mx + Math.min(mx, (b.x1 - b.x0) / 2), b.x1 + mx - Math.min(mx, (b.x1 - b.x0) / 2), b.y0 - my + Math.min(my, (b.y1 - b.y0) / 2), b.y1 + my - Math.min(my, (b.y1 - b.y0) / 2)];
  }
  const past = (v, a, b) => v < a ? v - a : v > b ? v - b : 0;
  function pan(dx, dy) {                       // in pixels of the hand
    const [x0, x1, y0, y1] = bounds(), stretch = (v, d, a, b) => d / cam.p * (past(v, a, b) * d > 0 ? .3 : 1);
    cam.x += stretch(cam.x, dx, x0, x1); cam.y += stretch(cam.y, dy, y0, y1);
  }
  function move(now, dt) {
    if (flight) {
      const f = flight, t = clamp((now - f.t0) / f.ms), e = smooth(t);
      cam.x = f.from.x + (f.to.x - f.from.x) * e; cam.y = f.from.y + (f.to.y - f.from.y) * e;
      cam.p = Math.max(farthest, Math.exp(Math.log(f.from.p) * (1 - e) + Math.log(f.to.p) * e - f.dip * Math.sin(Math.PI * t) ** 2));
      if (t >= 1) land();
      return;
    }
    if (cam.zoom) { const p = cam.p * (cam.zoom / cam.p) ** (1 - Math.exp(-dt / 70)); hold(Math.abs(p / cam.zoom - 1) < .002 ? cam.zoom : p); if (cam.p === cam.zoom) cam.zoom = 0; }
    if (held) return;
    if (cam.vx || cam.vy) { pan(cam.vx * dt, cam.vy * dt); const k = Math.exp(-dt / 330); cam.vx *= k; cam.vy *= k; if (Math.hypot(cam.vx, cam.vy) < .01) cam.vx = cam.vy = 0; }
    const [x0, x1, y0, y1] = bounds(), back = 1 - Math.exp(-dt / 130), ox = past(cam.x, x0, x1), oy = past(cam.y, y0, y1);
    if (ox) { cam.x -= Math.abs(ox * cam.p) < .3 ? ox : ox * back; if (cam.vx * ox > 0) cam.vx *= .8; }
    if (oy) { cam.y -= Math.abs(oy * cam.p) < .3 ? oy : oy * back; if (cam.vy * oy > 0) cam.vy *= .8; }
  }
  const aim = () => loom.look(cam.x - mid.x / cam.p, cam.y - mid.y / cam.p, cam.p);
  // Without motion nothing runs by itself: the cloth is drawn when something changed, always at the same moment of air.
  function draw() { if (still && !wake) wake = requestAnimationFrame(() => { wake = 0; aim(); loom.render(4000, 400); }); }

  let born = 0, last = 0, slow = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!born) born = last = now;
    const dt = Math.min(64, now - last), age = now - born; last = now;
    loom.state.weave = Math.min(1, smooth(clamp(age / 1900)) + .0001);
    move(now, dt); aim(); loom.render(now);
    if (age > 2600) { slow = slow * .92 + dt * .08; if (slow > 30) { slow = 16; loom.slower(); } }
  }

  /* ---------- weaving a name in ---------- */
  let turn = Promise.resolve();
  function weave(it, ms) {
    if (still) { it.woven = true; it.hidden = false; loom.repaint(it); draw(); return turn; }
    it.woven = false; it.hidden = true;
    turn = turn.then(() => new Promise(done => {
      it.hidden = false; loom.repaint(it);
      loom.weaveIn(it, ms || clamp((it.y1 - it.y0) * 62, 1100, 3000), () => { it.woven = true; loom.repaint(it); done(); });
    }));
    return turn;
  }
  /** Lean on the cloth where a name is, for a moment, so the eye finds it. */
  function press(it) {
    if (still) return;
    loom.pointer(mid.x + ((it.x0 + it.x1) / 2 - cam.x) * cam.p, mid.y + ((it.y0 + it.y1) / 2 - cam.y) * cam.p); setTimeout(() => loom.release(), 1100);
  }

  /* ---------- hands ---------- */
  const fingers = new Map();
  let trail = [], tapped = null;
  const span = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  function hands() {
    canvas.addEventListener('pointerdown', e => {
      if (e.button) return;
      canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
      land(); cam.vx = cam.vy = cam.zoom = 0; held = true; trail = [];
      canvas.classList.add('is-held'); if (document.activeElement === input) input.blur();
      if (!still) loom.pointer(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointermove', e => {
      const f = fingers.get(e.pointerId);
      if (!still) loom.pointer(e.clientX, e.clientY);
      if (!f) return;
      const two = fingers.size > 1, was = two && span();
      const dx = f.x - e.clientX, dy = f.y - e.clientY; f.x = e.clientX; f.y = e.clientY;
      if (two) { const now = span(); pan(was.x - now.x, was.y - now.y); cam.ax = now.x; cam.ay = now.y; hold(clamp(cam.p * now.d / was.d, least, CLOSEST)); trail = []; }
      else { pan(dx, dy); trail.push([e.timeStamp, dx, dy]); }
      draw();
    });
    const lift = e => {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      fingers.delete(e.pointerId);
      if (fingers.size) { trail = []; return; }
      held = false; canvas.classList.remove('is-held');
      if (e.pointerType !== 'mouse') loom.release();
      // The cloth keeps the speed of the last tenth of a second.
      const recent = trail.filter(([t]) => e.timeStamp - t < 90), ms = recent.length > 1 ? Math.max(16, e.timeStamp - recent[0][0]) : 0;
      if (ms && !still) { cam.vx = clamp(recent.reduce((s, m) => s + m[1], 0) / ms, -4, 4); cam.vy = clamp(recent.reduce((s, m) => s + m[2], 0) / ms, -4, 4); }
      // Two taps in one place come closer, for anyone who cannot pinch.
      if (e.type === 'pointerup' && Math.hypot(f.x - f.x0, f.y - f.y0) < 8) {
        if (tapped && e.timeStamp - tapped.t < 340 && Math.hypot(tapped.x - f.x, tapped.y - f.y) < 30) { zoomBy(1.8, f.x, f.y); tapped = null; } else tapped = { t: e.timeStamp, x: f.x, y: f.y };
      }
      draw();
    };
    canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
    canvas.addEventListener('pointerleave', () => { if (!fingers.size) loom.release(); });
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * (e.ctrlKey ? .009 : .0021)), e.clientX, e.clientY); }, { passive: false });
    for (const b of document.querySelectorAll('[data-zoom]')) b.addEventListener('click', () => zoomBy(+b.dataset.zoom));
    addEventListener('keydown', e => {
      if (e.target === input || e.ctrlKey || e.metaKey || e.altKey) return;
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (way) { land(); if (still) { pan(way[0] * 140, way[1] * 140); draw(); } else { cam.vx = clamp(cam.vx + way[0] * .7, -1.6, 1.6); cam.vy = clamp(cam.vy + way[1] * .7, -1.6, 1.6); } }
      else if ('+='.includes(e.key)) zoomBy(1.4); else if ('-_'.includes(e.key)) zoomBy(1 / 1.4); else if (e.key === 'Home') fly(home()); else return;
      e.preventDefault();
    });
  }

  /* ---------- asking to be woven ---------- */
  async function ask(name) {
    try {
      const answer = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
      if (answer.ok) return null;
      return (await answer.json().catch(() => ({}))).error || 'לא הצלחנו לארוג כרגע. נסו שוב בעוד רגע.';
    } catch { return 'אין חיבור כרגע. נסו שוב בעוד רגע.'; }
  }
  input.addEventListener('input', () => { if (note.textContent !== promise) say(promise); input.removeAttribute('aria-invalid'); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const name = tidy(input.value);
    if (!name) { input.focus(); return; }
    if (button.getAttribute('aria-disabled') === 'true') return;
    button.setAttribute('aria-disabled', 'true');
    await ready;
    if (names.some(n => same(n) === same(name))) {
      button.removeAttribute('aria-disabled');
      input.blur(); say('אתם כבר בבד. הנה.');
      if (loom) { const it = layout.find(name); await fly(spot(it)); press(it); } else list.children[names.findIndex(n => same(n) === same(name))].scrollIntoView({ block: 'center' });
      return;
    }
    const wrong = await ask(name);
    button.removeAttribute('aria-disabled');
    if (wrong) { say(wrong, 'is-wrong'); input.setAttribute('aria-invalid', 'true'); return; }
    input.blur(); history.replaceState(null, '', `#b=${encodeURIComponent(name)}`);
    const [it] = bring([name]);
    if (loom) { it.hidden = !still; await fly(spot(it)); await weave(it, clamp((it.y1 - it.y0) * 105, 1700, 3400)); } else list.lastElementChild.scrollIntoView({ block: 'center' });
    say('נארג. אחרי אישור כולם יראו אותו.', 'is-woven');
  });

  /* ---------- size, and the phone's keyboard ---------- */
  const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;visibility:hidden;height:100vh;height:100svh'; document.body.append(probe);
  function measure() { W = canvas.clientWidth; H = canvas.clientHeight; S = Math.min(H, probe.offsetHeight || H); farthest = Math.max(.6, W / 2600); mid = middle(); }
  function lay() {
    tall = W < H * .8; layout = createLayout({ tall }); (names.length || !told ? names : [$('h1').textContent]).forEach(name => layout.add(name));
    const at = home(); least = at.least; return at;
  }
  addEventListener('resize', () => {
    if (!loom || (canvas.clientWidth === W && canvas.clientHeight === H)) return;
    const was = tall; measure(); loom.size();
    if ((W < H * .8) !== was) { land(); Object.assign(cam, lay(), { vx: 0, vy: 0, zoom: 0 }); loom.repaint(); } else least = home().least;
    draw();
  });
  // The label rises above the phone's keyboard, which covers the page without changing its size.
  const keys = () => { const v = visualViewport, under = v && document.activeElement === input ? S - v.height - v.offsetTop : 0; form.style.setProperty('--keys', `${under > 120 ? under : 0}px`); };
  for (const type of ['resize', 'scroll']) visualViewport?.addEventListener(type, keys);
  input.addEventListener('blur', keys);

  const preset = tidy(new URLSearchParams(location.hash.slice(1)).get('b'));
  if (preset && !input.value) input.value = preset;

  const load = () => fetch(API, { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => Array.isArray(d.names) ? d.names : []);
  /** The cloth is woven from the top down with the names in it, and the newest ones in view come in after that. */
  function unroll() {
    const at = lay(); Object.assign(cam, at); born = 0; loom.repaint();
    const seen = it => Math.abs((it.x0 + it.x1) / 2 - at.x) * at.p < W * .42 && Math.abs((it.y0 + it.y1) / 2 - at.y) * at.p < S * .32;
    if (!still) { const late = layout.items.slice(-3).filter(seen); late.forEach(it => { it.hidden = true; }); setTimeout(() => late.forEach(it => weave(it)), 1500); }
    draw();
  }
  const data = load().catch(() => []), face = document.fonts.load("700 100px 'Miriam Libre'", 'אבג').catch(() => {});
  const set = () => { loom = createLoom(canvas, { paint, farthest: () => farthest, maxDpr: W < 900 ? 2 : 1.75 }); loom?.size(); if (loom && still) loom.state.weave = 1; };
  // A phone may take the drawing away while the page is in the background. It is drawn again on the way back.
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { const { done } = loom.state; set(); done?.(); draw(); });
  const ready = face.then(async () => {
    measure(); set();
    if (!loom) { document.documentElement.classList.add('no-loom'); list.classList.remove('sr'); bring(await data); return; }
    Object.assign(cam, lay()); hands();
    if (!still) requestAnimationFrame(frame);
    // A slow line gets white cloth first, and it is woven again when the names arrive.
    bring(await data); told = true; unroll();
    if (preset && layout.find(preset)) setTimeout(async () => { const it = layout.find(preset); await fly(spot(it)); press(it); }, still ? 0 : 2600);
    setInterval(async () => { if (!document.hidden) bring(await load().catch(() => [])).forEach(it => weave(it)); }, 60000);
  });
}

if ($('.bolt')) start();

// The hall: a curved wall of live websites around the one in the middle. Every card is a real page (site-core.js), not a
// picture, so a name typed below runs across all of them, each in its own design. The wall drifts by itself; pressing a
// card chooses it. Nothing here is announced to screen readers: the same choices are in the form and in the tools bar.
import { dressSite, renameSite, wearAll } from './site-core.js';
import { looks, TONES } from './looks.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const out = t => 1 - (1 - t) ** 4;

// Before anyone types: one of everything. [field, design, colouring]
const MIXED = [['auto'], ['beauty'], ['shop', 1, 1], ['stay'], ['law'], ['events', 5, 2], ['estate'], ['fit'], ['food', 4, 1], ['service'], ['clinic'], ['build', 3, 0], ['events'], ['shop']];
const MIXED_SMALL = [['auto'], ['shop', 1, 1], ['stay'], ['events', 5, 2], ['beauty'], ['fit']];
/** Every other design of one field, the most different ones first. */
const own = field => [[field, 1, 0], [field, 4, 2], [field, 2, 0], [field, 5, 1], [field, 3, 0], [field, 1, 1], [field, 4, 0], [field, 5, 0], [field, 2, 1], [field, 3, 2], [field, 4, 1], [field, 1, 2], [field, 5, 2], [field, 3, 1]];

export function createHall(root, { fields, onPick }) {
  let small = innerWidth < 900, cards = [], shown = '', phase = 0, last = 0, px = 0, py = 0, tx = 0, ty = 0, box = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1, scale = .3;
  const size = () => small ? [390, 760] : [1280, 800];

  function make(k, count) {
    const el = document.createElement('div'), inner = document.createElement('div'), site = document.createElement('div');
    el.className = 'hc'; inner.className = 'hc-in'; inner.inert = true; site.className = 'site'; inner.append(site); el.append(inner); root.append(el);
    const rows = small ? 1 : 2, row = k % rows, col = Math.floor(k / rows), per = count / rows;
    const card = { el, inner, site, row, at: (col + (row ? .5 : 0)) / per * 2 - 1, born: 0, key: '', timer: 0, spec: null, name: '' };
    el.addEventListener('click', () => { if (card.spec) onPick({ field: card.spec[0], look: card.spec[1] || 0, tone: card.spec[2] || 0 }); });
    return card;
  }
  function put(card, spec, name) {
    card.spec = spec; card.name = name || fields[spec[0]].demo;
    dressSite(card.site, fields[spec[0]], { name: card.name, look: spec[1] || 0, tone: spec[2] || 0, small: true });
  }
  /** Hang the first cards one by one, in the gaps between frames, so the page never stops answering. */
  function fill(biz) {
    const list = small ? MIXED_SMALL : MIXED; let k = 0;
    const next = () => {
      if (k >= list.length) return;
      const card = make(k, list.length), spec = specFor(k); cards.push(card);
      put(card, spec, now.name); card.born = performance.now() + 60; k++;
      setTimeout(() => (window.requestIdleCallback || setTimeout)(next, { timeout: 200 }), small ? 90 : 30);
    };
    now = biz; wearAll(fields, list.map((_, n) => specFor(n))); setTimeout(next, 60);
  }
  let now = { name: '', field: '', known: false };
  const specFor = k => { const list = now.known ? own(now.field) : small ? MIXED_SMALL : MIXED; return list[k % list.length]; };

  /** The visitor's name and field. A new name runs outward from the middle; a new field turns the cards over. */
  function dress(biz) {
    const key = `${biz.known ? biz.field : ''}|${biz.name}`;
    if (key === shown) return;
    shown = key; now = biz;
    cards.forEach((card, k) => {
      clearTimeout(card.timer);
      const spec = specFor(k), turn = `${spec}` !== `${card.spec}`, far = Math.abs(card.at) * (turn ? 520 : 260) + card.row * 60;
      card.timer = setTimeout(() => {
        if (turn) {
          put(card, spec, now.name);
          card.inner.animate([{ transform: `scale(var(--k)) rotateY(${card.at < 0 ? -92 : 92}deg)`, opacity: .2 }, { transform: 'scale(var(--k))', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.2,.9,.25,1)' });
        } else {
          const next = now.name || fields[card.spec[0]].demo;
          if (next !== card.name) { if (card.spec[1] && renameSite(card.site, card.name, next)) card.name = next; else put(card, card.spec, now.name); }
        }
      }, far);
    });
  }

  function measure(rect, w, h) {
    W = w; H = h; box = rect;
    const was = small; small = innerWidth < 900;
    if (was !== small && cards.length) { cards.forEach(c => { clearTimeout(c.timer); c.el.remove(); }); cards = []; fill(now); }
    const [cw, ch] = size(), k = small ? box.h * .80 / ch : Math.min(box.h * .60 / ch, W * .30 / cw);
    scale = k; root.style.setProperty('--k', k); root.style.setProperty('--w', `${cw * k}px`); root.style.setProperty('--h', `${ch * k}px`);
    root.style.setProperty('--cw', `${cw}px`); root.style.setProperty('--ch', `${ch}px`);
    root.style.perspectiveOrigin = `50% ${box.y + box.h / 2}px`;
  }
  function pointer(x, y) { tx = x / W * 2 - 1; ty = y / H * 2 - 1; }

  function render(time, open, road = 0) {
    const dt = Math.min(60, time - last); last = time; if (open < .02) phase += dt * (small ? .000016 : .0000105);
    px += (tx - px) * .05; py += (ty - py) * .05;
    const [cw, ch] = size(), w = cw * scale, h = ch * scale;
    const per = small ? cards.length || 1 : (cards.length / 2 || 1), step = (w + (small ? 16 : 26)), R = per * step / 2.9 * 1.04, cy = box.y + box.h / 2;
    const gone = clamp(open * 1.55), away = open * open * 1500;
    for (const c of cards) {
      let at = c.at + (phase + road * .30) * (c.row ? -1 : 1) + 1; at = ((at % 2) + 2) % 2 - 1;
      const angle = at * 1.45 + px * -.07, age = out(clamp((time - c.born) / 1300));
      const x = R * Math.sin(angle) * (1 + open * 1.1), z = R * (1 - Math.cos(angle)) - (small ? 260 : 470) + away - (1 - age) * 1500;
      const y = small ? 0 : (c.row ? 1 : -1) * (h / 2 + 13) * (1 + open * 1.2) + py * -16;
      const show = c.born && age > 0 && Math.abs(at) < .985 && gone < 1;
      if (show !== c.on) { c.on = show; c.el.style.visibility = show ? 'visible' : 'hidden'; }
      if (!show) continue;
      c.el.style.opacity = (age * (1 - gone) * clamp((1 - Math.abs(at)) * 9)).toFixed(3);
      c.el.style.transform = `translate3d(${(W / 2 + x - w / 2).toFixed(1)}px,${(cy + y - h / 2).toFixed(1)}px,${z.toFixed(1)}px) rotateY(${(-angle * 57.3).toFixed(2)}deg)`;
    }
  }
  return { fill, dress, measure, pointer, render, get filled() { return cards.length > 0; } };
}
export const DESIGNS = looks.length, tones = TONES;

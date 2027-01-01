// The hall: a curved wall of live websites around the one in the middle. Every card is a real page (site-core.js), not a
// picture, each of another business with a name of its own, so the one in the middle stands among the best of the studio. The wall
// drifts by itself; pressing a card chooses it. Nothing here is announced to screen readers: the same choices are in the form.
import { dressSite, wearAll } from './site-core.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const out = t => 1 - (1 - t) ** 4;

// The trades with the strongest pictures, neighbours in different colours.
const WALL = ['hair', 'electrician', 'moving', 'sushi', 'dentist', 'bridal', 'carwash', 'vet', 'band', 'cleaning', 'pizza', 'gym', 'icecream', 'renovation', 'barber', 'yoga', 'painter'], PLAIN = ['auto', 'beauty', 'shop', 'stay', 'law', 'events', 'estate', 'fit', 'food', 'service', 'clinic', 'build'];

export function createHall(root, { fields, onPick }) {
  let small = innerWidth < 900, cards = [], shown = '', phase = 0, last = 0, px = 0, py = 0, tx = 0, ty = 0, box = { x: 0, y: 0, w: 1, h: 1 }, W = 1, H = 1, scale = .3;
  const size = () => small ? [390, 760] : [1280, 800];

  function make(k, count) {
    const el = document.createElement('div'), inner = document.createElement('div'), site = document.createElement('div');
    el.className = 'hc'; inner.className = 'hc-in'; inner.inert = true; site.className = 'site'; inner.append(site); el.append(inner); root.append(el);
    const rows = small ? 1 : 2, row = k % rows, col = Math.floor(k / rows), per = count / rows;
    const card = { el, inner, site, row, at: (col + (row ? .5 : 0)) / per * 2 - 1, born: 0, key: '', timer: 0, spec: null, name: '' };
    el.addEventListener('click', () => { if (card.spec) onPick({ field: card.spec }); });
    return card;
  }
  function put(card, spec) { card.spec = spec; dressSite(card.site, fields[spec], { name: fields[spec].demo, small: true }); }
  /** Hang the first cards one by one, in the gaps between frames, so the page never stops answering. */
  function fill(biz) {
    const count = small ? 6 : 14; let k = 0;
    const next = () => {
      if (k >= count) return;
      const card = make(k, count), spec = specFor(k); cards.push(card);
      put(card, spec); card.born = performance.now() + 60; k++;
      setTimeout(() => (window.requestIdleCallback || setTimeout)(next, { timeout: 200 }), small ? 90 : 30);
    };
    now = biz; wearAll(fields, Array.from({ length: count }, (_, n) => specFor(n))); setTimeout(next, 60);
  }
  let now = { name: '', field: '', known: false };
  const specFor = k => { const own = WALL.filter(id => fields[id] && id !== now.field), list = own.length > 5 ? own : PLAIN.filter(id => id !== now.field); return list[k % list.length]; };

  /** The site in the middle is never on the wall as well: the cards that change turn over. */
  function dress(biz) {
    if (biz.field === shown) return;
    shown = biz.field; now = biz;
    cards.forEach((card, k) => {
      clearTimeout(card.timer); const spec = specFor(k); if (spec === card.spec) return;
      card.timer = setTimeout(() => {
        put(card, spec);
        card.inner.animate([{ transform: `scale(var(--k)) rotateY(${card.at < 0 ? -92 : 92}deg)`, opacity: .2 }, { transform: 'scale(var(--k))', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.2,.9,.25,1)' });
      }, Math.abs(card.at) * 520 + card.row * 60);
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

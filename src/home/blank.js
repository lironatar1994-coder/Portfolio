// The words the visitor writes on the first screen. A scarlet thread runs along the empty line and stands up at its end,
// and that is the caret; the thread goes on to the logo (rope.js). What is typed is set in the typeface of their own
// trade as soon as the name tells it. When the name is given it becomes the sign above the second question, and when the
// trade is given it comes back to its line, and from there flies to its real place in the site.
import { PLATES, WORDS } from './plates.js';
import { wearAll } from './site-core.js';

const SOFT = 'cubic-bezier(.7,0,.16,1)';
const wait = ms => new Promise(done => setTimeout(done, ms));

export function createBlank(root, { fields, frame }) {
  const $ = s => root.querySelector(s);
  const pen = $('.pen'), plate = $('.plate'), word = $('.pl-name'), edge = frame.querySelector('.edge'), ruler = document.createElement('canvas').getContext('2d');
  root.classList.add('is-ready');
  let turn = 0, id = plate.dataset.field, face = PLATES[id].font, ask = 1, name = '', field = '', busy = 0;

  /** What a field needs before it can be worn: its styles and its typeface. */
  const ready = new Map();
  function prepare(next) {
    if (!ready.has(next)) {
      wearAll(fields, [[next]]); const [family, weight] = PLATES[next].font;
      ready.set(next, document.fonts.load(`${weight} 80px ${family}`, 'אבג').catch(() => {}).then(() => { if (next === id) write({}); }));
    }
    return ready.get(next);
  }

  /* ---------- writing ---------- */
  const room = () => { const s = getComputedStyle(root), u = parseFloat(s.getPropertyValue('--u')) || 1, v = key => parseFloat(s.getPropertyValue(key)) * u; return { name: v('--s1'), field: v('--s2'), sign: v('--s0'), key: v('--key') }; };
  let box = { ...room(), wide: 320 };
  function long(text, [family, weight]) { ruler.font = `${weight} 100px ${family}`; return ruler.measureText(text).width / 100 - text.length * .03; }
  /** As large as the line allows. What is written leaves room for the arrow at its end. */
  const size = (text, max, wide = box.wide - box.key) => Math.min(max, wide / Math.max(.1, long(text, face)));
  const signSize = () => size(name || ' ', box.sign, box.wide - 84);
  function put(el, text, ghost, px) { el.classList.toggle('is-ghost', ghost); el.lastChild.textContent = text; el.style.fontSize = `${px.toFixed(2)}px`; }
  function write(next) {
    if ('name' in next) name = next.name;
    if ('field' in next) field = next.field;
    const say = `למשל ${PLATES[id].say}`, sign = plate.classList.contains('is-signed'), made = plate.classList.contains('is-made');
    root.style.setProperty('--pf', face[0]); root.style.setProperty('--pw', face[1]);
    put(word, name || WORDS.ghost, !name, sign ? signSize() : name ? size(name, box.name, made ? box.wide : undefined) : size(WORDS.ghost, box.name, box.wide - 14));
    put($('.pl-field'), field || say, !field, field ? size(field, box.field) : size(say, box.field, box.wide - 14));
    // the real fields lie over the drawn words in the same type, so the caret and the selection fall on the same letters
    const text = ask === 1 ? name : field, px = size(text || ' ', ask === 1 ? box.name : box.field), x = text ? long(text, face) * px + 9 : 0;
    const real = $(ask === 1 ? '#biz' : '#trade'), drawn = ask === 1 ? word : $('.pl-field'), f = Math.max(16, px); ruler.font = `${face[1]} 100px ${face[0]}`; const m = ruler.measureText('ה'), rise = ((m.fontBoundingBoxAscent || 90) - (m.fontBoundingBoxDescent || 25)) / 200 * f;
    root.style.setProperty(ask === 1 ? '--f1' : '--f2', `${f}px`);
    if (real.offsetHeight) real.style.transform = `translateY(${(drawn.offsetTop + drawn.firstChild.offsetHeight - real.offsetTop - real.offsetHeight / 2 - rise).toFixed(1)}px)`;
    pen.style.setProperty('--x', `${-x}px`); pen.style.setProperty('--left', clamp01(1 - x / (pen.offsetWidth || 1)));
    root.style.setProperty('--sw', `${Math.round(name ? long(name, face) * signSize() : 0)}px`);
    root.classList.toggle('has-text', !!text.trim());
  }
  const clamp01 = v => Math.min(1, Math.max(0, v));
  function measure() { box = { ...room(), wide: $('.line').offsetWidth }; write({}); }
  /** The typeface of a field, as soon as it is here. */
  async function show(next) {
    if (next === id || !PLATES[next]) return;
    id = next; plate.dataset.field = next; await Promise.race([prepare(next), wait(700)]);
    if (id === next) { face = PLATES[next].font; write({}); }
  }
  /** The thread on the edge of a design that rises over another. */
  function thread(how, ms, delay = 0) {
    const h = frame.offsetHeight, path = how === 'rise' ? [h, 0] : [0, h], line = edge.cloneNode(); frame.append(line);
    // the steady clip keeps the thread in step with the edge itself, which is a clip too: both are drawn in the same frame
    line.animate([{ transform: `translateY(${path[0]}px)`, opacity: 1, clipPath: 'inset(-40px 0 -40px 0)' }, { opacity: 1, offset: .8 }, { transform: `translateY(${path[1]}px)`, opacity: 0, clipPath: 'inset(-41px 0 -41px 0)' }], { duration: ms, delay, easing: SOFT }).finished.then(() => line.remove(), () => line.remove());
  }

  /* ---------- letters that travel ---------- */
  const glyphs = el => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), list = [], range = document.createRange(); let node;
    while ((node = walk.nextNode())) for (let i = 0; i < node.length; i++) { range.setStart(node, i); range.setEnd(node, i + 1); const r = range.getBoundingClientRect(); if (node.data[i].trim() && r.width) list.push({ c: node.data[i], r }); }
    const { fontFamily, fontWeight, color, fontSize } = getComputedStyle(el); return { list, font: { fontFamily, fontWeight, color }, px: parseFloat(fontSize) };
  };
  /** Carry every letter of `a` to its place in `b`. Both are measured words; the letters are drawn in the type of `b`. zoom: how much smaller `b` is shown than it is set. */
  function fly(a, b, layer, { ms = 640, gap = 26, lift = 0, zoom = 1 } = {}) {
    const r = layer.getBoundingClientRect(), k = r.width / layer.offsetWidth || 1, n = Math.min(a.list.length, b.list.length), px = b.px * zoom;
    const runs = [];
    for (let i = 0; i < n; i++) {
      const s = a.list[i].r, t = b.list[i].r, el = document.createElement('span'), grow = a.px / px;
      el.className = 'flyer'; el.textContent = b.list[i].c;
      el.style.cssText = `right:${(r.right - t.right) / k}px;top:${(t.top - r.top) / k}px;height:${t.height / k}px;line-height:${t.height / k}px;font-family:${b.font.fontFamily};font-weight:${b.font.fontWeight};font-size:${px}px;color:${b.font.color}`;
      layer.append(el);
      const dx = (s.right - t.right) / k, dy = ((s.top + s.height / 2) - (t.top + t.height / 2)) / k;
      runs.push(el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${grow})`, color: a.font.color }, ...(lift ? [{ transform: `translate(${dx * .96}px,${dy + lift}px) scale(${grow * 1.05})`, offset: .26, easing: SOFT }] : []), { transform: 'none', color: b.font.color }], { duration: ms, delay: i * gap, easing: lift ? 'ease-out' : SOFT, fill: 'both' }).finished.then(() => el));
    }
    return Promise.all(runs).then(all => () => all.forEach(el => el.remove()));
  }
  /** Change how the name is set, and let its letters go there. */
  async function move(change, options) {
    busy++; const a = glyphs(word.lastChild); word.classList.add('is-away'); change(); write({});
    const clear = await fly(a, glyphs(word.lastChild), plate, options); word.classList.remove('is-away'); clear(); busy--;
  }

  /* ---------- from the name to the second question ---------- */
  async function toField() {
    ask = 2; root.classList.add('is-turning'); turn = setTimeout(() => { if (ask === 2) plate.classList.add('is-asking'); root.classList.remove('is-turning'); }, 300);
    await move(() => plate.classList.add('is-signed'), { ms: 520, gap: 20, lift: -14 });
  }
  /* ---------- the moment of making ---------- */
  /** "Building the site of": the name comes back to its own line, large. */
  function make() {
    clearTimeout(turn); $('.pl-q1').textContent = WORDS.making; root.classList.remove('is-turning');
    return move(() => { plate.classList.remove('is-signed', 'is-asking'); plate.classList.add('is-made'); }, { ms: 430, gap: 14 });
  }
  function made() { plate.classList.remove('is-made'); word.classList.remove('is-away'); $('.pl-q1').textContent = WORDS.name; }
  function toName() { ask = 1; plate.classList.remove('is-signed', 'is-asking'); write({}); }

  return { prepare, show, write, measure, toField, toName, make, made, glyphs, fly, thread, word, get id() { return id; }, get busy() { return busy > 0; } };
}

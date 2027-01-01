// The website is the form. The hero shows one large site whose headline is not written yet: a scarlet thread runs along
// the empty line and stands up at its end, and that is the caret. What is typed is set in the site's own typeface. When
// the name is given it is tried on by several websites, one rising over the other, and then becomes the sign of this one.
import { PLATES, WORDS, plateArt, plateHtml } from './plates.js';
import { wearAll } from './site-core.js';

const SOFT = 'cubic-bezier(.7,0,.16,1)', OUT = 'cubic-bezier(.16,.9,.2,1)';
const wait = ms => new Promise(done => setTimeout(done, ms));

export function createBlank(root, { fields }) {
  const $ = s => root.querySelector(s);
  const pen = $('.pen'), edge = root.parentElement.querySelector('.edge'), ruler = document.createElement('canvas').getContext('2d');
  root.classList.add('is-ready');
  const big = innerWidth >= 900;
  let top = $('.plate'), id = top.dataset.field, ask = 1, name = '', field = '', busy = 0;
  const loaded = new Map([[id, $('.plate img')]]);

  /** Everything a cover needs before it can be shown: its picture, decoded, and its typeface. */
  const ready = new Map();
  function prepare(next) {
    if (!ready.has(next)) {
      wearAll(fields, [[next]]);
      const img = new Image(); img.src = plateArt(next, big); loaded.set(next, img);
      const [family, weight] = PLATES[next].font;
      ready.set(next, Promise.all([img.decode().catch(() => {}), document.fonts.load(`${weight} 80px ${family}`, 'אבג').catch(() => {})]).then(() => { ready.get(next).ok = true; if (next === id) set(top); }));
    }
    return ready.get(next);
  }

  /* ---------- writing ---------- */
  const room = () => { const s = getComputedStyle(root); const wide = Math.min(parseFloat(s.getPropertyValue('--room')), root.offsetWidth >= 900 ? root.offsetWidth * .37 : root.offsetWidth - 2 * parseFloat(s.getPropertyValue('--pad')));
    return { wide, name: parseFloat(s.getPropertyValue('--s1')), field: parseFloat(s.getPropertyValue('--s2')), sign: parseFloat(s.getPropertyValue('--s0')) }; };
  let box = room();
  function long(text, [family, weight]) { ruler.font = `${weight} 100px ${family}`; return ruler.measureText(text).width / 100 - text.length * .03; }
  /** As large as the line allows. */
  const size = (text, font, max, wide = box.wide) => Math.min(max, wide / Math.max(.1, long(text, font)));
  function put(el, text, ghost, px) { el.classList.toggle('is-ghost', ghost); el.lastChild.textContent = text; el.style.fontSize = `${px.toFixed(2)}px`; }
  function set(plate) {
    const p = PLATES[plate.dataset.field], say = `למשל ${p.say}`, sign = plate.classList.contains('is-signed');
    put(plate.querySelector('.pl-name'), name || WORDS.ghost, !name, sign ? size(name || ' ', p.font, box.sign, box.wide - 84) : size(name || WORDS.ghost, p.font, box.name, name ? box.wide : box.wide - 16));
    put(plate.querySelector('.pl-field'), field || say, !field, size(field || say, p.font, box.field, field ? box.wide : box.wide - 14));
  }
  /** The fields over the cover wear the same type, so the real caret and selection fall on the same letters. */
  function hold() {
    const p = PLATES[id], text = ask === 1 ? name : field, px = size(text || ' ', p.font, ask === 1 ? box.name : box.field);
    root.style.setProperty('--ink', p.ink); root.style.setProperty('--top', p.top); root.style.setProperty('--pf', p.font[0]); root.style.setProperty('--pw', p.font[1]);
    root.style.setProperty(ask === 1 ? '--f1' : '--f2', `${Math.max(16, px)}px`);
    const x = text ? long(text, p.font) * px + 9 : 0;
    pen.style.setProperty('--x', `${-x}px`); pen.style.setProperty('--left', Math.max(0, 1 - x / (box.line || 1)) > .09 ? 1 - x / box.line : 0);
    root.style.setProperty('--sw', `${Math.round(name ? long(name, p.font) * size(name, p.font, box.sign, box.wide - 84) : 0)}px`);
    root.classList.toggle('has-text', !!text.trim());
  }
  function write(next) {
    if ('name' in next) name = next.name;
    if ('field' in next) field = next.field;
    root.querySelectorAll('.plate').forEach(set); hold();
  }
  function measure() { box = { ...room(), line: pen.offsetWidth }; write({}); }

  /* ---------- one cover over another ---------- */
  const shut = { rise: 'inset(100% 0 0 0)', fall: 'inset(0 0 100% 0)' };
  function lay(next, how, ms, signed) {
    const old = [...root.querySelectorAll('.plate')], holder = document.createElement('div');
    holder.innerHTML = plateHtml(next, { big }); const plate = holder.firstChild; plate.classList.toggle('is-signed', signed); plate.classList.toggle('is-asking', signed);
    const img = loaded.get(next); if (img) { const mine = plate.querySelector('img'); img.style.cssText = mine.style.cssText; img.width = 1600; img.height = 1067; img.alt = ''; if (!img.isConnected) mine.replaceWith(img); }
    old.at(-1).after(plate); top = plate; id = next; set(plate);
    const at = pen.getBoundingClientRect(), r = root.getBoundingClientRect(), k = r.width / root.offsetWidth || 1, x = (at.right - r.left) / k, y = (at.bottom - r.top) / k;
    const from = shut[how] || `circle(0px at ${x}px ${y}px)`, full = shut[how] ? 'inset(0 0 0 0)' : `circle(${Math.hypot(root.offsetWidth, root.offsetHeight) * 1.05}px at ${x}px ${y}px)`;
    const run = plate.animate([{ clipPath: from }, { clipPath: full }], { duration: ms, easing: SOFT });
    plate.querySelector('img').animate([{ transform: how === 'fall' ? 'scale(1.1) translateY(-7%)' : 'scale(1.1) translateY(7%)' }, { transform: 'none' }], { duration: ms * 1.7, easing: OUT });
    if (shut[how]) thread(how, ms);
    return run.finished.then(() => old.forEach(p => p.remove()), () => {});
  }
  /** The thread on the edge of whatever is rising. One for each, so they can follow one another. */
  function thread(how, ms, delay = 0) {
    const h = root.offsetHeight, path = how === 'rise' ? [h, 0] : [0, h], line = edge.cloneNode(); root.parentElement.append(line);
    // the steady clip keeps the thread in step with the edge itself, which is a clip too: both are drawn in the same frame
    const clip = 'inset(-40px 0 -40px 0)';
    line.animate([{ transform: `translateY(${path[0]}px)`, opacity: 1, clipPath: clip }, { opacity: 1, offset: .8 }, { transform: `translateY(${path[1]}px)`, opacity: 0, clipPath: 'inset(-41px 0 -41px 0)' }], { duration: ms, delay, easing: SOFT }).finished.then(() => line.remove(), () => line.remove());
  }
  let want = '';
  /** Show another field's cover as soon as its picture is here. how: rise, fall, or drop (from where the caret stands). */
  async function show(next, how = 'rise', ms = 900) {
    want = next;
    if (next === id || !PLATES[next]) return;
    await Promise.race([prepare(next), wait(700)]);
    if (want !== next || next === id || busy) return;
    lay(next, how, ms, ask === 2); hold();
  }

  /* ---------- letters that travel ---------- */
  const glyphs = el => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), list = [], range = document.createRange(); let node;
    while ((node = walk.nextNode())) for (let i = 0; i < node.length; i++) { range.setStart(node, i); range.setEnd(node, i + 1); const r = range.getBoundingClientRect(); if (node.data[i].trim() && r.width) list.push({ c: node.data[i], r }); }
    const { fontFamily, fontWeight, color, fontSize } = getComputedStyle(el); return { list, font: { fontFamily, fontWeight, color }, px: parseFloat(fontSize) };
  };
  /** Carry every letter of `a` to its place in `b`. Both are measured words; the letters are drawn in the type of `b`. */
  function fly(a, b, layer, { ms = 640, gap = 26, lift = 0 } = {}) {
    const r = layer.getBoundingClientRect(), k = r.width / layer.offsetWidth || 1, n = Math.min(a.list.length, b.list.length);
    const runs = [];
    for (let i = 0; i < n; i++) {
      const s = a.list[i].r, t = b.list[i].r, el = document.createElement('span'), grow = a.px / b.px;
      el.className = 'flyer'; el.textContent = b.list[i].c;
      el.style.cssText = `right:${(r.right - t.right) / k}px;top:${(t.top - r.top) / k}px;height:${t.height / k}px;line-height:${t.height / k}px;font-family:${b.font.fontFamily};font-weight:${b.font.fontWeight};font-size:${b.px}px;color:${b.font.color}`;
      layer.append(el);
      const dx = (s.right - t.right) / k, dy = ((s.top + s.height / 2) - (t.top + t.height / 2)) / k;
      runs.push(el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${grow})`, color: a.font.color }, ...(lift ? [{ transform: `translate(${dx * .96}px,${dy + lift}px) scale(${grow * 1.05})`, offset: .26, easing: SOFT }] : []), { transform: 'none', color: b.font.color }], { duration: ms, delay: i * gap, easing: lift ? 'ease-out' : SOFT, fill: 'both' }).finished.then(() => el));
    }
    return Promise.all(runs).then(all => () => all.forEach(el => el.remove()));
  }

  /* ---------- from the name to the second question ---------- */
  async function toField(next) {
    ask = 2; busy++; want = next; hold(); root.classList.add('is-turning');
    const row = ['food', 'auto', 'shop', 'stay', 'events'].filter(f => f !== id && f !== next && ready.get(f)?.ok).slice(0, 2);
    if (next !== id || row.length) row.push(ready.get(next)?.ok || next === id ? next : id);
    else if (next === id) row.length = 0;
    await Promise.all(row.map((f, n) => wait(n * 215).then(() => { lay(f, 'rise', 520, false); })));
    hold(); await wait(row.length ? 330 : 60);
    const plate = top, word = plate.querySelector('.pl-name'), a = glyphs(word.lastChild);
    word.classList.add('is-away');
    plate.classList.add('is-signed'); set(plate);
    const b = glyphs(word.lastChild);
    setTimeout(() => { plate.classList.add('is-asking'); root.classList.remove('is-turning'); }, 430);
    const clear = await fly(a, b, plate, { ms: 560, gap: 22, lift: -16 });
    word.classList.remove('is-away'); clear(); busy--;
    if (want !== id) show(want);
  }
  /* ---------- a moment of making ---------- */
  /** "Building the site of": the name comes back to its own line, large, and the thread is drawn under it while the pictures arrive. */
  async function make(ms, arrived) {
    busy++; root.classList.add('is-making');
    const plate = top, word = plate.querySelector('.pl-name'), q = plate.querySelector('.pl-q1'), a = glyphs(word.lastChild), line = document.createElement('i');
    q.textContent = WORDS.making; word.classList.add('is-away'); plate.classList.remove('is-signed', 'is-asking'); plate.classList.add('is-made'); set(plate);
    line.className = 'mk-line'; line.append(document.createElement('i')); plate.append(line);
    const fill = line.firstChild, draw = (from, to, time, easing) => fill.animate([{ transform: `scaleX(${from})` }, { transform: `scaleX(${to})` }], { duration: time, easing, fill: 'forwards' }).finished.catch(() => {});
    fly(a, glyphs(word.lastChild), plate, { ms: 430, gap: 14 }).then(clear => { word.classList.remove('is-away'); clear(); });
    await draw(0, .86, ms, 'cubic-bezier(.3,.1,.3,1)'); await arrived; await draw(.86, 1, 170, 'ease-out');
    busy--;
  }
  function made() { root.classList.remove('is-making'); root.querySelectorAll('.is-made').forEach(el => el.classList.remove('is-made')); root.querySelectorAll('.mk-line').forEach(el => el.remove()); root.querySelectorAll('.pl-q1').forEach(el => { el.textContent = WORDS.name; }); }
  function toName() { ask = 1; const p = top; p.classList.remove('is-signed', 'is-asking'); write({}); }

  return { prepare, show, write, measure, toField, toName, make, made, glyphs, fly, thread, sign: () => top.querySelector('.pl-name').lastChild, get id() { return id; }, get ask() { return ask; }, set ask(n) { ask = n; top.classList.toggle('is-signed', n > 1); top.classList.toggle('is-asking', n > 1); write({}); }, get busy() { return busy > 0; } };
}

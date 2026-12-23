// Runs the five scenes. Each starts by itself when it fills the screen; the first real touch hands it to the visitor.
// Nothing pressed here is sent anywhere.
import { ads, buyers } from './ads.js';
import { tell } from './tell.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const plain = n => n.toLocaleString('en-US');
const make = (tag, className, text) => { const el = document.createElement(tag); if (className) el.className = className; if (text != null) el.textContent = text; return el; };
const AD = 0, SELL = 1, CRM = 2, AUTO = 3, ANY = 4;

/** Returns { enter(index), leave(index), dress({ name, field }) }. The wall calls the first two as scenes come and go. */
export function startOffer({ still }) {
  const root = $('.needs'), scenes = $$('.scene', root);
  let biz = { name: '', field: 'food' };
  const press = el => { if (!el) return; el.classList.add('is-pressed'); setTimeout(() => el.classList.remove('is-pressed'), 280); el.click(); };
  const again = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };
  /** Roll a number up to a new value. */
  function roller(output, start) {
    let shown = start;
    return to => {
      const from = shown, t0 = performance.now(); shown = to;
      if (still) { output.textContent = plain(to); return; }
      const step = now => { if (shown !== to) return; const t = Math.min(1, (now - t0) / 600); output.textContent = plain(Math.round(from + (to - from) * (1 - (1 - t) ** 3))); if (t < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
  }

  /* ---------- an ad for the visitor's own business, cut from their field's pictures ---------- */
  const ad = $('.ad', root), beats = [1750, 1650, 1500, 3000];
  let shots = [];
  function shoot() {
    const a = ads[biz.field], hero = `/images/gen/${biz.field}-hero.webp`;
    const photo = (src, className) => { const img = make('img', className); img.src = src; img.alt = ''; img.decoding = 'async'; return img; };
    const shot = (kind, line, ...inside) => { const s = make('div', `shot shot-${kind}`); s.append(...inside); if (line) s.append(make('p', 'line', line)); return s; };
    const strips = make('div', 'strips');
    // Fields with one photograph get four different crops of it.
    const crops = [['12%', '40%', 1.1], ['30%', '78%', 2.4], ['46%', '30%', 1.7], ['20%', '60%', 3]];
    crops.forEach(([x, y, zoom], k) => { const img = photo(a.pics[k] || hero), cell = make('div'); if (!a.pics.length) { img.style.objectPosition = `${x} 50%`; img.style.transformOrigin = `50% ${y}`; img.style.transform = `scale(${zoom})`; } cell.append(img); strips.append(cell); });
    const card = make('div', 'card'); card.append(make('b', '', biz.name), make('span', '', a.go));
    card.style.setProperty('--len', Math.max(5, biz.name.length)); card.style.setProperty('--word', Math.max(4, ...biz.name.split(' ').map(w => w.length)));
    shots = [shot('wide', a.lines[0], photo(hero)), shot('strips', a.lines[1], strips), shot('close', a.lines[2], photo(hero)), shot('end', '', card)];
    ad.replaceChildren(...shots);
    ad.style.setProperty('--ad', a.bg); ad.style.setProperty('--ad-ink', a.fg);
    shots[still ? 3 : 0].classList.add('is-on');
  }
  const cut = n => { tell('cut', { n }); shots.forEach((s, k) => s.classList.toggle('is-on', k === n)); };

  /* ---------- sales that keep coming in ---------- */
  const sell = $('.sell', root), drops = $('.drops', sell), till = $('.till', sell), roll = roller($('output', till), 0);
  let sum = 0, sold = 0;
  function sale(event) {
    const a = ads[biz.field], k = sold++ % a.sales.length, [what, price] = a.sales[k];
    const li = make('li'), text = make('div');
    const img = make('img'); img.src = a.pics[k] || `/images/gen/${biz.field}-hero-800.webp`; img.alt = ''; img.width = 88; img.height = 88;
    text.append(make('b', '', what), make('small', '', `${a.sold}, ${buyers[(sold * 3) % buyers.length].split(',')[0]}`));
    li.append(img, text, make('em', '', `+${plain(price)} ₪`));
    drops.prepend(li); while (drops.children.length > 6) drops.lastElementChild.remove();
    if (event !== 'quiet') tell('sale', { k: sold - 1, price }); sum += price; roll(sum); again(till, 'is-bumped');
  }
  $('.again', sell).addEventListener('click', sale);
  function reset() { sum = 0; sold = 0; drops.replaceChildren(); roll(0); }

  /* ---------- the CRM ---------- */
  const crm = $('.crm', root), columns = $$('.col ul', crm), count = roller($('output', crm), 2100);
  function tally() {
    columns.forEach(ul => { $('span', ul.previousElementSibling).textContent = ul.children.length; });
    count([...columns.at(-1).children].reduce((total, li) => total + +li.dataset.sum, 0));
  }
  crm.addEventListener('click', event => {
    const li = event.target.closest('li');
    if (!li) return;
    const before = li.getBoundingClientRect(), to = columns[(columns.indexOf(li.parentElement) + 1) % columns.length], button = $('button', li);
    to.prepend(li); tally(); tell('move', { paid: to === columns.at(-1) });
    button.setAttribute('aria-label', `${li.dataset.who}: ${to.dataset.name}. להעביר לשלב הבא`);
    if (event.isTrusted) button.focus({ preventScroll: true });
    if (still) return;
    const after = li.getBoundingClientRect(), x = before.left - after.left, y = before.top - after.top;
    li.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x / 2}px,${y / 2 - 14}px) rotate(-2.5deg)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.3,.8,.3,1)' });
  });
  const start = columns.map(ul => [...ul.children]);
  const restart = () => { if (columns.slice(0, 3).some(ul => ul.children.length)) return; start.forEach((people, k) => columns[k].append(...people)); tally(); };
  const advance = () => { const from = [columns[2], columns[1], columns[0]].find((ul, k) => ul.children.length > (k === 2 || !columns[0].children.length ? 0 : 1)); if (from) press($('button', from.lastElementChild)); };

  /* ---------- the automation ---------- */
  const auto = $('.auto', root), stops = [];
  const fire = () => { again(auto, 'is-live'); stops.splice(0).forEach(clearTimeout); for (let n = 0; n < 5; n++) stops.push(setTimeout(() => tell('stop', { n }), 4400 * (.02 + n * .196))); };
  $('.again', auto).addEventListener('click', fire);
  if (still) auto.classList.add('is-live');

  /* ---------- anything else: films flash by ---------- */
  const any = $('.n-any', root), flashes = $$('.flash > div', any), word = $('.word', any);
  let at = 0;
  const source = v => innerWidth < 900 && v.dataset.tall ? v.dataset.tall : v.dataset.src;
  const film = (n, on) => { const v = $('video', flashes[n]); if (!v) return; if (!on) { v.pause(); return; } if (!v.src) v.src = source(v); v.play().catch(() => {}); };
  function flash() {
    flashes[at].classList.remove('is-on'); film(at, false);
    at = (at + 1) % flashes.length;
    flashes[at].classList.add('is-on'); film(at, true); tell('flash');
    word.textContent = flashes[at].dataset.word; again(word, 'is-in');
    const next = $('video', flashes[(at + 1) % flashes.length]); if (!next.src) { next.preload = 'auto'; next.src = source(next); }
  }

  /* ---------- who runs when ---------- */
  const timers = new Map(), touched = new Set(), held = new Set(still ? [AD, ANY] : []);
  /** Run act(0), act(1), ... with the given gaps between them; a number means the same gap for ever. */
  function play(n, gaps, act) {
    let k = 0;
    const next = () => { act(k); const gap = typeof gaps === 'number' ? gaps : gaps[k]; k++; if (gap) timers.set(n, setTimeout(next, gap)); else timers.delete(n); };
    next();
  }
  const rush = [1300, 1200, 1050, 900, 760, 620, 500, 400, 320, 260, 210, 180, 160, 150, 0];      // slow at first, then it pours
  const begin = {
    [AD]: () => play(AD, [...beats, ...beats, ...beats, 0], k => cut(k % 4 && k < 12 ? k % 4 : k < 12 ? 0 : 3)),
    [SELL]: () => { reset(); play(SELL, rush, sale); },
    [CRM]: () => { restart(); play(CRM, [900, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 0], advance); },
    [AUTO]: () => play(AUTO, [5200, 5200, 5200, 0], fire),
    [ANY]: () => { film(at, true); play(ANY, 1700, k => { if (k) flash(); }); },
  };
  function enter(n) {
    if (held.has(n) || touched.has(n) || timers.has(n) || (still && n !== ANY && n !== AD)) return;
    tell('scene', { n }); begin[n]();
  }
  function leave(n) { if (n === AUTO) stops.splice(0).forEach(clearTimeout); tell('quiet'); clearTimeout(timers.get(n)); timers.delete(n); if (n === ANY) film(at, false); }
  for (const n of [SELL, CRM, AUTO]) for (const e of ['pointerdown', 'keydown']) scenes[n].addEventListener(e, event => { if (event.isTrusted && !event.target.closest('.ask-line')) { touched.add(n); leave(n); } });
  for (const [n, name] of [[AD, 'הפרסומת'], [ANY, 'הסרטונים']]) {
    const button = $('.film-toggle', scenes[n]);
    const mark = () => { scenes[n].classList.toggle('is-paused', held.has(n)); button.setAttribute('aria-label', `${held.has(n) ? 'הפעלת' : 'עצירת'} ${name}`); };
    button.addEventListener('click', () => { if (held.has(n)) { held.delete(n); begin[n](); } else { held.add(n); leave(n); } mark(); });
    mark();
  }
  function dress(next) {
    if (next.name === biz.name && next.field === biz.field) return;
    biz = { name: next.name, field: next.field }; shoot(); reset();
    scenes[SELL].style.setProperty('--bg', ads[biz.field].bg); scenes[SELL].style.setProperty('--fg', ads[biz.field].fg);
    if (still) for (let k = 0; k < 4; k++) sale('quiet');
  }
  return { enter, leave, dress };
}

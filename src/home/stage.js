// Act one: the website is the form. One site, large and quiet, with an unwritten headline. The visitor writes the name
// into it, then the field, and the site becomes theirs while they write (blank.js). Then the real one stands there, and
// scrolling swaps its design. Only a press goes in: it fills the screen, can be redesigned there, and turns into a phone
// whose orders land on the owner's screen. Somebody who never writes still sees another site with every scroll.
import { createHall } from './hall.js';
import { createSilk } from './silk.js';
import { createBlank } from './blank.js';
import { looks, TONES, toneOf } from './looks.js';
import { mountSite, dressSite } from './site-core.js';
import { mountOwner } from './owner.js';
import { tell } from './tell.js';

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const smooth = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

/** Bring an item to the middle of its own sideways strip. scrollIntoView would move the whole page as well. */
export function centre(item) {
  const strip = item.parentElement, a = item.getBoundingClientRect(), b = strip.getBoundingClientRect();
  if (strip.scrollWidth > strip.clientWidth + 1) strip.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: 'smooth' });
}

const cut = text => [...text].slice(0, 28).join('');

// The scroll script, in screen heights. First SITES steps on the hero, each with another site in the middle. The rest is
// there only after somebody chose a site: into it, and on to the phone. Without a choice the page simply goes on.
const SITES = 6, STEP = .36, SWAP = SITES * STEP, OPEN = [.02, .95], MORPH = [1.2, 1.95];

export function startStage({ fields, still }) {
  const act = $('.act'), theatre = $('.theatre'), opening = $('.opening'), frame = $('.frame');
  const form = $('.label'), input = $('#biz'), trade = $('#trade'), trades = $('#trade-list'), tools = $('.tools'), board = $('.board'), show = $('.show'), live = $('#stage-live'), pane = $('.frame > .site'), pen = $('.pen');
  const list = Object.values(fields).filter(f => !f.base);
  let ask = 1;                                                        // 1 the name, 2 the field, 3 their site
  let kind = '';                                                      // the trade in the visitor's own words, when they searched for it
  const listeners = new Set(), approved = new Set(), arrived = new Set();
  let find = null, told = null;                                       // the search and the trades' own sites, here once somebody writes
  let theirs = false, written = null;                                 // did they write the field themselves, and what we wrote there for them
  let field = 'auto', name = '', typed = false, chose = false, mounted = '', look = 0, tone = 0, opened = 0, picked = false, locked = false, step = 0, auto = 0;

  /* ---------- the site and the owner's screen ---------- */
  const say = (key, extra = '') => { show.dataset.step = key; live.textContent = $(`[data-say="${key}"]`, show)?.textContent + extra; };
  const site = mountSite(pane, fields, {
    onOrder(order) {
      theatre.classList.add('is-sending'); tell('order');
      $('[data-say="owner"]', show).textContent = order.remote ? 'הגיע מהטלפון שלכם.' : 'הגיע. עכשיו אתם בעלי העסק.';
      if (!still && p < MORPH[1]) glide(place(MORPH[1] + .2), 1500);
      setTimeout(() => { theatre.classList.remove('is-sending'); theatre.classList.add('has-order'); board.inert = false; owner.receive(order); say('owner'); tell('arrive'); }, still ? 0 : 900);
    },
  });
  const owner = mountOwner($('.board-in', board), {
    onConfirm(order) {
      theatre.classList.add('is-answering'); tell('confirm'); approved.forEach(fn => fn(order));
      say('done');
      setTimeout(() => { theatre.classList.remove('is-answering'); site.confirm(order.id); }, still ? 0 : 700);
      setTimeout(() => theatre.classList.remove('has-order'), still ? 0 : 2600);
    },
  });
  const shownName = () => name.trim() || fields[field].demo;
  /** The old design comes off in ribbons, odd ones to one side and even ones to the other, and the new one is under it. */
  function ribbons() {
    const now = pane;
    if (still || !now.firstChild) return;
    $('.site-old', frame)?.remove();
    const old = now.cloneNode(true); old.classList.add('site-old'); old.inert = true; old.removeAttribute('aria-label'); old.setAttribute('aria-hidden', 'true');
    frame.append(old); void old.offsetWidth; old.classList.add('is-off'); setTimeout(() => old.remove(), 950);
  }
  function mount() {
    const design = `${field}|${look}|${tone}`, key = `${design}|${shownName()}|${kind}`;
    if (key === mounted) return;
    if (opened > .9 && !mounted.startsWith(`${design}|`)) ribbons();
    mounted = key;
    site.set({ field, name: shownName(), look, tone, light: opened < .02 && ask < 3 });
    owner.set({ field: fields[field], name: shownName() });
    $('.tools-count', tools).textContent = `${look + 1}/${looks.length}`; $('.tools-look', tools).textContent = looks[look].label;
    tools.dataset.look = look;
    tools.querySelectorAll('[data-tone]').forEach(b => { const n = +b.dataset.tone, [c1, c2] = toneOf(look, n, fields[field]); b.setAttribute('aria-pressed', n === tone); b.style.setProperty('--c1', c1); b.style.setProperty('--c2', c2); });
    theatre.classList.remove('has-order', 'is-sending', 'is-answering'); show.dataset.step = 'customer';
    document.querySelectorAll('[data-biz]').forEach(el => { el.textContent = shownName(); });
    if (fields[field].base) { const pick = $('#tools-field'); let own = $('[data-own]', pick); if (!own) { own = new Option(); own.dataset.own = ''; pick.prepend(own); } own.value = field; own.textContent = fields[field].label; }
    $('#tools-field').value = field;
    listeners.forEach(fn => fn({ name: name.trim(), shown: shownName(), field, typed, look, tone, kind }));
  }
  const known = () => chose || (typed && !!(guess(name) || told?.(name))), writing = () => document.activeElement === input || document.activeElement === trade;
  const wall = () => hall?.dress({ name: name.trim(), field, known: known() });
  const keepLink = () => { if (name) history.replaceState(null, '', `#b=${encodeURIComponent(name)}&f=${field}${look || tone ? `&d=${look}-${tone}` : ''}`); };
  function design(nextLook, nextTone = 0) { look = (nextLook + looks.length) % looks.length; tone = look ? (nextTone + TONES) % TONES : 0; mount(); keepLink(); tell('scene', { n: look % 5 }); }
  function setField(id, { byHand = false } = {}) {
    if (!fields[id]) return;
    field = id; if (byHand) chose = true;
  }
  // Narrow trades first: "מטבחי העמק, נגרות" is a carpenter, although it says kitchens.
  const guess = text => ['law', 'build', 'auto', 'service', 'clinic', 'fit', 'beauty', 'stay', 'estate', 'events', 'shop', 'food'].find(id => fields[id]?.match?.test(text));

  /* ---------- the hall and the silk ---------- */
  // The wall belongs to the large screen, and only once there is a name to put on it. A phone shows one site, large.
  const wideScreen = innerWidth >= 900 && !still;
  const hall = !wideScreen ? null : createHall($('.hall'), { fields, onPick(pick) { look = pick.look; tone = pick.tone; setField(pick.field, { byHand: true }); mount(); wall(); go(); } });
  let silk = null;                                                    // unrolled once the words and the first site are on screen

  // What the scroll goes through: other businesses, or, once we know whose site this is, only designs of theirs.
  const demos = ['auto', 'food', 'shop', 'stay', 'events', 'beauty'].map(id => [id, 0, 0]);
  const mine = [[0, 0], [1, 0], [4, 1], [2, 0], [5, 1], [3, 0]];
  const road = () => known() ? mine.map(([l, t]) => [field, l, t]) : demos;
  const dashes = [...opening.querySelectorAll('.steps i')];
  function another(n, back = false) {
    const list = road(), [id, l, t] = list[((n % list.length) + list.length) % list.length];
    if (ask === 3 && !still) turnOver(back);
    look = l; tone = t; if (id !== field) setField(id); mount(); cover(back ? 'fall' : 'rise');
    blank?.prepare(list[((n + 1) % list.length + list.length) % list.length][0]);
  }
  /** The next design rises over the old one, with the thread on its edge. */
  function turnOver(back) {
    frame.querySelectorAll('.site-old').forEach(el => el.remove());
    const old = pane.cloneNode(true); old.classList.add('site-old'); old.inert = true; old.removeAttribute('aria-label'); old.setAttribute('aria-hidden', 'true'); old.style.mask = old.style.webkitMask = 'none'; frame.append(old);
    old.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: back ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)' }], { duration: 680, easing: 'cubic-bezier(.7,0,.16,1)', fill: 'forwards' }).finished.then(() => old.remove(), () => {});
    blank.thread(back ? 'fall' : 'rise', 680);
    pane.animate([{ translate: back ? '0 -5%' : '0 5%' }, { translate: '0 0' }], { duration: 900, easing: 'cubic-bezier(.16,.9,.2,1)' });
  }
  /** Start the road again from here: the middle site is number one, wherever the scroll stands. */
  const restart = () => { auto = -step; };
  // Before the first scroll it moves by itself, so nobody misses that it can.
  function nextDemo() {
    if (auto > 24 || known() || ask === 3 || locked || document.hidden || step || scrollY > innerHeight * .1 || blank.busy) return;
    if (ask === 1 ? typed || writing() : trade.value.trim()) return;
    auto++; another(auto);
  }

  /* ---------- the cover the visitor writes on ---------- */
  const blank = still ? null : createBlank($('.blank', frame), { fields });
  const cover = (how, ms) => { if (ask < 3) blank?.show(field, how, ms); };
  function setAsk(n) { ask = n; theatre.dataset.ask = n; $('.blank', frame).inert = n === 3; aimCard(); }
  const sign = () => { form.querySelector('[data-sign]').textContent = name.trim(); };
  /** What the name already says about the field, in one word: "מאפיית אורי" is a bakery. */
  const readField = () => { const own = told?.(name), g = guess(name); if (own) return own; if (!g) return null; for (const word of name.split(/\s+/)) { const hit = word.length > 2 && find?.(word, null, 3).find(t => t.base === g); if (hit) return hit; } return { name: fields[g].label, field: g }; };
  /** Write the field for them, when the name already says it. */
  function prewrite() {
    written = chose ? { name: kind || fields[field].label, field } : readField(); trade.value = written?.name || '';
    if (written && written.field !== field) { look = 0; tone = 0; setField(written.field); mount(); }
  }
  async function toField() {
    setAsk(2); sign(); live.textContent = `${name.trim()}. מה התחום?`;
    prewrite();
    // Written faster than the trades could arrive: the answer is read again when they do, unless something was typed meanwhile.
    if (!told) learn().then(() => { if (ask !== 2 || theirs || trade.value !== (written?.name || '')) return; prewrite(); trade.select(); if (!blank.busy) { blank.write({ field: trade.value }); caret(trade); } cover('drop'); });
    trade.focus({ preventScroll: true }); restart();                  // in the same touch, so the keyboard of a phone stays up
    trade.select();                                                   // an answer we wrote for them gives way to the first key, and Enter keeps it
    if (still) return;
    blank.write({ name: name.trim(), field: '' }); breathe();
    const next = known() ? field : demos[(demos.findIndex(([id]) => id === blank.id) + 1) % demos.length][0];
    if (!known()) { setField(next); auto = demos.findIndex(([id]) => id === next); mount(); }
    await blank.toField(next);
    if (ask === 2) { blank.write({ field: trade.value.trim() }); caret(trade); cover('drop'); hall?.filled || hall?.fill({ name: name.trim(), field, known: known() }); }
  }
  function toName() {
    const from = ask; setAsk(1); shut(); input.value = name;
    if (blank) { blank.toName(); if (from === 3) { blank.show(field, 'fall', 10); theatre.classList.add('is-hall'); } }
    input.focus({ preventScroll: true }); input.select(); caret(input);
  }
  /** The site takes a breath: in, and out again. */
  function breathe(depth = .07, ms = 1250) {
    const cx = (card.x + W * card.k / 2) * depth, cy = (card.y + (S - 64) * card.k / 2) * depth;
    frame.animate([{ scale: 1, translate: '0 0', easing: 'cubic-bezier(.3,0,.3,1)' }, { scale: 1 - depth, translate: `${cx}px ${cy}px`, offset: .45, easing: 'cubic-bezier(.3,0,.1,1)' }, { scale: 1, translate: '0 0' }], { duration: ms });
  }
  // Three more designs of their business, made while they write. At the payoff the site tries them on, one after another.
  const PASS = [[1, 0], [4, 1], [3, 0]];
  let fitting = [], fitted = '', soonFit = 0, showing = false;
  function fit() {
    const key = `${field}|${name.trim()}`; if (still || key === fitted) return;
    fitted = key; fitting.forEach(el => el.remove());
    fitting = PASS.map(([l, t], n) => { const el = document.createElement('div'); el.inert = true; el.setAttribute('aria-hidden', 'true'); dressSite(el, fields[field], { name: name.trim(), look: l, tone: t, light: true }); el.classList.add('site-pass'); el.style.zIndex = 5 - n; frame.append(el); return el; });
  }
  const head = root => [...root.querySelectorAll('h2')].find(h => h.textContent.includes(name.trim()));
  /** The payoff. The cover lifts, whole sites of theirs pass one over another, and the name settles on the last of them. */
  async function reveal() {
    if (!still && ask !== 2) return;
    shut(); document.activeElement?.blur?.(); look = 0; tone = 0; restart(); mount(); wall(); keepLink();
    if (showing) return;
    live.textContent = `האתר של ${name.trim()} מוכן. אפשר לגלול לעיצוב הבא, או להיכנס אליו.`;
    if (still) { setAsk(3); frame.scrollIntoView({ block: 'center' }); return; }
    showing = true; clearTimeout(soonFit); fit();
    const cloth = $('.blank', frame); cloth.inert = true;
    await blank.show(field, 'drop', 700);
    const arrived = Promise.race([Promise.all([blank.prepare(field), ...[pane, ...fitting].flatMap(el => [...el.querySelectorAll('img')]).filter(i => i.offsetWidth).map(i => i.decode().catch(() => {}))]), new Promise(done => setTimeout(done, 4500))]);
    await blank.make(1050, arrived);
    const layers = [cloth, ...fitting], each = 860, gap = 300, last = (layers.length - 1) * gap;
    setAsk(3); cloth.classList.add('is-leaving'); fitting.forEach(el => el.classList.add('is-on')); fitting = []; fitted = '';
    $('.label', cloth).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    breathe(.08, last + 1150); tell('open');
    const lifts = layers.map((el, n) => {
      const options = { duration: each, delay: n * gap + 70, easing: 'cubic-bezier(.7,0,.16,1)', fill: 'both' };
      blank.thread('rise', each, n * gap + 70);
      layers[n + 1]?.firstElementChild?.animate([{ translate: '0 9%' }, { translate: '0 0' }], { ...options, duration: each * 1.3, easing: 'cubic-bezier(.16,.9,.2,1)' });
      return el.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], options).finished.catch(() => {}).then(() => { if (el !== cloth) el.remove(); });
    });
    const title = head(pane), parts = [...pane.querySelectorAll('button, li, label, aside, p')].filter((el, n, all) => !all.some(o => o !== el && o.contains(el)) && !el.closest('.flow') && !el.contains(title)).slice(0, 26);
    parts.forEach((el, n) => el.animate([{ opacity: 0, translate: '0 46px' }, { opacity: 1, translate: '0 0' }], { duration: 760, delay: last + 300 + n * 42, easing: 'cubic-bezier(.16,.9,.2,1)', fill: 'backwards' }));
    if (title) {
      title.style.visibility = 'hidden';
      await new Promise(done => setTimeout(done, last + 120));
      const from = head(layers.at(-1)), a = from && blank.glyphs(from), b = blank.glyphs(title);
      if (a && a.list.length === b.list.length) { const clear = await blank.fly(a, b, frame, { ms: 820, gap: 24 }); title.style.visibility = ''; clear(); }
      title.style.visibility = '';
    }
    await Promise.all(lifts); showing = false; cloth.classList.remove('is-leaving', 'is-turning');
    cloth.getAnimations({ subtree: true }).forEach(run => run.playState === 'finished' && run.cancel()); blank.made(); blank.write({ field: '' }); site.refine();
  }

  /* ---------- the field: written, with suggestions ---------- */
  let options = [], at = -1;
  const learn = () => Promise.all([import('./trades.js'), import('./trade-sites.js')]).then(([search, sites]) => { sites.addTrades(fields); find = search.findTrades; told = search.tradeIn; });
  const everything = () => list.map(f => ({ field: f.id, name: f.label }));
  const arrow = () => { const svg = $('.next .i', form).cloneNode(true); return svg; };
  function suggest() {
    const text = trade.value.trim(), found = text && find ? find(text, fields, 3) : [], none = text.length > 2 && find && !found.length;
    options = found.length ? found : none || !text ? everything() : []; at = found.length ? 0 : -1;
    trades.replaceChildren(...(none ? [Object.assign(document.createElement('li'), { className: 'trade-none', role: 'presentation', textContent: 'את זה עוד לא הכרנו. מה הכי קרוב?' })] : []), ...options.map((o, n) => {
      const li = document.createElement('li'); li.role = 'option'; li.id = `trade-${n}`; li.dataset.n = n; li.append(o.name, arrow());
      return li;
    }));
    const open = options.length > 0; trades.hidden = !open; form.parentElement.classList.toggle('has-list', open); trade.setAttribute('aria-expanded', open); aim(at); trades.scrollTop = 0;
    if (found.length) preview(found[0]);
  }
  /** The site turns into that field while it is being written. */
  function preview(o) {
    kind = o.name === fields[o.field].label ? '' : o.name;
    if (o.field !== field || !chose) { look = 0; tone = 0; setField(o.field, { byHand: true }); mount(); wall(); cover('drop', 820); } else { mount(); }
    clearTimeout(soonFit); soonFit = setTimeout(fit, 420);
  }
  function aim(n) {
    at = n; [...trades.querySelectorAll('[role=option]')].forEach((li, k) => { li.setAttribute('aria-selected', k === n); if (k === n && n) li.scrollIntoView({ block: 'nearest' }); });
    n >= 0 ? trade.setAttribute('aria-activedescendant', `trade-${n}`) : trade.removeAttribute('aria-activedescendant');
  }
  const shut = () => { trades.hidden = true; form.parentElement.classList.remove('has-list'); trade.setAttribute('aria-expanded', 'false'); trade.removeAttribute('aria-activedescendant'); };
  function choose(o) {
    preview(o); trade.value = o.name; blank?.write({ field: o.name }); if (blank) form.parentElement.classList.add('is-turning'); shut();
    if (!name.trim()) { input.focus({ preventScroll: true }); return; }          // only where both questions stand together
    setTimeout(reveal, still ? 0 : 110);
  }
  trade.addEventListener('focus', () => { learn(); });
  trade.addEventListener('input', () => {
    const text = trade.value.replace(/\s+/g, ' ').trimStart(); theirs = !!text.trim(); if (!theirs) { chose = false; kind = ''; shut(); } else suggest();
    blank?.write({ field: text }); caret(trade); tell('key', { i: text.length, n: text.length + 1 });
  });
  trade.addEventListener('blur', shut);
  trade.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (trades.hidden) suggest(); else if (options.length) aim((at + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length); }
    else if (event.key === 'Enter' && !trades.hidden && options[at]) { event.preventDefault(); choose(options[at]); }
    else if (event.key === 'Escape') shut();
  });
  trades.addEventListener('pointerdown', event => event.preventDefault());       // the field keeps its focus until something is chosen
  trades.addEventListener('click', event => { const li = event.target.closest('[role=option]'); if (li) choose(options[+li.dataset.n]); });
  /* ---------- typing ---------- */
  let soon = 0;
  /** The thread stands where the next letter goes. In the middle of a word the browser's own caret takes over. */
  function caret(el) {
    const inside = el.selectionEnd < el.value.length; el.classList.toggle('is-inside', inside);
    pen.style.opacity = inside ? .45 : ''; const p = $('.blank', frame); p.classList.remove('is-writing'); void p.offsetWidth; p.classList.add('is-writing');
  }
  document.addEventListener('selectionchange', () => { const el = document.activeElement; if (el === input || el === trade) caret(el); });
  input.addEventListener('input', () => {
    const before = name.length;
    name = cut(input.value.replace(/\s+/g, ' ').trimStart());
    typed = !!name.trim(); blank?.write({ name }); sign();
    // A new name may be a new business: only a field they wrote themselves stays, and only if the name does not say otherwise.
    const g = told?.(name)?.field || guess(name);
    if (chose && !(theirs && !g)) { chose = false; theirs = false; }
    if (!chose) { kind = ''; if (g && (g !== field || look)) { look = 0; tone = 0; restart(); setField(g); } }
    clearTimeout(soon); soon = setTimeout(() => { mount(); wall(); cover('drop', 820); }, 60);
    if (name.length > before) tell('key', { i: name.length - 1, n: name.length });
  });
  // While something is being written the promise steps aside and the site moves up, above the keyboard.
  const aside = () => { theatre.classList.toggle('is-writing', writing()); aimCard(); };
  for (const el of [input, trade]) { el.addEventListener('focus', aside); el.addEventListener('blur', () => setTimeout(aside, 60)); }
  for (const el of [input, trade]) { el.addEventListener('focus', () => caret(el)); el.addEventListener('blur', () => { pen.style.opacity = ''; }); }
  input.addEventListener('focus', () => { learn(); if (blank) demos.slice(0, 4).forEach(([id]) => blank.prepare(id)); }, { once: true });
  form.addEventListener('submit', event => {
    event.preventDefault(); name = name.trim();
    if (!name) { input.focus({ preventScroll: true }); return; }
    clearTimeout(soon); mount();
    if (ask === 1 && !still) { toField(); return; }
    const text = trade.value.trim();
    if (!text) { trade.focus({ preventScroll: true }); learn().then(suggest); return; }
    if (options[at] && !trades.hidden) { choose(options[at]); return; }
    // What we wrote for them, or the plain name of a field, is already an answer. Searching for it again would find something else.
    const plain = written?.name === text ? written : list.filter(f => f.label === text).map(f => ({ field: f.id, name: f.label }))[0];
    if (plain) { choose(plain); return; }
    learn().then(() => { const hit = find(text, fields, 1)[0]; hit ? choose(hit) : known() ? choose({ field, name: text }) : suggest(); });
  });
  $('.next', form).addEventListener('pointerdown', event => event.preventDefault());           // the keyboard stays up
  // The whole site is the form: a touch anywhere on it is a touch on the line.
  $('.blank', frame).addEventListener('click', event => { if (!event.target.closest('button, input, li')) (ask === 1 ? input : trade).focus({ preventScroll: true }); });
  $('.rename', form).addEventListener('click', toName);
  $('.anew', opening).addEventListener('click', () => { if (scrollY) scrollTo(0, 0); toName(); });
  $('.dive', opening).addEventListener('click', () => { mount(); go(); });
  function go() {
    if (still) { frame.scrollIntoView({ block: 'center' }); return; }
    pick();
    if (scrollY < place(0)) scrollTo(0, place(0));                    // the hero looks the same all along its road, so nobody sees this
    setTimeout(() => glide(place(1.07), small ? 1500 : 2300, () => { pane.tabIndex = -1; pane.focus({ preventScroll: true }); }), 120);   // so the keyboard goes on inside the site
  }
  $('#tools-field').addEventListener('change', event => { setField(event.target.value, { byHand: true }); mount(); wall(); keepLink(); });
  tools.addEventListener('click', event => {
    const by = event.target.closest('[data-step]'), dot = event.target.closest('[data-tone]');
    if (by) design(look + +by.dataset.step, 0); else if (dot) design(look, +dot.dataset.tone);
  });
  /** Back out of the site, to the hero as it was left, with the name ready to change. */
  const back = () => glide(place(0), 1300, () => { scrollTo(0, 0); toName(); });
  $('.tools-name').addEventListener('click', back);
  $('.show-order').addEventListener('click', () => { site.open(); });

  /** Scroll by hand at our own pace; any touch, wheel or key gives control straight back. */
  let gliding = 0;
  function glide(to, ms, done) {
    const from = scrollY, t0 = performance.now(), id = ++gliding; let put = from;
    const stop = () => { if (gliding === id) gliding++; };
    for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, stop, { once: true, passive: true });
    const step = now => {
      if (gliding !== id) return;
      if (Math.abs(scrollY - put) > 4) { stop(); return; }      // the scrollbar was dragged
      const t = clamp((now - t0) / ms), e = t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      put = Math.round(mix(from, to, e)); scrollTo(0, put);
      t < 1 ? requestAnimationFrame(step) : done?.();
    };
    requestAnimationFrame(step);
  }

  /* ---------- the choreography ---------- */
  // H is the whole pinned screen. S is the part a phone shows while its browser bar is open.
  const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;visibility:hidden;height:100vh;height:100svh'; theatre.append(probe);
  let atDemo = false, road01 = 0, dashed = -1;
  let actTop = 0, lastAt = -1, calm = false;
  const place = v => act.offsetTop + H * (SWAP + v);
  let W = 0, H = 0, S = 0, small = false, p = 0, visible = true, ran = false;
  function measure() {
    actTop = act.offsetTop; calm = false; W = theatre.clientWidth; H = theatre.clientHeight; S = Math.min(H, probe.offsetHeight || H); small = W < 900;
    silk?.size(); blank.measure(); aimCard(); card = { ...goal }; paint(true);
  }
  function phoneRect() {
    if (small) { const top = Math.max(124, S * .185); return { x: 16, y: top, w: W - 32, h: S - top - 14, r: 30 }; }
    const h = Math.min(H * .84, 800), w = Math.min(h * .49, 392);
    return { x: W * .915 - w, y: (H - h) / 2 + 18, w, h, r: 44 };
  }
  // Where the site stands on the hero. While it is being written it is as large as it can be.
  let card = { x: 0, y: 0, k: .9 }, goal = { ...card };
  function aimCard() {
    if (!W) return;
    // the promise above the site takes a line, except while they write
    const line = ask === 2 || (ask === 1 && writing()) ? 0 : small ? 56 : 68;
    const h = S - 64, top = (small ? 56 : 92) + line, foot = small ? 46 : ask < 3 ? 36 : 66;
    const k = small ? (ask < 3 ? (W - 24) / W : Math.min((W - 24) / W, (S - top - foot) / h)) : Math.min((S - top - foot) / h, ask < 3 ? .86 : .62);
    goal = { k, x: (W - W * k) / 2, y: small ? top : top + Math.max(0, (S - top - foot - h * k) / 2) };
    for (const [key, v] of [['x', goal.x], ['y', goal.y], ['w', W * k], ['h', h * k]]) opening.style.setProperty(`--card-${key}`, `${v}px`);
    hall?.measure({ x: 0, y: top, w: W, h: S - top - foot }, W, H); calm = false;
  }
  function paint(force) {
    const typing = writing() && scrollY < H * .6, at = typing ? 0 : clamp((scrollY - actTop) / H, 0, 7);
    // nothing moved since the last frame: nothing to write, and the browser has nothing to lay out
    if (!force && at === lastAt && calm) return;
    lastAt = at;
    road01 += (Math.min(at, SWAP) - road01) * (force ? 1 : .1);
    if (locked && at < SWAP - STEP) { locked = false; step = Math.min(SITES - 1, Math.floor(at / STEP)); const list = road(), n = list.findIndex(([id, l, t]) => id === field && l === look && t === tone); auto = Math.max(0, n) - step; }
    const next = Math.min(SITES - 1, Math.floor(at / STEP));
    if (!locked && !typing && next !== step && !blank.busy && !showing) { const back = next < step; step = next; another(auto + step, back); }
    if (step !== dashed) { dashed = step; dashes.forEach((d, n) => d.classList.toggle('is-on', n === step)); }
    const target = picked ? clamp(at - SWAP, 0, 4) : 0;
    const before = p, moving = Math.abs(goal.k - card.k) > .0004 || Math.abs(goal.y - card.y) > .1;
    if (moving) for (const key in card) card[key] += (goal[key] - card[key]) * .11; else card = { ...goal };
    p += (target - p) * (force ? 1 : .16);
    if (Math.abs(target - p) < .0006) p = target;
    if (p > .01) mount();
    const open = span(p, ...OPEN), near = smooth(open), m = smooth(span(p, ...MORPH));
    if (open > 0 && opened === 0 && target >= p) tell('open');
    opened = open; near01 = near;
    if (open > .02) site.refine();
    const talk = 1 - span(p, .02, .22);
    opening.style.opacity = talk; opening.dataset.y = (1 - talk) * -40; opening.style.transform = `translateY(${(1 - talk) * -40}px)`;
    opening.inert = talk < .4; opening.style.visibility = talk <= 0 ? 'hidden' : 'visible';
    theatre.classList.toggle('is-deep', open > .03 || (!picked && at > SWAP + .03));          // the bar steps aside for whatever passes under it
    const lights = open < 1; if (lights !== lit) { lit = lights; theatre.classList.toggle('is-hall', lights); }
    if (before !== p || force || moving) {
      const r = phoneRect(), h = S - 64;
      // A steady dive: equal scroll, equal growth. The middle of the card travels with it to the middle of the screen.
      const k = card.k ** (1 - near), t = (k - card.k) / (1 - card.k || 1);
      const x0 = mix(card.x + W * card.k / 2, W / 2, t) - W * k / 2, y0 = mix(card.y + h * card.k / 2, h / 2, t) - h * k / 2;
      frame.style.width = `${mix(W, r.w, m)}px`; frame.style.height = `${mix(h, r.h, m)}px`;
      frame.style.transform = open < 1 ? `translate(${x0}px,${y0}px) scale(${k})` : `translate(${mix(0, r.x, m)}px,${mix(0, r.y, m)}px)`;
      frame.style.setProperty('--r', open < 1 ? `${(1 - near) * (small ? 24 : 18) / k}px` : `${mix(0, r.r, m)}px`); frame.style.setProperty('--bezel', `${small ? mix(0, 5, m) : mix(0, 11, m)}px`);
      theatre.style.setProperty('--m', m);
      theatre.classList.toggle('is-site', open >= .97 && m < .06); theatre.classList.toggle('is-demo', m > .96);
      if (m > .96 && !atDemo) arrived.forEach(fn => fn({ shown: shownName(), field, look, tone }));
      atDemo = m > .96;
      pane.inert = open < .9; tools.inert = !(open >= .97 && m < .06); board.inert = m < .96 && !theatre.classList.contains('has-order'); show.inert = m < .96;
    }
    calm = !moving && p === target && Math.abs(Math.min(at, SWAP) - road01) < .0005;
  }
  let near01 = 0, lit = null, skip = false;
  function pick() { picked = true; locked = true; act.classList.add('is-picked'); }
  function tick(now) {
    silk?.to(near01, visible && opened < 1 && ask === 3);
    if (!visible) { ran = false; return; }
    requestAnimationFrame(tick);
    paint();
    if (opened >= 1) return;
    // at rest a phone moves the wall every second frame: the drift is slow, and the battery lasts
    if (small && calm && (skip = !skip)) return;
    if (ask === 3) hall?.render(now, near01, road01);
  }
  const run = () => { if (!ran && !still) { ran = true; requestAnimationFrame(tick); } };

  theatre.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { silk?.pointer(e.clientX, e.clientY); hall?.pointer(e.clientX, e.clientY); } }, { passive: true });
  theatre.addEventListener('pointerleave', () => silk?.release());
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); }).observe(act);
  let wide = innerWidth;
  addEventListener('resize', () => { if (still) return; if (innerWidth !== wide || Math.abs(theatre.clientHeight - H) > 120) { wide = innerWidth; measure(); } });

  if (still) { opening.append(form); frame.inert = false; pane.inert = false; }
  // A name typed before the scripts arrived counts too.
  if (input.value.trim()) input.dispatchEvent(new Event('input'));

  /* ---------- a link that opens with the name already woven ---------- */
  const preset = new URLSearchParams(location.hash.slice(1));
  if (preset.get('b')) {
    name = cut(preset.get('b').replace(/\s+/g, ' ').trim()); typed = true; input.value = name;
    setField(Object.hasOwn(fields, preset.get('f') || '') ? preset.get('f') : guess(name) || 'food', { byHand: true });
    const [l, t] = (preset.get('d') || '').split('-').map(Number); if (l > 0 && l < looks.length) { look = l; tone = t > 0 && t < TONES ? t : 0; }
    history.scrollRestoration = 'manual';
  }
  mount();
  if (still) { if (typed) { trade.value = kind || fields[field].label; } return api(); }
  const biz = () => ({ name: name.trim(), field, known: known() });
  if (preset.get('b')) { blank.write({ name: name.trim() }); sign(); setAsk(3); pick(); }                                      // a link to somebody's own site has already chosen
  measure(); if (picked) { locked = true; scrollTo(0, place(0)); measure(); }        // the next scroll goes straight in, past the other designs
  run();
  if (wideScreen) requestAnimationFrame(() => setTimeout(() => { silk = createSilk($('.silk-back'), $('.silk-front')); }, 60));
  document.fonts.load("400 80px 'Secular One'", 'אבג').catch(() => {}).then(measure);
  // The words and the first site come before everything else; the others are made ready in the quiet after them.
  const later = () => (window.requestIdleCallback || setTimeout)(async () => { if (ask === 3) { site.refine(); hall?.fill(biz()); } setInterval(nextDemo, 4600); learn(); for (const [id] of demos.slice(1, 4)) await blank.prepare(id); }, { timeout: 900 });
  document.readyState === 'complete' ? later() : addEventListener('load', later, { once: true });
  function api() { return { get name() { return name; }, get shown() { return shownName(); }, get field() { return fields[field]; }, get design() { return { look, tone }; }, onChange(fn) { listeners.add(fn); fn({ name, shown: shownName(), field, typed, look, tone, kind }); }, take: order => site.take(order), onApprove(fn) { approved.add(fn); }, onDemo(fn) { arrived.add(fn); if (atDemo) fn({ shown: shownName(), field, look, tone }); }, toStart: () => picked ? (scrollTo(0, place(.9)), back()) : glide(0, 1200, () => ask === 3 || (ask === 1 ? input : trade).focus({ preventScroll: true })) }; }
  return api();
}

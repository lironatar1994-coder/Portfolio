// Act one: a hall of live websites, all of them the visitor's own as they type. The one in the middle comes closer until
// it fills the screen, can be redesigned there, and then turns into a phone whose orders land on the owner's screen.
// Scrolling the hero swaps the site in the middle. Only a press goes into one, and then the scroll carries on from there.
import { createHall } from './hall.js';
import { createSilk } from './silk.js';
import { looks, TONES, toneOf } from './looks.js';
import { mountSite } from './site-core.js';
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
  const form = $('.label'), input = $('#biz'), trade = $('#trade'), trades = $('#trade-list'), tools = $('.tools'), board = $('.board'), show = $('.show'), live = $('#stage-live');
  const list = Object.values(fields);
  let kind = '';                                                      // the trade in the visitor's own words, when they searched for it
  const short = (id = field) => form.querySelector(`input[name="field"][value="${id}"]`)?.closest('label').textContent || '';
  const listeners = new Set(), approved = new Set(), arrived = new Set();
  let field = 'food', name = '', typed = false, chose = false, mounted = '', look = 0, tone = 0, opened = 0, picked = false, locked = false, step = 0, auto = 0;

  /* ---------- the site and the owner's screen ---------- */
  const say = (key, extra = '') => { show.dataset.step = key; live.textContent = $(`[data-say="${key}"]`, show)?.textContent + extra; };
  const site = mountSite($('.site', frame), fields, {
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
    const now = $('.frame > .site', theatre);
    if (still || !now.firstChild) return;
    $('.site-old', frame)?.remove();
    const old = now.cloneNode(true); old.classList.add('site-old'); old.inert = true; old.removeAttribute('aria-label'); old.setAttribute('aria-hidden', 'true');
    frame.append(old); void old.offsetWidth; old.classList.add('is-off'); setTimeout(() => old.remove(), 950);
  }
  function mount() {
    const design = `${field}|${look}|${tone}`, key = `${design}|${shownName()}|${kind}`;
    if (key === mounted) return;
    if (mounted && !mounted.startsWith(`${design}|`)) ribbons();
    mounted = key; nameTrade();
    site.set({ field, name: shownName(), look, tone, light: opened < .02 });
    owner.set({ field: fields[field], name: shownName() });
    $('.tools-count', tools).textContent = `${look + 1}/${looks.length}`; $('.tools-look', tools).textContent = looks[look].label;
    tools.dataset.look = look;
    tools.querySelectorAll('[data-tone]').forEach(b => { const n = +b.dataset.tone, [c1, c2] = toneOf(look, n, fields[field]); b.setAttribute('aria-pressed', n === tone); b.style.setProperty('--c1', c1); b.style.setProperty('--c2', c2); });
    theatre.classList.remove('has-order', 'is-sending', 'is-answering'); say('customer');
    document.querySelectorAll('[data-biz]').forEach(el => { el.textContent = shownName(); });
    $('#tools-field').value = field; input.placeholder = `למשל ${fields[field].demo}`;
    listeners.forEach(fn => fn({ name: name.trim(), shown: shownName(), field, typed, look, tone, kind }));
  }
  const known = () => chose || (typed && !!guess(name)), writing = () => document.activeElement === input || document.activeElement === trade;
  const wall = () => hall?.dress({ name: name.trim(), field, known: known() });
  const keepLink = () => { if (name) history.replaceState(null, '', `#b=${encodeURIComponent(name)}&f=${field}${look || tone ? `&d=${look}-${tone}` : ''}`); };
  function design(nextLook, nextTone = 0) { look = (nextLook + looks.length) % looks.length; tone = look ? (nextTone + TONES) % TONES : 0; mount(); keepLink(); tell('scene', { n: look % 5 }); }
  function setField(id, { byHand = false } = {}) {
    if (!fields[id]) return;
    field = id; if (byHand) chose = true;
    const radio = form.querySelector(`input[name="field"][value="${id}"]`);
    if (radio) { radio.checked = true; if (!byHand) centre(radio.closest('label')); }
    nameTrade();
  }
  /** The second question answers itself as soon as the name, a tag or a link has said what the business is. */
  function nameTrade() { if (document.activeElement !== trade) trade.value = known() ? kind || short() : ''; }
  // Narrow trades first: "מטבחי העמק, נגרות" is a carpenter, although it says kitchens.
  const guess = text => ['law', 'build', 'auto', 'service', 'clinic', 'fit', 'beauty', 'stay', 'estate', 'events', 'shop', 'food'].find(id => fields[id]?.match?.test(text));

  /* ---------- the hall and the silk ---------- */
  const space = $('.hall-space', opening);
  const hall = createHall($('.hall'), { fields, onPick(pick) {
    if (!typed && !name) chose = true;
    look = pick.look; tone = pick.tone; setField(pick.field, { byHand: true }); mount(); wall(); go();
  } });
  let silk = null;                                                    // unrolled once the words and the first site are on screen

  // What the scroll goes through: other businesses, or, once we know whose site this is, only designs of theirs.
  const demos = [['food', 0, 0], ['auto', 0, 0], ['shop', 1, 1], ['stay', 0, 0], ['food', 4, 1], ['estate', 0, 0], ['fit', 0, 0], ['events', 5, 2], ['beauty', 0, 0], ['law', 0, 0]].filter(([id]) => fields[id]);
  const mine = [[0, 0], [1, 0], [4, 1], [2, 0], [5, 1], [3, 0]];
  const road = () => known() ? mine.map(([l, t]) => [field, l, t]) : demos;
  const dashes = [...opening.querySelectorAll('.steps i')];
  function another(n) {
    const list = road(), [id, l, t] = list[((n % list.length) + list.length) % list.length];
    look = l; tone = t; if (id !== field) setField(id); mount();
  }
  /** Start the road again from here: the middle site is number one, wherever the scroll stands. */
  const restart = () => { auto = -step; };
  // Before the first scroll it moves by itself, so nobody misses that it can.
  function nextDemo() {
    if (auto > 12 || typed || chose || locked || document.hidden || step || scrollY > innerHeight * .1 || writing()) return;
    auto++; another(auto);
  }

  /* ---------- what kind of business: search, a list, or a tag on the thread ---------- */
  let find = null, options = [], at = -1, going = false;
  const learn = () => import('./trades.js').then(m => { find = m.findTrades; });
  const everything = () => list.map(f => ({ field: f.id, name: f.label }));
  function suggest() {
    const text = trade.value.trim(), found = text && find ? find(text, fields) : [], none = text.length > 1 && find && !found.length;
    options = found.length ? found : everything(); at = found.length ? 0 : -1;
    trades.replaceChildren(...(none ? [Object.assign(document.createElement('li'), { className: 'trade-none', role: 'presentation', textContent: 'את זה עוד לא הכרנו. מה הכי קרוב?' })] : []), ...options.map((o, n) => {
      const li = document.createElement('li'); li.role = 'option'; li.id = `trade-${n}`; li.dataset.n = n; li.append(o.name);
      if (o.name !== fields[o.field].label) { const small = document.createElement('small'); small.textContent = fields[o.field].label; li.append(small); }
      return li;
    }));
    trades.hidden = false; trade.setAttribute('aria-expanded', 'true'); aim(at);
  }
  function aim(n) {
    at = n; [...trades.querySelectorAll('[role=option]')].forEach((li, k) => { li.setAttribute('aria-selected', k === n); if (k === n) trades.scrollTop = li.offsetTop - trades.clientHeight / 2; });
    n >= 0 ? trade.setAttribute('aria-activedescendant', `trade-${n}`) : trade.removeAttribute('aria-activedescendant');
  }
  const shut = () => { trades.hidden = true; trade.setAttribute('aria-expanded', 'false'); trade.removeAttribute('aria-activedescendant'); };
  function choose(o) {
    kind = o.name === fields[o.field].label ? '' : o.name; look = 0; tone = 0; restart(); shut(); trade.value = kind || short(o.field); trade.blur();
    setField(o.field, { byHand: true }); centre(form.querySelector(`input[name="field"][value="${o.field}"]`).closest('label')); mount(); wall();
    if (going && name.trim()) { going = false; keepLink(); go(); }
  }
  trade.addEventListener('focus', () => { learn().then(() => { if (document.activeElement === trade) suggest(); }); trade.select(); });
  trade.addEventListener('input', suggest);
  trade.addEventListener('blur', () => { shut(); if (known()) trade.value = kind || short(); });
  trade.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (trades.hidden) suggest(); else aim((at + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length); }
    else if (event.key === 'Enter' && !trades.hidden) { event.preventDefault(); if (options[at]) choose(options[at]); }
    else if (event.key === 'Escape') shut();
  });
  trades.addEventListener('pointerdown', event => event.preventDefault());       // the field keeps its focus until something is chosen
  trades.addEventListener('click', event => { const li = event.target.closest('[role=option]'); if (li) choose(options[+li.dataset.n]); });
  $('.trade-open', form).addEventListener('click', () => { trades.hidden ? trade.focus({ preventScroll: true }) : shut(); });

  /* ---------- typing ---------- */
  let soon = 0;
  const pull = () => $('.label-row', form).style.setProperty('--fill', Math.min(1, [...name.trim()].length / 14));
  input.addEventListener('blur', () => { if (!input.value.trim()) { typed = false; name = ''; pull(); mount(); wall(); } });
  input.addEventListener('input', () => {
    const before = name.length;
    name = cut(input.value.replace(/\s+/g, ' ').trimStart());
    typed = !!name.trim();
    if (!chose) { kind = ''; const g = guess(name); if (g && (g !== field || look)) { look = 0; tone = 0; restart(); setField(g); } }
    pull();
    clearTimeout(soon); soon = setTimeout(() => { mount(); wall(); }, 40);
    if (name.length > before) tell('key', { i: name.length - 1, n: name.length });
  });
  form.addEventListener('change', event => { if (event.target.name === 'field') { kind = ''; look = 0; tone = 0; restart(); setField(event.target.value, { byHand: true }); mount(); wall(); } });
  form.addEventListener('submit', event => {
    event.preventDefault();
    name = name.trim();
    if (!name) { input.focus({ preventScroll: true }); return; }
    if (!known()) { going = true; trade.focus({ preventScroll: true }); return; }       // the second question, and then in
    input.blur(); clearTimeout(soon); mount(); wall(); keepLink(); go();
  });
  $('.dive', opening).addEventListener('click', () => { mount(); go(); });
  function go() {
    if (still) { frame.scrollIntoView({ block: 'center' }); return; }
    pick();
    if (scrollY < place(0)) scrollTo(0, place(0));                    // the hero looks the same all along its road, so nobody sees this
    setTimeout(() => glide(place(1.07), 2300), 260);
  }
  $('#tools-field').addEventListener('change', event => { setField(event.target.value, { byHand: true }); mount(); wall(); keepLink(); });
  tools.addEventListener('click', event => {
    const by = event.target.closest('[data-step]'), dot = event.target.closest('[data-tone]');
    if (by) design(look + +by.dataset.step, 0); else if (dot) design(look, +dot.dataset.tone);
  });
  /** Back out of the site, to the hero as it was left, with the name ready to change. */
  const back = () => glide(place(0), 1300, () => { scrollTo(0, 0); input.focus({ preventScroll: true }); });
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
    silk?.size(); hang(); paint(true);
  }
  function phoneRect() {
    if (small) { const top = Math.max(124, S * .185); return { x: 16, y: top, w: W - 32, h: S - top - 14, r: 30 }; }
    const h = Math.min(H * .84, 800), w = Math.min(h * .49, 392);
    return { x: W * .915 - w, y: (H - h) / 2 + 18, w, h, r: 44 };
  }
  // Where the middle card hangs: the site itself, whole, only smaller.
  let card = { x: 0, y: 0, k: .3 };
  function hang() {
    const a = space.getBoundingClientRect(), b = theatre.getBoundingClientRect(), y = a.top - b.top - (parseFloat(opening.dataset.y) || 0), h = S - 64;
    const room = a.height - 26, k = Math.min(room / h, a.width * (small ? .62 : .5) / W);
    card = { k, x: (W - W * k) / 2, y: y + (room - h * k) / 2 };
    opening.style.setProperty('--card-w', `${W * k}px`); opening.style.setProperty('--card-h', `${h * k}px`);
    hall.measure({ x: a.left - b.left, y, w: a.width, h: a.height }, W, H);
  }
  function paint(force) {
    const typing = writing() && scrollY < H * .6, at = typing ? 0 : clamp((scrollY - actTop) / H, 0, 7);
    // nothing moved since the last frame: nothing to write, and the browser has nothing to lay out
    if (!force && at === lastAt && calm) return;
    lastAt = at;
    road01 += (Math.min(at, SWAP) - road01) * (force ? 1 : .1);
    if (locked && at < SWAP - STEP) { locked = false; step = Math.min(SITES - 1, Math.floor(at / STEP)); const list = road(), n = list.findIndex(([id, l, t]) => id === field && l === look && t === tone); auto = Math.max(0, n) - step; }
    const next = Math.min(SITES - 1, Math.floor(at / STEP));
    if (!locked && !typing && next !== step) { step = next; another(auto + step); }
    if (step !== dashed) { dashed = step; dashes.forEach((d, n) => d.classList.toggle('is-on', n === step)); }
    const target = picked ? clamp(at - SWAP, 0, 4) : 0;
    const before = p;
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
    theatre.classList.toggle('is-deep', open > .03);
    const lights = open < 1; if (lights !== lit) { lit = lights; theatre.classList.toggle('is-hall', lights); }
    if (before !== p || force) {
      const r = phoneRect(), h = S - 64;
      // A steady dive: equal scroll, equal growth. The middle of the card travels with it to the middle of the screen.
      const k = card.k ** (1 - near), t = (k - card.k) / (1 - card.k || 1);
      const x0 = mix(card.x + W * card.k / 2, W / 2, t) - W * k / 2, y0 = mix(card.y + h * card.k / 2, h / 2, t) - h * k / 2;
      frame.style.width = `${mix(W, r.w, m)}px`; frame.style.height = `${mix(h, r.h, m)}px`;
      frame.style.transform = open < 1 ? `translate(${x0}px,${y0}px) scale(${k})` : `translate(${mix(0, r.x, m)}px,${mix(0, r.y, m)}px)`;
      frame.style.setProperty('--r', open < 1 ? `${(1 - near) * 14 / k}px` : `${mix(0, r.r, m)}px`); frame.style.setProperty('--bezel', `${small ? mix(0, 5, m) : mix(0, 11, m)}px`);
      theatre.style.setProperty('--m', m);
      theatre.classList.toggle('is-site', open >= .97 && m < .06); theatre.classList.toggle('is-demo', m > .96);
      if (m > .96 && !atDemo) arrived.forEach(fn => fn({ shown: shownName(), field, look, tone }));
      atDemo = m > .96;
      frame.inert = open < .9; tools.inert = !(open >= .97 && m < .06); board.inert = m < .96 && !theatre.classList.contains('has-order'); show.inert = m < .96;
    }
    calm = p === target && Math.abs(Math.min(at, SWAP) - road01) < .0005;
  }
  let near01 = 0, lit = null, skip = false;
  function pick() { picked = true; locked = true; act.classList.add('is-picked'); }
  function tick(now) {
    silk?.to(near01, visible && opened < 1);
    if (!visible) { ran = false; return; }
    requestAnimationFrame(tick);
    paint();
    if (opened >= 1) return;
    // at rest a phone moves the wall every second frame: the drift is slow, and the battery lasts
    if (small && calm && (skip = !skip)) return;
    hall.render(now, near01, road01);
  }
  const run = () => { if (!ran && !still) { ran = true; requestAnimationFrame(tick); } };

  theatre.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { silk?.pointer(e.clientX, e.clientY); hall.pointer(e.clientX, e.clientY); } }, { passive: true });
  theatre.addEventListener('pointerleave', () => silk?.release());
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); }).observe(act);
  let wide = innerWidth;
  addEventListener('resize', () => { if (still) return; if (innerWidth !== wide || Math.abs(theatre.clientHeight - H) > 120) { wide = innerWidth; measure(); } });

  // A name typed before the scripts arrived counts too.
  if (input.value.trim()) input.dispatchEvent(new Event('input'));

  /* ---------- a link that opens with the name already woven ---------- */
  const preset = new URLSearchParams(location.hash.slice(1));
  if (preset.get('b')) {
    name = cut(preset.get('b').replace(/\s+/g, ' ').trim()); typed = true; input.value = name; pull();
    setField(Object.hasOwn(fields, preset.get('f') || '') ? preset.get('f') : guess(name) || 'food', { byHand: true });
    const [l, t] = (preset.get('d') || '').split('-').map(Number); if (l > 0 && l < looks.length) { look = l; tone = t > 0 && t < TONES ? t : 0; }
    history.scrollRestoration = 'manual';
  }
  mount();
  if (still) return api();
  const biz = () => ({ name: name.trim(), field, known: known() });
  if (preset.get('b')) pick();                                       // a link to somebody's own site has already chosen
  measure(); if (picked) { locked = true; scrollTo(0, place(0)); measure(); }        // the next scroll goes straight in, past the other designs
  run();
  requestAnimationFrame(() => setTimeout(() => { silk = createSilk($('.silk-back'), innerWidth < 900 ? null : $('.silk-front')); }, 60));
  document.fonts.load("700 100px 'Miriam Libre'", 'אבג').catch(() => {}).then(measure);
  // The words and the first site come before everything else; the wall is hung in the quiet after them.
  const later = () => (window.requestIdleCallback || setTimeout)(() => { hall.fill(biz()); setInterval(nextDemo, 4300); }, { timeout: 900 });
  document.readyState === 'complete' ? later() : addEventListener('load', later, { once: true });
  function api() { return { get name() { return name; }, get shown() { return shownName(); }, get field() { return fields[field]; }, get design() { return { look, tone }; }, onChange(fn) { listeners.add(fn); fn({ name, shown: shownName(), field, typed, look, tone, kind }); }, take: order => site.take(order), onApprove(fn) { approved.add(fn); }, onDemo(fn) { arrived.add(fn); if (atDemo) fn({ shown: shownName(), field, look, tone }); }, toStart: () => picked ? (scrollTo(0, place(.9)), back()) : glide(0, 1200, () => input.focus({ preventScroll: true })) }; }
  return api();
}

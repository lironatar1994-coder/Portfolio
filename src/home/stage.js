// Act one: the cloth, the visitor's name, the threads coming out, the finished site behind them, and that same site
// turning into a phone whose orders land on the owner's screen. Everything is a function of the scroll position,
// so it also works for someone who never types: they see it happen to a demo business.
import { createLoom } from './loom.js';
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

// The scroll script, in screen heights.
const OPEN = [.04, .95], MORPH = [1.2, 1.95];

export function startStage({ fields, still }) {
  const act = $('.act'), theatre = $('.theatre'), canvas = $('.cloth'), opening = $('.opening'), frame = $('.frame');
  const form = $('.label'), input = $('#biz'), tools = $('.tools'), board = $('.board'), show = $('.show'), live = $('#stage-live');
  const list = Object.values(fields);
  const listeners = new Set(), approved = new Set(), arrived = new Set();
  let field = 'food', name = '', typed = false, chose = false, mounted = '';

  /* ---------- the site and the owner's screen ---------- */
  const say = (key, extra = '') => { show.dataset.step = key; live.textContent = $(`[data-say="${key}"]`, show)?.textContent + extra; };
  const site = mountSite($('.site', frame), fields, {
    onOrder(order) {
      theatre.classList.add('is-sending'); tell('order');
      $('[data-say="owner"]', show).textContent = order.remote ? 'הגיע מהטלפון שלכם.' : 'הגיע. עכשיו אתם בעלי העסק.';
      if (!still && p < MORPH[1]) glide(act.offsetTop + innerHeight * (MORPH[1] + .2), 1500);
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
  function mount() {
    const key = `${field}|${shownName()}`;
    if (key === mounted) return;
    mounted = key;
    site.set({ field, name: shownName() });
    owner.set({ field: fields[field], name: shownName() });
    theatre.classList.remove('has-order', 'is-sending', 'is-answering'); say('customer');
    document.querySelectorAll('[data-biz]').forEach(el => { el.textContent = shownName(); });
    $('#tools-field').value = field;
    listeners.forEach(fn => fn({ name: name.trim(), shown: shownName(), field, typed }));
  }
  function setField(id, { byHand = false } = {}) {
    if (!fields[id]) return;
    field = id; if (byHand) chose = true;
    const radio = form.querySelector(`input[name="field"][value="${id}"]`);
    if (radio) { radio.checked = true; if (!byHand) centre(radio.closest('label')); }
  }
  // Narrow trades first: "מטבחי העמק, נגרות" is a carpenter, although it says kitchens.
  const guess = text => ['law', 'build', 'service', 'clinic', 'beauty', 'events', 'shop', 'food'].find(id => fields[id]?.match?.test(text));

  /* ---------- the cloth ---------- */
  const nameArea = (w, h) => {
    const box = $('.name-space', opening).getBoundingClientRect(), base = theatre.getBoundingClientRect();
    return { right: box.right - base.left, top: box.top - base.top, width: box.width, height: box.height, max: w < 760 ? 118 : 300 };
  };
  let loom = still ? null : createLoom(canvas, { nameArea, pitch: w => w < 760 ? 3.3 : w < 1200 ? 4 : Math.min(6, w / 310) });
  const fallback = $('.name-plain', opening);
  if (!loom) { document.documentElement.classList.add('no-loom'); }
  const weave = (text, opts) => { fallback.textContent = text; loom?.name(text, opts); };

  // Until someone types, the cloth weaves a few believable businesses, then rests.
  const demos = ['food', 'build', 'beauty', 'law', 'shop', 'service', 'events', 'clinic'].filter(id => fields[id]);
  let demo = 0, demoTimer = 0, turns = 0;
  function nextDemo() {
    if (turns >= 5) { clearInterval(demoTimer); return; }
    if (typed || document.hidden || scrollY > innerHeight * .1 || document.activeElement === input) return;
    turns++; demo = (demo + 1) % demos.length; setField(demos[demo]); weave(fields[field].demo, { ms: 1100 });
  }

  /* ---------- typing ---------- */
  input.addEventListener('focus', () => { if (!typed) weave('', { ms: 420 }); });
  input.addEventListener('blur', () => { if (!input.value.trim()) { typed = false; name = ''; weave(fields[field].demo, { ms: 900 }); } });
  input.addEventListener('input', () => {
    const before = name.length;
    name = cut(input.value.replace(/\s+/g, ' ').trimStart());
    typed = !!name.trim();
    if (!chose) { const g = guess(name); if (g) setField(g); }
    weave(name, { ms: 240 });
    if (name.length > before) tell('key', { i: name.length - 1, n: name.length });
  });
  form.addEventListener('change', event => { if (event.target.name === 'field') { setField(event.target.value, { byHand: true }); if (!typed && document.activeElement !== input) weave(fields[field].demo, { ms: 900 }); } });
  form.addEventListener('submit', event => {
    event.preventDefault();
    name = name.trim(); input.blur(); mount();
    if (name) history.replaceState(null, '', `#b=${encodeURIComponent(name)}&f=${field}`);
    if (still) { frame.scrollIntoView({ block: 'center' }); return; }
    setTimeout(() => glide(act.offsetTop + innerHeight * 1.07, 3200), 380);
  });
  $('#tools-field').addEventListener('change', event => { setField(event.target.value, { byHand: true }); weave(shownName(), { ms: 1 }); mount(); if (name) history.replaceState(null, '', `#b=${encodeURIComponent(name)}&f=${field}`); });
  $('.tools-name').addEventListener('click', () => { glide(0, 1500, () => input.focus({ preventScroll: true })); });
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
  let opened = 0, atDemo = false;
  let W = 0, H = 0, S = 0, small = false, p = 0, visible = true, born = 0, slow = 0, last = 0, ran = false;
  function measure() {
    W = theatre.clientWidth; H = theatre.clientHeight; S = Math.min(H, probe.offsetHeight || H); small = W < 900;
    loom?.size(); paint(true);
  }
  function phoneRect() {
    if (small) { const top = Math.max(124, S * .185); return { x: 16, y: top, w: W - 32, h: S - top - 14, r: 30 }; }
    const h = Math.min(H * .84, 800), w = Math.min(h * .49, 392);
    return { x: W * .915 - w, y: (H - h) / 2 + 18, w, h, r: 44 };
  }
  function paint(force) {
    const target = document.activeElement === input && scrollY < H * .6 ? 0 : clamp(-act.getBoundingClientRect().top / H, 0, 4);
    const before = p;
    p += (target - p) * (force ? 1 : .16);
    if (Math.abs(target - p) < .0006) p = target;
    if (p > .01) mount();
    const open = span(p, ...OPEN), m = smooth(span(p, ...MORPH));
    if (open > 0 && opened === 0 && target >= p) tell('open');
    opened = open;
    if (loom) loom.state.open = open;
    canvas.style.visibility = open >= 1 ? 'hidden' : 'visible';
    if (!loom) canvas.style.opacity = 1 - open;
    const talk = 1 - span(p, .03, .3);
    opening.style.opacity = talk; opening.style.transform = `translateY(${(1 - talk) * -40}px)`;
    opening.inert = talk < .4; opening.style.visibility = talk <= 0 ? 'hidden' : 'visible';
    if (before !== p || force) {
      const r = phoneRect();
      frame.style.width = `${mix(W, r.w, m)}px`; frame.style.height = `${mix(S - 64, r.h, m)}px`;
      frame.style.transform = `translate(${mix(0, r.x, m)}px,${mix(0, r.y, m)}px)`;
      frame.style.setProperty('--r', `${mix(0, r.r, m)}px`); frame.style.setProperty('--bezel', `${small ? mix(0, 5, m) : mix(0, 11, m)}px`);
      theatre.style.setProperty('--m', m);
      theatre.classList.toggle('is-sheer', open > .55); theatre.classList.toggle('is-site', open >= .97 && m < .06); theatre.classList.toggle('is-demo', m > .96);
      if (m > .96 && !atDemo) arrived.forEach(fn => fn({ shown: shownName(), field }));
      atDemo = m > .96;
      frame.inert = open < .9; tools.inert = !(open >= .97 && m < .06); board.inert = m < .96 && !theatre.classList.contains('has-order'); show.inert = m < .96;
    }
    return target;
  }
  function tick(now) {
    if (!visible) { ran = false; return; }
    requestAnimationFrame(tick);
    paint();
    if (!loom || loom.state.open >= 1) return;
    if (!born) born = now;
    loom.state.weave = Math.min(1, smooth(clamp((now - born) / 1700)) + .0001);
    // A slow machine gets fewer pixels, never fewer frames.
    const dt = now - last; last = now;
    if (dt < 200) { slow = slow * .92 + dt * .08; if (slow > 30 && now - born > 2500) { slow = 16; loom.slower(); } }
    loom.render(now);
  }
  const run = () => { if (!ran && !still) { ran = true; last = performance.now(); requestAnimationFrame(tick); } };

  theatre.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') loom?.pointer(e.clientX, e.clientY); }, { passive: true });
  theatre.addEventListener('pointerleave', () => loom?.release());
  theatre.addEventListener('touchmove', e => loom?.pointer(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  theatre.addEventListener('touchend', () => loom?.release());
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); }).observe(act);
  let wide = innerWidth;
  addEventListener('resize', () => { if (still) return; if (innerWidth !== wide || Math.abs(theatre.clientHeight - H) > 120) { wide = innerWidth; measure(); } });

  // A name typed before the scripts arrived counts too.
  if (input.value.trim()) input.dispatchEvent(new Event('input'));

  /* ---------- a link that opens with the name already woven ---------- */
  const preset = new URLSearchParams(location.hash.slice(1));
  if (preset.get('b')) {
    name = cut(preset.get('b').replace(/\s+/g, ' ').trim()); typed = true; input.value = name;
    setField(Object.hasOwn(fields, preset.get('f') || '') ? preset.get('f') : guess(name) || 'food', { byHand: true });
    history.scrollRestoration = 'manual'; scrollTo(0, 0);
  }
  if (still) { mount(); return api(); }
  document.fonts.load("700 100px 'Miriam Libre'", 'אבג').catch(() => {}).then(() => {
    measure(); weave(shownName(), { ms: 1900 }); run();
    demoTimer = setInterval(nextDemo, 5600);
  });
  function api() { return { get name() { return name; }, get shown() { return shownName(); }, get field() { return fields[field]; }, onChange(fn) { listeners.add(fn); fn({ name, shown: shownName(), field, typed }); }, take: order => site.take(order), onApprove(fn) { approved.add(fn); }, onDemo(fn) { arrived.add(fn); if (atDemo) fn({ shown: shownName(), field }); }, toStart: () => glide(0, 1800, () => input.focus({ preventScroll: true })) }; }
  return api();
}

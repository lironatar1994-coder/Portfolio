// Act one, two screens. First the studio's name, giant, written with one rope, and what the studio does. The scroll bends
// the thread it hangs from into a line to write on, and there is one question.
// The visitor writes the name and then the field, every key pulls on the rope, and it takes the colours of their trade. Then
// it leaves the letters and weaves their site (rope.js). The real one stands there, and scrolling swaps its design. Only a
// press goes in: it fills the screen, can be redesigned there, and turns into a phone whose orders land on the owner's
// screen. Somebody who never writes and only scrolls sees the same thing happen to a sample business, then to others.
import { createHall } from './hall.js';
import { createSilk } from './silk.js';
import { createBlank } from './blank.js';
import { looks, TONES, toneOf } from './looks.js';
import { mountSite } from './site-core.js';
import { createRope, dyeOf } from './rope.js';
import { PLATES, WORDS } from './plates.js';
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
const INTRO = 1, SITES = 6, STEP = .36, SWAP = SITES * STEP, OPEN = [.02, .95], MORPH = [1.2, 1.95];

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
  const keepLink = () => { if (!name.trim()) { if (location.hash.startsWith('#b=')) history.replaceState(null, '', location.pathname + location.search); } else history.replaceState(null, '', `#b=${encodeURIComponent(name)}&f=${field}${look || tone ? `&d=${look}-${tone}` : ''}`); };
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
  const asRoad = ids => ids.map(id => [id, 0, 0]);
  let demos = asRoad(['food', 'auto', 'shop', 'stay', 'events', 'beauty']), sample = false;      // sample: the site on the screen is an example, for somebody who has not written
  const mine = [[0, 0], [1, 0], [4, 1], [2, 0], [5, 1], [3, 0]];
  const road = () => known() ? mine.map(([l, t]) => [field, l, t]) : demos;
  const dashes = [...opening.querySelectorAll('.steps i')];
  function another(n, back = false) {
    const list = road(), [id, l, t] = list[((n % list.length) + list.length) % list.length];
    if (ask === 3 && !still) turnOver(back);
    look = l; tone = t; if (id !== field) setField(id); mount(); cover(); dye(); if (ask < 3) rope?.key(1.3); if (sample) live.textContent = `אתר לדוגמה: ${shownName()}.`;
    blank?.prepare(list[((n + 1) % list.length + list.length) % list.length][0]);
  }
  /** The first scroll of somebody who has not written: the rope weaves the site of a sample business, by itself. */
  async function showSample() {
    sample = true; look = tone = 0; setField(demos[0][0]); mount(); keepLink(); blank.write({ name: shownName(), field: '' }); labels();
    await reveal(); if (sample) hall?.filled || hall?.fill({ name: '', field, known: false });
  }
  /** Back at the top, the logo is written again and the line is empty. */
  function endSample() { sample = false; live.textContent = ''; name = input.value = ''; typed = false; kind = ''; look = tone = 0; setField('auto'); mount(); blank.write({ name: '', field: '' }); labels(); }
  const labels = () => { $('.anew', opening).textContent = sample ? 'עכשיו עם השם שלכם' : 'שם אחר'; $('.steps span', opening).textContent = sample ? 'גוללים לעסק הבא' : 'גוללים לעיצוב הבא'; };
  /** The next design rises over the old one, with the thread on its edge. */
  function turnOver(back) {
    frame.querySelectorAll('.site-old').forEach(el => el.remove());
    const old = pane.cloneNode(true); old.classList.add('site-old'); old.inert = true; old.removeAttribute('aria-label'); old.setAttribute('aria-hidden', 'true'); old.style.mask = old.style.webkitMask = 'none'; frame.append(old);
    old.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: back ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)' }], { duration: 680, easing: 'cubic-bezier(.7,0,.16,1)', fill: 'forwards' }).finished.then(() => old.remove(), () => {});
    blank.thread(back ? 'fall' : 'rise', 680);
    pane.animate([{ translate: back ? '0 -5%' : '0 5%' }, { translate: '0 0' }], { duration: 900, easing: 'cubic-bezier(.16,.9,.2,1)' });
  }
  /** Start the road again from here: the middle site is number one, wherever the scroll stands. */
  const restart = () => { if (H) step = Math.min(SITES - 1, Math.floor(clamp((scrollY - actTop) / H - INTRO, 0, 7) / STEP)); auto = -step; };
  /* ---------- the cover the visitor writes on ---------- */
  const blank = still ? null : createBlank($('.blank', theatre), { fields, frame });
  const rope = still ? null : createRope(theatre, { logo: $('.logo'), canvas: $('.rope') });
  const cover = () => { if (ask < 3) blank?.show(field); };
  function setAsk(n) { ask = n; theatre.dataset.ask = n; $('.blank', theatre).inert = n === 3 || (n === 1 && theatre.classList.contains('is-intro')); $('#top-bar').classList.toggle('is-asking', n < 3); aimCard(); }
  /** The rope in the colours of a field: of the trade that is being written, or of the business the scroll has come to. */
  function dye() {
    if (!rope || ask === 3) return;
    const theirs = ask === 2 ? (trade.value.trim() && (chose || written)) : step > 0, plate = PLATES[field];
    rope.dye(theirs ? dyeOf(plate.top, plate.ink, plate.go || getComputedStyle(pane).getPropertyValue('--f-go').trim()) : null);
  }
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
    if (!told) learn().then(() => { if (ask !== 2 || theirs || trade.value !== (written?.name || '')) return; prewrite(); trade.select(); if (!blank.busy) { blank.write({ field: trade.value }); caret(trade); } cover(); dye(); });
    trade.focus({ preventScroll: true }); restart();                  // in the same touch, so the keyboard of a phone stays up
    trade.select();                                                   // an answer we wrote for them gives way to the first key, and Enter keeps it
    if (still) return;
    blank.write({ name: name.trim(), field: '' }); rope?.key(2.1); tell('open'); cover();
    await blank.toField();
    if (ask === 2) { blank.write({ field: trade.value.trim() }); caret(trade); dye(); hall?.filled || hall?.fill({ name: name.trim(), field, known: known() }); }
  }
  function toName({ quiet = false } = {}) {
    // pressed while the rope was still on its way out: what is left of the moment ends here and now
    if (endShow) { const end = endShow; rope?.stop(); end(); }
    if (sample) endSample();
    const from = ask; setAsk(1); shut(); input.value = name;
    if (blank) { blank.toName(); cover(); if (from === 3) { theatre.classList.add('is-hall'); rope?.write(); } else { lower(); dye(); } }
    if (quiet) return;
    input.focus({ preventScroll: true }); input.select(); caret(input);
  }
  const solid = text => text.replace(/\s+/g, ''), head = root => [...root.querySelectorAll('h2')].find(h => solid(h.textContent).includes(solid(shownName())));      // some designs set every word on a line of its own
  /** The letters hang lower while suggestions stand above them. */
  function lower() { const open = !trades.hidden && ask === 2; rope?.lower(open ? Math.max(0, trades.offsetTop + trades.offsetHeight - (options.length > 3 ? -6 : small ? 42 : 30) - logoTop()) : 0); }
  const logoTop = () => $('.logo').offsetTop;

  /* ---------- the payoff ---------- */
  let showing = false, endShow = null;
  const rest = ms => new Promise(done => setTimeout(done, ms));
  /** Where everything stands right now, for the rope: the line they wrote on, the frame, and the real lines of the real site. */
  function plan(title, parts, where) {
    const o = theatre.getBoundingClientRect(), of = el => { const r = el.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; };
    const f = of(frame), k = f.w / W, seen = r => r.w > 8 && r.h > 4 && r.y > f.y - 2 && r.y + r.h < f.y + f.h + 2 && r.x < f.x + f.w && r.x + r.w > f.x; f.r = (small ? 24 : 18);
    const rows = [...pane.querySelectorAll('li, button[data-open]')].map(el => [el, of(el)]).filter(([, r]) => seen(r)), all = rows.filter(([el]) => el.matches('button') && !el.closest('li')).map(([, r]) => r);
    const button = all.sort((a, b) => b.y - a.y || b.w - a.w).find(r => r.h > 26 * Math.min(1, k + .2)) || rows.at(-1)?.[1] || null;
    const pics = [...pane.querySelectorAll('img')].filter(i => i.offsetWidth * k > f.w * .3).map(of);
    // the line of the headline, the edge of the picture, the rows, the button. Too close together they are one.
    const letters = title ? blank.glyphs(title).list.map(g => g.r) : [], lines = []; for (const g of letters) { const a = g.top - o.top + g.height * .2, b = g.bottom - o.top - g.height * .16; const l = lines.find(l => Math.abs(l[0] - a) < 8); if (!l) lines.push([a, b]); }
    const near = small ? 40 : 46, most = small ? 132 : 128, want = [...lines.filter((l, i) => !lines[i + 1] || lines[i + 1][0] > l[1] + 5).map(l => l[1] + 5), ...pics.flatMap(r => [r.y, r.y + r.h]), ...rows.map(([, r]) => r.y - 2), button && button.y - 7].filter(y => y > f.y + 46 && y < f.y + f.h - 34).sort((a, b) => a - b);
    const stops = []; for (const y of want) if (!stops.length || y - stops.at(-1) > near) stops.push(y);
    for (let i = 0; i <= stops.length; i++) { const a = i ? stops[i - 1] : f.y, b = stops[i] ?? f.y + f.h; if (b - a > most * 1.35 && stops.length < 10) { const n = Math.min(3, Math.round((b - a) / most)); stops.splice(i, 0, ...Array.from({ length: n - 1 }, (_, j) => a + (b - a) * (j + 1) / n)); i += n - 1; } }
    for (const [a, b] of lines) { const n = stops.findIndex(y => y > a && y < b); if (n >= 0) stops.splice(n, 1); }
    const low = Math.max(...letters.map(r => r.bottom)), last = letters.filter(r => r.bottom > low - 6), end = Math.min(...last.map(r => r.left));
    const size = letters.length ? last[0].height * .74 : 40, mid = letters.length ? (last[0].top + last[0].bottom) / 2 - o.top : f.y + f.h * .3, cx = letters.length ? Math.max(f.x + 12, end - o.left - (small ? 8 : 12)) : f.x + f.w / 2;
    const pr = pen.getBoundingClientRect(), x = pr.right - o.left + parseFloat(pen.style.getPropertyValue('--x') || 0);
    return { pen: [where ? pr.right - o.left : x, pr.bottom - o.top - 4], frame: f, stops: stops.slice(0, 10), button: button && { ...button, r: small ? 16 : 14 }, caret: [cx, mid - size / 2, mid + size / 2], parts: parts.map(([el, run]) => { if (el === title) return { x: f.x + f.w, y: f.y + 1, run }; const r = of(el); return { x: r.x + r.w / 2, y: r.y + Math.min(r.h / 2, 30), run }; }) };
  }
  /** "Building the site of", and the rope does it: it runs out of the letters and weaves the real site, band after band. */
  async function reveal() {
    if (!still && ask !== 2 && !sample) return;
    shut(); document.activeElement?.blur?.(); look = 0; tone = 0; restart(); mount(); wall(); keepLink();
    if (showing) return;
    const ready = sample ? `אתר לדוגמה: ${shownName()}. אפשר לכתוב את השם שלכם.` : `האתר של ${name.trim()} מוכן. אפשר לגלול לעיצוב הבא, או להיכנס אליו.`;
    live.textContent = still ? ready : `${WORDS.making} ${shownName()}.`;
    if (still) { setAsk(3); frame.scrollIntoView({ block: 'center' }); return; }
    showing = true; if (way !== 1) { setWay(1); rope?.layout(); } dye();
    const words = $('.blank', theatre), plate = $('.plate', words), title = head(pane); words.inert = true;
    const arrived = Promise.race([Promise.all([blank.prepare(field), ...[...pane.querySelectorAll('img')].filter(i => i.offsetWidth).map(i => i.decode().catch(() => {}))]), rest(4500)]);
    theatre.classList.add('is-making'); $('.rope').classList.add('mk-line'); tell('open');
    // the parts of the site wait, and come in where the rope has passed
    const things = [...pane.querySelectorAll('button, li, label, aside, p')].filter((el, n, all) => !all.some(o => o !== el && o.contains(el)) && !el.closest('.flow') && !(title && el.contains(title))).slice(0, 26);
    const waits = things.map(el => { let hold = el.animate({ opacity: [0, 0] }, { duration: 1, fill: 'both' }); return [el, () => { if (!hold) return; hold.cancel(); hold = null; el.animate([{ opacity: 0, translate: '0 26px' }, { opacity: 1, translate: '0 0' }], { duration: 560, easing: 'cubic-bezier(.16,.9,.2,1)' }); }]; });
    const back = blank.make(); let landed = null, flown = null;
    // the name leaves its line for its real place when its own band is woven
    const land = () => { landed ||= (async () => {
      await back; if (!title) { words.classList.add('has-landed'); return; }
      const o = blank.glyphs(blank.word.lastChild), t = blank.glyphs(title), zoom = frame.getBoundingClientRect().width / W;
      if (o.list.length !== t.list.length) { words.classList.add('has-landed'); return; }
      blank.word.classList.add('is-away'); flown = await blank.fly(o, t, plate, { ms: 620, gap: 18, zoom });
    })(); };
    if (title) title.style.visibility = 'hidden';
    // the card is woven: the name in it is the real one from here on, the bar and the promise come back, and the card can be pressed
    let ended = null;
    const done = () => ended ||= (async () => {
      land(); await Promise.race([landed, rest(1400)]); if (title) title.style.visibility = ''; plate.classList.add('is-gone'); setAsk(3); live.textContent = ready; flown?.(); plate.querySelectorAll('.flyer').forEach(el => el.remove());
    })();
    const over = () => {
      if (endShow !== over) return;
      endShow = null; showing = false; waits.forEach(([, run]) => run()); $('.logo').getAnimations().forEach(run => run.cancel());
      theatre.classList.remove('is-making'); $('.rope').classList.remove('mk-line'); plate.classList.remove('is-gone'); words.classList.remove('is-turning', 'has-landed'); blank.made(); blank.write({ field: '' }); rope?.sleep(); site.refine();
      calm = false; lastAt = -1;                                     // the scroll may have gone somewhere else meanwhile
    };
    endShow = over;
    if (rope && !rope.dead) await Promise.race([rope.weave(() => plan(title, [...(title ? [[title, land]] : []), ...waits], false), arrived, { onWoven: done }), rest(9500)]);
    else {                                                            // no WebGL: the site simply rises, with the thread on its edge
      await Promise.all([back, arrived]); $('.logo').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'both' }); blank.thread('rise', 900); waits.forEach(([, run]) => run()); land();
      await frame.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 900, easing: 'cubic-bezier(.7,0,.16,1)' }).finished.catch(() => {});
    }
    if (endShow !== over) return;                                      // they went back in the middle
    rope?.stop(); await done(); over();
  }

  /* ---------- the field: written, with suggestions ---------- */
  let options = [], at = -1;
  const learn = () => Promise.all([import('./trades.js'), import('./trade-sites.js')]).then(([search, sites]) => { sites.addTrades(fields); find = search.findTrades; told = search.tradeIn; const own = ['pizza', 'barber', 'electrician', 'bridal', 'moving', 'icecream'].filter(id => fields[id]); if (own.length > 3 && !sample) demos = asRoad(own); });
  const everything = () => list.map(f => ({ field: f.id, name: f.label }));
  const arrow = () => { const svg = $('.next .i', form).cloneNode(true); return svg; };
  function suggest() {
    const text = trade.value.trim(), found = text && find ? find(text, fields, 3) : [], none = text.length > 2 && find && !found.length;
    options = found.length ? found : none || !text ? everything() : []; at = found.length ? 0 : -1;
    trades.replaceChildren(...(none ? [Object.assign(document.createElement('li'), { className: 'trade-none', role: 'presentation', textContent: 'את זה עוד לא הכרנו. מה הכי קרוב?' })] : []), ...options.map((o, n) => {
      const li = document.createElement('li'); li.role = 'option'; li.id = `trade-${n}`; li.dataset.n = n; li.append(o.name, arrow());
      return li;
    }));
    const open = options.length > 0; trades.hidden = !open; trades.classList.toggle('is-long', options.length > 3); form.parentElement.classList.toggle('has-list', open); trade.setAttribute('aria-expanded', open); aim(at); trades.scrollTop = 0; lower();
    if (found.length) preview(found[0]);
  }
  /** The site turns into that field while it is being written. */
  function preview(o) {
    kind = o.name === fields[o.field].label ? '' : o.name;
    if (o.field !== field || !chose) { look = 0; tone = 0; setField(o.field, { byHand: true }); mount(); wall(); cover(); } else { mount(); }
    dye();
  }
  function aim(n) {
    at = n; [...trades.querySelectorAll('[role=option]')].forEach((li, k) => { li.setAttribute('aria-selected', k === n); if (k === n && n) li.scrollIntoView({ block: 'nearest' }); });
    n >= 0 ? trade.setAttribute('aria-activedescendant', `trade-${n}`) : trade.removeAttribute('aria-activedescendant');
  }
  const shut = () => { trades.hidden = true; form.parentElement.classList.remove('has-list'); trade.setAttribute('aria-expanded', 'false'); trade.removeAttribute('aria-activedescendant'); lower(); };
  function choose(o) {
    preview(o); trade.value = o.name; blank?.write({ field: o.name }); shut();
    if (!name.trim()) { input.focus({ preventScroll: true }); return; }          // only where both questions stand together
    setTimeout(reveal, still ? 0 : 60);
  }
  trade.addEventListener('focus', () => { learn(); });
  trade.addEventListener('input', () => {
    const text = trade.value.replace(/\s+/g, ' ').trimStart(); theirs = !!text.trim(); if (!theirs) { chose = false; kind = ''; written = null; shut(); } else suggest();
    blank?.write({ field: text }); caret(trade); dye(); rope?.key(); tell('key', { i: text.length, n: text.length + 1 });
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
    pen.style.opacity = inside ? .45 : ''; const p = $('.blank', theatre); p.classList.remove('is-writing'); void p.offsetWidth; p.classList.add('is-writing');
  }
  document.addEventListener('selectionchange', () => { const el = document.activeElement; if (el === input || el === trade) caret(el); });
  input.addEventListener('input', () => {
    const before = name.length;
    name = cut(input.value.replace(/\s+/g, ' ').trimStart());
    typed = !!name.trim(); blank?.write({ name }); sign(); if (!typed) keepLink();
    // A new name may be a new business: only a field they wrote themselves stays, and only if the name does not say otherwise.
    const g = told?.(name)?.field || guess(name);
    if (chose && !(theirs && !g)) { chose = false; theirs = false; }
    if (!chose) { kind = ''; if (g && (g !== field || look)) { look = 0; tone = 0; restart(); setField(g); } }
    clearTimeout(soon); soon = setTimeout(() => { mount(); wall(); cover(); }, 60); rope?.key(name.length > before ? 1 : .6);
    if (name.length > before) tell('key', { i: name.length - 1, n: name.length });
  });
  // While something is being written the promise steps aside and the site moves up, above the keyboard.
  const aside = () => { theatre.classList.toggle('is-writing', writing()); aimCard(); };
  for (const el of [input, trade]) { el.addEventListener('focus', aside); el.addEventListener('blur', () => setTimeout(aside, 60)); }
  for (const el of [input, trade]) { el.addEventListener('focus', () => caret(el)); el.addEventListener('blur', () => { pen.style.opacity = ''; }); }
  input.addEventListener('focus', () => { learn(); }, { once: true });
  form.addEventListener('submit', event => {
    event.preventDefault(); name = name.trim();
    if (!name) { input.focus({ preventScroll: true }); return; }
    clearTimeout(soon); mount();
    if (ask === 1 && !still) { toField(); return; }
    const text = trade.value.trim();
    if (!text) { trade.focus({ preventScroll: true }); learn().then(() => { if (still) prewrite(); trade.value ? trade.select() : suggest(); }); return; }
    if (options[at] && !trades.hidden) { choose(options[at]); return; }
    // What we wrote for them, or the plain name of a field, is already an answer. Searching for it again would find something else.
    const plain = written?.name === text ? written : list.filter(f => f.label === text).map(f => ({ field: f.id, name: f.label }))[0];
    if (plain) { choose(plain); return; }
    learn().then(() => { const hit = find(text, fields, 1)[0]; hit ? choose(hit) : known() ? choose({ field, name: text }) : suggest(); });
  });
  $('.next', form).addEventListener('pointerdown', event => event.preventDefault());           // the keyboard stays up
  // The whole screen is the form: a touch anywhere on it is a touch on the line.
  $('.blank', theatre).addEventListener('click', event => { if (!event.target.closest('button, input, li')) (ask === 1 ? input : trade).focus({ preventScroll: true }); });
  $('.rename', form).addEventListener('click', () => toName());
  $('.anew', opening).addEventListener('click', () => { toAsk(); toName(); });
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
  const back = () => glide(place(0), 1300, () => { toAsk(); toName(); });
  /** The second screen, where they write. It looks the same as the end of the hero's road, so nobody sees the jump. */
  const askTop = () => act.offsetTop + H * INTRO, toAsk = () => { scrollTo(0, askTop()); setWay(1); };
  $('.go-on').addEventListener('click', () => { if (still) return; glide(askTop(), 1250, () => { if (!small) input.focus({ preventScroll: true }); }); });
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
  let actTop = 0, lastAt = -1, calm = false, way = 0, first = true;
  const moved = [$('.logo'), $('.blank', theatre), $('.intro', theatre)];
  const place = v => act.offsetTop + H * (INTRO + SWAP + v);
  let W = 0, H = 0, S = 0, small = false, p = 0, visible = true, ran = false;
  function measure() {
    actTop = act.offsetTop; calm = false; W = theatre.clientWidth; H = theatre.clientHeight; S = Math.min(H, probe.offsetHeight || H); small = W < 900;
    silk?.size(); blank.measure(); aimCard(); card = { ...goal }; paint(true); rope?.layout();
  }
  function phoneRect() {
    if (small) { const top = Math.max(124, S * .185); return { x: 16, y: top, w: W - 32, h: S - top - 14, r: 30 }; }
    const h = Math.min(H * .84, 800), w = Math.min(h * .49, 392);
    return { x: W * .915 - w, y: (H - h) / 2 + 18, w, h, r: 44 };
  }
  // Where the site stands on the hero. It is there from the start, unseen, so the rope can weave it in its place.
  let card = { x: 0, y: 0, k: .9 }, goal = { ...card };
  function aimCard() {
    if (!W) return;
    const h = S - 64, top = small ? 112 : 160, foot = small ? 46 : 66, k = Math.min((S - top - foot) / h, small ? (W - 24) / W : .62);      // the same sum as the line of script in page.mjs
    goal = { k, x: (W - W * k) / 2, y: small ? top : top + Math.max(0, (S - top - foot - h * k) / 2) };
    for (const [key, v] of [['x', goal.x], ['y', goal.y], ['w', W * k], ['h', h * k]]) opening.style.setProperty(`--card-${key}`, `${v}px`);
    hall?.measure({ x: 0, y: top, w: W, h: S - top - foot }, W, H); calm = false;
  }
  /** Where the page is between the first screen (0) and the second (1). */
  function setWay(v) {
    way = v; for (const el of moved) el.style.setProperty('--i', v.toFixed(4));
    rope?.pose(v); const intro = v < .5; if (intro === first) return;
    first = intro; theatre.classList.toggle('is-intro', intro); $('.blank', theatre).inert = intro || ask === 3; $('.intro', theatre).inert = !intro;
  }
  function paint(force) {
    // between the two screens: the scroll pulls the thread from above the logo down into the line
    const y = (scrollY - actTop) / H, to = ask > 1 || typed || sample || writing() ? 1 : smooth(span(y, .05, .8));
    if (way !== to) setWay(force || Math.abs(to - way) < .002 ? to : way + (to - way) * .24);
    const typing = writing() && y < INTRO + .6, at = typing ? 0 : clamp(y - INTRO, 0, 7);
    // nothing moved since the last frame: nothing to write, and the browser has nothing to lay out
    if (!force && at === lastAt && calm) return;
    lastAt = at;
    road01 += (Math.min(at, SWAP) - road01) * (force ? 1 : .1);
    if (locked && at < SWAP - STEP) { locked = false; step = Math.min(SITES - 1, Math.floor(at / STEP)); const list = road(), n = list.findIndex(([id, l, t]) => id === field && l === look && t === tone); auto = Math.max(0, n) - step; if (sample && !step && !showing) toName({ quiet: true }); }
    const next = Math.min(SITES - 1, Math.floor(at / STEP));
    if (!locked && !typing && next !== step && !blank.busy && !showing && ask !== 2) {
      const back = next < step; step = next;
      if (sample && !step) toName({ quiet: true }); else if (ask === 1 && !typed) { if (step) showSample(); } else another(auto + step, back);
    }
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

  theatre.addEventListener('pointermove', e => { if (ask < 3) { const r = theatre.getBoundingClientRect(); rope?.touch(e.clientX - r.left, e.clientY - r.top); } else if (e.pointerType !== 'touch') { silk?.pointer(e.clientX, e.clientY); hall?.pointer(e.clientX, e.clientY); } }, { passive: true });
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
  blank.prepare(field).then(measure);
  if (ask < 3) requestAnimationFrame(() => setTimeout(() => rope?.wake(), 30));                             // the picture in the page is there already; the rope lies down on it
  // The words and the first site come before everything else; the others are made ready in the quiet after them.
  const later = () => (window.requestIdleCallback || setTimeout)(() => { if (ask === 3) { site.refine(); hall?.fill(biz()); } learn(); }, { timeout: 900 });
  document.readyState === 'complete' ? later() : addEventListener('load', later, { once: true });
  function api() { return { get name() { return name; }, get shown() { return shownName(); }, get field() { return fields[field]; }, get design() { return { look, tone }; }, onChange(fn) { listeners.add(fn); fn({ name, shown: shownName(), field, typed, look, tone, kind }); }, take: order => site.take(order), onApprove(fn) { approved.add(fn); }, onDemo(fn) { arrived.add(fn); if (atDemo) fn({ shown: shownName(), field, look, tone }); }, toStart: () => picked ? (scrollTo(0, place(.9)), back()) : glide(0, 1200, () => ask === 3 || (ask === 1 ? input : trade).focus({ preventScroll: true })) }; }
  return api();
}

// LA webs home. Wires the stage (cloth, instant site, owner's screen), the films, the product reel and the sky.
import fields from './sites/index.js';
import { startStage, centre } from './stage.js';
import { createSky } from './sky.js';
import { startFilms } from './films.js';
import { startOffer } from './offer.js';
import { startWall } from './wall.js';
import { startHost, startGuest, guestLink } from './phone.js';
import { tell } from './tell.js';
import { startSound } from './sound.js';
import { startKeep } from './keep.js';
import { moment } from './sun.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const still = document.documentElement.classList.contains('still');

// Styles of the instant sites live with each site; add them once.
const style = document.createElement('style');
style.textContent = Object.values(fields).map(f => f.css).join('\n');
document.head.append(style);

// A phone that scanned the code on the big screen gets only its own site; everyone else gets the page.
const guest = guestLink();
if (guest) startGuest(guest, fields); else home();

function home() {
const stage = startStage({ fields, still });

/* ---------- the WhatsApp message carries what the visitor built ---------- */
const plain = $$('[data-wa]').map(a => [a, a.href]);
const share = $('.share');
let mine = null;
function links() {
  for (const [a, href] of plain) {
    const want = a.dataset.want, about = want && want !== 'משהו אחר' ? ` אני רוצה ${want}.` : want ? ' יש לי רעיון למשהו אחר.' : '';
    const text = mine ? `היי לירון, ראיתי באתר שלכם איך האתר של ״${mine.name}״ יכול להיראות (${mine.label}).${about} אשמח לדבר.` : want ? `היי לירון, הגעתי דרך האתר שלכם.${about} אשמח לדבר.` : null;
    a.href = text ? `${href.split('?')[0]}?text=${encodeURIComponent(text)}` : href;
  }
}
stage.onChange(({ name, field, typed }) => {
  mine = typed && name ? { name, label: fields[field].label } : null;
  links();
  $$('[data-biz-line]').forEach(el => { el.textContent = mine ? name : 'העסק שלכם'; });
  share.hidden = !mine;
  $('.leave').href = mine ? `/cloth/#b=${encodeURIComponent(name)}` : '/cloth/';
});
links();
let back = 0;
share.addEventListener('click', async () => {
  const label = $('span', share);
  label.dataset.text ||= label.innerHTML;
  try { await navigator.clipboard.writeText(`${location.origin}/#b=${encodeURIComponent(stage.shown)}&f=${stage.field.id}`); label.textContent = 'הקישור הועתק'; }
  catch { label.textContent = 'ההעתקה נחסמה. אפשר להעתיק משורת הכתובת'; }
  clearTimeout(back); back = setTimeout(() => { label.innerHTML = label.dataset.text; $('[data-biz]', label).textContent = stage.shown; }, 2600);
});

/* ---------- header: steps aside during the show, returns when scrolling up ---------- */
const bar = $('#top-bar'), act = $('.act'), show = $('.needs'), rise = $('.rise');
let lastY = scrollY;
function header() {
  const y = scrollY, h = innerHeight, inAct = y < act.offsetTop + act.offsetHeight - h * .5;
  const inSky = y > rise.offsetTop - 80 || (!still && y > show.offsetTop - 80 && y < show.offsetTop + show.offsetHeight - h);
  const away = !bar.contains(document.activeElement) && (inAct ? !still && y > h * .06 : y > lastY + 2 ? true : y < lastY - 2 ? false : bar.classList.contains('is-away'));
  bar.classList.toggle('is-away', away || inSky); bar.classList.toggle('is-solid', !inAct); lastY = y;
}
addEventListener('scroll', header, { passive: true }); header();
bar.addEventListener('focusin', header);

startFilms({ still });
const offer = startOffer({ still });
startWall($('.needs'), { still, ...offer });
stage.onChange(({ shown, field }) => offer.dress({ name: shown, field }));
if (!still) startHost(stage);
const keep = startKeep($('.keep'));
stage.onChange(({ shown, field }) => keep.dress({ name: shown, field }));

/* ---------- sound: silent until asked for, and always one touch from silent again ---------- */
const sound = $('.sound'), float = $('.sound-float');
startSound(sound);
const follow = () => { float.hidden = sound.getAttribute('aria-pressed') !== 'true'; };
follow(); new MutationObserver(follow).observe(sound, { attributes: true, attributeFilter: ['aria-pressed'] });
float.addEventListener('click', () => sound.click());

/* ---------- the bot: a wink, once they have used the chat ---------- */
const talk = $('.talk-chat');
if (!still) talk.classList.add('is-waiting');
talk.addEventListener('toggle', () => {
  if (!talk.classList.contains('is-waiting') || talk.dataset.soon) return;
  talk.dataset.soon = '1'; setTimeout(() => talk.classList.remove('is-waiting'), 1500);
}, true);

/* ---------- the product reel: plays like stories until someone chooses ---------- */
const reel = $('.reel'), tabs = $$('[role=tab]');
function pick(tab, focus) {
  tabs.forEach(t => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $(`#${t.getAttribute('aria-controls')}`).hidden = !on; });
  tabs.forEach((t, n) => t.classList.toggle('is-past', n < tabs.indexOf(tab)));
  if (focus) tab.focus();
  centre(tab);
}
let turn = 0;
const rest = () => { clearInterval(turn); turn = 0; reel.classList.remove('is-running'); };
const run = () => { if (still || turn || reel.dataset.held) return; reel.classList.add('is-running'); turn = setInterval(() => pick(tabs[(tabs.findIndex(t => t.tabIndex === 0) + 1) % tabs.length]), 7500); };
const hold = () => { reel.dataset.held = '1'; rest(); };
tabs.forEach((tab, n) => {
  tab.addEventListener('click', () => { hold(); pick(tab); });
  tab.addEventListener('keydown', e => {
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    const to = step ? tabs[(n + step + tabs.length) % tabs.length] : e.key === 'Home' ? tabs[0] : e.key === 'End' ? tabs.at(-1) : null;
    if (to) { e.preventDefault(); hold(); pick(to, true); }
  });
});
$$('.film-toggle', reel).forEach(b => b.addEventListener('click', hold));
// On a phone the films are full-screen stories: a tap on the left goes on, a tap on the right goes back.
$('.reel-panels').addEventListener('click', event => {
  if (innerWidth >= 900 || event.target.closest('a, button')) return;
  const now = tabs.findIndex(t => t.tabIndex === 0), step = event.clientX > innerWidth * .66 ? -1 : 1;
  rest(); pick(tabs[(now + step + tabs.length) % tabs.length]); run();
});
new IntersectionObserver(([e]) => { e.isIntersecting ? run() : rest(); }, { threshold: .35 }).observe(reel);

const sum = $('[data-count]');
if (!still) {
  const once = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    once.disconnect();
    const to = +sum.dataset.count, t0 = performance.now();
    const step = now => { const t = clamp((now - t0) / 1500); sum.textContent = (Math.round(to * (1 - (1 - t) ** 4) / 10) * 10).toLocaleString('en-US'); if (t < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, { threshold: .6 });
  once.observe(sum);
}

/* ---------- thread, sea, sky ---------- */
const sky = $('.sky'), verses = $$('.verse', sky);
let scene = null;
// The last sky is the one outside, over Israel, right now. ?now=2026-12-25T16:20+02:00 shows another moment.
function look() {
  const asked = new Date((new URLSearchParams(location.search).get('now') || '').replace(' ', '+') || NaN), now = moment(Number.isNaN(+asked) ? new Date() : asked);
  scene?.setMoment(now); if (scene) sky.dataset.tone = scene.tone;
  $('.rest').hidden = !now.shabbat;
}
look(); setInterval(look, 60000);
const noSky = () => document.documentElement.classList.add('no-sky');
let skyOn = false, p = 0, slow = 0, last = 0;
function rises(now) {
  if (!skyOn) { tell('quiet'); return; }
  requestAnimationFrame(rises);
  const box = rise.getBoundingClientRect(), room = box.height - innerHeight;
  const target = clamp(-box.top / room / .93);     // the last stretch holds the finished sky still
  p += (target - p) * .12; if (Math.abs(target - p) < .0004) p = target;
  const on = p < .29 ? 0 : p < .62 ? 1 : p < .85 ? -1 : 2;     // the open sea has a moment without words
  if (sky.dataset.on !== `${on}`) sky.dataset.on = on;
  verses.forEach((v, n) => { const hide = n !== on; v.classList.toggle('is-on', !hide); v.inert = hide; });
  const dt = now - last; last = now;
  if (dt < 200) { slow = slow * .92 + dt * .08; if (slow > 30) { slow = 16; scene.slower(); } }
  scene.render(now, p); tell('sky', { p });
}
// Preparing the scene takes a moment of work, so it happens while the visitor is still reading the sections before it.
function prepare() {
  scene = createSky($('canvas', sky));
  if (!scene) { noSky(); return; }
  scene.size(); look(); scene.render(0, 0);
  let h = sky.clientHeight;
  new IntersectionObserver(([e]) => { const was = skyOn; skyOn = e.isIntersecting; if (skyOn && !was) { last = performance.now(); requestAnimationFrame(rises); } }, { rootMargin: '10%' }).observe(rise);
  let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w || Math.abs(sky.clientHeight - h) > 120) { w = innerWidth; h = sky.clientHeight; scene.size(); } });
}
if (still) noSky();
else {
  const soon = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { soon.disconnect(); (window.requestIdleCallback || setTimeout)(prepare, { timeout: 1200 }); } });
  for (const section of $$('.proof-reel, .talk, .rise')) soon.observe(section);
}
}

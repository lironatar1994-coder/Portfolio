// Phone to screen, for real. The big screen opens a room and shows a QR code. The visitor scans it, their own site opens
// on their own phone, and an order tapped there lands on the screen in front of them (server/live.mjs passes it on).
// Only numbers travel: which item, how many, which hour. The business name stays in the link, after the #.
import { mountSite } from './site-core.js';
import { qrSvg } from './qr.js';
import { tell } from './tell.js';

const API = '/live/api';
const $ = (s, r = document) => r.querySelector(s);
const pack = text => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const unpack = text => { try { return new TextDecoder().decode(Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))); } catch { return ''; } };
const post = (path, body, headers = {}) => fetch(`${API}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }).then(async r => { if (!r.ok) throw new Error(r.status); return r.json().catch(() => ({})); });
const listen = (stream, handlers) => { for (const [name, fn] of Object.entries(handlers)) stream.addEventListener(name, event => fn(JSON.parse(event.data || '{}'))); };

/* ---------- the big screen ---------- */
export function startHost(stage) {
  const card = $('.scan'), code = $('.scan-code', card), words = $('.scan-words', card);
  // A phone cannot scan itself, and a small window has no room for the card.
  if (!window.EventSource || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  let room = null, wanted = '', remote = 0;
  const say = (title, line) => { $('b', words).textContent = title; $('span', words).textContent = line; };
  const linked = guests => { card.classList.toggle('is-linked', guests > 0); guests ? say('הטלפון מחובר', 'תזמינו ממנו, ותסתכלו כאן.') : say('סרקו בטלפון', 'והזמינו ממנו באמת.'); };
  const close = () => { room?.stream?.close(); room = null; card.hidden = true; card.classList.remove('is-linked'); };
  // The room belongs to one business in one field. When that changes, or the line is gone for good, the code goes too,
  // and the next pass through the demo makes a fresh one.
  const drop = () => { close(); wanted = ''; };

  async function open({ shown, field }) {
    const key = `${field}|${shown}`;
    if (wanted === key || innerWidth < 900) return;
    wanted = key; close();
    try {
      const made = await post('/rooms', { f: stage.field.base || field });
      if (wanted !== key) return;
      room = { ...made, stream: new EventSource(`${API}/rooms/${made.id}/events?as=host&key=${encodeURIComponent(made.key)}`) };
      const mine = room;
      code.innerHTML = qrSvg(`${location.origin}/#r=${made.id}&f=${field}&n=${pack(shown)}`, { label: 'קוד לסריקה בטלפון' });
      say('סרקו בטלפון', 'והזמינו ממנו באמת.');
      card.hidden = false;
      listen(mine.stream, {
        hello: ({ guests }) => linked(guests),                         // also after a reconnect, when the phone is already there
        joined({ guests }) { linked(guests); tell('arrive'); },
        left: ({ guests }) => linked(guests),
        order({ n, items, when }) { if (n <= remote && mine.seen) return; mine.seen = true; remote = n; stage.take({ items, when, n }); },
        bye: drop,
      });
      mine.stream.addEventListener('error', () => { if (room === mine && mine.stream.readyState === EventSource.CLOSED) drop(); });
    } catch { wanted = ''; card.hidden = true; }                      // no service, no card: the demo works without it
  }
  stage.onDemo(open);
  stage.onChange(({ shown, field }) => { if (wanted && wanted !== `${field}|${shown}`) drop(); });
  stage.onApprove(order => { if (room && order.remote) post(`/rooms/${room.id}/confirm`, { n: order.remote }, { 'x-room-key': room.key }).catch(() => {}); });
}

/* ---------- the visitor's phone ---------- */
export function guestLink(hash = location.hash) {
  const q = new URLSearchParams(hash.slice(1)), id = q.get('r');
  return id && /^[\w-]{10,40}$/.test(id) ? { id, field: q.get('f'), name: [...unpack(q.get('n') || '')].slice(0, 28).join('') } : null;
}
export async function startGuest(link, fields) {
  if (link.field && !Object.hasOwn(fields, link.field)) await import('./trade-sites.js').then(({ addTrades }) => addTrades(fields)).catch(() => {});
  document.documentElement.classList.add('is-guest');
  const view = document.createElement('main');
  view.className = 'guest';
  view.innerHTML = '<div class="site"></div><p class="guest-bar" aria-live="polite"><b></b><a hidden></a></p>';
  document.body.append(view);
  const bar = $('.guest-bar', view), field = Object.hasOwn(fields, link.field || '') ? link.field : 'food', name = link.name.trim() || fields[field].demo;
  const say = (text, state = '') => { $('b', bar).textContent = text; bar.dataset.state = state; };
  const home = $('a', bar); home.href = `/#b=${encodeURIComponent(name)}&f=${field}`;
  const offerHome = text => { home.hidden = false; home.textContent = text; };
  home.addEventListener('click', () => setTimeout(() => location.reload(), 0));     // same page, other hash
  const sent = new Map();

  const site = mountSite($('.site', view), fields, {
    onOrder(order) {
      say('הסתכלו על המסך הגדול.', 'sent'); tell('order');
      post(`/rooms/${link.id}/order`, { items: order.items, when: Math.max(0, order.at) }).then(({ n, host }) => { sent.set(n, order.id); if (host === false) say('המסך הגדול לא מחובר כרגע.', 'off'); }).catch(error => { say(error.message === '429' ? 'מספיק הזמנות לדוגמה אחת.' : 'החיבור למסך נסגר.', 'off'); offerHome('להמשיך כאן'); });
    },
  });
  site.set({ field, name });
  say('אתם הלקוח. תזמינו.', 'on');
  document.title = name;

  const stream = new EventSource(`${API}/rooms/${link.id}/events?as=guest`);
  listen(stream, {
    confirm({ n }) {
      const id = sent.get(n);
      if (!id) return;                                               // another phone's order
      site.confirm(id);
      navigator.vibrate?.([60, 60, 120]); tell('confirm');
      say('אושר. ראיתם?', 'done'); offerHome('לאתר שלכם');
    },
    bye() { stream.close(); say('החיבור למסך נסגר.', 'off'); offerHome('להמשיך כאן'); },
  });
  stream.addEventListener('error', () => { if (stream.readyState === EventSource.CLOSED) { say('החיבור למסך נסגר.', 'off'); offerHome('להמשיך כאן'); } });
}

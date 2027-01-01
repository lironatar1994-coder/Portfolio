// The instant site: one screen of a finished website for the visitor's own business, with an ordering flow that works.
// Each field (bakery, law office, ...) lives in ./sites/<id>.js and supplies its design, its words and its flow.
// Everything stays in the browser: nothing typed or chosen here is sent anywhere.
import { lookHtml, lookClass, lookVars, lookCss } from './looks.js';

export const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const shekel = n => `${Number(n).toLocaleString('he-IL')} ₪`;
/** What something costs, as people read it: from how much, and for what (a guest, a night, a square metre). */
export const priceOf = it => `${it.from ? 'מ־' : ''}${shekel(it.price)}${it.unit ? ` <small class="per">${it.unit}</small>` : ''}`;
export const icon = {
  close: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  next: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',
  phone: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  chat: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.6 3.6c-.6.5-1.4 0-1.4-.7z"/></svg>',
};

/** Lengths a design can size its type with: --len (all characters) and --word (the longest word). */
export function nameVars(name) {
  const words = name.split(/\s+/);
  return `--len:${Math.max(4, name.length)};--word:${Math.max(3, ...words.map(w => w.length))}`;
}

const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
/** The next open days from today, skipping Saturday, as { label, short }. */
export function nextDays(count = 4, { from = new Date(), friday = true } = {}) {
  const out = [];
  for (let i = 1; out.length < count && i < 15; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    if (d.getDay() === 6 || (!friday && d.getDay() === 5)) continue;
    out.push({ label: `${i === 1 ? 'מחר, ' : ''}יום ${days[d.getDay()]}`, short: `${d.getDate()}.${d.getMonth() + 1}` });
  }
  return out;
}

// The light versions of the photographs: a card on the wall of sites is small, and the first screen should be quick.
const SMALL = { items: '-s.webp' };
// Every design brings its own styles, the first time it is worn.
const worn = new Set();
function wear(id, css) { hang([[id, css]]); }
function hang(list) {
  const fresh = list.filter(([id]) => !worn.has(id) && worn.add(id));
  if (!fresh.length) return;
  const style = document.createElement('style'); style.textContent = fresh.map(([, css]) => css()).join('\n'); document.head.append(style);
}
/** The styles of several designs in one go: the page is restyled once, not once for each. specs: [field, look] */
export const wearAll = (fields, specs) => hang(specs.map(([id, look]) => look ? [`look-${look}`, () => lookCss(look)] : [fields[id].wear || id, () => fields[id].css]));
/**
 * Draw one design of a field into `root`: look 0 is the field's own, 1 to 5 are looks.js. Pictures that are already
 * there stay the same elements, so a name can change on every key without a flicker.
 * small: only small pictures, for good. light: small ones until refineSite() is called.
 */
export function dressSite(root, f, { name, look = 0, tone = 0, small = false, light = false, after = '' }) {
  look ? wear(`look-${look}`, () => lookCss(look)) : wear(f.wear || f.id, () => f.css);
  let html = look ? lookHtml(look, tone, f, name) : f.html({ name: esc(name), esc, shekel, icon, f });
  if (small) html = html.replace(/-(hero|art)(?:-800)?\.webp/g, '-$1-480.webp').replace(/ srcset="[^"]*"/g, '').replace(/(-items-\d)\.webp/g, `$1${SMALL.items}`).replace(/ id="[^"]*"/g, '');
  else if (light) html = html.replace(/src="([^"]+-(?:hero|art))\.webp" srcset=/g, 'src="$1-800.webp" data-srcset=').replace(/src="([^"]+-items-\d)\.webp"/g, `src="$1${SMALL.items}" data-src="$1.webp"`);
  const kept = [...root.querySelectorAll('img')], same = (a, b) => a.className === b.className && a.getAttribute('src') === b.getAttribute('src') && a.getAttribute('style') === b.getAttribute('style');
  root.className = look ? lookClass(look, tone) : `site ${f.cls || `s-${f.id}`}`;
  root.style.cssText = nameVars(name) + (look ? lookVars(f) : f.vars || '');
  root.innerHTML = html + after;
  for (const img of root.querySelectorAll('img')) { const n = kept.findIndex(k => same(k, img)); if (n >= 0) img.replaceWith(kept.splice(n, 1)[0]); }
}
/** Swap the light pictures for the full ones, now that the site is about to fill the screen. */
export function refineSite(root) {
  for (const img of root.querySelectorAll('[data-srcset]')) { img.srcset = img.dataset.srcset; delete img.dataset.srcset; }
  for (const img of root.querySelectorAll('[data-src]')) { img.src = img.dataset.src; delete img.dataset.src; }
}
/** Change only the name, in place. Returns false when the design does not carry it as plain text. */
export function renameSite(root, from, to) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let hit = false, node;
  while ((node = walk.nextNode())) if (node.data.includes(from)) { node.data = node.data.replaceAll(from, to); hit = true; }
  if (hit) for (const pair of nameVars(to).split(';')) { const [key, value] = pair.split(':'); root.style.setProperty(key, value); }
  return hit;
}

/**
 * Mount a site into `root`. Returns { set, open, confirm, field, name }.
 * onOrder(order) fires when the visitor finishes the flow: { id, field, name, lines, when, total, title }.
 */
export function mountSite(root, fields, { onOrder = () => {}, onStep = () => {} } = {}) {
  let field = null, name = '', look = 0, tone = 0, light = false, step = '', picked = new Map(), when = '', lastFocus = null, current = null, serial = 0;
  root.classList.add('site');

  function set(next) {
    const f = fields[next.field] || field;
    name = (next.name ?? name) || f.demo;
    look = next.look ?? look; tone = next.tone ?? tone; light = next.light ?? false;
    field = f; step = ''; picked = new Map(); when = ''; current = null;
    dressSite(root, f, { name, look, tone, light, after: '<div class="flow" hidden></div>' });
  }

  const flowEl = () => root.querySelector('.flow');
  const total = () => [...picked].reduce((sum, [i, q]) => sum + (field.flow.items[i].price || 0) * q, 0);
  const slot = o => typeof o === 'string' ? o : o.short ? `${o.label} ${o.short}` : o.label;
  const whenList = () => typeof field.flow.when.options === 'function' ? field.flow.when.options({ nextDays }) : field.flow.when.options;

  function open(preset) {
    if (preset !== undefined && preset !== null && !Number.isNaN(+preset)) { if (!field.flow.multi) picked.clear(); if (!picked.has(+preset)) picked.set(+preset, 1); }
    if (step && step !== 'sent') { paint(); return; }
    lastFocus = root.contains(document.activeElement) ? document.activeElement : null;
    if (step === 'sent') { picked = new Map(preset != null ? [[+preset, 1]] : []); when = ''; }
    step = 'pick'; paint(); onStep(step);
    flowEl().querySelector('.flow-close')?.focus({ preventScroll: true });
  }
  function close() {
    const el = flowEl(); step = ''; el.hidden = true; root.classList.remove('has-flow'); onStep('');
    lastFocus?.focus?.({ preventScroll: true });
  }

  function send(remote = 0) {
    const lines = [...picked].map(([i, q]) => `${field.flow.items[i].name}${q > 1 ? ` × ${q}` : ''}`);
    current = { id: ++serial, field: field.id, name, lines, when, total: total(), title: lines.join(', '), confirmed: false, items: [...picked], at: whenList().map(slot).indexOf(when), remote };
    step = 'sent'; paint(); onStep(step); if (!remote) flowEl().querySelector('.flow-close')?.focus({ preventScroll: true });
    onOrder(current);
  }

  function paint() {
    const f = field.flow, el = flowEl();
    el.hidden = false; root.classList.add('has-flow');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', f.title);
    const head = (title, back) => `<div class="flow-head">${back ? `<button type="button" class="flow-back" aria-label="חזרה">${icon.back}</button>` : ''}<h3>${title}</h3><button type="button" class="flow-close" aria-label="סגירה">${icon.close}</button></div>`;
    if (step === 'pick') {
      el.innerHTML = `${head(f.title)}<ul class="flow-items" role="list">${f.items.map((it, i) => {
        const q = picked.get(i) || 0;
        return `<li><button type="button" class="flow-item${q ? ' is-on' : ''}" data-pick="${i}" aria-pressed="${!!q}">${it.img ? `<img src="${it.img}" width="56" height="56" alt="" loading="lazy" decoding="async">` : ''}<span><b>${it.name}</b>${it.note ? `<small>${it.note}</small>` : ''}</span><em>${it.price ? priceOf(it) : it.tag || ''}</em><i>${q ? (f.multi && q > 1 ? q : icon.check) : icon.plus}</i></button></li>`;
      }).join('')}</ul><button type="button" class="flow-go" data-go="when"${picked.size ? '' : ' disabled'}>${f.next || 'המשך'}${total() && f.multi ? ` · ${shekel(total())}` : ''}</button>`;
    } else if (step === 'when') {
      el.innerHTML = `${head(f.when.title, true)}<div class="flow-when">${whenList().map(o => { const v = typeof o === 'string' ? { label: o } : o; const value = v.short ? `${v.label} ${v.short}` : v.label; return `<button type="button" class="flow-slot${when === value ? ' is-on' : ''}" data-when="${esc(value)}" aria-pressed="${when === value}"><b>${v.label}</b>${v.short ? `<small>${v.short}</small>` : ''}</button>`; }).join('')}</div><button type="button" class="flow-go" data-go="send"${when ? '' : ' disabled'}>${f.cta}</button>`;
    } else if (step === 'sent') {
      const ok = current?.confirmed;
      el.innerHTML = `${head(ok ? f.confirmed || 'אושר!' : f.sent || 'נשלח!')}<div class="flow-sent${ok ? ' is-ok' : ''}"><span class="flow-mark" aria-hidden="true">${icon.check}</span><p>${ok ? `${esc(name)} אישרו. ${esc(current.when)}.` : `${esc(name)} קיבלו את זה עכשיו, ותכף מאשרים.`}</p><ul role="list">${current.lines.map(l => `<li>${l}</li>`).join('')}<li>${esc(current.when)}</li></ul></div>`;
    }
  }

  root.addEventListener('click', event => {
    const at = sel => event.target.closest(sel);
    let hit;
    if (at('a')) event.preventDefault();
    if ((hit = at('[data-pick]'))) {
      const i = +hit.dataset.pick;
      if (field.flow.multi) picked.has(i) ? (picked.get(i) >= 3 ? picked.delete(i) : picked.set(i, picked.get(i) + 1)) : picked.set(i, 1);
      else { picked = new Map([[i, 1]]); }
      paint(); flowEl().querySelector(`[data-pick="${i}"]`)?.focus({ preventScroll: true });
    } else if ((hit = at('[data-when]'))) { when = hit.dataset.when; paint(); flowEl().querySelector('.flow-slot.is-on')?.focus({ preventScroll: true }); }
    else if ((hit = at('[data-go]'))) {
      if (hit.dataset.go === 'when') { step = 'when'; paint(); onStep(step); flowEl().querySelector('.flow-slot')?.focus({ preventScroll: true }); }
      else send();
    } else if (at('.flow-back')) { step = 'pick'; paint(); flowEl().querySelector('.flow-item')?.focus({ preventScroll: true }); }
    else if (at('.flow-close')) close();
    else if ((hit = at('[data-open]'))) open(hit.dataset.open === '' ? undefined : hit.dataset.open);
  });
  root.addEventListener('keydown', event => { if (event.key === 'Escape' && step) { event.stopPropagation(); close(); } });

  return {
    set, open, close,
    refine() { if (light) { light = false; refineSite(root); } },
    /** Play an order that arrived from the visitor's own phone: items as [index, quantity], the hour as an index. */
    take({ items, when: at, n }) {
      const good = items.filter(([i, q]) => field.flow.items[i] && q > 0);
      if (!good.length) return;
      picked = new Map(field.flow.multi ? good : good.slice(0, 1)); const list = whenList(); when = slot(list[at] ?? list[0]); send(n);
    },
    get current() { return current; },
    confirm(id) { if (current && current.id === id) { current.confirmed = true; if (step === 'sent') paint(); } },
    get field() { return field; }, get name() { return name; }, get step() { return step; },
  };
}

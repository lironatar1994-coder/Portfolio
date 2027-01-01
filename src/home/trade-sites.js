// Seventy-odd trades, each with a site of its own: one picture made for it, its own typeface, words and prices, and the
// name set as live text, on the picture's empty wall or on the blank sign that waits for it. They join the twelve fields
// in the quiet after the page has loaded (only their words: a few kilobytes), and a picture is fetched only for a trade that
// is being written. Every trade keeps the ways of working of the field it grew from: ordering, the owner's screen.
import data from './trade-data.js';
import { ads } from './ads.js';
import { words } from './automations.js';
import { PLATES } from './plates.js';
import { priceOf } from './site-core.js';

/* ---------- ways of working: who comes to whom, and when ---------- */
const title = o => o.title;
const ways = {
  pickup: f => ({ flow: { ...f.food.flow, sent: 'ההזמנה נשלחה', confirmed: 'ההזמנה תחכה לכם' }, owner: { ...f.food.owner, reply: o => `ההזמנה אצלנו, כבר מתחילים. מחכים לכם ${o.when}.` } }),
  parcel: f => ({ flow: { ...f.shop.flow, when: { ...f.shop.flow.when, options: kit => f.shop.flow.when.options(kit).map(o => ({ ...o, label: o.label.replace('מהסטודיו', 'מהחנות') })) } }, owner: f.shop.owner }),
  visit: f => ({ flow: { ...f.clinic.flow, next: 'בוחרים שעה', cta: 'קובעים', sent: 'הבקשה נשלחה', confirmed: 'קבענו' }, owner: { board: 'היומן', unit: 'בקשה חדשה', action: 'מאשרים', done: 'ביומן', reply: o => `קבענו: ${title(o)}, ${o.when}. נתראה!` } }),
  come: f => ({ flow: { ...f.build.flow, next: 'בוחרים יום', when: { ...f.build.flow.when, title: 'מתי נוח שנגיע?' }, cta: 'מזמינים ביקור', confirmed: 'הביקור נקבע' }, owner: { ...f.service.owner, board: 'ביקורים', unit: 'בקשה חדשה', action: 'מאשרים ביקור', done: 'ביומן', reply: o => `תודה, קיבלנו. מגיעים אליכם ${o.when}.` } }),
  call: f => ({ flow: f.service.flow, owner: f.service.owner }),
  date: f => ({ flow: { ...f.events.flow, next: 'בוחרים תאריך', when: { ...f.events.flow.when, title: 'איזה תאריך מתאים?' }, cta: 'בודקים את התאריך', confirmed: 'התאריך שמור לכם' }, owner: { ...f.events.owner, board: 'יומן', action: 'שומרים את התאריך', reply: o => `איזה כיף! ${title(o)} ${o.when}, התאריך שמור לכם. נתקשר היום לסגור את הפרטים.` } }),
  night: f => ({ flow: f.stay.flow, owner: { ...f.stay.owner, reply: o => `שמרנו לכם: ${title(o)}, ${o.when}. נשלח הוראות הגעה ביום שלפני.` } }),
};
const way = {};
for (const [name, ids] of Object.entries({
  pickup: 'pizza cafe burger sushi icecream cakes falafel butcher wine', parcel: 'florist fashion shoes pets books furniture toys gifts',
  come: 'moving garden carpenter painter renovation kitchens pools security', call: 'plumber electrician ac cleaning locksmith pest',
  date: 'catering makeup photographer dj parties band tours rental', night: 'cabin hotel',
})) for (const id of ids.split(' ')) way[id] = name;

// A price for one guest, one night or one square metre says so wherever it stands: a whole flat does not cost 2,500.
const unit = note => note.match(/(?<=^|מחיר |\s)(לסועד|לאורח|לקילו|לאדם|למ״ר|למטר|למארז|ליום|ללילה|לביקור)(?=[\s,]|$)/)?.[1] || (/(^|, )לחודש(,|$)/.test(note) ? 'לחודש' : /^לילה לזוג/.test(note) ? 'ללילה' : '');

/* ---------- the site itself ---------- */
// weight, the line height that sits well, and how wide a letter runs: in a whole name, and in one wide word. Measured.
const faces = { Karantina: [700, 0.8, 0.326, 0.349], 'Suez One': [400, 0.98, 0.474, 0.524], 'Secular One': [400, 0.98, 0.479, 0.531], 'Varela Round': [400, 1, 0.536, 0.574], Rubik: [700, 0.94, 0.516, 0.577], 'Frank Ruhl Libre': [700, 0.92, 0.435, 0.478], 'David Libre': [700, 0.9, 0.48, 0.541], Bellefair: [400, 0.9, 0.367, 0.392], Alef: [700, 0.98, 0.505, 0.54], 'Miriam Libre': [700, 0.98, 0.515, 0.551], 'Noto Serif Hebrew': [700, 1.02, 0.497, 0.54] };
const pic = (id, what, n = '') => `/images/gen/${id}-${what}${n}.webp`;
const arrow = '<svg class="ed-arrow" viewBox="0 0 64 20" aria-hidden="true"><path d="M63 10H2m9-8-9 8 9 8"/></svg>';
/** The layout of a fashion house: the name as large as it goes, and the subject of the picture passing in front of it. */
const editorial = ({ name, f }) => {
  const layer = (cls, what, w, h, max) => `<img class="${cls}" src="${pic(f.id, what)}" srcset="${pic(f.id, `${what}-800`)} 800w, ${pic(f.id, what)} ${max}w" sizes="${cls === 'tr-wide' ? '100vw' : '520px'}" width="${w}" height="${h}" alt="" loading="lazy">`;
  return `<div class="tr-art">${layer('tr-wide', 'hero', 1536, 1024, 1536)}${layer('tr-tall', 'art', 1024, 1536, 1024)}</div>
    <div class="ed-top"><span>${f.tag}</span><button type="button" class="ed-menu" data-open="" aria-label="כל הטיפולים"><i></i><i></i></button></div>
    <div class="tr-name"><h2>${name}</h2></div>
    <div class="tr-art tr-over" aria-hidden="true"><img class="tr-wide" src="${pic(f.id, 'hero', '-over')}" width="1536" height="1024" alt="" loading="lazy"><img class="tr-tall" src="${pic(f.id, 'art', '-over')}" width="1024" height="1536" alt="" loading="lazy"></div>
    <div class="ed-say"><p class="tr-line">${f.line}</p><button type="button" class="tr-go" data-open="">${f.go}${arrow}</button></div>
    <ul class="tr-items" role="list">${f.flow.items.slice(0, 3).map((x, i) => `<li><button type="button" data-open="${i}"><b>${x.name}</b><em>${x.price ? priceOf(x) : ''}</em></button></li>`).join('')}</ul>`;
};
const html = ({ name, f }) => {
  if (f.over) return editorial({ name, f });
  const price = x => x.price ? priceOf(x) : '', it = f.flow.items;
  const one = (x, i, thumb) => `<li><button type="button" data-open="${i}">${thumb ? `<img src="${x.img}" width="480" height="480" alt="">` : ''}<b>${x.name}</b><em>${price(x)}</em></button></li>`;
  const foot = [
    () => `<ul class="tr-items" role="list">${it.map((x, i) => one(x, i)).join('')}</ul>`,
    () => `<ul class="tr-items" role="list">${it.slice(0, 2).map((x, i) => one(x, i, true)).join('')}</ul>`,
    () => `<button type="button" class="tr-first" data-open="0"><span><small>${it[0].note}</small><b>${it[0].name}</b></span><em>${price(it[0])}</em></button>`,
    () => `<ul class="tr-items" role="list">${it.slice(0, 3).map((x, i) => one(x, i)).join('')}</ul>`,
  ][f.foot]();
  return `<div class="tr-art"><img class="tr-wide" src="${pic(f.id, 'hero')}" srcset="${pic(f.id, 'hero-800')} 800w, ${pic(f.id, 'hero')} 1536w" sizes="100vw" width="1536" height="1024" alt="" loading="lazy"><img class="tr-tall" src="${pic(f.id, 'art')}" srcset="${pic(f.id, 'art-800')} 800w, ${pic(f.id, 'art')} 1024w" sizes="520px" width="1024" height="1536" alt="" loading="lazy"></div>
    ${f.mark ? `<b class="tr-mark" aria-hidden="true">${name}</b>` : ''}<div class="tr-name"><h2>${name}</h2><p class="tr-line">${f.line}</p></div>
    <div class="tr-foot">${foot}<button type="button" class="tr-go" data-open="">${f.go}</button></div>`;
};
const face = (family, file, weight) => `@font-face{font-family:'${family}';src:url(/fonts/${file}.woff2) format('woff2');font-weight:${weight};font-display:swap}`;
const css = `
${[['Karantina', 'sites/karantina-700', 700], ['Suez One', 'sites/suez-one-400', 400], ['Secular One', 'sites/secular-one-400', 400], ['Varela Round', 'sites/varela-round-400', 400], ['Rubik', 'sites/rubik-700', 700], ['Frank Ruhl Libre', 'sites/frank-ruhl-libre-700', 700], ['David Libre', 'sites/david-libre-700', 700], ['Bellefair', 'sites/bellefair-400', 400], ['Alef', 'sites/alef-700', 700], ['Miriam Libre', 'miriam-libre-700', 700], ['Noto Serif Hebrew', 'sites/noto-serif-hebrew-700', 700]].map(a => face(...a)).join('')}
.s-trade{--f-bg:var(--wall);--f-ink:var(--onwall);--f-line:color-mix(in srgb,var(--onwall) 30%,transparent);--f-go:var(--go1);--f-go-ink:var(--go2);--f-head:var(--ff);--f-radius:14px;background:var(--wall);color:var(--text)}
.s-trade .tr-art{position:absolute;inset:0;overflow:hidden;background:var(--wall)}
.s-trade .tr-art img{position:absolute}
.s-trade .tr-wide{inset:0;width:100%;height:100%;object-fit:cover;object-position:0 46%}
.s-trade .tr-tall{display:none}
/* a sign that is part of the wide scene carries the name as well: the same sum the browser does for the picture behind it */
.s-trade .tr-mark{--iw:max(100cqw,150cqh);--mw:calc((var(--mx1) - var(--mx0))*var(--iw));--mh:calc((var(--my1) - var(--my0))*var(--iw)/1.5);position:absolute;left:calc(var(--mx0)*var(--iw));top:calc((100cqh - var(--iw)/1.5)*.46 + var(--my0)*var(--iw)/1.5);width:var(--mw);height:var(--mh);display:grid;place-items:center;font:var(--tw) min(calc(var(--mw)*.86/(var(--len) + .4)/var(--cw)),calc(var(--mh)*.66))/1 var(--tf),var(--head);letter-spacing:-.02em;white-space:nowrap;color:var(--ink)}
/* --w and --h are the room for the name; it takes the largest size at which it fits on one, two or three lines */
.s-trade .tr-name{position:absolute;right:5cqw;top:10cqh;display:grid;gap:2.6cqh;width:var(--w);color:var(--onside)}
.s-trade h2{width:100%;font-family:var(--tf),var(--head);font-weight:var(--tw);line-height:var(--lh);letter-spacing:-.02em;text-wrap:balance;
  font-size:min(calc(var(--w)/(var(--word) + .4)/var(--cw1)),calc(var(--h)/var(--lh)),var(--max),max(calc(var(--w)/(var(--len) + .4)/var(--cw)),min(calc(var(--h)/2/var(--lh)),calc(var(--w)*2/(var(--len) + 4)/var(--cw))),min(calc(var(--h)/3/var(--lh)),calc(var(--w)*3/(var(--len) + 9)/var(--cw)))))}
/* the site is the container itself, so what the sizes hang on is set on its children */
.s-trade>*{--w:36cqw;--h:42cqh;--max:17cqw}
.s-trade .tr-line{font-weight:600;font-size:clamp(19px,2cqw,30px);line-height:1.25}
.s-trade .tr-foot{position:absolute;right:5cqw;bottom:7cqh;width:34cqw;display:grid;gap:22px;color:var(--onside)}
.s-trade .tr-go{justify-self:start;min-height:62px;padding:0 34px;border-radius:var(--round);background:var(--go1);color:var(--go2);font-weight:700;font-size:20px;white-space:nowrap}
.s-trade .tr-items{display:grid;grid-template-columns:1fr 1fr;gap:0 26px}
.s-trade .tr-items button,.s-trade .tr-first{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:50px;border-top:1.5px solid color-mix(in srgb,currentColor 55%,transparent);font-size:clamp(16px,1.4cqw,21px);text-align:right}
.s-trade em{font-style:normal;white-space:nowrap}
.s-trade .tr-items img{width:74px;height:74px;border-radius:12px;object-fit:cover}
.s-trade .foot-1{}
.s-trade.foot-1 .tr-items button{flex-wrap:wrap;border:0;padding:8px 0}.s-trade.foot-1 .tr-items b{flex:1}
.s-trade .tr-first{min-height:76px;font-size:clamp(20px,1.9cqw,28px)}.s-trade .tr-first small{display:block;font-size:16px;font-weight:400}.s-trade .tr-first em{font-size:1.25em;font-weight:700}
.s-trade.foot-3 .tr-items{grid-template-columns:1fr}
.s-trade.is-mid :is(.tr-name,.tr-line,h2){text-align:center}.s-trade.is-mid .tr-go{justify-self:center}
/* ---- the editorial layout: wall, name, and the subject in front of it */
.s-editorial{color:var(--ink)}
.s-editorial .tr-over{background:none;pointer-events:none;z-index:2}
.s-editorial .ed-top{position:absolute;z-index:3;inset:3.6cqh 4.2cqw auto;display:flex;justify-content:space-between;align-items:center;font-size:clamp(20px,1.9cqw,30px)}
.s-editorial .ed-menu{display:grid;gap:9px;align-content:center;width:52px;height:44px}.s-editorial .ed-menu i{height:2.5px;background:currentColor}
/* --tip is the height of the fingertips, or whatever reaches highest. The letters stand a third of their own height below it, so a
   long name in small letters is covered as little as a short one in large ones. */
.s-editorial>.tr-name{--ih:max(100cqh,66.67cqw);--tip:calc((100cqh - var(--ih))*.46 + .418*var(--ih));--w:63cqw;--h:40cqh;--max:62cqh;right:3.4cqw;top:calc(var(--tip) - var(--h));width:var(--w);height:var(--h);align-content:end;color:var(--ink)}
.s-editorial h2{letter-spacing:-.035em;text-wrap:balance;transform:translateY(.34em);
  /* tighter than elsewhere: a short name fills the whole width */
  font-size:min(calc(var(--w)/var(--word)/.53),var(--max),max(calc(var(--w)/(var(--len) + .1)/var(--cw)),min(calc(var(--h)/2/var(--lh)),calc(var(--w)*2/(var(--len) + 4)/var(--cw))),min(calc(var(--h)/3/var(--lh)),calc(var(--w)*3/(var(--len) + 9)/var(--cw)))))}
.s-editorial .ed-say{position:absolute;z-index:3;right:4.2cqw;top:60cqh;display:grid;gap:2.6cqh;justify-items:start}
.s-editorial .tr-line{font-weight:500;font-size:clamp(24px,2.5cqw,40px)}
.s-editorial .tr-go{display:flex;align-items:center;gap:34px;min-height:68px;padding:0 34px;border-radius:99px;font-size:clamp(20px,1.7cqw,26px)}
.ed-arrow{width:64px;height:20px;fill:none;stroke:currentColor;stroke-width:2}
.s-editorial .tr-items{position:absolute;z-index:3;right:4.2cqw;bottom:4.6cqh;width:50cqw;display:grid;grid-template-columns:repeat(3,1fr);gap:0;border-top:1.5px solid color-mix(in srgb,var(--ink) 70%,transparent)}
.s-editorial .tr-items button{display:block;min-height:0;padding:16px 0 0;border:0;font-size:clamp(20px,1.7cqw,28px);line-height:1.3;text-align:right}.s-editorial .tr-items :is(b,em){display:block;font-weight:500}
@container site (max-width:700px) or (max-aspect-ratio:1/1){
  .s-trade>*{--w:calc(100cqw - 40px);--h:30cqh;--max:34cqw}
  .s-trade :is(.tr-wide,.tr-mark){display:none}
  .s-trade .tr-tall{display:block;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0}
  .s-trade .tr-art::after{content:'';position:absolute;inset:auto 0 0;height:41%;background:linear-gradient(transparent,color-mix(in srgb,var(--low) 52%,transparent) 36%,color-mix(in srgb,var(--low) 90%,transparent) 72%,var(--low))}
  .s-trade .tr-name{right:20px;top:max(24px,4.4cqh);gap:1.5cqh;color:var(--ink)}
  .s-trade .tr-line{font-size:clamp(17px,4.8cqw,22px)}
  .s-trade .tr-foot{right:18px;left:18px;width:auto;bottom:18px;gap:14px;color:var(--text)}
  .s-trade .tr-go{justify-self:stretch!important;min-height:56px;font-size:19px;text-align:center}
  .s-trade .tr-items{gap:0 16px}
  .s-trade .tr-items button{min-height:44px;font-size:15.5px}
  .s-trade.foot-1 .tr-items{gap:10px}
  .s-trade.foot-1 .tr-items button{flex-wrap:nowrap;justify-content:flex-start;gap:9px;padding:7px;border-radius:16px;background:color-mix(in srgb,var(--low) 72%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--text) 24%,transparent);flex-wrap:wrap}
  .s-trade.foot-1 .tr-items img{width:52px;height:52px;border-radius:10px;grid-row:span 2}
  .s-trade.foot-1 .tr-items button{display:grid;grid-template-columns:52px 1fr;gap:0 9px;line-height:1.2;text-align:right}.s-trade.foot-1 .tr-items b{align-self:end}.s-trade.foot-1 .tr-items em{align-self:start;opacity:.86}
  .s-trade .tr-first{min-height:62px;font-size:22px;border:0}.s-trade .tr-first small{font-size:14.5px}
  .s-trade.foot-3 .tr-items{grid-template-columns:repeat(3,1fr);gap:8px}
  .s-trade.foot-3 .tr-items button{flex-direction:column;justify-content:center;gap:2px;min-height:62px;border:0;border-radius:12px;background:color-mix(in srgb,var(--text) 11%,transparent);font-size:14.5px;line-height:1.15;text-align:center;padding:4px}
  /* a blank sign: the picture hangs from the top, a little wider than the screen, and the name is set exactly on the sign */
  .s-trade.has-sign>*{--aw:max(112cqw,54cqh);--w:calc((var(--x1) - var(--x0))*var(--aw)*.88);--h:calc((var(--y1) - var(--y0))*var(--aw)*1.5*.84)}
  .s-trade.has-sign .tr-tall{inset:0 auto auto 50%;width:var(--aw);height:calc(var(--aw)*1.5);translate:-50% 0}
  .s-trade.has-sign .tr-art{background:var(--low)}
  .s-trade.has-sign .tr-tall{-webkit-mask:linear-gradient(#000 74%,transparent 98%);mask:linear-gradient(#000 74%,transparent 98%)}
  .s-trade.has-sign .tr-name{height:var(--h);right:calc(50cqw - (var(--x1) - .5)*var(--aw) + (var(--x1) - var(--x0))*var(--aw)*.06);top:calc(var(--y0)*var(--aw)*1.5 + (var(--y1) - var(--y0))*var(--aw)*1.5*.08);align-content:center}
  .s-trade.has-sign h2{text-align:center}
  .s-trade.has-sign .tr-line{display:none}
}
@container site (max-width:700px) or (max-aspect-ratio:1/1){
  .s-editorial .tr-art::after{display:none}
  .s-editorial .tr-tall{object-position:34% 0}
  .s-editorial .ed-top{inset:2.4cqh 20px auto;font-size:21px}
  .s-editorial>.tr-name{--tip:max(26.8cqh,40.2cqw);--w:calc(100cqw - 36px);--h:23cqh;--max:70cqw;right:18px}
  .s-editorial .ed-say{right:20px;top:auto;bottom:calc(8.5cqh + 92px);gap:12px}
  .s-editorial .tr-line{font-size:clamp(20px,6cqw,25px)}
  .s-editorial .tr-go{justify-self:start!important;gap:18px;min-height:52px;padding:0 20px 0 18px;font-size:19px}.s-editorial .ed-arrow{width:44px}
  .s-editorial .tr-items{right:20px;left:20px;width:auto;bottom:20px;gap:0}
  .s-editorial .tr-items button{min-height:0;padding:12px 0 0;font-size:17px;text-align:center}.s-editorial .tr-items li:first-child button{text-align:right}.s-editorial .tr-items li:last-child button{text-align:left}
}
@container site (min-width:701px) and (max-height:430px){
  .s-trade>*{--h:34cqh}
  .s-trade .tr-name{top:7cqh;gap:1cqh}
  .s-trade :is(.tr-items,.tr-first){display:none}
}
@container site (max-width:700px) and (max-height:520px){
  .s-trade .tr-items,.s-trade .tr-first{display:none!important}
}`;

/** Add the trades to the fields. Safe to call again. */
export function addTrades(fields) {
  data.forEach((t, n) => {
    if (fields[t.id]) return;
    const { flow, owner } = ways[way[t.id] || 'visit'](fields), items = t.items.map(([name, note, price, from], k) => ({ name, note, price, from: !!from, unit: unit(note), img: pic(t.id, 'items', `-${k + 1}`) }));
    const [weight, lh, width, wide] = faces[t.font], foot = n % 4, s = t.sign, onWall = t.onWall || t.ink, onSide = t.onSide || onWall;
    fields[t.id] = {
      id: t.id, base: t.base, mark: t.mark, deep: t.deep, over: !!t.over, tag: t.tag, label: t.label, demo: t.demo, line: t.line, go: t.go, foot, html, css, wear: 'trade',
      cls: t.over ? 's-trade s-editorial' : `s-trade foot-${foot}${t.mid ? ' is-mid' : ''}${s ? ' has-sign' : ''}`,
      vars: `;--wall:${t.wall};--ink:${t.ink};--onwall:${onWall};--onside:${onSide};--low:${t.low};--text:${t.text};--go1:${t.go1};--go2:${t.go2};--tf:'${t.font}';--ff:${t.font === 'Karantina' || t.font === 'Bellefair' ? 'var(--head)' : `'${t.font}'`};--tw:${weight};--cw:${width};--cw1:${wide};--lh:${lh};--round:${[0, 99, 14, 4][(n * 3 + 1) % 4]}px${s ? `;--x0:${s[0]};--y0:${s[1]};--x1:${s[2]};--y1:${s[3]}` : ''}${t.mark ? t.mark.map((v, k) => `;--m${['x0', 'y0', 'x1', 'y1'][k]}:${v}`).join('') : ''}`,
      flow: { ...flow, title: t.ask, items },
      owner: { ...owner, earlier: [['נועה', items[0].name, '09:15', items[0].price], ['איתי', items[1].name, '10:40', items[1].price]] },
    };
    ads[t.id] = { lines: t.ad.map(l => `${l}.`), go: t.go, bg: t.wall, fg: onWall, pics: items.map(x => x.img), sold: ads[t.base].sold, sales: items.some(x => x.price) ? items.filter(x => x.price).map(x => [x.name, x.price]) : ads[t.base].sales };
    words[t.id] = words[t.base];
    PLATES[t.id] = { top: t.wall, ink: onWall, font: [`'${t.font}'`, weight], go: t.go1, say: t.label };
  });
  return fields;
}

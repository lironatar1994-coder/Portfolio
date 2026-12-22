// Hair, makeup, nails, barbers: a spread from a fashion magazine. The name is the masthead, the photograph is one tall column,
// the treatments are a printed price list, and the aubergine block always holds the next free chair.
const img = n => `/images/gen/beauty-items-${n}.webp`;
const hero = '/images/gen/beauty-hero.webp', hero800 = '/images/gen/beauty-hero-800.webp';
const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי'];
/** The next four free chairs: evenings on weekdays, a late morning on Friday, closed on Saturday. */
const free = (from = new Date()) => {
  const out = [];
  for (let i = 1; out.length < 4; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i).getDay();
    if (d === 6) continue;
    for (const time of d === 5 ? ['11:15'] : i % 2 ? ['16:45', '19:30'] : ['10:00']) out.push({ time, label: `${i === 1 ? 'מחר, ' : ''}יום ${days[d]}`, short: `ב־${time}` });
  }
  return out.slice(0, 4);
};
export default {
  id: 'beauty', label: 'יופי וטיפוח', demo: 'סטודיו נגה',
  match: /^ה?סטודיו (?:של )?(?!פילאטיס|יוגה|צילום|עיצוב|ריקוד|מחול|כושר|קרמיק|הקלטות)[א-ת]+$|יופי|טיפוח|מספר[הת](?![א-ת])|מספרות|ברבר|שיער|תסרוק|תספור|(?:^|\s)פאות|איפור|מאפרת|ציפורנ|מניקור|פדיקור|(?:^|\s)לק ?ג|קוסמטי|(?:^|\s)ריסים|(?:^|\s)גבות|שעווה|ספא(?![א-ת])|\bhair|barber|beauty|\bnails?\b|make-?up|\blash|\bbrows?\b|cosmetic|\bspa\b/i,
  flow: {
    title: 'מה עושים הפעם?', next: 'בוחרים שעה',
    items: [
      { name: 'תספורת ופן', note: 'שעה, כולל חפיפה', price: 220, img: img(1) },
      { name: 'מניקור ג׳ל', note: 'שעה, בצבע שתבחרו', price: 140, img: img(2) },
      { name: 'איפור ערב', note: '45 דקות', price: 380, img: img(3) },
      { name: 'טיפול פנים', note: 'שעה ורבע, ניקוי ולחות', price: 290, img: img(4) },
    ],
    when: { title: 'מתי נוח לכם?', options: () => free() },
    cta: 'קובעים את התור', sent: 'הבקשה נשלחה', confirmed: 'התור שלכם',
  },
  owner: { board: 'היומן', unit: 'תור חדש', action: 'מאשרים את התור', done: 'ביומן', earlier: [['נועה', 'תספורת ופן', '09:30', 220], ['ליאת', 'מניקור ג׳ל', '10:45', 140]], reply: o => `התור שלכם נקבע: ${o.title}, ${o.when}. נתראה!` },
  html: ({ name, shekel, f }) => {
    const next = free()[0];
    return `
    <figure class="by-photo"><img src="${hero}" srcset="${hero800} 800w, ${hero} 1600w" sizes="(max-width:700px) 720px, 95vw" width="1600" height="1067" alt=""></figure>
    <nav class="by-nav"><a href="#">טיפולים</a><a href="#">הסטודיו</a><a href="#">שובר מתנה</a></nav>
    <h2 class="by-name">${name}</h2>
    <ul class="by-menu" role="list">${f.flow.items.map((it, i) => `<li><button type="button" data-open="${i}"><b>${it.name}</b><i></i><em>${shekel(it.price)}</em></button></li>`).join('')}</ul>
    <button type="button" class="by-next" data-open=""><span>התור הפנוי הקרוב</span><strong>${next.time}</strong><span>${next.label}</span><u>קובעים</u></button>`;
  },
  css: `
@font-face{font-family:'Bellefair';src:url(/fonts/sites/bellefair-400.woff2) format('woff2');font-display:swap}
.s-beauty{--f-bg:#f4e9ec;--f-ink:#37132e;--f-line:rgb(55 19 46/.24);--f-go:#4a1a3d;--f-go-ink:#fbeef1;--f-head:'Bellefair',serif;--f-radius:0px;background:#ecdde2}
.s-beauty .flow-item{padding:7px 8px}
.s-beauty .flow-slot{padding:9px 13px}
.s-beauty .flow-head h3{font-size:31px;font-weight:400}
.s-beauty>*{--col:38cqw;--pad:4.6cqw}
.s-beauty .by-photo{position:absolute;inset:0 auto 0 0;width:var(--col);overflow:hidden}
.s-beauty .by-photo::after{content:'';position:absolute;inset:0;background:#e6c9d6;mix-blend-mode:multiply;opacity:.42}
.s-beauty .by-photo img{width:100%;height:100%;object-fit:cover;object-position:12% 50%}
.s-beauty .by-nav{position:absolute;top:22px;inset-inline-start:var(--pad);display:flex;gap:30px;font-weight:500}
.s-beauty .by-nav a{padding:10px 0}
.s-beauty .by-name{position:absolute;top:76px;inset-inline-start:var(--pad);width:calc(100cqw - var(--col) - var(--pad) - 3cqw);font-family:'Bellefair',serif;font-weight:400;line-height:.74;letter-spacing:-.022em;text-wrap:balance;
  font-size:min(max(33cqh,calc(200cqh/var(--len))),calc(124cqw/var(--word)),calc(392cqw/(var(--len) + 8)))}
.s-beauty .by-menu{position:absolute;bottom:5cqh;inset-inline-start:var(--pad);width:35cqw}
.s-beauty .by-menu button{display:flex;align-items:baseline;gap:12px;width:100%;min-height:max(48px,7.6cqh);font-family:'Bellefair',serif;font-size:clamp(24px,min(2.5cqw,4cqh),38px);line-height:1.1;transition:letter-spacing .35s}
.s-beauty .by-menu b{font-weight:400}
.s-beauty .by-menu i{flex:1;height:0;border-bottom:2px dotted rgb(55 19 46/.5)}
.s-beauty .by-menu em{font-style:normal}
.s-beauty .by-next{position:absolute;bottom:0;left:var(--col);width:18cqw;height:34cqh;padding:2.4cqh 1.6cqw;display:flex;flex-direction:column;color:#fbeef1;background:#4a1a3d;line-height:1.3}
.s-beauty .by-next strong{margin:1cqh 0 .4cqh;font-family:'Bellefair',serif;font-weight:400;font-size:min(6.6cqw,13cqh);line-height:.9;letter-spacing:-.03em}
.s-beauty .by-next u{margin-top:auto;text-underline-offset:6px;text-decoration-thickness:1px;font-weight:600}
@container site (max-width:1000px){
  .s-beauty>*{--col:35cqw}
  .s-beauty .by-photo img{object-position:20% 50%}
  .s-beauty .by-name{font-size:min(max(26cqh,calc(160cqh/var(--len))),calc(131cqw/var(--word)),calc(400cqw/(var(--len) + 8)))}
  .s-beauty .by-menu{width:auto;left:calc(var(--col) + 4cqw);bottom:calc(20cqh + 3cqh)}
  .s-beauty .by-menu button{font-size:clamp(22px,3.6cqw,32px)}
  .s-beauty .by-next{width:calc(100cqw - var(--col));height:20cqh;padding:0 var(--pad);display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:1fr auto auto 1fr;column-gap:22px}
  .s-beauty .by-next strong{grid-area:2/1/4/2;margin:0;align-self:center;font-size:min(11cqw,12cqh)}
  .s-beauty .by-next span:first-child{grid-area:2/2}
  .s-beauty .by-next strong+span{grid-area:3/2}
  .s-beauty .by-next u{grid-area:2/3/4/4;align-self:center;margin:0}
}
@container site (max-width:560px){
  .s-beauty>*{--col:39cqw;--pad:18px;--top:32cqh}
  .s-beauty .by-nav{display:none}
  .s-beauty .by-photo{top:var(--top)}
  .s-beauty .by-photo img{object-position:24.5% 50%}
  .s-beauty .by-name{top:14px;width:calc(100cqw - 36px);font-size:min(max(18cqh,calc(110cqh/var(--len))),calc(202cqw/var(--word)),calc(600cqw/(var(--len) + 8)))}
  .s-beauty .by-menu{top:calc(var(--top) - 6px);bottom:auto;left:calc(var(--col) + 14px)}
  .s-beauty .by-menu button{min-height:max(44px,6.6cqh);gap:7px;font-size:22px}
  .s-beauty .by-next{height:auto;top:calc(var(--top) + 4*max(44px,6.6cqh) + 8px);padding:20px 18px 22px;display:flex}
  .s-beauty .by-next strong{align-self:flex-start;margin:10px 0 6px;font-size:min(24cqw,13cqh)}
  .s-beauty .by-next u{align-self:flex-start;margin-top:auto}
}
@container site (max-width:560px) and (max-height:560px){
  .s-beauty>*{--top:27cqh}
  .s-beauty .by-name{top:10px;font-size:min(max(16cqh,calc(88cqh/var(--len))),calc(202cqw/var(--word)),calc(560cqw/(var(--len) + 8)))}
  .s-beauty .by-next{padding:10px 18px;justify-content:center}
  .s-beauty .by-next strong{margin:2px 0;font-size:42px}
  .s-beauty .by-next u{display:none}
}
@media (prefers-reduced-motion:reduce){.s-beauty *{transition:none!important}}`,
};

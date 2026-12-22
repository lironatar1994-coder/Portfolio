// Event halls, producers, DJs, photographers: the terrace at dusk. The month hangs over it as strings of lights, one string a week,
// and every free evening is a lit bulb. Choosing a bulb carries that date into the flow.
const img = n => `/images/gen/events-items-${n}.webp`;
const hero = '/images/gen/events-hero.webp', hero800 = '/images/gen/events-hero-800.webp';
const months = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
// Evenings nobody books: holiday eves, holidays, Yom Kippur and the ninth of Av.
const holy = /^(29 Elul|1 Tishri|2 Tishri|9 Tishri|10 Tishri|14 Tishri|15 Tishri|21 Tishri|22 Tishri|14 Nisan|15 Nisan|20 Nisan|21 Nisan|5 Sivan|6 Sivan|8 Av|9 Av)$/;
const hebrew = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long' });
/** Next month, evening by evening: { n, day, short, state: 'free' | 'taken' | 'closed' }. */
function month(from = new Date()) {
  const y = from.getFullYear(), m = from.getMonth() + 1, first = new Date(y, m, 1), last = new Date(y, m + 1, 0).getDate();
  const nights = Array.from({ length: last }, (_, i) => {
    const d = new Date(y, m, i + 1), w = d.getDay(), n = i + 1;
    const state = w > 4 || holy.test(hebrew.format(d)) ? 'closed' : (n * n * 3 + n * 7 + m * 5) % 10 < (w === 4 ? 2 : 5) ? 'free' : 'taken';
    return { n, state, date: `ביום ${days[w]}, ${n}.${first.getMonth() + 1}` };
  });
  return { name: months[first.getMonth()], year: first.getFullYear(), blank: first.getDay(), nights };
}
/** The evening the visitor picked in the site whose sheet is open now. */
const chosen = () => (typeof document === 'undefined' ? '' : document.querySelector('.s-events.has-flow .ev-month input:checked')?.value || '');
let uid = 0;
export default {
  id: 'events', label: 'אירועים והפקות', demo: 'גן הזית',
  match: /אירוע|חתונ|אולם|אולמי|(?:^|\s)גן ה(?!ילד)|הפק[הות]|די ?ג['׳]|די ?ג['׳]?יי|תקליטנ|תקליטן|צלמ|צלם|צילומ|צילום|פרחים|פרחי|שזיר|שוזר|בר מצו|בת מצו|(?:^|\s)ה?כלות|חינה|להק[הות]|מוזיק|מסיב|קוסם|הפעלות|הגברה|wedding|event|venue|\bdj\b|photo|flower|florist|\bparty/i,
  flow: {
    title: 'מה חוגגים?', next: 'בוחרים שעה',
    items: [
      { name: 'חתונה', note: 'חופה, ארוחה ורחבה', tag: 'מ־420 ₪ לאורח', img: img(4) },
      { name: 'בר או בת מצווה', note: 'ארוחת ערב ומוזיקה', tag: 'מ־290 ₪ לאורח', img: img(1) },
      { name: 'ערב חברה', note: 'מזנון ובר פתוח', tag: 'מ־260 ₪ לאורח', img: img(3) },
      { name: 'חגיגה משפחתית', note: 'שולחן אחד ארוך', tag: 'מ־240 ₪ לאורח', img: img(2) },
    ],
    when: {
      get title() { return chosen() ? 'באיזו שעה מתחילים?' : 'איזה ערב מתאים?'; },
      options: () => {
        const date = chosen();
        if (date) return ['18:30', '19:00', '19:30', '20:00'].map(t => ({ label: `בשעה ${t}`, short: date }));
        return month().nights.filter(n => n.state === 'free').slice(0, 4).map(n => ({ label: n.date, short: 'בשעה 19:30' }));
      },
    },
    cta: 'מבקשים לשמור את הערב', sent: 'הבקשה נשלחה', confirmed: 'הערב שלכם',
  },
  owner: { board: 'יומן האירועים', unit: 'בקשה חדשה', action: 'שומרים את הערב', done: 'נשמר', earlier: [['מאיה', 'חתונה, 220 אורחים', '09:20', 0], ['אלון', 'ערב חברה', '11:45', 0]], reply: o => `איזה כיף! ${o.title} ${o.when}, הערב שמור לכם. נתקשר היום לסגור את הפרטים.` },
  html: ({ name }) => {
    const m = month(), group = `ev-date-${++uid}`;
    const cells = [...Array(m.blank).fill(null), ...m.nights]; while (cells.length % 7) cells.push(null);
    const cell = c => !c ? '<li></li>' : c.state === 'free'
      ? `<li class="ev-free"><label><input type="radio" name="${group}" value="${c.date}" data-open="" aria-label="${c.date}, פנוי"><span>${c.n}</span></label></li>`
      : `<li class="ev-${c.state}"><span>${c.n}</span></li>`;
    const weeks = []; for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return `
    <img class="ev-photo" src="${hero}" srcset="${hero800} 800w, ${hero} 1600w" sizes="(max-width:700px) 800px, 100vw" width="1600" height="1067" alt="">
    <header class="ev-top"><nav><a href="#">האירועים</a><a href="#">תמונות</a><a href="#">איך מגיעים</a></nav><button type="button" class="ev-ask" data-open="">הצעת מחיר</button></header>
    <h2 class="ev-name">${name}</h2>
    <section class="ev-month">
      <div class="ev-head"><h3>${m.name} ${m.year}</h3><p>הערבים המוארים פנויים</p></div>
      <ul class="ev-days" role="list" aria-hidden="true">${['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'].map(d => `<li>${d}</li>`).join('')}</ul>
      ${weeks.map(w => `<ul class="ev-week" role="list">${w.map(cell).join('')}</ul>`).join('')}
    </section>`;
  },
  css: `
@font-face{font-family:'Secular One';src:url(/fonts/sites/secular-one-400.woff2) format('woff2');font-display:swap}
.s-events{--f-bg:#161e38;--f-ink:#fbeedb;--f-line:rgb(251 238 219/.24);--f-go:#ffcf86;--f-go-ink:#23180a;--f-head:'Secular One',sans-serif;--f-radius:12px;background:#10162b}
.s-events .flow-item{padding:7px 8px}
.s-events .flow-slot{padding:9px 13px}
.s-events .flow-head h3{font-weight:400;font-size:25px}
.s-events .ev-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 22%}
.s-events::after{content:'';position:absolute;inset:0;pointer-events:none;background:
  radial-gradient(ellipse max(54cqw,680px) 66cqh at 100% 100%,rgb(13 18 37/.9) 40%,rgb(13 18 37/.5) 74%,transparent),
  linear-gradient(rgb(22 32 66/.82),rgb(22 32 66/.42) 26%,transparent 46%)}
.s-events>*:not(.ev-photo){z-index:2}
.s-events .ev-top{position:absolute;inset:22px 4.6cqw auto;display:flex;justify-content:space-between;align-items:center;color:#fbeedb}
.s-events .ev-top nav{display:flex;gap:30px;font-weight:500}
.s-events .ev-top a{padding:10px 0}
.s-events .ev-ask{min-height:46px;padding:0 20px;border-radius:99px;box-shadow:inset 0 0 0 1.5px #ffcf86;color:#ffe2b4;font-weight:600}
.s-events .ev-name{position:absolute;top:76px;inset-inline:4.6cqw;font-family:'Secular One',sans-serif;font-weight:400;color:#ffe2b4;line-height:.95;letter-spacing:-.02em;text-wrap:balance;text-shadow:0 0 .5em rgb(255 170 80/.34);
  font-size:max(min(29cqh,calc(168cqw/var(--len))),min(16cqh,calc(300cqw/(var(--len) + 3)),calc(160cqw/var(--word))))}
.s-events .ev-month{position:absolute;inset-inline-start:4.6cqw;bottom:4.4cqh;width:372px;color:#fbeedb}
.s-events .ev-month::before{content:'';position:absolute;z-index:-1;inset:-26px -70px -80px -34px;background:rgb(13 18 37/.86);filter:blur(30px)}
.s-events .ev-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px}
.s-events .ev-head h3{font-family:'Secular One',sans-serif;font-weight:400;font-size:24px}
.s-events .ev-days,.s-events .ev-week{position:relative;display:grid;grid-template-columns:repeat(7,1fr);text-align:center}
.s-events .ev-days{font-size:14px;color:#aab3d0;margin-bottom:6px}
.s-events .ev-week{height:50px}
.s-events .ev-week::before{content:'';position:absolute;inset:-7px 0 auto;height:14px;border:solid #57607f;border-width:0 0 1.5px;border-radius:50%}
.s-events .ev-week li{--sag:0px;translate:0 var(--sag);display:grid;justify-items:center;align-content:start;padding-top:7px;font-weight:600;font-variant-numeric:tabular-nums}
.s-events .ev-week li:nth-child(2),.s-events .ev-week li:nth-child(6){--sag:3.5px}
.s-events .ev-week li:nth-child(3),.s-events .ev-week li:nth-child(5){--sag:5.5px}
.s-events .ev-week li:nth-child(4){--sag:6.5px}
.s-events .ev-week span{position:relative;display:grid;place-items:center;width:34px;height:34px;border-radius:50%}
.s-events .ev-closed span{font-weight:400;color:#8f98b8}
.s-events .ev-taken span{color:#aab3d0;box-shadow:inset 0 0 0 1px #454e6d}
.s-events .ev-taken span::before,.s-events .ev-free span::before{content:'';position:absolute;top:-6px;width:9px;height:6px;border-radius:2px 2px 0 0;background:#454e6d}
.s-events .ev-free label{display:grid;place-items:start center;width:46px;height:44px;margin-top:-7px;padding-top:7px;cursor:pointer}
.s-events .ev-free input{position:absolute;opacity:0;width:1px;height:1px}
.s-events .ev-free span{color:#2a1804;background:radial-gradient(circle at 50% 42%,#fff3d6 12%,#ffd58d 62%,#f7b250);box-shadow:0 0 16px 3px rgb(255 183 92/.5);transition:box-shadow .25s,scale .25s}
.s-events .ev-free label:hover span{scale:1.1;box-shadow:0 0 24px 8px rgb(255 183 92/.62)}
.s-events .ev-free :checked+span,.s-events .ev-free :focus-visible+span{box-shadow:0 0 0 3px #10162b,0 0 0 5px #ffe2b4,0 0 30px 10px rgb(255 183 92/.7)}
@container site (max-width:700px){
  .s-events .ev-top nav{display:none}
  .s-events .ev-ask{margin-inline-start:auto}
}
@container site (max-width:520px){
  .s-events .ev-photo{height:66cqh;object-position:56% 50%}
  .s-events::after{background:linear-gradient(rgb(22 32 66/.8),rgb(22 32 66/.34) 22cqh,transparent 34cqh,rgb(13 18 37/.2) 47cqh,rgb(13 18 37/.86) 55cqh,rgb(13 18 37/.98) 62cqh,#0d1225)}
  .s-events .ev-top{inset:12px 18px auto}
  .s-events .ev-ask{min-height:44px;padding:0 17px}
  .s-events .ev-name{top:60px;inset-inline:18px;font-size:max(min(15cqh,calc(164cqw/var(--len))),min(9cqh,calc(400cqw/(var(--len) + 5)),calc(160cqw/var(--word))))}
  .s-events .ev-month{inset-inline:12px;width:auto;bottom:8px}
  .s-events .ev-month::before{inset:-6px -50px -50px;filter:blur(18px)}
  .s-events .ev-head{margin-inline:8px;margin-bottom:6px}
  .s-events .ev-week{height:48px}
}
@container site (max-width:520px) and (max-height:560px){
  .s-events .ev-photo{height:86cqh}
  .s-events .ev-week:nth-of-type(2),.s-events .ev-week:nth-of-type(n+5){display:none}
  .s-events .ev-ask{position:absolute;top:0;left:0}
  .s-events .ev-name{top:56px}
}
@media (prefers-reduced-motion:reduce){.s-events *{transition:none!important}}`,
};

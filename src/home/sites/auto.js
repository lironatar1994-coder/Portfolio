// Garage, car dealer, tyres, detailing: a car in a dark workshop, and the question every driver arrives with:
// which light came on? The lights of the dashboard are the menu.
import { nextDays } from '../site-core.js';
const img = n => `/images/gen/auto-items-${n}.webp`;
const lamp = {
  brake: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="12"/><path d="M11 12a18 18 0 0 0 0 24M37 12a18 18 0 0 1 0 24M24 17v9M24 30.500v.500"/></svg>',
  tyre: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M15 39h18M16 39C8 31 8 17 14 9M32 39c8-8 8-22 2-30M24 14v12M24 31v.500M17 43v-4M22 43v-4M26 43v-4M31 43v-4"/></svg>',
  oil: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 18l7 3v12h20l12-13-9 2-5-4H15l-4 3M18 18v-4M14 14h8M43 27c-2 3-2 5 0 5s2-2 0-5z"/></svg>',
  body: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 32v-7l7-3 5-8h14l6 8 6 3v7h-5M15 32h18M5 32h2"/><circle cx="11" cy="33" r="4"/><circle cx="37" cy="33" r="4"/></svg>',
};
export default {
  id: 'auto', label: 'רכב ומוסך', demo: 'מוסך אלון',
  match: /מוס[ךכ]|(?:^|\s)ה?רכב|רכבים|מכוני(?:ת|ות)|אוטו(?![א-ת])|פחח|צמיג|פנצ|גרר|מכונא|אופנוע|קטנוע|דיטיילינג|ליסינג|garage|\bcars?\b|\bauto\b|\bmotors?\b|\btyres?\b|\btires?\b|detailing/i,
  flow: {
    title: 'מה קרה לאוטו?', next: 'בוחרים יום',
    items: [
      { name: 'בלמים', note: 'בדיקה, רפידות ודיסקים', price: 480, from: true, img: img(1) },
      { name: 'צמיגים', note: 'החלפה, איזון וכיוון', price: 320, from: true, img: img(2) },
      { name: 'טיפול ושמן', note: 'שמן, מסננים ובדיקה', price: 690, from: true, img: img(3) },
      { name: 'פוליש וצבע', note: 'שריטות, ליטוש והברקה', price: 550, from: true, img: img(4) },
    ],
    when: { title: 'מתי תביאו אותו?', options: () => nextDays(4) },
    cta: 'קובעים כניסה למוסך', sent: 'הבקשה נשלחה', confirmed: 'הליפט שמור לכם',
  },
  owner: { board: 'כניסות למוסך', unit: 'כניסה חדשה', action: 'שומרים ליפט', done: 'ביומן', earlier: [['עומר', 'טיפול ושמן', '08:05', 690], ['הדס', 'צמיגים', '09:20', 320]], reply: o => `קבענו: ${o.title}, ${o.when}. נעדכן אתכם לפני כל תיקון, עם המחיר.` },
  html: ({ name, f }) => `
    <img class="au-photo" src="/images/gen/auto-hero.webp" srcset="/images/gen/auto-hero-800.webp 800w, /images/gen/auto-hero.webp 1600w" sizes="100vw" width="1600" height="1067" alt="">
    <h2>${name}</h2>
    <div class="au-dash"><p>איזו נורה נדלקה?</p><ul role="list">${['brake', 'tyre', 'oil', 'body'].map((k, i) => `<li><button type="button" data-open="${i}"><i class="au-${k}">${lamp[k]}</i><b>${f.flow.items[i].name}</b></button></li>`).join('')}</ul></div>
    <button type="button" class="au-go" data-open="">לקבוע כניסה</button>`,
  css: `
@font-face{font-family:'Secular One';src:url(/fonts/sites/secular-one-400.woff2) format('woff2');font-display:swap}
.s-auto{--f-bg:#1a1716;--f-ink:#f6efe9;--f-line:rgb(246 239 233/.2);--f-go:#e2231a;--f-go-ink:#fff;--f-head:'Secular One',sans-serif;--f-radius:8px;background:#131110;color:#f6efe9}
.s-auto .au-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:0 62%}
.s-auto::after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 52%,rgb(12 10 9/.92));pointer-events:none}
.s-auto>*:not(.au-photo){z-index:2}
.s-auto h2{position:absolute;right:4cqw;top:7cqh;width:56cqw;font:400 min(calc(104cqw/var(--word)),calc(180cqw/var(--len)),34cqh)/.88 'Secular One',sans-serif;letter-spacing:-.045em;text-wrap:balance}
.s-auto .au-dash{position:absolute;right:4cqw;bottom:5cqh;left:29cqw}
.s-auto .au-dash p{margin-bottom:1.6cqh;font-size:clamp(19px,2.1cqw,32px);font-weight:700}
.s-auto .au-dash ul{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.s-auto .au-dash button{display:grid;justify-items:center;gap:8px;width:100%;padding:2.6cqh 8px 2cqh;border-radius:8px;background:rgb(10 8 8/.72);font-size:clamp(16px,1.4cqw,21px)}
.s-auto .au-dash i{width:min(7cqw,11cqh);aspect-ratio:1;color:#6d6460;transition:color .2s,filter .2s}
.s-auto .au-dash svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.s-auto .au-dash button:hover i,.s-auto .au-dash button:focus-visible i{color:#ffb01f;filter:drop-shadow(0 0 14px rgb(255 160 20/.8))}
.s-auto .au-dash i.au-brake,.s-auto .au-dash button:hover i.au-brake{color:#ff3b2b;filter:drop-shadow(0 0 16px rgb(255 50 30/.85));animation:au-on 2.4s infinite}
@keyframes au-on{0%,60%,100%{opacity:1}70%,80%{opacity:.25}}
.s-auto .au-go{position:absolute;left:4cqw;bottom:5cqh;width:21cqw;min-height:64px;border-radius:8px;background:#e2231a;color:#fff;text-align:center;font:400 clamp(19px,1.7cqw,26px)/1 'Secular One',sans-serif}
@container site (max-width:700px){
  .s-auto .au-photo{height:62%;object-position:8% 100%}
  .s-auto::after{background:linear-gradient(rgb(12 10 9/.72),transparent 26%,transparent 38%,#131110 61%)}
  .s-auto h2{right:18px;top:26px;width:calc(100cqw - 36px);font-size:min(calc(150cqw/var(--word)),calc(250cqw/var(--len)),17cqh)}
  .s-auto .au-dash{right:18px;left:18px;bottom:88px}
  .s-auto .au-dash p{font-size:21px}
  .s-auto .au-dash ul{grid-template-columns:1fr 1fr;gap:8px}
  .s-auto .au-dash button{grid-template-columns:auto 1fr;justify-items:start;align-items:center;gap:10px;min-height:60px;padding:6px 12px;background:#221e1c}
  .s-auto .au-dash i{width:42px}
  .s-auto .au-go{left:18px;right:18px;bottom:18px;width:auto;min-height:58px}
}
@media (prefers-reduced-motion:reduce){.s-auto *{animation:none!important;transition:none!important}}`,
};

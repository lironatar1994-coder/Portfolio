// Gym, studio, trainer, martial arts: a clock that is already running, and today's classes with the places left in them.
const img = n => `/images/gen/fit-items-${n}.webp`;
export default {
  id: 'fit', label: 'כושר ותנועה', demo: 'סטודיו כוח',
  match: /כושר|פילאטיס|יוגה|קרוספיט|אימונ|מאמ[ןנ]|אומנויות? לחימה|אמנויות? לחימה|ג׳ודו|ג'ודו|קרב מגע|איגרוף|אגרוף|ריקוד|מחול|ריצה|שחייה|סטודיו (?:כוח|תנועה|גוף)|\bgym\b|fitness|pilates|yoga|crossfit|boxing|training|\bdance\b/i,
  flow: {
    title: 'לאיזה אימון?', next: 'בוחרים יום',
    items: [
      { name: 'כוח', note: '50 דקות, עד 8 מתאמנים', price: 65, img: img(1) },
      { name: 'מוט ומשקולות', note: 'שעה, טכניקה ועומס', price: 75, img: img(2) },
      { name: 'תנועה וגמישות', note: '45 דקות, לכל רמה', price: 55, img: img(3) },
      { name: 'אגרוף', note: '50 דקות, כפפות אצלנו', price: 65, img: img(4) },
    ],
    when: { title: 'מתי מתחילים?', options: ({ nextDays }) => nextDays(4) },
    cta: 'שומרים לי מקום', sent: 'הבקשה נשלחה', confirmed: 'המקום שלכם שמור',
  },
  owner: { board: 'נרשמים', unit: 'מתאמן חדש', action: 'שומרים מקום', done: 'רשום', earlier: [['טל', 'כוח', '06:40', 65], ['רוני', 'אגרוף', '07:15', 65]], reply: o => `יש לכם מקום: ${o.title}, ${o.when}. תביאו מגבת ובקבוק, השאר אצלנו.` },
  html: ({ name, f }) => `
    <img class="ft-photo" src="/images/gen/fit-hero.webp" srcset="/images/gen/fit-hero-800.webp 800w, /images/gen/fit-hero.webp 1600w" sizes="100vw" width="1600" height="1067" alt="">
    <div class="ft-clock" aria-hidden="true"><span></span></div>
    <h2>${name}</h2>
    <ol class="ft-day" role="list">${[['07:00', 0, 3], ['12:30', 1, 1], ['18:00', 2, 5], ['19:30', 3, 2]].map(([at, i, left]) => `<li><button type="button" data-open="${i}"><time>${at}</time><b>${f.flow.items[i].name}</b><em>${left === 1 ? 'מקום אחרון' : `${left} מקומות`}</em></button></li>`).join('')}</ol>
    <button type="button" class="ft-go" data-open="">אימון ראשון</button>`,
  css: `
@font-face{font-family:'Rubik';src:url(/fonts/sites/rubik-700.woff2) format('woff2');font-weight:700;font-display:swap}
@property --ft-n{syntax:'<integer>';inherits:false;initial-value:45}
.s-fit{--lime:#d9ff3d;--f-bg:#191a17;--f-ink:#f4f5ee;--f-line:rgb(244 245 238/.22);--f-go:var(--lime);--f-go-ink:#14160c;--f-font:'Rubik','Assistant',sans-serif;--f-radius:4px;background:#1b1a18;color:#f4f5ee}
.s-fit .ft-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:10% 70%}
.s-fit::after{content:'';position:absolute;inset:0;background:linear-gradient(to left,rgb(16 15 13/.82),rgb(16 15 13/.2) 58%,transparent)}
.s-fit>*:not(.ft-photo){z-index:2}
.s-fit h2{position:absolute;right:3.6cqw;top:5cqh;width:60cqw;color:var(--lime);font:700 min(calc(100cqw/var(--word)),calc(176cqw/var(--len)),31cqh)/.82 'Rubik',sans-serif;letter-spacing:-.065em;text-wrap:balance}
.s-fit .ft-clock{position:absolute;left:3cqw;bottom:1cqh;font:700 min(24cqw,46cqh)/.8 'Rubik',sans-serif;letter-spacing:-.07em;font-variant-numeric:tabular-nums;color:#fff}
.s-fit .ft-clock span{display:block;--ft-n:45;counter-reset:ft var(--ft-n);animation:ft-run 45s steps(45) infinite}
.s-fit .ft-clock span::after{content:counter(ft,decimal-leading-zero)}
@keyframes ft-run{to{--ft-n:0}}
.s-fit .ft-day{position:absolute;right:3.6cqw;bottom:calc(5cqh + 78px);width:48cqw}
.s-fit .ft-day button{display:grid;grid-template-columns:4.4em 1fr auto;align-items:center;width:100%;min-height:min(8.6cqh,70px);border-top:2px solid rgb(244 245 238/.36);font-size:clamp(17px,1.7cqw,26px);transition:background .2s,padding .3s}
.s-fit .ft-day button:hover{background:var(--lime);color:#14160c;padding-inline:14px}
.s-fit .ft-day time{font-variant-numeric:tabular-nums;font-weight:700}
.s-fit .ft-day em{font-style:normal;font-size:.8em}
.s-fit .ft-go{position:absolute;right:3.6cqw;bottom:5cqh;min-height:60px;padding:0 38px;background:var(--lime);color:#14160c;font-weight:700;font-size:21px;clip-path:polygon(0 0,100% 0,100% 100%,16px 100%)}
@container site (max-width:700px){
  .s-fit::after{background:linear-gradient(rgb(16 15 13/.78),rgb(16 15 13/.05) 34%,rgb(16 15 13/.9) 60%)}
  .s-fit .ft-photo{height:66%;object-position:22% 60%}
  .s-fit h2{right:16px;top:22px;width:calc(100cqw - 32px);font-size:min(calc(150cqw/var(--word)),calc(250cqw/var(--len)),16cqh)}
  .s-fit .ft-clock{left:14px;bottom:calc(84px + 4*50px + 12px);font-size:min(34cqw,17cqh)}
  .s-fit .ft-day{right:16px;width:calc(100cqw - 32px);bottom:88px}
  .s-fit .ft-day button{min-height:50px;font-size:17px}
  .s-fit .ft-go{right:16px;left:16px;bottom:18px;text-align:center;min-height:56px}
}
@media (prefers-reduced-motion:reduce){.s-fit *{animation:none!important;transition:none!important}}`,
};

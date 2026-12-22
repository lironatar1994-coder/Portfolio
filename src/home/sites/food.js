// Bakery, cafe, restaurant: a shop window at seven in the morning. The bread is the hero, the counter is the menu.
const img = n => `/images/gen/food-items-${n}.webp`;
export default {
  id: 'food', label: 'אוכל ומאפים', demo: 'מאפיית אורי',
  match: /מאפי|קונדיט|בייקרי|קפה|בית קפה|מסעד|פיצ|בורגר|שווארמ|פלאפל|חומוס|סושי|גלידר|קייטרינג|שף|מטבח|לחם|עוג|מתוק|בישול|bakery|cafe|coffee|pizza|food|kitchen/i,
  flow: {
    title: 'מה לשים בשקית?', multi: true, next: 'בוחרים שעה',
    items: [
      { name: 'לחם מחמצת', note: 'קמח מלא, 24 שעות תפיחה', price: 32, img: img(1) },
      { name: 'רוגלך שוקולד', note: 'מארז של 12', price: 38, img: img(2) },
      { name: 'טארט פירות', note: 'קרם וניל ופרי העונה', price: 46, img: img(3) },
      { name: 'חלה קלועה', note: 'לשישי, עם שומשום', price: 24, img: img(4) },
    ],
    when: { title: 'מתי תבואו לאסוף?', options: ['היום, 10:00', 'היום, 12:30', 'מחר, 08:00', 'מחר, 11:00'] },
    cta: 'שולחים הזמנה', sent: 'ההזמנה נשלחה', confirmed: 'השקית תחכה לכם',
  },
  owner: { board: 'הזמנות', unit: 'הזמנה חדשה', action: 'מאשרים ומכינים', done: 'בהכנה', earlier: [['רותם', 'חלה קלועה × 2', '08:10', 48], ['דניאל', 'לחם מחמצת, רוגלך', '08:25', 70]], reply: o => `ההזמנה אצלנו ונכנסת לתנור. מחכים לכם ${o.when}.` },
  html: ({ name, shekel, f, icon }) => `
    <img class="fd-photo" src="/images/gen/food-hero.webp" srcset="/images/gen/food-hero-800.webp 800w, /images/gen/food-hero.webp 1600w" sizes="100vw" width="1600" height="1067" alt="">
    <header class="fd-top"><span class="fd-open"><i></i>פתוח עכשיו, עד 19:00</span><nav><a href="#">המאפים</a><a href="#">מגשי אירוח</a><a href="#">איך מגיעים</a></nav></header>
    <div class="fd-title"><h2>${name}</h2><p>נאפה הבוקר. <br>נגמר עד הצהריים.</p><button type="button" class="fd-cta" data-open="">מזמינים לאיסוף</button></div>
    <ul class="fd-counter" role="list">${f.flow.items.map((it, i) => `<li><button type="button" data-open="${i}"><img src="${it.img}" width="300" height="300" alt=""><span><b>${it.name}</b><em>${shekel(it.price)}</em></span><i>${icon.plus}</i></button></li>`).join('')}</ul>`,
  css: `
@font-face{font-family:'Suez One';src:url(/fonts/sites/suez-one-400.woff2) format('woff2');font-display:swap}
.s-food{--f-bg:#fbf6ec;--f-ink:#2a1a10;--f-line:rgb(42 26 16/.18);--f-go:#a8401c;--f-go-ink:#fff8ec;--f-head:'Suez One',serif;--f-radius:18px}
.s-food .fd-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:30% 50%}
.s-food::after{content:'';position:absolute;inset:0;background:linear-gradient(to left,rgb(251 246 236/.94) 8%,rgb(251 246 236/.55) 42%,transparent 62%);pointer-events:none}
.s-food>*:not(.fd-photo){z-index:2}
.s-food .fd-top{position:absolute;inset:0 0 auto;display:flex;justify-content:space-between;align-items:center;padding:26px 5cqw;font-weight:600}
.s-food .fd-top nav{display:flex;gap:30px}
.s-food .fd-open{display:flex;align-items:center;gap:9px}
.s-food .fd-open i{width:9px;height:9px;border-radius:50%;background:#3f8f4a}
.s-food .fd-title{position:absolute;inset-inline-start:5cqw;top:14cqh;width:52cqw}
.s-food h2{font-family:'Suez One',serif;font-weight:400;line-height:.92;letter-spacing:-.02em;font-size:min(12.5cqw,calc(84cqw/var(--word)),calc(150cqw/var(--len)),27cqh);text-wrap:balance}
.s-food .fd-title p{margin-top:2.6cqh;font-size:clamp(20px,2.1cqw,32px);line-height:1.25}
.s-food .fd-cta{margin-top:3.4cqh;min-height:56px;padding:0 30px;border-radius:999px;background:#a8401c;color:#fff8ec;font-weight:700;font-size:18px}
.s-food .fd-counter{position:absolute;inset:auto 5cqw 4.5cqh;display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.s-food .fd-counter button{position:relative;display:flex;align-items:center;gap:14px;width:100%;padding:10px;border-radius:18px;background:#fffdf8;box-shadow:0 12px 34px rgb(60 32 10/.18);transition:transform .35s cubic-bezier(.2,.9,.25,1)}
.s-food .fd-counter button:hover{transform:translateY(-5px)}
.s-food .fd-counter img{width:clamp(56px,6.2cqw,92px);height:auto;aspect-ratio:1;object-fit:cover;border-radius:12px}
.s-food .fd-counter span{display:grid;line-height:1.25;flex:1}
.s-food .fd-counter em{font-style:normal;opacity:.75}
.s-food .fd-counter i{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#f1e3cc}
@container site (max-width:1100px){.s-food .fd-counter i{display:none}}
@container site (max-width:700px){
  .s-food .fd-photo{height:47%;object-position:24% 70%}
  .s-food::after{background:linear-gradient(to bottom,transparent 24%,rgb(251 246 236/.86) 39%,#fbf6ec 47%)}
  .s-food .fd-top{padding:14px 18px;font-size:14px;color:#2a1a10}
  .s-food .fd-top nav{display:none}
  .s-food .fd-open{padding:7px 13px;border-radius:99px;background:#fffdf8}
  .s-food .fd-title{inset-inline:18px;top:auto;bottom:calc(100% - 66cqh);width:auto}
  .s-food h2{font-size:min(21cqw,calc(158cqw/var(--word)),calc(270cqw/var(--len)),15cqh)}
  .s-food .fd-title p{margin-top:8px;font-size:18px}.s-food .fd-title p br{display:none}
  .s-food .fd-cta{margin-top:12px;width:100%;min-height:52px;text-align:center}
  .s-food .fd-counter{inset:68cqh 18px auto;grid-template-columns:1fr 1fr;gap:9px}
  .s-food .fd-counter button{padding:7px;gap:10px;border-radius:14px;font-size:14.5px}
  .s-food .fd-counter img{width:52px;border-radius:9px}
}
@container site (max-width:700px) and (max-height:560px){
  .s-food .fd-counter{display:none}
  .s-food .fd-title{bottom:16px}
  .s-food .fd-photo{height:66%}
  .s-food::after{background:linear-gradient(to bottom,transparent 26%,#fbf6ec 58%)}
}`,
};

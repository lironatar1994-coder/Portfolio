// Guest cabin, boutique hotel, holiday flat: the hills at blue hour, and a row of windows. Every window is a night:
// lit when it is free, dark when it is taken. Touch a lit one and it is yours to ask for.
const img = n => `/images/gen/stay-items-${n}.webp`;
const taken = [2, 3, 6, 9, 10];
function nights(count, from = new Date()) {
  return Array.from({ length: count }, (_, i) => { const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i + 1); return { day: 'אבגדהוש'[d.getDay()], date: `${d.getDate()}.${d.getMonth() + 1}`, free: !taken.includes(i) }; });
}
export default {
  id: 'stay', label: 'צימר ואירוח', demo: 'הבקתה בגליל',
  match: /צימר|בקת[הות]|מלון|(?:^|\s)אירוח(?! לאירוע)|נופש|וילה|וילות|סוויט|אכסניי|לינה|חופש[הות]|קמפינג|גלמפינג|דירות נופש|hotel|\binn\b|cabin|airbnb|resort|hostel|glamping|\bvilla/i,
  flow: {
    title: 'מה מחכה לכם?', next: 'בוחרים לילה',
    items: [
      { name: 'לילה לזוג', note: 'בקתה שלמה, מצעי פשתן', price: 850, from: true, img: img(1) },
      { name: 'לילה עם בריכה', note: 'בריכה פרטית מחוממת', price: 1150, from: true, img: img(2) },
      { name: 'לילה וארוחת בוקר', note: 'גבינות, לחם וסלט מהשכנים', price: 990, from: true, img: img(3) },
      { name: 'סוף שבוע', note: 'שני לילות, אח ויין', price: 1900, from: true, img: img(4) },
    ],
    when: { title: 'איזה לילה?', options: () => nights(14).filter(n => n.free).slice(0, 4).map(n => ({ label: `לילה של יום ${n.day}׳`, short: n.date })) },
    cta: 'מבקשים את הלילה', sent: 'הבקשה נשלחה', confirmed: 'הלילה שלכם',
  },
  owner: { board: 'הזמנות', unit: 'הזמנת לילה', action: 'שומרים את הלילה', done: 'שמור', earlier: [['גילי', 'סוף שבוע', '10:12', 1900], ['אסף', 'לילה לזוג', '11:30', 850]], reply: o => `שמרנו לכם: ${o.title}, ${o.when}. נשלח הוראות הגעה ביום לפני, והאח כבר תהיה דלוקה.` },
  html: ({ name }) => `
    <img class="st-photo" src="/images/gen/stay-hero.webp" srcset="/images/gen/stay-hero-800.webp 800w, /images/gen/stay-hero.webp 1600w" sizes="100vw" width="1600" height="1067" alt="">
    <div class="st-copy"><h2>${name}</h2><p>מגיעים. מכבים את הטלפון. זה הכול.</p></div>
    <div class="st-nights"><p>חלון מואר הוא לילה פנוי.</p><div>${nights(14).map(n => n.free ? `<button type="button" data-open="" aria-label="לילה פנוי, ${n.date}"><i></i><b>${n.day}׳</b><span>${n.date}</span></button>` : `<span class="st-off"><i></i><b>${n.day}׳</b><span>${n.date}</span></span>`).join('')}</div></div>`,
  css: `
@font-face{font-family:'David Libre';src:url(/fonts/sites/david-libre-400.woff2) format('woff2');font-weight:400;font-display:swap}
.s-stay{--f-bg:#1c2a33;--f-ink:#fbf2e2;--f-line:rgb(251 242 226/.24);--f-go:#ffc46b;--f-go-ink:#22180a;--f-font:'David Libre','Assistant',serif;--f-radius:14px;background:#16222b;color:#fbf2e2;font-size:18px}
.s-stay .st-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:30% 60%}
.s-stay::after{content:'';position:absolute;inset:0;background:linear-gradient(rgb(14 24 32/.46),transparent 34%,transparent 52%,rgb(12 20 27/.94) 86%);pointer-events:none}
.s-stay>*:not(.st-photo){z-index:2}
.s-stay .st-copy{position:absolute;right:4.4cqw;top:7cqh;width:58cqw}
.s-stay h2{font:400 min(calc(108cqw/var(--word)),calc(190cqw/var(--len)),31cqh)/.86 'David Libre',serif;letter-spacing:-.035em;text-wrap:balance}
.s-stay .st-copy p{margin-top:2.6cqh;font-size:clamp(19px,2cqw,30px)}
.s-stay .st-nights{position:absolute;inset:auto 4.4cqw 5cqh}
.s-stay .st-nights p{margin-bottom:1.6cqh;font-size:clamp(17px,1.5cqw,22px)}
.s-stay .st-nights>div{display:grid;grid-template-columns:repeat(14,1fr);gap:clamp(6px,.9cqw,14px)}
.s-stay .st-nights button,.s-stay .st-off{display:grid;justify-items:center;line-height:1.15;font-size:clamp(15px,1.15cqw,18px)}
.s-stay .st-nights b{font-weight:400;font-size:1.25em}
.s-stay .st-nights i{position:relative;width:100%;height:13.5cqh;margin-bottom:8px;border-radius:99px 99px 3px 3px;background:linear-gradient(#ffdd9d,#ff9f3c);box-shadow:0 0 26px rgb(255 170 70/.55);transition:transform .35s cubic-bezier(.2,.9,.25,1),box-shadow .35s}
.s-stay .st-nights i::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent calc(50% - 1.5px),#5e3411 0 calc(50% + 1.5px),transparent 0),linear-gradient(transparent 54%,#5e3411 0 calc(54% + 3px),transparent 0)}
.s-stay .st-nights button:hover i{transform:translateY(-6px);box-shadow:0 0 50px rgb(255 180 80/.95)}
.s-stay .st-off i{background:#22323d;box-shadow:inset 0 0 0 1.5px rgb(251 242 226/.2)}
.s-stay .st-off i::before{opacity:.35}
.s-stay .st-off>span,.s-stay .st-off b{opacity:.75}
@container site (max-width:700px){
  .s-stay .st-photo{height:72%;object-position:24% 60%}
  .s-stay::after{background:linear-gradient(rgb(14 24 32/.6),transparent 34%,transparent 44%,#16222b 70%)}
  .s-stay .st-copy{right:18px;top:26px;width:calc(100cqw - 36px)}
  .s-stay h2{font-size:min(calc(168cqw/var(--word)),calc(290cqw/var(--len)),17cqh)}
  .s-stay .st-copy p{font-size:19px;margin-top:12px}
  .s-stay .st-nights{inset:auto 18px 18px}
  .s-stay .st-nights>div{grid-template-columns:repeat(7,1fr);gap:12px 8px}
  .s-stay .st-nights i{height:7.6cqh;min-height:44px;margin-bottom:5px}
  .s-stay .st-nights button,.s-stay .st-off{font-size:14px}
}
@media (prefers-reduced-motion:reduce){.s-stay *{transition:none!important}}`,
};

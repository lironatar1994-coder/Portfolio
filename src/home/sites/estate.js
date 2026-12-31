// Estate agent, developer, property manager: the name is written on the evening sky, and under it four homes. Choosing how many
// rooms lifts the homes that fit.
let uid = 0;
const img = n => `/images/gen/estate-items-${n}.webp`;
const homes = [['סלון לים', 4, 112, '4,350,000'], ['פנטהאוז וגג', 5, 148, '6,900,000'], ['בית עם גינה', 5, 164, '5,480,000'], ['דירה משופצת', 3, 78, '2,890,000']];
export default {
  id: 'estate', label: 'נדל״ן ותיווך', demo: 'נכסי גל',
  match: /נדל|תיווך|מתווכ|נכס(?:ים|י)?(?![א-ת])|דירות (?:למכירה|להשכרה)|יזמות|השקעות נ|realt|real estate|propert|\bhomes?\b|estate/i,
  flow: {
    title: 'איזה בית לראות?', next: 'קובעים ביקור',
    items: homes.map(([name, rooms, size], i) => ({ name, note: `${rooms} חדרים, ${size} מ״ר`, img: img(i + 1), tag: 'לביקור' })),
    when: { title: 'מתי נוח לבוא?', options: ({ nextDays }) => nextDays(4) },
    cta: 'מבקשים ביקור', sent: 'הבקשה נשלחה', confirmed: 'נפגשים בדלת',
  },
  owner: { board: 'ביקורים', unit: 'בקשה לביקור', action: 'מאשרים ביקור', done: 'ביומן', earlier: [['משפחת לביא', 'בית עם גינה', '09:40', 0], ['אורי', 'דירה משופצת', '12:15', 0]], reply: o => `קבענו: ${o.title}, ${o.when}. נשלח כתובת מדויקת וחניה שעה לפני.` },
  html: ({ name }) => {
    const group = `es-${++uid}`;
    return `
    <img class="es-photo" src="/images/gen/estate-hero.webp" srcset="/images/gen/estate-hero-800.webp 800w, /images/gen/estate-hero.webp 1600w" sizes="100vw" width="1600" height="1067" alt="">
    <h2>${name}</h2>
    <fieldset class="es-rooms"><legend>כמה חדרים?</legend>${[['0', 'הכול'], ['3', '3'], ['4', '4'], ['5', '5']].map(([v, t], i) => `<label><input type="radio" name="${group}" value="${v}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}</fieldset>
    <ul class="es-homes" role="list">${homes.map(([title, rooms, size, price], i) => `<li data-rooms="${rooms}"><button type="button" data-open="${i}"><img src="${img(i + 1)}" width="600" height="600" alt=""><b>${title}</b><span>${rooms} חדרים, ${size} מ״ר</span><em>${price} ₪</em></button></li>`).join('')}</ul>`;
  },
  css: `
@font-face{font-family:'Alef';src:url(/fonts/sites/alef-400.woff2) format('woff2');font-weight:400;font-display:swap;unicode-range:U+20-2F,U+3A-7E,U+A0-FF,U+590-5FF,U+2010-2026}
@font-face{font-family:'Alef';src:url(/fonts/sites/alef-700.woff2) format('woff2');font-weight:700;font-display:swap;unicode-range:U+20-2F,U+3A-7E,U+A0-FF,U+590-5FF,U+2010-2026}
.s-estate{--clay:#b7401f;--f-bg:#fffaf5;--f-ink:#2a1c17;--f-line:rgb(42 28 23/.2);--f-go:var(--clay);--f-go-ink:#fff;--f-font:'Alef','Assistant',sans-serif;--f-radius:2px;background:#fffaf5;color:#2a1c17}
.s-estate .es-photo{position:absolute;inset:0 0 auto;width:100%;height:72cqh;object-fit:cover;object-position:0 40%}
.s-estate h2{position:absolute;right:4cqw;top:7cqh;width:58cqw;color:#fff;font:700 min(calc(108cqw/var(--word)),calc(184cqw/var(--len)),30cqh)/.86 'Alef',sans-serif;letter-spacing:-.06em;text-wrap:balance;text-shadow:0 2px 40px rgb(30 40 60/.35)}
.s-estate .es-rooms{position:absolute;right:4cqw;bottom:calc(42cqh + 3cqh);display:flex;align-items:center;gap:6px;margin:0;padding:6px 18px 6px 6px;border:0;background:#fffaf5}
.s-estate .es-rooms legend{float:right;margin-inline-end:12px;padding:0;font-weight:700;font-size:clamp(16px,1.4cqw,21px)}
.s-estate .es-rooms label{position:relative}
.s-estate .es-rooms input{position:absolute;inset:0;opacity:0;margin:0}
.s-estate .es-rooms span{display:grid;place-items:center;min-width:48px;min-height:48px;padding:0 12px;font-weight:700;font-size:19px;cursor:pointer}
.s-estate .es-rooms :checked+span{background:var(--clay);color:#fff}
.s-estate .es-rooms :focus-visible+span{outline:2px solid currentColor;outline-offset:2px}
.s-estate .es-homes{position:absolute;inset:auto 4cqw 0;height:42cqh;display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.s-estate .es-homes li{min-height:0;transition:transform .5s cubic-bezier(.2,.9,.25,1),opacity .4s}
.s-estate .es-homes button{display:grid;grid-template-rows:minmax(0,1fr) auto auto auto;width:100%;height:100%;padding:10px 10px 14px;background:#fff;box-shadow:0 14px 44px rgb(70 40 24/.18);line-height:1.25;text-align:start}
.s-estate .es-homes img{width:100%;height:100%;min-height:0;object-fit:cover}
.s-estate .es-homes b{margin-top:10px;font-size:clamp(18px,1.7cqw,26px);letter-spacing:-.03em}
.s-estate .es-homes span{font-size:clamp(14px,1.1cqw,17px)}
.s-estate .es-homes em{font-style:normal;font-weight:700;color:var(--clay);font-size:clamp(17px,1.5cqw,23px)}
.s-estate:has([value="3"]:checked) li:not([data-rooms="3"]),.s-estate:has([value="4"]:checked) li:not([data-rooms="4"]),.s-estate:has([value="5"]:checked) li:not([data-rooms="5"]){transform:translateY(24cqh);opacity:.5}
@container site (max-width:700px){
  .s-estate .es-photo{height:56cqh;object-position:12% 30%}
  .s-estate h2{right:16px;top:22px;width:calc(100cqw - 32px);font-size:min(calc(150cqw/var(--word)),calc(250cqw/var(--len)),15cqh)}
  .s-estate .es-rooms{right:16px;bottom:calc(54cqh + 12px);padding:4px 12px 4px 4px}
  .s-estate .es-rooms legend{font-size:16px;margin-inline-end:6px}
  .s-estate .es-rooms span{min-width:44px;min-height:44px;font-size:17px;padding:0 8px}
  .s-estate .es-homes{inset:auto 16px 14px;height:54cqh;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:10px}
  .s-estate .es-homes button{padding:7px 7px 9px}
  .s-estate .es-homes b{margin-top:6px;font-size:17px}.s-estate .es-homes span{font-size:14px}.s-estate .es-homes em{font-size:17px}
}
@media (prefers-reduced-motion:reduce){.s-estate *{transition:none!important}}`,
};

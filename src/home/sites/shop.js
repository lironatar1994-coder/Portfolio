// Shop, maker, brand: a white plaster wall in the noon sun. The name is mounted on it, and the glaze is the visitor's to choose:
// the blue pieces in the photographs are outlined, and a colour filter turns only them, so the vase, the cup and the shop change together.
let uid = 0;
const glazes = ['קובלט', 'זית', 'חמרה', 'דבש'];
const glaze = () => (typeof document === 'undefined' ? '' : document.querySelector('.s-shop.has-flow .sh-glaze input:checked')?.value || '');
const img = n => `/images/gen/shop-items-${n}.webp`;
const hero = '/images/gen/shop-hero.webp', hero800 = '/images/gen/shop-hero-800.webp';
const wall = cls => `<img class="${cls}" src="${hero}" srcset="${hero800} 800w, ${hero} 1600w" sizes="max(74vw,520px)" width="1600" height="1067" alt="">`;
const bag = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5h14l-1 11.5H6zM8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5"/></svg>';
export default {
  id: 'shop', label: 'חנות ומותג', demo: 'הקרמיקה של דנה',
  match: /חנות|חנויות|בוטיק|קרמיק|קדרות|תכשיט|צור[פף]|אופנה|בגד|הלבשה|נעליי|הנעלה|מתנות|צעצוע|משחקים|(?:^|\s)ספרים|יודאיקה|כלי בית|עיצוב הבית|רהיט|טקסטיל|סבונ|(?:^|\s)נרות|מותג|קולקצי|\bshop|\bstore|boutique|ceramic|pottery|jewel|fashion|\bgifts?\b|\btoys?\b|\bbrand/i,
  flow: {
    title: 'מה נכנס לסל?', multi: true, next: 'למשלוח',
    items: [
      { get name() { const g = glaze(); return `כוס גבוהה${g ? `, ${g}` : ''}`; }, note: '300 מ״ל, מתאימה למדיח', price: 89, img: img(1) },
      { name: 'קערת הגשה', note: 'קוטר 28 ס״מ', price: 210, img: img(2) },
      { name: 'אגרטל צר', note: 'גובה 24 ס״מ', price: 165, img: img(3) },
      { name: 'סט צלחות', note: 'שלוש צלחות, שלושה גדלים', price: 270, img: img(4) },
    ],
    when: {
      title: 'איך זה יגיע אליכם?',
      options: ({ nextDays }) => {
        const d = nextDays(4, { friday: false }), on = i => `ב${d[i].label.replace('מחר, ', '')}`;
        return [{ label: 'משלוח עד הבית', short: on(2) }, { label: 'משלוח ארוז כמתנה', short: on(3) }, { label: 'איסוף מהסטודיו', short: on(0) }, { label: 'נקודת איסוף', short: on(3) }];
      },
    },
    cta: 'שולחים הזמנה', sent: 'ההזמנה נשלחה', confirmed: 'ההזמנה שלכם נארזת',
  },
  owner: { board: 'הזמנות מהחנות', unit: 'הזמנה חדשה', action: 'מאשרים ואורזים', done: 'נארז', earlier: [['יעל', 'קערת הגשה', '09:15', 210], ['עומר', 'סט צלחות, אגרטל צר', '10:40', 435]], reply: o => `תודה! ההזמנה נארזת אצלנו. ${o.when}.` },
  html: ({ name, shekel, f }) => {
    const group = `sh-glaze-${++uid}`;
    return `
    <div class="sh-wall">${wall('sh-photo')}${wall('sh-photo sh-tint')}</div>
    <header class="sh-top"><nav><a href="#">כלים לשולחן</a><a href="#">אגרטלים</a><a href="#">מתנות</a></nav><button type="button" class="sh-bag" data-open="">${bag}<span>הסל</span><b></b></button></header>
    <div class="sh-hero">
      <h2>${name}</h2>
      <p>נעשה ביד, בסדרות קטנות.</p>
      <div class="sh-pick">
        <fieldset class="sh-glaze"><legend>באיזו גלזורה?</legend>${glazes.map((g, i) => `<label><input type="radio" name="${group}" value="${g}"${i ? '' : ' checked'}><span></span><i>${g}</i></label>`).join('')}</fieldset>
        <button type="button" class="sh-buy" data-open="0">כוס בצבע הזה, ${shekel(f.flow.items[0].price)}</button>
      </div>
    </div>
    <ul class="sh-shelf" role="list">${f.flow.items.map((it, i) => `<li><button type="button" data-open="${i}"><span class="sh-pic"><img src="${it.img}" width="600" height="600" alt="">${i === 0 || i === 3 ? `<img class="sh-tint" src="${it.img}" width="600" height="600" alt="">` : ''}</span><span class="sh-tag"><b>${i ? it.name : 'כוס גבוהה'}</b><em>${shekel(it.price)}</em></span></button></li>`).join('')}</ul>`;
  },
  css: `
@font-face{font-family:'David Libre';src:url(/fonts/sites/david-libre-700.woff2) format('woff2');font-weight:700;font-display:swap}
@font-face{font-family:'Alef';src:url(/fonts/sites/alef-400.woff2) format('woff2');font-weight:400;font-display:swap;unicode-range:U+20-2F,U+3A-7E,U+A0-FF,U+590-5FF,U+2010-2026}
@font-face{font-family:'Alef';src:url(/fonts/sites/alef-700.woff2) format('woff2');font-weight:700;font-display:swap;unicode-range:U+20-2F,U+3A-7E,U+A0-FF,U+590-5FF,U+2010-2026}
.s-shop{--glaze:#17369b;--turn:hue-rotate(0deg) saturate(1) brightness(1);--n0:0;--n1:0;--n2:0;--n3:0;
  --f-bg:#f5eee6;--f-ink:#2b2420;--f-line:rgb(43 36 32/.22);--f-go:var(--glaze);--f-go-ink:#fffaf2;--f-font:'Alef','Assistant',sans-serif;--f-head:'David Libre',serif;--f-radius:3px;
  background:#e3d9cf}
.s-shop>*{--split:max(64cqh,calc(100cqh - 25cqw - 66px))}
.s-shop::before{content:'';position:absolute;inset:0;background:url(${hero}) 100% 0/250cqw auto;filter:brightness(1.045)}
.s-shop:has(.sh-glaze label:nth-of-type(2) input:checked){--glaze:#4f5a17;--turn:hue-rotate(-158deg) saturate(.72) brightness(1.6)}
.s-shop:has(.sh-glaze label:nth-of-type(3) input:checked){--glaze:#962b12;--turn:hue-rotate(138deg) saturate(.86) brightness(1.35)}
.s-shop:has(.sh-glaze label:nth-of-type(4) input:checked){--glaze:#7f4b0d;--turn:hue-rotate(-192deg) saturate(.85) brightness(1.6)}
.s-shop:has([data-pick="0"].is-on){--n0:1}
.s-shop:has([data-pick="1"].is-on){--n1:1}
.s-shop:has([data-pick="2"].is-on){--n2:1}
.s-shop:has([data-pick="3"].is-on){--n3:1}
.s-shop:has(.flow-when) .sh-bag b{visibility:hidden}
.s-shop .flow-item{position:relative;padding:7px 8px}
.s-shop .flow-slot{padding:9px 13px}
/* the cup in the ordering sheet wears the chosen glaze too */
.s-shop .flow-items li:first-child .flow-item::before{content:'';position:absolute;inset-inline-start:8px;top:calc(50% - 23px);width:46px;height:46px;background:url(${img(1)}) 0 0/cover;clip-path:polygon(32.7% 23.5%,33.3% 22.2%,35.5% 20.7%,39.2% 19.7%,43.7% 19.2%,50.0% 19.0%,56.7% 19.3%,61.3% 20.2%,65.0% 21.5%,66.8% 22.8%,67.3% 24.3%,67.2% 26.3%,67.0% 29.2%,66.5% 34.2%,66.2% 40.0%,65.7% 45.8%,65.2% 50.0%,64.7% 54.2%,63.7% 60.0%,63.0% 65.8%,62.3% 69.2%,61.7% 71.8%,59.2% 73.2%,55.0% 74.3%,50.0% 74.8%,45.0% 74.5%,41.7% 73.8%,39.2% 72.5%,38.2% 70.0%,36.8% 65.0%,35.8% 59.2%,35.0% 52.5%,34.5% 47.5%,34.2% 42.5%,33.8% 37.5%,33.5% 32.5%,33.3% 29.2%,33.0% 26.7%);filter:var(--turn)}
.s-shop .sh-wall{--w:min(max(74cqw,calc(var(--split)*1.45)),calc(var(--split)*1.95),calc(173cqw - 455px));position:absolute;left:0;top:calc(var(--split) - .54*var(--w));width:var(--w);aspect-ratio:1600/1067;filter:brightness(1.045);
  -webkit-mask:linear-gradient(to left,transparent,#000 30%),linear-gradient(transparent,#000 6%);-webkit-mask-composite:source-in;mask:linear-gradient(to left,transparent,#000 30%),linear-gradient(transparent,#000 6%);mask-composite:intersect}
.s-shop .sh-photo{position:absolute;inset:0;width:100%;height:100%}
.s-shop .sh-tint{filter:var(--turn);transition:filter .7s cubic-bezier(.3,.7,.2,1)}
.s-shop .sh-wall .sh-tint{clip-path:polygon(11.6% 8.2%,11.9% 7.5%,12.8% 6.9%,14.5% 6.5%,16.6% 6.3%,19.4% 6.2%,21.6% 6.4%,23.2% 6.8%,24.2% 7.4%,24.5% 8.2%,24.3% 9.0%,23.9% 9.9%,23.6% 11.3%,23.4% 12.7%,23.4% 14.2%,23.8% 15.7%,24.2% 17.4%,25.1% 19.1%,26.1% 20.8%,26.8% 22.4%,27.3% 24.0%,27.8% 26.2%,28.0% 28.6%,28.1% 30.7%,28.1% 32.8%,27.9% 36.1%,27.8% 38.4%,27.6% 41.2%,27.3% 45.0%,26.8% 48.7%,26.4% 52.0%,24.5% 52.6%,23.1% 53.1%,22.2% 54.0%,21.9% 54.7%,22.1% 56.2%,22.1% 60.0%,22.1% 63.7%,22.1% 65.8%,20.2% 66.4%,18.1% 66.8%,18.2% 63.7%,18.2% 60.0%,18.1% 56.2%,18.1% 52.5%,17.7% 51.4%,16.7% 50.6%,15.2% 50.1%,11.9% 50.0%,9.9% 50.0%,9.7% 48.7%,9.3% 45.0%,8.9% 41.2%,8.7% 37.5%,8.6% 33.7%,8.6% 30.0%,8.9% 26.2%,9.5% 23.7%,10.2% 21.3%,11.1% 19.4%,12.2% 17.5%,12.8% 15.7%,13.0% 14.1%,12.8% 12.5%,12.4% 11.0%,11.9% 9.7%)}
.s-shop li:nth-child(1) .sh-tint{clip-path:polygon(32.7% 23.5%,33.3% 22.2%,35.5% 20.7%,39.2% 19.7%,43.7% 19.2%,50.0% 19.0%,56.7% 19.3%,61.3% 20.2%,65.0% 21.5%,66.8% 22.8%,67.3% 24.3%,67.2% 26.3%,67.0% 29.2%,66.5% 34.2%,66.2% 40.0%,65.7% 45.8%,65.2% 50.0%,64.7% 54.2%,63.7% 60.0%,63.0% 65.8%,62.3% 69.2%,61.7% 71.8%,59.2% 73.2%,55.0% 74.3%,50.0% 74.8%,45.0% 74.5%,41.7% 73.8%,39.2% 72.5%,38.2% 70.0%,36.8% 65.0%,35.8% 59.2%,35.0% 52.5%,34.5% 47.5%,34.2% 42.5%,33.8% 37.5%,33.5% 32.5%,33.3% 29.2%,33.0% 26.7%)}
.s-shop li:nth-child(4) .sh-tint{clip-path:polygon(evenodd,82.2% 48.0%,81.6% 50.7%,79.8% 53.3%,76.7% 55.7%,72.6% 57.8%,67.7% 59.5%,62.0% 60.8%,55.8% 61.6%,49.4% 61.8%,43.0% 61.6%,36.9% 60.8%,31.2% 59.5%,26.2% 57.8%,22.1% 55.7%,19.1% 53.3%,17.2% 50.7%,16.6% 48.0%,17.2% 45.3%,19.1% 42.7%,22.1% 40.3%,26.2% 38.2%,31.2% 36.5%,36.9% 35.2%,43.0% 34.4%,49.4% 34.2%,55.8% 34.4%,62.0% 35.2%,67.7% 36.5%,72.6% 38.2%,76.7% 40.3%,79.8% 42.7%,81.6% 45.3%,82.2% 48.0%,79.8% 47.8%,79.3% 50.1%,77.5% 52.4%,74.7% 54.4%,71.0% 56.2%,66.4% 57.7%,61.2% 58.8%,55.6% 59.4%,49.7% 59.7%,43.8% 59.4%,38.1% 58.8%,32.9% 57.7%,28.3% 56.2%,24.6% 54.4%,21.8% 52.4%,20.1% 50.1%,19.5% 47.8%,20.1% 45.5%,21.8% 43.3%,24.6% 41.3%,28.3% 39.5%,32.9% 38.0%,38.1% 36.9%,43.8% 36.2%,49.7% 36.0%,55.6% 36.2%,61.2% 36.9%,66.4% 38.0%,71.0% 39.5%,74.7% 41.3%,77.5% 43.3%,79.3% 45.5%,79.8% 47.8%,82.2% 48.0%)}
.s-shop .sh-top{position:absolute;top:22px;inset-inline-start:4.5cqw;width:53cqw;display:flex;align-items:center;justify-content:space-between;z-index:3}
.s-shop .sh-top nav{display:flex;gap:28px}
.s-shop .sh-top a{padding:10px 0}
.s-shop .sh-bag{display:flex;align-items:center;gap:9px;min-height:46px;padding:0 16px;color:#fffaf2;background:var(--glaze);transition:background .7s}
.s-shop .sh-bag b{min-width:1ch;font-variant-numeric:tabular-nums}
.s-shop .sh-bag b::after{counter-reset:sh calc(var(--n0) + var(--n1) + var(--n2) + var(--n3));content:counter(sh)}
.s-shop .sh-hero{position:absolute;z-index:2;inset-inline-start:4.5cqw;--l1:34cqh;--l2:calc(35cqh - 135px);--l3:calc(23.4cqh - 90px);top:78px;height:calc(var(--split) - 78px - 3.4cqh);width:53cqw;display:flex;flex-direction:column}
.s-shop h2{font-family:'David Libre',serif;font-weight:700;color:var(--glaze);line-height:.86;letter-spacing:-.025em;transition:color .7s;
  /* the largest size at which the name fits on one, two or three lines */
  font-size:min(calc(97cqw/(var(--word) + 1)),max(min(calc(98cqw/var(--len)),var(--l1)),min(calc(198cqw/(var(--len) + 4)),var(--l2)),min(calc(297cqw/(var(--len) + 8)),var(--l3))));text-wrap:balance;text-shadow:.02em .03em .006em rgb(92 70 48/.42)}
.s-shop .sh-hero p{margin-top:2cqh;font-size:clamp(18px,1.7cqw,25px)}
.s-shop .sh-pick{margin-top:auto;display:flex;align-items:flex-end;gap:38px}
.s-shop .sh-glaze{display:flex;gap:18px;margin:0;padding:0;border:0;min-width:0}
.s-shop .sh-glaze legend{padding:0;margin-bottom:8px;font-weight:700}
.s-shop .sh-glaze label{display:grid;justify-items:center;gap:5px;min-width:44px;font-size:14.5px;line-height:1.1;cursor:pointer}
.s-shop .sh-glaze i{font-style:normal}
.s-shop .sh-glaze input{position:absolute;opacity:0;width:1px;height:1px}
.s-shop .sh-glaze span{width:46px;height:46px;border-radius:50%;background:url(${hero800}) 14.4% 28%/1100px auto;box-shadow:3px 5px 5px rgb(92 70 48/.42);outline:2px solid transparent;outline-offset:4px;transition:outline-color .25s}
.s-shop .sh-glaze label:nth-of-type(2) span{filter:hue-rotate(-158deg) saturate(.72) brightness(1.6)}
.s-shop .sh-glaze label:nth-of-type(3) span{filter:hue-rotate(138deg) saturate(.86) brightness(1.35)}
.s-shop .sh-glaze label:nth-of-type(4) span{filter:hue-rotate(-192deg) saturate(.85) brightness(1.6)}
.s-shop .sh-glaze :checked+span{outline-color:#1c3fae}
.s-shop .sh-glaze :focus-visible+span{outline-style:dashed;outline-color:#1c3fae}
.s-shop .sh-buy{min-height:54px;padding:0 24px;font-weight:700;font-size:17px;color:#fffaf2;background:var(--glaze);white-space:nowrap;transition:background .7s}
.s-shop .sh-shelf{position:absolute;z-index:2;inset:var(--split) 0 0;display:grid;grid-template-columns:repeat(4,1fr);background:var(--glaze);transition:background .7s}
.s-shop .sh-shelf li{min-width:0;min-height:0}
.s-shop .sh-shelf button{display:flex;flex-direction:column;width:100%;height:100%;color:#fffaf2}
.s-shop .sh-shelf button:focus-visible{outline-offset:-5px;outline-color:#fffaf2}
.s-shop .sh-pic{container-type:size;position:relative;flex:1;min-height:0;width:100%;overflow:hidden;background:#d9cec3}
.s-shop .sh-pic img{position:absolute;left:50%;top:50%;width:max(100cqw,100cqh);height:auto;aspect-ratio:1;translate:-50% -47%;transition:filter .7s,scale .5s cubic-bezier(.2,.8,.2,1)}
.s-shop li:nth-child(3) .sh-pic img{translate:-50% -56%}
.s-shop li:nth-child(4) .sh-pic img{translate:-50% -49%}
.s-shop .sh-shelf button:hover img{scale:1.04}
.s-shop .sh-tag{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:60px;padding:0 1.6cqw;font-size:17px;white-space:nowrap}
.s-shop .sh-tag em{font-style:normal}
@container site (max-width:1000px){
  .s-shop .sh-hero{--l1:21cqh;--l2:15.2cqh;--l3:10.2cqh}
  .s-shop .sh-pick{flex-direction:column;align-items:flex-start;gap:20px}
  .s-shop .sh-tag{flex-direction:column;justify-content:center;align-items:flex-start;gap:0;min-height:66px;line-height:1.3;font-size:16px}
}
@container site (max-width:1000px) and (max-height:640px){
  .s-shop .sh-buy,.s-shop .sh-hero p{display:none}
}
@container site (max-width:700px){
  .s-shop .sh-top{width:auto;inset-inline-end:4.5cqw}
  .s-shop .sh-top nav{display:none}
  .s-shop .sh-bag{margin-inline-start:auto}
}
@container site (max-width:600px){
  .s-shop>*{--split:52cqh}
  .s-shop::before{background-size:320cqw auto}
  .s-shop .sh-wall{--w:min(125cqw,84cqh)}
  .s-shop .sh-top{top:12px;inset-inline:18px;width:auto}
  .s-shop .sh-bag{min-height:44px}
  .s-shop .sh-hero{inset-inline:18px;--l1:min(16cqh,calc(60cqh - 304px));--l2:calc(30cqh - 152px);--l3:calc(20cqh - 101px);top:64px;width:auto;height:calc(var(--split) - 64px - 12px)}
  .s-shop h2{max-width:65cqw;font-size:min(calc(121cqw/(var(--word) + 1)),max(min(calc(122cqw/var(--len)),var(--l1)),min(calc(244cqw/(var(--len) + 4)),var(--l2)),min(calc(366cqw/(var(--len) + 8)),var(--l3))))}
  .s-shop .sh-hero p,.s-shop .sh-buy,.s-shop .sh-glaze legend{display:none}
  .s-shop .sh-glaze{display:grid;gap:0}
  .s-shop .sh-glaze label{grid-template-columns:44px auto;place-items:center;gap:7px;min-height:44px}
  .s-shop .sh-glaze span{width:34px;height:34px;outline-offset:3px}
  .s-shop .sh-glaze i{padding:2px 8px;background:#f5eee6;visibility:hidden}
  .s-shop .sh-glaze :checked~i{visibility:visible}
  .s-shop .sh-shelf{grid-template-columns:1fr 1fr}
  .s-shop .sh-tag{flex-direction:row;justify-content:space-between;align-items:center;min-height:42px;padding:0 12px;font-size:15.5px}
}
@container site (max-width:600px) and (max-height:630px){
  .s-shop>*{--split:66cqh}
  .s-shop .sh-top{top:14px}
  .s-shop .sh-bag span,.s-shop .sh-glaze{display:none}
  .s-shop .sh-bag{padding:0 12px}
  .s-shop .sh-hero{--l1:17cqh;--l2:13cqh;--l3:8.6cqh;top:14px}
  .s-shop .sh-shelf{grid-template-columns:repeat(4,1fr)}
  .s-shop .sh-tag{flex-direction:column;justify-content:center;align-items:flex-start;gap:0;min-height:50px;padding:0 7px;font-size:13.5px;line-height:1.3}
}
@media (prefers-reduced-motion:reduce){.s-shop *{transition:none!important}}`,
};

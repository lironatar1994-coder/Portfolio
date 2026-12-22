// Renovation, carpentry, interiors: the name stands on a cast concrete ledge like the sign on a building.
// The plan drawn on the wall grows with the size you pick, and the size travels into the button and the ordering sheet.
const img = n => `/images/gen/build-items-${n}.webp`;
const sizes = [[60, '2 חדרים'], [80, '3 חדרים'], [100, '4 חדרים'], [120, '5 חדרים']];
// Letter widths in em, so any name is set as large as its own letters allow: --w1..3 is its widest line on 1, 2 or 3 lines.
const widths = Object.fromEntries(Object.entries({ '0.16': '.,׳', '0.18': ' ', '0.2': 'Iij', '0.22': 'ויןl', '0.24': 'זנ', '0.26': 'ft1', '0.28': '-', '0.3': '־״', '0.32': 'גךr2357', '0.34': 'כרEFZz6', '0.36': 'בלקJS089', '0.38': 'דהצCOQTcegkov', '0.4': 'חםמץתBDGHLPRUabdhpqsuxy4&', '0.42': 'טסעףפKXYn', '0.46': 'אANV', '0.54': 'שMW', '0.6': 'mw' }).flatMap(([w, set]) => [...set].map(c => [c, +w])));
const wide = s => [...s].reduce((sum, c) => sum + (widths[c] ?? .42), 0);
const widest = (words, lines) => lines === 1 || words.length === 1 ? wide(words.join(' '))
  : Math.min(...words.slice(1).map((_, i) => Math.max(wide(words.slice(0, i + 1).join(' ')), widest(words.slice(i + 1), lines - 1))));
const fit = name => { const words = name.replace(/&#?\w+;/g, '&').split(/\s+/); return [1, 2, 3].map(n => `--w${n}:${Math.max(.8, widest(words, n)).toFixed(2)}`).join(';'); };
const metres = sizes.map(([m]) => `<b class="bl-m bl-m${m}">${m}</b>`).join('');
const rooms = sizes.map(([m, r]) => `<span class="bl-m bl-m${m}">${r}</span>`).join('');
const bed = '<div class="bl-bed"><svg viewBox="0 0 40 48" aria-hidden="true"><rect x="1" y="1" width="38" height="46" rx="2.5"/><rect x="5" y="5" width="13" height="9" rx="2"/><rect x="22" y="5" width="13" height="9" rx="2"/><path d="M1 19h38"/></svg></div>';

// A carpenter and a designer sell the same rooms in other words.
const trades = [
  { is: /נגר|עבודות עץ|carpent|joinery|wood/i, say: 'מודדים אצלכם. <br>בונים אצלנו.', notes: ['ארונות, דלתות ומדפים', 'גופים, חזיתות ומשטח', 'ארון כיור ומראה', 'דק, פרגולה וספסל'] },
  { is: /עיצוב|מעצב|סטיילינג|אדריכל|interior|architect|design/i, say: 'נותנים מפתח. <br>מקבלים בית.', notes: ['תכנון, חומרים וליווי עד הכניסה', 'תכנון, נגרות וגוונים', 'אריחים, כלים ותאורה', 'ריהוט, צמחים והצללה'] },
  { is: /./, say: 'נותנים מפתח. <br>מקבלים בית.', notes: ['מהריסה ועד צבע', 'ארונות, משטח, מים וחשמל', 'צנרת, איטום, ריצוף וכלים', 'ריצוף, מעקה והצללה'] },
];

export default {
  id: 'build', label: 'שיפוצים ובנייה', demo: 'ברק שיפוצים',
  match: /שיפו[צץ]|שפוצ|קבל[ןנ]|בנייה|בניה|בניין|בינוי|בונה|נגר|עבודות עץ|פרקט|ריצו[פף]|רצף|קרמיק|גבס|צבעי|צביעה|איטום|אלומיניום|פרגול|מסגר|טייח|הריסה|עיצוב פנים|עיצוב הבית|עיצוב בתים|מעצבת פנים|מעצב פנים|הום סטיילינג|אדריכל|renovat|remodel|construct|contractor|builder|carpent|joinery|interior|architect/i,
  flow: {
    title: 'מה משפצים?', next: 'קובעים מדידה',
    items: [
      { name: 'כל הדירה', note: 'מהריסה ועד צבע', img: img(3) },
      { name: 'מטבח', note: 'ארונות, משטח, מים וחשמל', img: img(1) },
      { name: 'חדר רחצה', note: 'צנרת, איטום, ריצוף וכלים', img: img(2) },
      { name: 'מרפסת', note: 'ריצוף, מעקה והצללה', img: img(4) },
    ],
    when: { title: 'מתי נוח שנבוא למדוד?', options: ({ nextDays }) => nextDays(4, { friday: false }) },
    cta: 'מזמינים מדידה', sent: 'הבקשה נשלחה', confirmed: 'המדידה נקבעה',
  },
  owner: {
    board: 'פניות', unit: 'בקשה להצעת מחיר', action: 'מאשרים מדידה', done: 'נקבעה מדידה',
    earlier: [['ענת', 'מטבח', '09:15', 0], ['גיא', 'כל הדירה', '11:40', 0]],
    reply: o => `תודה, קיבלנו. נגיע למדוד ${o.when}, ואחרי המדידה תקבלו הצעה כתובה.`,
  },
  html: ({ name, f, icon }) => {
    const t = trades.find(x => x.is.test(name));
    f.flow.items = f.flow.items.map((it, i) => ({ ...it, note: t.notes[i] }));
    return `
    <div class="bl-room">
    <img class="bl-photo" src="/images/gen/build-hero.webp" srcset="/images/gen/build-hero-800.webp 800w, /images/gen/build-hero.webp 1600w" sizes="100vw" width="1600" height="1067" alt="">
    <div class="bl-wall">
      <p class="bl-say" data-box="say">${t.say}</p>
      <div class="bl-plot" data-box="plot"><div class="bl-plan">
        <div class="bl-beds"><div>${bed}${bed}</div><div>${bed}${bed}</div></div>
        <div class="bl-core">
          <div><button type="button" data-open="1">מטבח</button><button type="button" data-open="2">רחצה</button></div>
          <button type="button" class="bl-living" data-open="0" aria-label="כל הדירה"><strong>${metres} <small>מ״ר</small></strong><em>${rooms}</em></button>
          <button type="button" class="bl-deck" data-open="3">מרפסת</button>
        </div>
      </div></div>
    </div>
    <div class="bl-sign"><h2 class="bl-name" data-box="name" style="${fit(name)}">${name}</h2></div>
    </div>
    <div class="bl-slab" data-box="slab">
      <form class="bl-size" method="dialog">
        <p id="bl-q">כמה מטרים הדירה?</p>
        <div class="bl-tape" role="radiogroup" aria-label="גודל הדירה במטרים רבועים">${sizes.map(([m]) => `<label><input type="radio" name="bl-size" value="${m}"${m === 80 ? ' checked' : ''}><span>${m}</span></label>`).join('')}<i></i></div>
      </form>
      <button type="button" class="bl-cta" data-open="0"><span>הצעת מחיר ל־${metres} מ״ר</span>${icon.next}</button>
    </div>`;
  },
  css: `
@font-face{font-family:'Karantina';src:url(/fonts/sites/karantina-700.woff2) format('woff2');font-weight:700;font-display:swap}
.s-build{--f-bg:#ebe8e4;--f-ink:#221f1d;--f-line:rgb(34 31 29/.2);--f-go:#b03013;--f-go-ink:#fff;--f-head:'Karantina','Assistant',sans-serif;--f-radius:3px;
  --brick:#b03013;--ink:#221f1d;--i:1;--k:.84;--m:"80 מ״ר";--b2:1;--cb:0;--b4:0;display:flex;flex-direction:column}
.s-build:has([value="60"]:checked){--i:0;--k:.74;--m:"60 מ״ר";--b2:0}
.s-build:has([value="100"]:checked){--i:2;--k:.92;--m:"100 מ״ר";--cb:1}
.s-build:has([value="120"]:checked){--i:3;--k:1;--m:"120 מ״ר";--cb:1;--b4:1}
.s-build .bl-m{display:none}
.s-build:has([value="60"]:checked) .bl-m60,.s-build:has([value="80"]:checked) .bl-m80,.s-build:has([value="100"]:checked) .bl-m100,.s-build:has([value="120"]:checked) .bl-m120{display:inline}

.s-build .bl-room{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.s-build .bl-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:76% 100%}
.s-build .bl-wall{position:relative;z-index:1;flex:1;min-height:0;display:flex;flex-direction:column;padding:5cqh 4cqw 3cqh}
.s-build .bl-say{font:700 clamp(46px,min(6.2cqw,10.4cqh),104px)/.76 'Karantina',sans-serif;color:var(--ink)}
.s-build .bl-plot{flex:1;min-height:0;width:33cqw;max-height:33cqh;margin-top:4.4cqh}
.s-build .bl-plan{position:relative;display:flex;gap:4px;width:calc(var(--k)*100%);height:calc(var(--k)*100%);min-height:152px;padding:5px;background:var(--ink);transition:width .7s cubic-bezier(.3,.9,.25,1),height .7s cubic-bezier(.3,.9,.25,1)}
.s-build .bl-plan::before{content:'';position:absolute;inset:-13px 0 auto;height:9px;border:solid var(--ink);border-width:0 1.5px;background:linear-gradient(var(--ink),var(--ink)) center/100% 1.5px no-repeat}
.s-build .bl-core{flex:2.3;min-width:0;display:flex;flex-direction:column;gap:4px}
.s-build .bl-core>div{flex:1;display:flex;gap:4px}
.s-build .bl-core>div button{flex:1}.s-build .bl-core>div button:first-child{flex:1.35}
.s-build .bl-plan button{display:grid;place-content:center;place-items:center;min-width:0;min-height:44px;background:#f3f0ec;font-weight:600;font-size:clamp(14px,1.15cqw,18px);line-height:1.1;text-align:center;transition:background .2s,color .2s}
.s-build .bl-plan button:hover,.s-build .bl-plan button:focus-visible{background:var(--brick);color:#fff}
.s-build .bl-living{flex:1.55}
.s-build .bl-living strong{font:700 clamp(34px,min(3.9cqw,6.4cqh),64px)/.72 'Karantina',sans-serif}
.s-build .bl-living small{font-size:.62em}
.s-build .bl-living em{font-style:normal;font-size:.86em;margin-top:5px}
.s-build .bl-plan .bl-deck{flex:.62;background:repeating-linear-gradient(90deg,#d9d3ca 0 11px,#c6bfb4 11px 12px)}
.s-build .bl-plan .bl-deck:hover,.s-build .bl-plan .bl-deck:focus-visible{background:var(--brick)}
.s-build .bl-beds{flex:calc(1 + var(--cb)*.95);min-width:0;display:flex;transition:flex-grow .7s cubic-bezier(.3,.9,.25,1)}
.s-build .bl-beds>div{flex:1;min-width:0;display:flex;flex-direction:column;overflow:hidden}
.s-build .bl-beds>div+div{flex:var(--cb);margin-inline-start:calc(var(--cb)*4px);transition:flex-grow .7s cubic-bezier(.3,.9,.25,1)}
.s-build .bl-bed{position:relative;flex:1;min-height:0;display:grid;place-items:center;overflow:hidden;background:#e4e0da}
.s-build .bl-bed+.bl-bed{flex:var(--b2);margin-top:calc(var(--b2)*4px);transition:flex-grow .7s cubic-bezier(.3,.9,.25,1)}
.s-build .bl-beds>div+div .bl-bed+.bl-bed{flex:var(--b4);margin-top:calc(var(--b4)*4px)}
.s-build .bl-bed svg{width:clamp(20px,2.5cqw,38px);fill:#f3f0ec;stroke:var(--ink);stroke-width:1.6}

.s-build .bl-name{position:relative;z-index:2;padding-inline:3.6cqw;font:700 1px/.7 'Karantina',sans-serif;color:var(--brick);text-wrap:balance;
  font-size:max(min(calc(92cqw/var(--w1)),42cqh),min(calc(92cqw/var(--w2)),15.5cqh))}
/* More sun on the floor behind the letters: it lifts the shade without washing out the terrazzo. */
.s-build .bl-sign{position:relative}
.s-build .bl-sign::before{content:'';position:absolute;inset:-7cqh 0 0;background:linear-gradient(to top,#3d3a37 70%,#000);mix-blend-mode:color-dodge}
.s-build .bl-slab{position:relative;display:flex;align-items:center;justify-content:space-between;gap:5cqw;padding:clamp(30px,4.6cqh,46px) 4cqw clamp(16px,2.8cqh,28px);background-color:#bbb6af;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .13 0 0 0 0 .12 0 0 0 0 .11 0 0 0 .8 -.3'/%3E%3C/filter%3E%3Crect width='260' height='260' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E");box-shadow:inset 0 2px 0 #d6d2cc}
.s-build .bl-size{flex:1;max-width:760px;display:flex;align-items:center;gap:3cqw}
.s-build .bl-size p{font-weight:700;font-size:clamp(17px,1.5cqw,22px);line-height:1.15;max-width:7em}
.s-build .bl-tape{position:relative;flex:1;display:grid;grid-template-columns:repeat(4,1fr)}
.s-build .bl-tape::before{content:'';position:absolute;inset:auto 0 9px;height:16px;background:linear-gradient(to left,var(--brick) calc((var(--i) + .5)*25%),#6f6963 0) bottom/100% 6px no-repeat,linear-gradient(to left,#4a4541 1.5px,transparent 0) 0 0/3.125% 7px}
.s-build .bl-tape label{display:grid;place-items:start center;height:66px;cursor:pointer;font:700 clamp(34px,3.2cqw,48px)/.8 'Karantina',sans-serif}
.s-build .bl-tape label:has(:focus-visible){outline:2px solid var(--ink);outline-offset:2px}
.s-build .bl-tape input{position:absolute;opacity:0;pointer-events:none}
.s-build .bl-tape i{position:absolute;bottom:0;inset-inline-start:calc((var(--i) + .5)*25%);width:24px;height:24px;margin-inline-start:-12px;background:var(--brick);box-shadow:0 0 0 3px #f3f0ec;transition:inset-inline-start .45s cubic-bezier(.3,.9,.25,1);pointer-events:none}
.s-build .bl-cta{display:flex;align-items:center;gap:1.6cqw;min-height:clamp(60px,8.6cqh,80px);padding:0 2.4cqw;background:var(--brick);color:#fff;font:700 clamp(32px,3.5cqw,54px)/.8 'Karantina',sans-serif;white-space:nowrap;transition:background .2s}
.s-build .bl-cta:hover{background:#90270f}
.s-build .bl-cta .bl-m{margin-inline:.07em}
.s-build .bl-cta .i{width:.6em;height:.6em;stroke-width:2.4;transition:transform .3s}
.s-build .bl-cta:hover .i{transform:translateX(-6px)}

.s-build .flow-head h3{font-size:36px;line-height:.86}
.s-build .flow-item{padding:7px 8px}.s-build .flow-slot{padding:9px 13px}
.s-build .flow-item[data-pick="0"] small::after{content:', ' var(--m)}
.s-build .flow-sent ul::after{content:'דירה של ' var(--m)}

@container site (min-width:700px) and (max-height:710px){
  .s-build .bl-wall{padding:3.6cqh 4cqw 2cqh}
  .s-build .bl-say{font-size:7.4cqh}
  .s-build .bl-plot{margin-top:20px}
  .s-build .bl-name{font-size:max(min(calc(92cqw/var(--w1)),35cqh),min(calc(92cqw/var(--w2)),15cqh))}
}
@container site (max-width:699.9px){
  .s-build .bl-photo{object-position:72% 100%}
  .s-build .bl-wall{padding:22px 18px 18px}
  .s-build .bl-say{font-size:min(13cqw,60px)}
  .s-build .bl-plot{width:min(58cqw,300px);max-height:230px;margin-top:28px}
  .s-build .bl-beds{flex-direction:column;flex:.5}
  .s-build .bl-beds>div+div{margin-inline-start:0;margin-top:calc(var(--cb)*4px)}
  .s-build .bl-name{padding-inline:16px;font-size:max(min(calc((100cqw - 34px)/var(--w1)),26cqh),min(calc((100cqw - 34px)/var(--w2)),19cqh),min(calc((100cqw - 34px)/var(--w3)),12.4cqh))}
  .s-build .bl-slab{flex-direction:column;align-items:stretch;gap:16px;padding:28px 18px 18px}
  .s-build .bl-size{flex-direction:column;align-items:stretch;gap:8px;max-width:none}
  .s-build .bl-size p{max-width:none}
  .s-build .bl-cta{justify-content:space-between;min-height:58px;padding:0 18px;font-size:34px}
}
@container site (max-width:699.9px) and (max-height:700px){.s-build .bl-plot{display:none}}
@container site (max-width:699.9px) and (max-height:560px){
  .s-build .bl-size p{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .s-build .bl-slab{gap:12px;padding:22px 16px 14px}
  .s-build .bl-photo{object-position:100% 100%}
  .s-build .bl-say{font-size:11.6cqw}
}
@media (prefers-reduced-motion:reduce){.s-build *{transition:none!important}}`,
};

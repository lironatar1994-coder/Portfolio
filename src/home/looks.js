// Five more designs that fit any field, each in three colourings. Together with the field's own design (sites/<id>.js)
// every business gets six different sites from the same name, photos, prices and ordering flow.
// A look is { id, label, html(kit), css }. Colouring 0 wears the field's own colours, 1 and 2 belong to the look.
import { ads } from './ads.js';
import { esc, shekel, icon, nextDays, priceOf } from './site-core.js';

const photo = (kit, n, cls = '', big = false) => {
  const src = n ? kit.pics[(n - 1) % kit.pics.length] : kit.hero;
  return n ? `<img class="${cls}" src="${src}" width="600" height="600" alt="">` : `<img class="${cls}" src="${src}" srcset="${src.replace('.webp', '-800.webp')} 800w, ${src} 1600w" sizes="${big ? '100vw' : '60vw'}" width="1600" height="1067" alt="">`;
};
const price = it => it.price ? priceOf(it) : it.tag || '';
const first = it => it.name.split(',')[0];

const list = [
  {
    // One colour, one photograph, and the name as large as the wall allows.
    id: 'poster', label: 'פוסטר', tones: [0, ['#ffd400', '#17130a'], ['#f4f1ec', '#c5160f']],
    html: k => `
      <div class="po-pic">${photo(k, k.tone, '', true)}</div>
      <p class="po-line">${k.lines[2]}</p>
      <h2>${k.name}</h2>
      <ul class="po-list" role="list">${k.items.map((it, i) => `<li><button type="button" data-open="${i}"><b>${first(it)}</b><em>${price(it)}</em></button></li>`).join('')}</ul>
      <button type="button" class="po-go" data-open="">${k.go}</button>`,
    css: `
@font-face{font-family:'Karantina';src:url(/fonts/sites/karantina-700.woff2) format('woff2');font-weight:700;font-display:swap}
.l-poster{--a:var(--c);--b:var(--k);--f-bg:var(--a);--f-ink:var(--b);--f-line:color-mix(in srgb,var(--b) 34%,transparent);--f-go:var(--b);--f-go-ink:var(--a);--f-head:'Karantina',sans-serif;--f-radius:0px}
.l-poster.t-1{--a:#ffd400;--b:#17130a}.l-poster.t-2{--a:#f4f1ec;--b:#c5160f}
.l-poster .po-pic{position:absolute;inset-block:0;left:0;width:43cqw;overflow:hidden}
.l-poster .po-pic img{width:100%;height:100%;object-fit:cover;object-position:28% 50%}
.l-poster .po-line{position:absolute;z-index:2;top:3.6cqh;right:4cqw;font-weight:700;font-size:clamp(17px,1.7cqw,26px)}
.l-poster h2{position:absolute;right:3.6cqw;top:13cqh;width:92cqw;height:56cqh;display:flex;align-items:center;font:700 min(calc(188cqw/var(--word)),42cqh,max(calc(188cqw/var(--len)),min(33cqh,calc(330cqw/var(--len)))))/.78 'Karantina',sans-serif;letter-spacing:-.01em;text-wrap:balance;color:var(--b)}
.l-poster .po-list{position:absolute;right:4cqw;bottom:5cqh;width:49cqw;display:grid;grid-template-columns:1fr 1fr;gap:0 3cqw}
.l-poster .po-list button{display:flex;justify-content:space-between;align-items:baseline;gap:10px;width:100%;min-height:48px;padding:9px 0;border-top:2px solid var(--b);font-size:clamp(16px,1.35cqw,20px)}
.l-poster .po-list em{font-style:normal;white-space:nowrap}
.l-poster .po-go{position:absolute;left:3cqw;bottom:5cqh;min-height:60px;padding:0 30px;background:var(--b);color:var(--a);font-weight:700;font-size:20px}
@container site (max-width:700px){
  .l-poster .po-pic{inset:0 0 auto;width:100%;height:45cqh}
  .l-poster .po-line{top:auto;bottom:calc(55cqh + 12px);right:18px;padding:4px 10px;background:var(--a);font-size:17px}
  .l-poster h2{right:16px;top:46cqh;width:calc(100cqw - 32px);height:24cqh;font-size:min(calc(240cqw/var(--word)),23cqh,max(calc(240cqw/var(--len)),min(14.4cqh,calc(420cqw/var(--len)))))}
  .l-poster .po-list{right:18px;left:18px;width:auto;bottom:86px;gap:0 18px}
  .l-poster .po-list button{min-height:44px;font-size:15px;padding:6px 0}
  .l-poster .po-go{inset:auto 18px 18px;min-height:54px;text-align:center}
}`,
  },
  {
    // The opening shot of a film: one slow move over the photograph, and subtitles.
    id: 'cinema', label: 'קולנוע', tones: [['#17120f', '#ffd98a'], ['#17120f', '#ff5a47'], ['#17120f', '#a9e4d3']],
    html: k => `
      <div class="ci-pic">${photo(k, 0, '', true)}</div>
      <header class="ci-top">${k.items.slice(0, 3).map((it, i) => `<button type="button" data-open="${i}">${first(it)}</button>`).join('')}</header>
      <h2>${k.name}</h2>
      <p class="ci-sub" aria-label="${k.lines.join(' ')}">${k.lines.map(l => `<span aria-hidden="true">${l}</span>`).join('')}</p>
      <button type="button" class="ci-go" data-open=""><i>${icon.next}</i>${k.go}</button>`,
    css: `
@font-face{font-family:'Bellefair';src:url(/fonts/sites/bellefair-400.woff2) format('woff2');font-display:swap}
.l-cinema{--glow:#ffd98a;--f-bg:#12100f;--f-ink:#fbf4ea;--f-line:rgb(251 244 234/.28);--f-go:var(--glow);--f-go-ink:#14100a;--f-head:'Bellefair',serif;--f-radius:4px;background:#000;color:#fbf4ea}
.l-cinema.t-1{--glow:#ff5a47}.l-cinema.t-2{--glow:#a9e4d3}
.l-cinema .ci-pic{position:absolute;inset:9cqh 0;overflow:hidden}
.l-cinema .ci-pic img{width:100%;height:100%;object-fit:cover;object-position:32% 55%;animation:ci-move 22s ease-in-out infinite alternate}
.l-cinema.t-1 .ci-pic{filter:contrast(1.12) saturate(.55) sepia(.25) hue-rotate(-22deg)}
.l-cinema.t-2 .ci-pic{filter:contrast(1.08) saturate(.6) hue-rotate(12deg)}
@keyframes ci-move{from{transform:scale(1.03)}to{transform:scale(1.2) translate(-3%,-2%)}}
.l-cinema .ci-pic::after{content:'';position:absolute;inset:0;background:linear-gradient(rgb(0 0 0/.5),rgb(0 0 0/.12) 34%,rgb(0 0 0/.24) 55%,rgb(0 0 0/.86))}
.l-cinema .ci-top{position:absolute;inset:0 4cqw auto;height:9cqh;display:flex;gap:3cqw;align-items:center;font-size:clamp(15px,1.3cqw,19px)}
.l-cinema .ci-top button{min-height:44px;white-space:nowrap}
.l-cinema h2{position:absolute;inset-inline:4cqw;bottom:19cqh;text-align:center;font:400 min(calc(150cqw/var(--word)),calc(180cqw/var(--len)),36cqh)/.92 'Bellefair',serif;text-wrap:balance;text-shadow:0 0 60px rgb(0 0 0/.5)}
.l-cinema .ci-sub{position:absolute;inset-inline:20cqw;bottom:11cqh;height:5cqh;text-align:center;font-weight:600;font-size:clamp(17px,1.9cqw,28px);line-height:1.2;color:var(--glow)}
.l-cinema .ci-sub span{position:absolute;inset:0;opacity:0;animation:ci-sub 9s infinite}
.l-cinema .ci-sub span:first-child{opacity:1}
.l-cinema .ci-sub span:nth-child(2){animation-delay:3s}.l-cinema .ci-sub span:nth-child(3){animation-delay:6s}
@keyframes ci-sub{0%,2%{opacity:0}5%,30%{opacity:1}33%,100%{opacity:0}}
.l-cinema .ci-go{position:absolute;left:4cqw;top:12cqh;display:flex;align-items:center;gap:12px;min-height:56px;font-weight:700;font-size:18px}
.l-cinema .ci-go i{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:var(--glow);color:#14100a}
@container site (max-width:700px){
  .l-cinema .ci-top{gap:18px;inset-inline:18px;font-size:15px}
  .l-cinema .ci-pic img{object-position:26% 50%}
  .l-cinema h2{inset-inline:14px;bottom:calc(9cqh + 124px);font-size:min(calc(170cqw/var(--word)),calc(300cqw/var(--len)),24cqh)}
  .l-cinema .ci-sub{inset-inline:14px;bottom:calc(9cqh + 82px);height:30px;font-size:19px}
  .l-cinema .ci-go{top:auto;left:18px;right:18px;bottom:calc(9cqh + 14px);justify-content:center;background:var(--glow);color:#14100a;border-radius:4px}
  .l-cinema .ci-go i{width:auto;height:auto;background:none}
}`,
  },
  {
    // A cover: a masthead, one picture, and cover lines that can be ordered.
    id: 'cover', label: 'מגזין', tones: [0, ['#e9edf0', '#d8231c'], ['#f2d5cf', '#3a0b14']],
    html: k => `
      <h2>${k.name}</h2>
      <div class="co-rule"><span>${k.lines[0]}</span><span>${k.lines[1]}</span></div>
      <div class="co-pic">${photo(k, k.tone ? k.tone + 2 : 0)}</div>
      <ul class="co-lines" role="list">${k.items.slice(0, 3).map((it, i) => `<li><button type="button" data-open="${i}"><b>${first(it)}</b><span>${it.note || ''}</span><em>${price(it)}</em></button></li>`).join('')}</ul>
      <button type="button" class="co-go" data-open=""><span>${k.go}</span></button>`,
    css: `
@font-face{font-family:'Frank Ruhl Libre Site';src:url(/fonts/sites/frank-ruhl-libre-700.woff2) format('woff2');font-weight:700;font-display:swap}
.l-cover{--p:#f7f4f0;--i:#17120f;--h:var(--c);--hk:var(--k);--f-bg:var(--p);--f-ink:var(--i);--f-line:color-mix(in srgb,var(--i) 26%,transparent);--f-go:var(--i);--f-go-ink:var(--p);--f-head:'Frank Ruhl Libre Site',serif;--f-radius:0px}
.l-cover h2,.l-cover .co-rule{margin-inline:3.4cqw}
.l-cover.t-1{--p:#e9edf0;--i:#101820;--h:#d8231c;--hk:#fff}.l-cover.t-2{--p:#f2d5cf;--i:#3a0b14;--h:#3a0b14;--hk:#f2d5cf}
.l-cover h2{height:31cqh;display:flex;align-items:flex-end;justify-content:center;text-align:center;font:700 min(calc(172cqw/var(--word)),calc(172cqw/var(--len)),31cqh)/.86 'Frank Ruhl Libre Site',serif;letter-spacing:-.045em;text-wrap:balance}
.l-cover .co-rule{display:flex;justify-content:space-between;margin-top:3cqh;padding:9px 0;border-block:2px solid var(--i);font-weight:600;font-size:clamp(15px,1.3cqw,19px)}
.l-cover .co-pic{position:absolute;left:3.4cqw;top:calc(34cqh + 60px);bottom:0;width:58cqw;overflow:hidden}
.l-cover .co-pic img{width:100%;height:100%;object-fit:cover;object-position:32% 62%}
.l-cover .co-lines{position:absolute;right:3.4cqw;top:calc(34cqh + 60px);bottom:3cqh;width:31cqw;display:flex;flex-direction:column;justify-content:space-between}
.l-cover .co-lines li{flex:1;min-height:0;border-bottom:1px solid var(--f-line)}.l-cover .co-lines li:last-child{border:0}
.l-cover .co-lines button{display:grid;align-content:center;width:100%;height:100%;line-height:1.2}
.l-cover .co-lines b{font:700 clamp(24px,2.7cqw,42px)/1 'Frank Ruhl Libre Site',serif;letter-spacing:-.025em}
.l-cover .co-lines span{margin-top:5px;font-size:clamp(15px,1.25cqw,18px)}
.l-cover .co-lines em{font-style:normal;font-weight:700;font-size:clamp(16px,1.3cqw,20px);color:color-mix(in srgb,var(--h) 86%,var(--i))}
.l-cover.t-0 .co-lines em{color:var(--d,color-mix(in srgb,var(--h) 86%,var(--i)))}
.l-cover .co-go{position:absolute;left:5.4cqw;top:calc(34cqh + 60px + 4cqh);display:grid;place-items:center;width:clamp(116px,11.5cqw,172px);aspect-ratio:1;border-radius:50%;background:var(--h);color:var(--hk);text-align:center;font:700 clamp(19px,1.75cqw,27px)/1.05 'Frank Ruhl Libre Site',serif;transform:rotate(-11deg);transition:transform .4s cubic-bezier(.2,.9,.25,1)}
.l-cover .co-go:hover{transform:rotate(0) scale(1.05)}
.l-cover .co-go span{max-width:6em}
@container site (max-width:700px){
  .l-cover h2,.l-cover .co-rule{margin-inline:16px}
  .l-cover h2{height:23cqh;font-size:min(calc(168cqw/var(--word)),19cqh,max(calc(164cqw/var(--len)),min(11.6cqh,calc(290cqw/var(--len)))))}
  .l-cover .co-rule{margin-top:12px;padding:7px 0;font-size:15px}
  .l-cover .co-pic{left:16px;right:16px;width:auto;top:calc(23cqh + 64px);bottom:210px}
  .l-cover .co-lines{left:16px;right:16px;width:auto;top:auto;height:200px;bottom:6px}
  .l-cover .co-lines button{grid-template-columns:1fr auto;column-gap:12px}
  .l-cover .co-lines b{font-size:22px}.l-cover .co-lines span{grid-row:2;font-size:14px;margin-top:2px}.l-cover .co-lines em{grid-row:1/3;grid-column:2;align-self:center}
  .l-cover .co-go{left:28px;top:calc(23cqh + 80px);width:104px;font-size:18px}
}`,
  },
  {
    // A board of tiles, like the first screen of an app: everything is one touch away.
    id: 'tiles', label: 'אפליקציה', tones: [0, ['#e8e2f6', '#5b2be0'], ['#0c1f17', '#c8f04b']],
    html: k => `
      <div class="ti-in"><div class="ti-name"><h2>${k.name}</h2><button type="button" data-open="">${k.go} ${icon.next}</button></div>
      <div class="ti-pic">${photo(k, 0)}<p>${k.lines[1]}</p></div>
      <button type="button" class="ti-soon" data-open=""><small>הכי קרוב</small><b>${nextDays(1)[0].label.replace('מחר, ', '')}</b><span>${nextDays(1)[0].short}</span></button>
      ${k.items.slice(0, 4).map((it, i) => `<button type="button" class="ti-item" data-open="${i}">${photo(k, i + 1)}<span><b>${first(it)}</b><em>${price(it)}</em></span></button>`).join('')}</div>`,
    css: `
@font-face{font-family:'Rubik';src:url(/fonts/sites/rubik-400.woff2) format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:'Rubik';src:url(/fonts/sites/rubik-700.woff2) format('woff2');font-weight:700;font-display:swap}
.l-tiles{--g:#15110f;--t:#241e1b;--w:#fff8f2;--h:var(--c);--hk:var(--k);--f-bg:var(--t);--f-ink:var(--w);--f-line:rgb(255 248 242/.2);--f-go:var(--h);--f-go-ink:var(--hk);--f-font:'Rubik','Assistant',sans-serif;--f-radius:26px;background:var(--g);color:var(--w)}
.l-tiles .ti-in{height:100%;display:grid;gap:14px;padding:14px;grid-template-columns:repeat(4,1fr);grid-template-rows:1.25fr 1fr .86fr}
.l-tiles.t-1{--g:#e8e2f6;--t:#fff;--w:#1c1330;--h:#5b2be0;--hk:#fff;--f-line:rgb(28 19 48/.18)}.l-tiles.t-2{--g:#0c1f17;--t:#143326;--w:#effbe9;--h:#c8f04b;--hk:#10240f}
.l-tiles .ti-in>*{min-width:0;min-height:0;border-radius:26px;overflow:hidden}
.l-tiles .ti-name{grid-area:1/1/2/4;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:12px;padding:3.4cqh 2.6cqw;background:var(--h);color:var(--hk)}
.l-tiles h2{font:700 min(calc(116cqw/var(--word)),calc(128cqw/var(--len)),20cqh)/.92 'Rubik',sans-serif;letter-spacing:-.045em;text-wrap:balance}
.l-tiles .ti-name button{display:flex;align-items:center;gap:8px;min-height:48px;padding:0 22px;border-radius:24px;background:var(--hk);color:var(--h);font-weight:700;font-size:17px}
.l-tiles .ti-pic{position:relative;grid-area:2/2/3/5}
.l-tiles .ti-pic img{width:100%;height:100%;object-fit:cover;object-position:30% 58%}
.l-tiles .ti-pic p{position:absolute;bottom:16px;right:16px;padding:9px 18px;border-radius:22px;background:var(--t);font-weight:700;font-size:clamp(17px,1.5cqw,22px)}
.l-tiles .ti-soon{grid-area:1/4/2/5;display:flex;flex-direction:column;justify-content:flex-end;padding:20px;background:var(--t);line-height:1.1}
.l-tiles .ti-soon small{margin-bottom:auto;font-size:17px;opacity:.86}
.l-tiles .ti-soon b{font-size:clamp(24px,2.6cqw,40px);letter-spacing:-.03em}
.l-tiles .ti-soon span{font-size:clamp(40px,5cqw,76px);font-weight:700;letter-spacing:-.05em}
.l-tiles .ti-item{position:relative;background:var(--t);transition:transform .35s cubic-bezier(.2,.9,.25,1)}
.l-tiles .ti-item:hover{transform:scale(.97)}
.l-tiles .ti-item img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.l-tiles .ti-item::after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 30%,rgb(12 8 6/.82))}
.l-tiles .ti-item span{position:absolute;z-index:1;inset:auto 16px 12px;display:grid;color:#fff;line-height:1.2;font-size:clamp(15px,1.3cqw,19px)}
.l-tiles .ti-item em{font-style:normal}
.l-tiles .ti-item:nth-child(4){grid-area:2/1/3/2}.l-tiles .ti-item:nth-child(5){grid-area:3/1/4/2}.l-tiles .ti-item:nth-child(6){grid-area:3/2/4/3}.l-tiles .ti-item:nth-child(7){grid-area:3/3/4/5}
.l-tiles .flow{border-radius:26px 26px 0 0}
@container site (max-width:700px){
  .l-tiles .ti-in{gap:10px;padding:10px;grid-template-columns:1fr 1fr;grid-template-rows:1.35fr 1fr .9fr .9fr}
  .l-tiles .ti-in>*{border-radius:22px}
  .l-tiles .ti-name{grid-area:1/1/2/3;padding:18px}
  .l-tiles h2{font-size:min(calc(148cqw/var(--word)),12cqh,max(calc(148cqw/var(--len)),min(8.2cqh,calc(270cqw/var(--len)))))}
  .l-tiles .ti-pic{grid-area:2/1/3/3}
  .l-tiles .ti-soon{grid-area:3/1/4/2;padding:14px 16px}.l-tiles .ti-soon small{font-size:15px}.l-tiles .ti-soon b{font-size:20px}.l-tiles .ti-soon span{font-size:38px}
  .l-tiles .ti-item:nth-child(4){grid-area:3/2/4/3}.l-tiles .ti-item:nth-child(5){grid-area:4/1/5/2}.l-tiles .ti-item:nth-child(6){grid-area:4/2/5/3}.l-tiles .ti-item:nth-child(7){display:none}
}`,
  },
  {
    // The name never stops: rows of it run past each other behind one tilted photograph.
    id: 'pulse', label: 'קצב', tones: [0, ['#ff4b33', '#1b0503'], ['#d9ff5b', '#12200a']],
    html: k => {
      const row = `<span>${`${k.name} <i>${k.lines[1].replace('.', '')}</i> `.repeat(6)}</span>`;
      return `
      <div class="pu-rows" aria-hidden="true">${[0, 1, 2, 3, 4].map(n => `<p style="--n:${n}">${row}${row}</p>`).join('')}</div>
      <div class="pu-card">${photo(k, k.tone ? k.tone + 1 : 0)}<h2>${k.name}</h2></div>
      <button type="button" class="pu-go" data-open="">${k.go}</button>
      <ul class="pu-tags" role="list">${k.items.map((it, i) => `<li><button type="button" data-open="${i}">${first(it)}</button></li>`).join('')}</ul>`;
    },
    css: `
@font-face{font-family:'Secular One';src:url(/fonts/sites/secular-one-400.woff2) format('woff2');font-display:swap}
.l-pulse{--a:#0f0d0d;--b:#fff;--h:var(--c);--hk:var(--k);--f-bg:var(--a);--f-ink:var(--b);--f-line:color-mix(in srgb,var(--b) 30%,transparent);--f-go:var(--h);--f-go-ink:var(--hk);--f-head:'Secular One',sans-serif;--f-radius:16px}
.l-pulse.t-1{--a:#ff4b33;--b:#1b0503;--h:#1b0503;--hk:#ffd9d1}.l-pulse.t-2{--a:#d9ff5b;--b:#12200a;--h:#12200a;--hk:#d9ff5b}
.l-pulse .pu-rows{position:absolute;inset:-6cqh -10cqw;display:flex;flex-direction:column;justify-content:space-between;transform:rotate(-5deg)}
.l-pulse .pu-rows p{display:flex;width:max-content;font:400 24cqh/.92 'Secular One',sans-serif;letter-spacing:-.05em;white-space:nowrap;color:var(--b);animation:pu-run calc(46s + var(--n)*7s) linear infinite}
.l-pulse .pu-rows p:nth-child(even){animation-direction:reverse;color:transparent;-webkit-text-stroke:1.5px var(--b)}
.l-pulse .pu-rows i{font-style:normal;opacity:.4}
.l-pulse .pu-rows span{padding-inline-end:.25em}
@keyframes pu-run{to{transform:translateX(50%)}}
.l-pulse .pu-card{position:absolute;left:50%;top:47%;width:min(46cqw,74cqh);aspect-ratio:1.12;transform:translate(-50%,-50%) rotate(4deg);border-radius:20px;overflow:hidden;box-shadow:0 30px 90px rgb(0 0 0/.5);background:var(--h)}
.l-pulse .pu-card img{width:100%;height:100%;object-fit:cover;object-position:30% 50%}
.l-pulse .pu-card h2{position:absolute;inset:auto 0 0;padding:3cqh 2cqw 2.4cqh;background:var(--h);color:var(--hk);text-align:center;font:400 min(calc(66cqw/var(--word)),calc(76cqw/var(--len)),12cqh)/1 'Secular One',sans-serif;letter-spacing:-.04em;text-wrap:balance}
.l-pulse .pu-go{position:absolute;left:50%;bottom:4cqh;transform:translateX(-50%);min-height:62px;padding:0 40px;border-radius:31px;background:var(--b);color:var(--a);font:400 22px/1 'Secular One',sans-serif;box-shadow:0 12px 40px rgb(0 0 0/.4)}
.l-pulse .pu-tags{position:absolute;right:2.4cqw;bottom:4cqh;display:grid;gap:8px;justify-items:start}
.l-pulse .pu-tags button{min-height:44px;padding:0 18px;border-radius:22px;background:var(--a);color:var(--b);box-shadow:inset 0 0 0 1.5px var(--b);font-weight:700;font-size:16px}
@container site (max-width:900px){.l-pulse .pu-tags{display:none}}
@container site (max-width:700px){
  .l-pulse .pu-rows p{font-size:17cqh}
  .l-pulse .pu-card{width:78cqw;aspect-ratio:.82}
  .l-pulse .pu-card h2{font-size:min(calc(118cqw/var(--word)),calc(190cqw/var(--len)),11cqh);padding:14px 12px}
  .l-pulse .pu-go{bottom:22px;min-height:58px;width:calc(100cqw - 36px);text-align:center}
}`,
  },
];

export const looks = [{ id: 'own', label: 'מקורי' }, ...list];
export const TONES = 3;
export const lookCss = look => list[look - 1].css;

/** The markup of design `look` (1..5) for a field. The field's own html() runs first: some fields choose their flow by the name. */
export function lookHtml(look, tone, f, name) {
  const safe = esc(name), a = ads[f.id];
  f.html({ name: safe, esc, shekel, icon, f });
  const hero = `/images/gen/${f.id}-hero.webp`;
  return list[look - 1].html({ name: safe, tone, hero, pics: a.pics.length ? a.pics : [hero], lines: a.lines, go: a.go, items: f.flow.items });
}
/** The two colours that stand for a colouring in the tools bar. */
export const toneOf = (look, tone, f) => list[look - 1]?.tones[tone] || [ads[f.id].bg, ads[f.id].fg];
export const lookClass = (look, tone) => `site l-${list[look - 1].id} t-${tone}`;
export const lookVars = f => `;--c:${ads[f.id].bg};--k:${ads[f.id].fg}${f.deep ? `;--d:${f.deep}` : ''}`;

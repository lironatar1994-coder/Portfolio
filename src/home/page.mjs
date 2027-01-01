// The homepage, as HTML. Copy about real projects lives in work.mjs, the instant sites in sites/, the scenes in *.js.
import { reelSection } from './show.mjs';
import { offerSection } from './offer.mjs';
import { threadSection } from './thread.mjs';
import fields from './sites/index.js';
import { plateHtml, WORDS } from './plates.js';
import { logoSvg, logoRope } from './logo.js';

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const i = {
  chat: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.6 3.6c-.6.5-1.4 0-1.4-.7z"/></svg>',
  out: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 17 7 7M7 16V7h9"/></svg>',
  down: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6"/></svg>',
  pause: '<svg class="i i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg><svg class="i i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>',
  sound: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4z"/><path class="wave" d="M15.500 9.200a4 4 0 0 1 0 5.600M18 6.800a7.500 7.500 0 0 1 0 10.400"/><path class="mute" d="m15.500 9.700 4.600 4.600m0-4.600-4.600 4.600"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  prev: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  next: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',
  fore: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4.500m6.500-6.500L4.500 12l6.500 6.500"/></svg>',
  drop: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  link: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.200-1.200"/></svg>',
};
const list = Object.values(fields);
// The giant logo is placed by CSS alone, so it needs the shape of its two layouts: width, height, and where the L stands.
const sizes = ['tall', 'wide'].map(k => { const r = logoRope(k, 6); return `--${k}-w:${r.w};--${k}-h:${r.h};--${k}-x:${r.stem}`; }).join(';');
const newTab = 'target="_blank" rel="noopener noreferrer"';

export function homePage({ studio, title, description, head, hash, media, first = [] }) {
  const wa = esc(studio.whatsapp);
  /** A silent film of the real product in use. It weaves itself in, plays only while visible, and can be paused. */
  const film = (slug, shape, label, { tall = false } = {}) => {
    const m = media[`${slug}-${shape}`];
    if (!m) return '';
    return `<div class="film film-${shape}"><picture>${tall ? `<source media="(max-width:899px)" srcset="/media/${slug}-tall.webp">` : ''}<img src="/media/${slug}-${shape}.webp" width="${m.width}" height="${m.height}" alt="" loading="lazy" decoding="async"></picture><video muted loop playsinline preload="none" data-src="/media/${slug}-${shape}.mp4"${tall ? ` data-tall="/media/${slug}-tall.mp4"` : ''} aria-label="${esc(label)}"></video><button type="button" class="film-toggle" aria-label="עצירת הסרטון">${i.pause}</button></div>`;
  };

  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${esc(title)}</title><meta name="description" content="${esc(description)}">${head}
<link rel="preload" href="/fonts/miriam-libre-700.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/sites/secular-one-400.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/assistant-hebrew.woff2" as="font" type="font/woff2" crossorigin>
<script>{const d=document,r=d.documentElement;r.classList.add('bare');window.dress=l=>{l.onload=null;const go=()=>{l.media='all';r.classList.remove('bare');const at=/^#[\\w-]+$/.test(location.hash)&&d.querySelector(location.hash);at&&at.scrollIntoView();dispatchEvent(new Event('dressed'))};const soon=()=>location.hash.length>1&&!location.hash.includes('=')?go():(window.requestIdleCallback||setTimeout)(go,{timeout:1500});d.readyState==='complete'?soon():addEventListener('load',()=>setTimeout(soon,350))}}</script><link rel="stylesheet" href="/h/${hash}/home.css"><link rel="stylesheet" href="/h/${hash}/rest.css" media="print" onload="dress(this)">
<script>if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('still')</script>
${[...first, 'blank.js', 'plates.js', 'rope.js', 'logo.js'].map(f => `<link rel="modulepreload" fetchpriority="low" href="/h/${hash}/${f}">`).join('')}<script type="module" src="/h/${hash}/home.js"></script><noscript><link rel="stylesheet" href="/h/${hash}/rest.css"><link rel="stylesheet" href="/h/${hash}/plain.css"></noscript></head>
<body class="lw">
<a class="skip" href="#offer">דלגו לתוכן</a>
<header class="top at-hero is-asking" id="top-bar">
  <a class="mark" href="/" aria-label="LA webs, לעמוד הבית">LA<span>webs</span></a>
  <nav aria-label="ניווט ראשי"><a href="#offer">מה אפשר לבנות</a><a href="#work">עבודות</a><a href="#contact">בואו נדבר</a></nav>
  <button type="button" class="sound" aria-pressed="false" aria-label="להפעיל צליל">${i.sound}</button>
  <a class="btn" href="${wa}" ${newTab} data-wa aria-label="שיחה בוואטסאפ, נפתח בחלון חדש">${i.chat} וואטסאפ</a>
</header>
<button type="button" class="sound-float" aria-label="לכבות צליל" hidden>${i.sound}</button>
<main id="main">

<section class="act" aria-labelledby="hero-title"><div class="theatre is-hall is-intro" data-ask="1" style="${sizes}">
  <canvas class="silk silk-back" aria-hidden="true"></canvas>
  <i class="glow" aria-hidden="true"></i>
  <div class="frame"><div class="site" aria-label="סקיצת האתר" inert></div>
    <i class="edge" aria-hidden="true"></i></div><script>{const f=document.currentScript.previousElementSibling,d=document.documentElement,W=d.clientWidth,S=innerHeight,h=S-64,s=W<900,t=s?112:160,b=s?46:66,k=Math.min((S-t-b)/h,s?(W-24)/W:.62),y=s?t:t+Math.max(0,(S-t-b-h*k)/2);if(!d.classList.contains('still'))f.style.cssText='width:'+W+'px;height:'+h+'px;transform:translate('+(W-W*k)/2+'px,'+y+'px) scale('+k+');--r:'+(s?24:18)/k+'px'}</script>
  <div class="intro"><h1 id="hero-title"><span class="i-what">בניית אתרים, <span>אוטומציה עסקית ומערכות</span></span> <span class="i-for">לחזון שלכם.</span></h1>
    <button type="button" class="go-on" aria-label="בואו נעשה לכם את זה">${i.down}</button></div>
  <div class="logo" aria-hidden="true">${logoSvg('tall', 'logo-tall')}${logoSvg('wide', 'logo-wide')}</div>
  <canvas class="rope" aria-hidden="true"></canvas>
  <div class="blank" inert><h2 class="do">בואו נעשה לכם את זה.</h2>${plateHtml('auto')}
    <form class="label" autocomplete="off" onsubmit="return false"><i class="line" aria-hidden="true"></i>
      <div class="asked ask-name"><label for="biz">${WORDS.name}</label><input id="biz" type="text" name="biz" maxlength="28" placeholder=" " enterkeyhint="next" spellcheck="false"></div>
      <button type="button" class="rename"><span class="sr">שם העסק: <b data-sign></b>. </span><span>לשנות</span></button>
      <div class="asked ask-field"><label for="trade">${WORDS.field}</label><input id="trade" type="text" role="combobox" aria-expanded="false" aria-controls="trade-list" aria-autocomplete="list" enterkeyhint="go" spellcheck="false"><ul id="trade-list" role="listbox" aria-label="תחומים" hidden></ul></div>
      <i class="pen" aria-hidden="true"></i>
      <button class="next" type="submit" aria-label="להמשיך">${i.fore}</button>
    </form></div>
  <div class="hall" aria-hidden="true"></div>
  <canvas class="silk silk-front" aria-hidden="true"></canvas>
  <div class="opening">
    <p class="h-big">החזון שלכם כבר כאן.</p>
    <button type="button" class="anew">שם אחר</button>
    <button type="button" class="dive" aria-label="להיכנס לאתר"></button>
    <p class="steps"><span>גוללים לעיצוב הבא</span><b aria-hidden="true">${'<i></i>'.repeat(6)}</b></p>
  </div>
  <div class="tools"><p>סקיצה עבור <b data-biz>${esc(list[0].demo)}</b></p>
    <label class="sr" for="tools-field">תחום</label><select id="tools-field">${list.map(f => `<option value="${f.id}">${f.label}</option>`).join('')}</select>
    <div class="tools-design" role="group" aria-label="עיצוב"><button type="button" data-step="-1" aria-label="העיצוב הקודם">${i.prev}</button><p aria-live="polite"><b class="tools-look">מקורי</b> <span class="tools-count">1/6</span></p><button type="button" class="tools-more" data-step="1" aria-label="עיצוב אחר"><span class="at-desk">עיצוב אחר</span>${i.next}</button></div>
    <div class="tools-tones" role="group" aria-label="צבעים">${[0, 1, 2].map(n => `<button type="button" data-tone="${n}" aria-pressed="${!n}" aria-label="צבעוניות ${n + 1}"></button>`).join('')}</div>
    <button type="button" class="tools-name">שם אחר</button><p class="tools-hint">${i.down} <span class="at-desk">גללו, זה הופך לטלפון</span></p></div>
  <div class="show" data-step="customer">
    <div class="show-step" data-step="customer"><h2 data-say="customer">עכשיו תזמינו אצל עצמכם.</h2><div class="show-split"><div><p>שלחו הזמנה מהטלפון, ותראו איפה היא נוחתת.</p><button type="button" class="btn btn-white show-order">לפתוח הזמנה</button></div><aside class="scan" aria-live="polite" hidden><div class="scan-code"></div><p class="scan-words"><b></b><span></span></p></aside></div></div>
    <div class="show-step" data-step="owner"><h2 data-say="owner">הגיע. עכשיו אתם בעלי העסק.</h2><p>נשאר רק לאשר.</p></div>
    <div class="show-step" data-step="done"><h2 data-say="done">ההודעה ללקוח יצאה לבד.</h2><p>ככה זה יעבוד גם אצלכם.</p></div>
  </div>
  <div class="cord" aria-hidden="true"><i></i></div>
  <div class="board"><div class="board-in" role="region" aria-label="המסך של בעל העסק"></div></div>
  <p class="sr" id="stage-live" aria-live="polite"></p>
</div></section>

${threadSection({ wa, icon: i })}

${offerSection({ wa, icon: i, media })}

${reelSection({ media, film, icon: i })}

<section class="rise contact" aria-labelledby="contact-title"><script>if(!document.documentElement.classList.contains('still'))document.currentScript.parentElement.classList.add('is-live')</script><i id="contact" class="fin-end" aria-hidden="true"></i><div class="fin verse-end">
  <canvas aria-hidden="true"></canvas>
  <div class="fin-see">
    <ul class="fin-tags" role="list" aria-label="מה אנחנו בונים"><li>האתר</li><li>הפרסומת</li><li>החנות</li><li>הלקוחות</li><li>האוטומציות</li></ul>
    <div class="fin-word"><h2 id="contact-title">בואו נדבר.</h2></div>
    <div class="fin-act"><a class="btn fin-go" href="${wa}" ${newTab} data-wa>${i.chat} לכתוב בוואטסאפ</a>
      <p class="fin-say"><b class="rest" hidden>שבת שלום. </b>אנחנו כאן בשבילכם.</p><p>שיחה קצרה על <span data-biz-line>העסק שלכם</span>, בלי עלות.</p>
      <div class="fin-links"><a class="call" href="tel:${studio.tel}"><bdi>${studio.phone}</bdi></a><button type="button" class="share" hidden>${i.link}<span>להעתיק קישור לסקיצה של <b data-biz></b></span></button><a class="leave" href="/cloth/">להשאיר את השם בבד של כולם</a></div></div>
  </div>
</div></section>
</main>
<!--FOOTER-->
</body></html>`;
}

export const homeFooter = studio => `<footer class="foot"><a class="mark" href="/" aria-label="LA webs, לעמוד הבית">LA<span>webs</span></a>
  <nav class="footer-links" aria-label="ניווט בתחתית העמוד"><a href="/services/">השירותים</a><a href="/about/">על הסטודיו</a><a href="/#work">העבודות</a><a href="/cloth/">הבד של כולם</a><a href="https://lawebs.co.il/cv/">כתיבת קורות חיים</a><a href="/privacy/">פרטיות</a><a href="/accessibility/">נגישות</a></nav>
  <p>© ${new Date().getFullYear()} LA webs, לירון עטאר. <a href="tel:${studio.tel}"><bdi>${studio.phone}</bdi></a></p></footer>`;

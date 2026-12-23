// The homepage, as HTML. Copy about real projects lives in work.mjs, the instant sites in sites/, the scenes in *.js.
import { asks } from './work.mjs';
import { reelSection, talkSection } from './show.mjs';
import { offerSection } from './offer.mjs';
import fields from './sites/index.js';

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const i = {
  chat: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.6 3.6c-.6.5-1.4 0-1.4-.7z"/></svg>',
  out: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 17 7 7M7 16V7h9"/></svg>',
  down: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6"/></svg>',
  pause: '<svg class="i i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg><svg class="i i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>',
  sound: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4z"/><path class="wave" d="M15.500 9.200a4 4 0 0 1 0 5.600M18 6.800a7.500 7.500 0 0 1 0 10.400"/><path class="mute" d="m15.500 9.700 4.600 4.600m0-4.600-4.600 4.600"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  link: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.200-1.200"/></svg>',
};
const list = Object.values(fields);
const newTab = 'target="_blank" rel="noopener noreferrer"';

export function homePage({ studio, title, description, head, hash, media }) {
  const wa = esc(studio.whatsapp);
  /** A silent film of the real product in use. It weaves itself in, plays only while visible, and can be paused. */
  const film = (slug, shape, label, { tall = false } = {}) => {
    const m = media[`${slug}-${shape}`];
    if (!m) return '';
    return `<div class="film film-${shape}"><picture>${tall ? `<source media="(max-width:899px)" srcset="/media/${slug}-tall.webp">` : ''}<img src="/media/${slug}-${shape}.webp" width="${m.width}" height="${m.height}" alt="" loading="lazy" decoding="async"></picture><video muted loop playsinline preload="none" data-src="/media/${slug}-${shape}.mp4"${tall ? ` data-tall="/media/${slug}-tall.mp4"` : ''} aria-label="${esc(label)}"></video><button type="button" class="film-toggle" aria-label="עצירת הסרטון">${i.pause}</button></div>`;
  };

  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${esc(title)}</title><meta name="description" content="${esc(description)}">${head}
<link rel="preload" href="/fonts/miriam-libre-700.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/assistant-hebrew.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/h/${hash}/home.css">
<script>if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('still')</script>
<script type="module" src="/h/${hash}/home.js"></script><noscript><link rel="stylesheet" href="/h/${hash}/plain.css"></noscript></head>
<body class="lw">
<a class="skip" href="#offer">דלגו לתוכן</a>
<header class="top" id="top-bar">
  <a class="mark" href="/" aria-label="LA webs, לעמוד הבית">LA<span>webs</span></a>
  <nav aria-label="ניווט ראשי"><a href="#offer">מה אפשר לבנות</a><a href="#work">עבודות</a><a href="#price">מחיר ושאלות</a></nav>
  <button type="button" class="sound" aria-pressed="false" aria-label="להפעיל צליל">${i.sound}<span class="at-desk">עם צליל</span></button>
  <a class="btn" href="${wa}" ${newTab} data-wa aria-label="שיחה בוואטסאפ, נפתח בחלון חדש">${i.chat} וואטסאפ</a>
</header>
<button type="button" class="sound-float" aria-label="לכבות צליל" hidden>${i.sound}</button>
<main id="main">

<section class="act" aria-labelledby="hero-title"><div class="theatre">
  <div class="frame"><div class="site" aria-label="סקיצת האתר"></div></div>
  <canvas class="cloth" aria-hidden="true"></canvas>
  <div class="opening">
    <div class="open-copy">
      <h1 id="hero-title"><span>הצורך שלכם. החזון שלכם.</span><span>היכולת שלנו.</span></h1>
      <p><span class="at-desk">בניית אתרים ומערכות לעסקים. </span>כתבו את שם העסק, ותראו אותו הופך לאתר.</p>
    </div>
    <div class="name-space"><p class="name-plain" aria-hidden="true"></p></div>
    <form class="label" autocomplete="off">
      <div class="label-row"><label class="sr" for="biz">שם העסק</label><input id="biz" type="text" name="biz" maxlength="28" placeholder="שם העסק שלכם" enterkeyhint="go" spellcheck="false"><button class="btn" type="submit">לארוג לי אתר</button></div>
      <fieldset class="chips"><legend class="sr">תחום העסק</legend>${list.map((f, n) => `<label class="chip"><input type="radio" name="field" value="${f.id}"${n ? '' : ' checked'}><span>${f.label}</span></label>`).join('')}</fieldset>
    </form>
  </div>
  <div class="tools"><p>סקיצה עבור <b data-biz>${esc(list[0].demo)}</b></p><label class="sr" for="tools-field">תחום</label><select id="tools-field">${list.map(f => `<option value="${f.id}">${f.label}</option>`).join('')}</select><button type="button" class="tools-name">שם אחר</button><p class="tools-hint">${i.down} <span class="at-desk">גללו, זה הופך לטלפון</span><span class="at-phone">גללו ונזמין</span></p></div>
  <div class="show" data-step="customer">
    <div class="show-step" data-step="customer"><h2 data-say="customer">עכשיו תזמינו אצל עצמכם.</h2><div class="show-split"><div><p>שלחו הזמנה מהטלפון, ותראו איפה היא נוחתת.</p><button type="button" class="btn btn-white show-order">לפתוח הזמנה</button></div><aside class="scan" aria-live="polite" hidden><div class="scan-code"></div><p class="scan-words"><b></b><span></span></p></aside></div></div>
    <div class="show-step" data-step="owner"><h2 data-say="owner">הגיע. עכשיו אתם בעלי העסק.</h2><p>נשאר רק לאשר.</p></div>
    <div class="show-step" data-step="done"><h2 data-say="done">ההודעה ללקוח יצאה לבד.</h2><p>ככה זה יעבוד גם אצלכם.</p></div>
  </div>
  <div class="cord" aria-hidden="true"><i></i></div>
  <div class="board"><div class="board-in" role="region" aria-label="המסך של בעל העסק"></div></div>
  <p class="sr" id="stage-live" aria-live="polite"></p>
</div></section>

${offerSection({ wa, icon: i, media })}

${reelSection({ media, film, icon: i })}

${talkSection({ studio, wa, asks, icon: i })}

<section class="rise contact" id="contact" aria-labelledby="contact-title"><div class="sky">
  <canvas aria-hidden="true"></canvas>
  <div class="verse"><h2>הצורך שלכם.</h2></div>
  <div class="verse"><h2>החזון שלכם.</h2></div>
  <div class="verse verse-end is-on"><h2 id="contact-title">היכולת שלנו.</h2>
    <p><b class="rest" hidden>שבת שלום.</b> <b data-biz-line>העסק שלכם</b> עולה לאוויר. שיחה קצרה, בלי עלות.</p>
    <div class="end-act"><a class="btn" href="${wa}" ${newTab} data-wa>${i.chat} לכתוב בוואטסאפ</a><a class="call" href="tel:${studio.tel}"><span>או בטלפון</span> <bdi>${studio.phone}</bdi></a></div>
    <button type="button" class="share" hidden>${i.link}<span>להעתיק קישור לסקיצה של <b data-biz></b></span></button><a class="leave" href="/cloth/">להשאיר את השם בבד של כולם</a></div>
</div></section>
</main>
<!--FOOTER-->
</body></html>`;
}

export const homeFooter = studio => `<footer class="foot"><a class="mark" href="/" aria-label="LA webs, לעמוד הבית">LA<span>webs</span></a>
  <nav class="footer-links" aria-label="ניווט בתחתית העמוד"><a href="/services/">השירותים</a><a href="/about/">על הסטודיו</a><a href="/#work">העבודות</a><a href="/cloth/">הבד של כולם</a><a href="https://lawebs.co.il/cv/">כתיבת קורות חיים</a><a href="/privacy/">פרטיות</a><a href="/accessibility/">נגישות</a></nav>
  <p>© ${new Date().getFullYear()} LA webs, לירון עטאר. <a href="tel:${studio.tel}"><bdi>${studio.phone}</bdi></a></p></footer>`;

// The two paid landing pages, /lp/ and /lp/short/. They keep their own design (styles.css, app.js) because running
// campaigns point at them. The rest of the site is built from src/home/.
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { projects, studio } from '../src/projects.mjs';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assetVersion = createHash('sha256').update(await readFile(resolve(root, 'src/styles.css'))).update(await readFile(resolve(root, 'src/app.js'))).digest('hex').slice(0, 12);

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const pad = n => String(n).padStart(2, '0');
const arrow = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 18 6 6M6 17V6h11"/></svg>';
const down = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6"/></svg>';
const check = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const phoneIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>';
const arrowOut = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M17 7 7 17M7 7h10v10"/></svg>';
const chat = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.6 3.6c-.6.5-1.4 0-1.4-.7z"/></svg>';
const brand = '<a class="brand" href="/" aria-label="LA webs — לעמוד הבית">LA<span>webs</span><i class="dot" aria-hidden="true"></i></a>';
const vars = p => `--bg:${p.colors.bg};--fg:${p.colors.fg};--accent:${p.colors.accent};--soft:${p.colors.soft}`;
function isLight(hex) { const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 150; }
const tone = p => isLight(p.colors.bg) ? 'row-light' : 'row-dark';

// Colour themes: 'paper' (ivory, charcoal, terracotta), 'cobalt' (cream, black, electric blue), 'night' (deep charcoal,
// hot coral) and 'night-cobalt' (deep charcoal, electric blue). THEME picks the build; ?theme=… previews any of them on
// the live site and sticks for the session, so two directions can be compared on real pages before one is chosen.
export const themes = { studio: '#f7f9fc', paper: '#f7f1e8', cobalt: '#f6f4ee', night: '#121110', 'night-cobalt': '#121110' };
export const theme = themes[process.env.THEME] ? process.env.THEME : 'studio';
const htmlOpen = `<html lang="he" dir="rtl" data-theme="${theme}">`;
const themeSwitch = `<script>(()=>{try{const q=new URLSearchParams(location.search).get('theme'),k='la-theme-studio-20261006',ok=${JSON.stringify(Object.keys(themes))};if(q&&ok.includes(q))sessionStorage.setItem(k,q);const t=sessionStorage.getItem(k);if(t&&ok.includes(t))document.documentElement.dataset.theme=t}catch{}})()</script>`;
function head(title, description, { pathname = '/', image = '/images/la-webs-share-studio-20261006.jpg', themeColor = themes[theme] } = {}) {
  const origin = process.env.SITE_ORIGIN;
  const url = origin ? new URL(pathname, origin).href : null;
  return `<meta name="theme-color" content="${themeColor}">
  <meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="website"><meta property="og:locale" content="he_IL"><meta property="og:site_name" content="LA webs"><meta name="twitter:card" content="summary_large_image">
  ${url ? `<link rel="canonical" href="${escape(url)}"><meta property="og:url" content="${escape(url)}"><meta property="og:image" content="${escape(new URL(image, origin).href)}">${image.endsWith('.jpg') ? '<meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ''}` : '<meta name="robots" content="noindex,nofollow">'}
  <link rel="icon" href="/la-monogram-32-v2.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/la-monogram-192-v2.png" type="image/png" sizes="192x192">
  <link rel="icon" href="/favicon.svg?v=${assetVersion}" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/la-monogram-180-v2.png" sizes="180x180">
  <link rel="preload" href="/fonts/frank-ruhl-libre-hebrew.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/plex-hebrew-400-hebrew.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/styles.css?v=${assetVersion}">
  <script>document.documentElement.classList.add('js')</script>${themeSwitch}
  <script type="module" src="/app.js?v=${assetVersion}"></script>`;
}

// The featured four have their own panel on the homepage; a hero card for one of them scrolls to that panel,
// so the visitor stays in the page's flow. Every other card opens its project page.
const featuredOrder = ['pizza', 'koral', 'pinhas', 'miryam'];
const heroTarget = slug => featuredOrder.includes(slug) ? `#project-${slug}` : `/work/${slug}/`;
const bySlug = Object.fromEntries(projects.map(p => [p.slug, p]));
// How a project runs, in three steps. The sequence is the information, so the numerals stay. Each step acts itself
// out in a small looping scene, one story across the three: a pizzeria writes in, its design paints over the
// wireframe, and the site goes live and gets its first message. The scenes are decorative; the text carries it.
const pizzaShot = cls => `<img class="${cls}" src="/images/pizza-card-20261004-300w.webp" width="300" height="421" alt="" loading="lazy" decoding="async">`;
const scenes = [
  `<div class="scene scene-chat" aria-hidden="true">
    <span class="chat-head"><i class="chat-avatar"><img src="/la-monogram-white.svg" width="20" height="20" alt=""></i><b>LA webs</b><small>זמינים עכשיו</small></span>
    <span class="bubble sent b1">היי, יש לי פיצרייה ברמת גן</span>
    <span class="bubble sent b2">צריך אתר שיביא הזמנות</span>
    <span class="reply"><span class="bubble got typing"><i></i><i></i><i></i></span><span class="bubble got b3">מעולה! נדבר מחר ב-10?</span></span>
  </div>`,
  `<div class="scene scene-build" aria-hidden="true">
    <span class="mini-phone"><span class="wire"><i class="w-bar"></i><i class="w-hero"></i><i class="w-line"></i><i class="w-line short"></i><i class="w-btn"></i></span>${pizzaShot('paint')}<i class="scan"></i></span>
    <span class="token t-colors"><i style="background:#141614"></i><i style="background:#d2321f"></i><i style="background:#f4e6c8"></i></span>
    <span class="token t-type"><b>אבג</b><small>Heebo</small></span>
  </div>`,
  `<div class="scene scene-live" aria-hidden="true">
    <i class="live-glow"></i>
    <span class="mini-phone">${pizzaShot('shot-live')}</span>
    <span class="live-pill"><i></i>באוויר</span>
    <span class="live-chip c1">${check}מהיר</span>
    <span class="live-chip c2">${check}מוכן לגוגל</span>
    <span class="toast"><i class="toast-icon">${chat}</i><span><b>הודעה חדשה</b><small>היי, אפשר משלוח לרמת גן?</small></span></span>
  </div>`,
];
const steps = [
  { title: 'שיחה אחת.', text: 'מספרים לנו על העסק, על הלקוחות ועל מה שחשוב לכם. משם כבר ברור מה האתר צריך לעשות.' },
  { title: 'עיצוב ובנייה.', text: 'עיצוב שנבנה סביב העסק שלכם ופיתוח מאפס, בלי תבניות. רואים את האתר מתקדם לאורך כל הדרך.' },
  { title: 'עולים לאוויר.', text: 'האתר עולה מהיר, מוכן לטלפון ולגוגל. ואנחנו נשארים זמינים גם אחרי ההשקה.' },
].map((step, i) => ({ ...step, scene: scenes[i] }));
const included = [
  ['עיצוב אישי מאפס', 'בלי תבניות. כל פרט נבנה סביב העסק שלכם.'],
  ['מושלם בטלפון', 'מתוכנן קודם למסך הקטן, שם רוב הלקוחות יפגשו אותו.'],
  ['מהיר ומוכן לגוגל', 'נטען מהר, עם מבנה נקי שגוגל מבין.'],
  ['וואטסאפ וחיוג בלחיצה', 'הדרך הקצרה מלקוח מתעניין לשיחה איתכם.'],
  ['דומיין, אחסון ואבטחה', 'אנחנו מעלים לאוויר ודואגים לכל השאר.'],
  ['ליווי אחרי ההשקה', 'שינויים ועדכונים כשהעסק צריך.'],
];
// What every site ships with, assembled on a phone as the list is read: each item checks itself off and adds its part
// to a real site we built (Miryam Zelig): the design opens out of a skeleton, the page fits, a load bar runs, the
// contact bar rises, the address capsule drops in and a support notification arrives. Complete, the phone grows a
// little and browses the whole site by itself. Decorative; the list carries it.
const lock = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/></svg>';
const statusIcons = '<svg viewBox="0 0 54 12" aria-hidden="true"><rect x="0" y="7" width="3" height="5" rx="1"/><rect x="5" y="5" width="3" height="7" rx="1"/><rect x="10" y="2.5" width="3" height="9.5" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/><path d="M27.5 3.2a8.6 8.6 0 0 1 11 0l-1.3 1.4a6.6 6.6 0 0 0-8.4 0zM29.9 5.8a5.2 5.2 0 0 1 6.2 0L33 9.4z"/><rect x="42" y="1.5" width="10" height="9" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.1"/><rect x="43.6" y="3.1" width="6.8" height="5.8" rx="1.3"/></svg>';
const includedPhone = `<div class="inc-stage" aria-hidden="true">
    <div class="inc-phone">
      <span class="inc-screen">
        <span class="inc-skeleton"><i class="sk-logo"></i><i class="sk-hero"></i><i class="sk-line"></i><i class="sk-line short"></i></span>
        <span class="inc-page"><img src="/images/miryam-mobile-full.webp" width="585" height="7819" alt="" loading="lazy" decoding="async"></span>
        <span class="inc-status"><b>9:41</b>${statusIcons}</span>
        <span class="inc-island"></span>
        <span class="inc-load"></span>
        <span class="inc-url">${lock}<bdi>miryamzelig.co.il</bdi></span>
        <span class="inc-actions"><i class="wa">${chat} וואטסאפ</i><i class="call">${phoneIcon} חיוג</i></span>
        <span class="inc-toast"><i class="inc-app"><img src="/la-monogram-white.svg" width="16" height="16" alt="" loading="lazy"></i><span><b>LA webs <small>עכשיו</small></b><span>עדכנו את הגלריה באתר ✓</span></span></span>
      </span>
    </div>
    <span class="inc-chip"><b>G</b>מוכן לגוגל</span>
  </div>`;
const processSection = `<section class="process" id="process" aria-labelledby="process-title"><div class="wrap">
  <h2 id="process-title" class="display reveal">מרעיון<br>לאתר באוויר<span class="period">.</span></h2>
  <ol class="steps" role="list">${steps.map((x, i) => `<li class="step reveal" style="--s:${i}">${x.scene}<span class="step-n" aria-hidden="true">${i + 1}<i></i></span><h3 class="display">${x.title}</h3><p>${x.text}</p></li>`).join('')}</ol>
  <div class="included">
    <h3 class="display included-title reveal">ובכל אתר שיוצא מאיתנו<span class="period">:</span></h3>
    <ul class="included-list" role="list">${included.map(([title, text]) => `<li class="reveal"><i class="inc-check" aria-hidden="true">${check}</i><strong>${title}</strong><span>${text}</span></li>`).join('')}</ul>
    ${includedPhone}
  </div>
</div></section>`;

export const questions = [
  ['כמה זמן לוקח לבנות אתר?', 'אתר תדמית עולה בדרך כלל תוך שבועות ספורים. מערכות כמו הזמנות או הרשמה לוקחות קצת יותר, ולוח הזמנים נקבע כבר בשיחה הראשונה.'],
  ['כמה זה עולה?', `${studio.priceFrom ? `אתר תדמית מתחיל ב-${studio.priceFrom} ₪. ` : ''}המחיר הסופי תלוי במה שהעסק צריך: מספר העמודים, מערכות כמו הזמנות או הרשמה, ותוכן. מקבלים הצעה מסודרת לפני שמתחילים, בלי הפתעות בדרך.`],
  ['מה קורה אחרי שאני שולח הודעה?', 'חוזרים אליכם באותו יום לשיחת היכרות קצרה, ואחריה מקבלים הצעה מסודרת. בלי עלות ובלי התחייבות.'],
  ['צריך להכין תוכן ותמונות?', 'לא חובה. מספיק לספר על העסק: את הטקסטים כותבים יחד, ואפשר לעבוד עם התמונות שיש לכם.'],
  ['האתר ייראה טוב בטלפון?', 'כל אתר מתוכנן קודם לטלפון, כי שם רוב הלקוחות שלכם יפגשו אותו. ואז גם למחשב, כמובן.'],
  ['אפשר לשנות דברים אחרי שהאתר עולה?', 'כן. אנחנו זמינים לעדכונים, לתוספות ולשינויים גם אחרי ההשקה, כדי שהאתר יגדל יחד עם העסק.'],
  ['מה עם דומיין, אחסון וגוגל?', 'אנחנו דואגים להכול: דומיין, אחסון, תעודת אבטחה והעלאה לאוויר. האתר נבנה מהיר ונקי, כדי שגוגל יבין אותו ולקוחות ימצאו אתכם.'],
];
const plus = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const faqFor = list => `<section class="faq" id="faq" aria-labelledby="faq-title"><div class="wrap faq-grid">
  <h2 id="faq-title" class="display reveal">שאלות<br>שחוזרות<span class="period">.</span></h2>
  <div class="faq-list">${list.map(([q, a]) => `<details class="qa reveal"><summary><span>${q}</span>${plus}</summary><p>${a}</p></details>`).join('')}</div>
</div></section>`;
const faq = faqFor(questions);
// The short landing page keeps the five questions a visitor asks before writing; hosting and later changes stay on the site.
const faqShort = faqFor(questions.filter(([q]) => !q.startsWith('אפשר לשנות') && !q.startsWith('מה עם דומיין')));

// Compact process for the short landing page: the three steps as lines and the included list without the phone.
const processCompact = `<section class="process process-compact" id="process" aria-labelledby="process-title"><div class="wrap">
  <h2 id="process-title" class="display reveal">מרעיון<br>לאתר באוויר<span class="period">.</span></h2>
  <ol class="steps steps-compact" role="list">${steps.map((x, i) => `<li class="step reveal" style="--s:${i}"><span class="step-n" aria-hidden="true">${i + 1}<i></i></span><h3 class="display">${x.title}</h3><p>${x.text}</p></li>`).join('')}</ol>
  <div class="included included-compact">
    <h3 class="display included-title reveal">ובכל אתר שיוצא מאיתנו<span class="period">:</span></h3>
    <ul class="included-list" role="list">${included.map(([title, text]) => `<li class="reveal"><i class="inc-check" aria-hidden="true">${check}</i><strong>${title}</strong><span>${text}</span></li>`).join('')}</ul>
  </div>
</div></section>`;

const contact = `<section class="contact" id="contact" aria-labelledby="contact-title"><div class="wrap">
  <div class="contact-copy">
  <h2 id="contact-title" class="display reveal">בואו נבנה<br>את האתר שלכם<span class="period">.</span></h2>
  <p class="contact-note reveal">שיחת היכרות קצרה, בלי עלות ובלי התחייבות.</p>
  </div>
  <div class="contact-actions reveal">
    <a class="pill pill-light" href="${escape(studio.whatsapp)}" target="_blank" rel="noopener noreferrer" aria-label="לשיחה בוואטסאפ — נפתח בחלון חדש">${chat} נדבר בוואטסאפ</a>
    <a class="phone-link" href="tel:${studio.tel}"><span>או בטלפון</span><bdi class="display">${studio.phone}</bdi></a>
  </div>
</div></section>`;

/* ---------- Ads landing page (/lp/) ----------
   One goal (a conversation), no navigation leaks, headline matched to the ad group through ?t=, and a short form
   that writes the WhatsApp message for the visitor. Not indexed: it exists for paid traffic.
   /lp/short/ is the same page cut for a test against it: every project shown once (on phones the dealt deck under
   the headline is the work, with the four names under it linking to the live sites, and the separate works section
   is hidden), the process as three lines, the included list without the phone, five questions, and on phones the
   page ends in the form (no contact block). Google Ads can split traffic between the two final URLs. */
const lpNeeds = ['אתר תדמית', 'מערכת הזמנות', 'הרשמה לאירועים', 'קטלוג או חנות', 'עוד לא בטוח/ה'];
const lpVariants = {
  tadmit: { lines: ['בניית אתר תדמית', 'שנראה כמו העסק שלך'], need: 'אתר תדמית' },
  hazmanot: { lines: ['מערכת הזמנות אונליין', 'לעסק שלך'], need: 'מערכת הזמנות' },
  events: { lines: ['אתר והרשמה לאירועים', 'הכול במקום אחד'], need: 'הרשמה לאירועים' },
  catalog: { lines: ['קטלוג דיגיטלי', 'שעושה סדר במוצרים'], need: 'קטלוג או חנות' },
};
const lpDefault = { lines: ['אתר שנבנה לעסק שלך', 'ומביא אליו פניות'], need: lpNeeds[0] };
// Google Ads: set GOOGLE_ADS_ID (AW-…) and GOOGLE_ADS_LEAD (AW-…/label) when building to load the tag and report leads.
function adsTag() {
  return '<script src="/ads-config.js"></script><script src="/ads-tracking.js" defer></script>';
}

// The lead form, written as a WhatsApp conversation: the studio asks one thing at a time and each answer becomes a
// sent bubble, ending with the ready message and the send button. app.js runs the conversation; without it (or with
// reduced motion) every question shows at once and it is an ordinary form. Desktop shows it beside the hero; phones
// show it after the work and the process, once there is proof.
const send = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>';
const leadForm = (id, title = 'ספרו לנו על העסק') => `
      <form class="lead" id="${id}" action="https://wa.me/${studio.tel.replace('+', '')}" method="get" target="_blank" aria-labelledby="${id}-title">
        <h2 id="${id}-title" class="lead-title display">${title}<span class="period">.</span></h2>
        <div class="lead-chat">
          <div class="lead-chat-head" aria-hidden="true"><i class="chat-avatar"><img src="/la-monogram-white.svg" width="20" height="20" alt=""></i><b>LA webs</b><small>שיחת היכרות</small></div>
          <div class="lead-step">
            <label class="lead-q" for="${id}-n">היי, כאן LA webs. איך קוראים לך?</label>
            <span class="lead-a"><input id="${id}-n" name="n" autocomplete="name" required maxlength="60" placeholder="השם שלך" enterkeyhint="next"><button class="lead-next" type="button" aria-label="המשך">${send}</button></span>
          </div>
          <div class="lead-step">
            <label class="lead-q" for="${id}-b">נעים מאוד<span data-echo></span>! מה העסק ומה הוא עושה?</label>
            <span class="lead-a"><input id="${id}-b" name="b" required maxlength="80" placeholder="למשל: פיצרייה ברמת גן" enterkeyhint="next"><button class="lead-next" type="button" aria-label="המשך">${send}</button></span>
          </div>
          <fieldset class="lead-step" aria-labelledby="${id}-w">
            <p class="lead-q" id="${id}-w">ומה צריך?</p>
            <span class="lead-chips">${lpNeeds.map(need => `<label class="chip"><input type="radio" name="w" value="${need}"${need === lpDefault.need ? ' checked' : ''}><span>${need}</span></label>`).join('')}</span>
          </fieldset>
          <div class="lead-step lead-end">
            <p class="lead-q">מעולה! ההודעה מוכנה. שולחים, וממשיכים בוואטסאפ:</p>
            <p class="lead-bubble">היי LA webs, אשמח לשמוע על ${lpDefault.need} לעסק שלי.</p>
          </div>
          <span class="lead-typing" aria-hidden="true" hidden><i></i><i></i><i></i></span>
        </div>
        <input type="hidden" name="text" value="היי LA webs, אשמח לשמוע על אתר לעסק שלי.">
        <button class="pill pill-cta lead-submit" type="submit">${chat} שליחה בוואטסאפ</button>
        <p class="lead-note">ההודעה נפתחת אצלכם בוואטסאפ, ואתם שולחים. שיחת היכרות קצרה, בלי עלות ובלי התחייבות.</p>
      </form>`;

export function landingPage({ short = false } = {}) {
  const title = 'בניית אתר לעסק — עיצוב אישי, מושלם בטלפון | LA webs';
  const description = 'אתרי תדמית, מערכות הזמנה וקטלוגים בעיצוב אישי, שנבנים מאפס ונראים מושלם בטלפון. שיחת היכרות קצרה, בלי עלות ובלי התחייבות.';
  const wa = escape(studio.whatsapp);
  const proof = featuredOrder.map(slug => bySlug[slug]);
  const body = `
  <header class="lp-header wrap">
    <span class="brand" aria-label="LA webs">LA<span>webs</span><i class="dot" aria-hidden="true"></i></span>
    <a class="lp-call" href="tel:${studio.tel}">${phoneIcon}<bdi>${studio.phone}</bdi></a>
  </header>
  <main id="main">
    <section class="lp-hero" aria-labelledby="lp-title"><div class="wrap lp-hero-grid">
      <div class="lp-copy hero-copy">
        <h1 id="lp-title" class="display brand-headline"><span data-l1>${lpDefault.lines[0]}</span><span><span data-l2>${lpDefault.lines[1]}</span><span class="period">.</span></span></h1>
        <p class="lede">עיצוב ופיתוח מאפס, בלי תבניות. שיחת היכרות קצרה, בלי עלות.</p>
        <ul class="lp-points" role="list"><li>${check}עיצוב אישי, סביב העסק שלכם</li><li>${check}מהיר, מושלם בטלפון ומוכן לגוגל</li>${studio.priceFrom ? `<li>${check}אתר תדמית החל מ-${escape(studio.priceFrom)} ₪</li>` : `<li>${check}וואטסאפ וחיוג בלחיצה אחת</li>`}</ul>
        <div class="hero-actions"><a class="pill pill-cta" href="${wa}" target="_blank" rel="noopener noreferrer" aria-label="לשיחה בוואטסאפ — נפתח בחלון חדש">${chat} נדבר בוואטסאפ</a><a class="text-link" href="tel:${studio.tel}">או חייגו <bdi>${studio.phone}</bdi></a></div>
      </div>
      <div class="lead-deck">
      ${proof.map((p, i) => `<span class="deck-card" aria-hidden="true" style="${vars(p)};--d:${i};--r:${[-15, -6, 6, 15][i]}deg"><img src="/images/${p.slug}-card-20261004-300w.webp" width="300" height="421" alt="" decoding="async" fetchpriority="high"></span>`).join('')}
      ${leadForm('lead')}
      <a class="pill pill-cta lp-deck-cta" href="#lead-m">ספרו לנו על העסק ${down}</a>
      </div>
      ${short ? `<ul class="deck-names" role="list" aria-label="האתרים שבקלפים">${proof.map(p => `<li><a href="${p.url}" target="_blank" rel="noopener noreferrer" aria-label="לאתר של ${escape(p.hebrew)} — נפתח בחלון חדש">${escape(p.hebrew)} ${arrowOut}</a></li>`).join('')}</ul>` : ''}
      <script>(() => { const v = ${JSON.stringify(lpVariants)}[new URLSearchParams(location.search).get('t')]; if (!v) return;
        document.querySelector('[data-l1]').textContent = v.lines[0]; document.querySelector('[data-l2]').textContent = v.lines[1]; })();</script>
    </div></section>
    <section class="lp-work" aria-labelledby="lp-work-title"><div class="wrap">
      <h2 id="lp-work-title" class="display reveal">עבודות אמיתיות<span class="period">.</span><br>באוויר עכשיו<span class="period">.</span></h2>
      <ul class="lp-cards" role="list" tabindex="0" aria-label="עבודות נבחרות (אפשר לגלול הצידה)">${proof.map(p => `<li class="lp-card reveal" style="${vars(p)}"><span class="lp-shot"><img src="/images/${p.slug}-card-20261004.webp" width="585" height="820" alt="מסך הפתיחה של ${escape(p.hebrew)} בטלפון" loading="lazy" decoding="async"></span><span class="lp-card-copy"><strong>${escape(p.hebrew)}</strong><span>${escape(p.kicker)}</span><a class="lp-card-link" href="${p.url}" target="_blank" rel="noopener noreferrer" aria-label="לאתר של ${escape(p.hebrew)} — נפתח בחלון חדש">לאתר ${arrowOut}</a></span></li>`).join('')}</ul>
    </div></section>
    ${short ? processCompact : processSection}
    ${short ? faqShort : ''}
    <section class="lp-lead-m" aria-label="טופס פנייה"><div class="wrap">${leadForm('lead-m', 'הבא בתור: העסק שלך')}</div></section>
    <script>(() => { const v = ${JSON.stringify(lpVariants)}[new URLSearchParams(location.search).get('t')]; if (!v) return; // both forms exist now
      document.querySelectorAll('form.lead input[name="w"]').forEach(i => { if (i.value === v.need) i.checked = true; }); })();</script>
    ${short ? '' : faq}
    ${contact}
  </main>
  <footer class="lp-footer wrap"><span>© ${new Date().getFullYear()} LA webs</span><span class="legal-links"><a href="/privacy/">מדיניות פרטיות</a><a href="/accessibility/">הצהרת נגישות</a></span><a href="/">לאתר הסטודיו ולכל העבודות</a></footer>
  <nav class="lp-bar" aria-label="יצירת קשר מהירה"><a href="${wa}" target="_blank" rel="noopener noreferrer">${chat} וואטסאפ</a><a href="tel:${studio.tel}">${phoneIcon} חיוג</a></nav>`;
  return `<!doctype html>${htmlOpen}<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta name="robots" content="noindex,follow">${head(title, description, { pathname: short ? '/lp/short/' : '/lp/' })}${adsTag()}</head><body class="lp${short ? ' lp-short' : ''}"><a class="skip-link" href="#main">דלגו לתוכן</a>${body}</body></html>`;
}

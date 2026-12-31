// Every page except the homepage and the paid landing pages: project pages, services, about, legal, 404.
// Same type, same scarlet, same films as the homepage, with no show to sit through.
import { projects } from '../projects.mjs';
import { services, projectSearchTitles, projectService } from '../seo-content.mjs';
import { clients, products, stage } from './work.mjs';
import { homeFooter } from './page.mjs';

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const newTab = 'target="_blank" rel="noopener noreferrer"';
const chat = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.6 3.6c-.6.5-1.4 0-1.4-.7z"/></svg>';
const out = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 17 7 7M7 16V7h9"/></svg>';
const plus = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const pause = '<svg class="i i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg><svg class="i i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>';

/** The project pages: the checked homepage facts first, then the longer notes from projects.mjs where they exist. */
const told = [...clients, ...products];
export const cases = told.map(t => ({ ...projects.find(p => p.slug === t.slug), ...t }))
  .concat(projects.filter(p => !told.some(t => t.slug === p.slug)).map(p => ({ ...p, name: p.hebrew, tag: 'מיזם של הסטודיו', line: p.headline, text: p.description })));
/** The same pages in the order of the homepage: the new sites first. */
const rank = p => (stage.findIndex(x => x.slug === p.slug) + 1) || 99;
const inOrder = [...cases].sort((a, b) => rank(a) - rank(b));
export const caseService = p => services.find(s => s.slug === (projectService[p.slug] || 'web-apps'));

export function createInner({ studio, hash, media, head }) {
  const wa = esc(studio.whatsapp);
  const shell = ({ title, description, body, path, image }) => `<!doctype html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${esc(title)}</title><meta name="description" content="${esc(description)}">${head(title, description, { pathname: path, image })}
<link rel="preload" href="/fonts/miriam-libre-700.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/h/${hash}/home.css"><link rel="stylesheet" href="/h/${hash}/rest.css"><link rel="stylesheet" href="/h/${hash}/inner.css">
<script>if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('still')</script><script type="module" src="/h/${hash}/inner.js"></script></head>
<body class="lw inner"><a class="skip" href="#main">דלגו לתוכן</a>
<header class="top is-solid" id="top-bar"><a class="mark" href="/" aria-label="LA webs, לעמוד הבית">LA<span>webs</span></a><nav aria-label="ניווט ראשי"><a href="/#work">עבודות</a><a href="/#offer">מה אפשר לבנות</a><a href="/#contact">בואו נדבר</a></nav><a class="btn" href="${wa}" ${newTab} aria-label="שיחה בוואטסאפ, נפתח בחלון חדש">${chat} וואטסאפ</a></header>
<main id="main">${body}</main>
<section class="contact ask" aria-labelledby="ask-title"><h2 id="ask-title">בואו נראה איך זה נראה אצלכם.</h2><p>כתבו את שם העסק בעמוד הבית ותקבלו סקיצה חיה תוך שניות. או פשוט ספרו לנו עליו.</p><div class="end-act"><a class="btn btn-white" href="/">לבנות לי אתר</a><a class="call" href="${wa}" ${newTab}>נדבר על הפרויקט שלכם</a></div></section>
${homeFooter(studio)}</body></html>`;

  const film = (slug, shape, label) => {
    const m = media[`${slug}-${shape}`];
    return m ? `<div class="film film-${shape}"><img src="/media/${slug}-${shape}.webp" width="${m.width}" height="${m.height}" alt="" loading="lazy" decoding="async"><video muted loop playsinline preload="none" data-src="/media/${slug}-${shape}.mp4" aria-label="${esc(label)}"></video><button type="button" class="film-toggle" aria-label="עצירת הסרטון">${pause}</button></div>` : '';
  };
  const crumbs = parts => `<nav class="crumbs" aria-label="מיקום באתר">${parts.map(([n, p], i) => `${i ? '<span aria-hidden="true">/</span>' : ''}${p ? `<a href="${p}">${n}</a>` : `<span aria-current="page">${n}</span>`}`).join('')}</nav>`;
  const qa = list => `<div class="qa">${list.map(([q, a]) => `<details><summary><span>${q}</span>${plus}</summary><p>${a}</p></details>`).join('')}</div>`;

  function casePage(p) {
    const wide = film(p.slug, 'wide', `${p.name}: שימוש במחשב`), tall = film(p.slug, 'tall', `${p.name}: שימוש בטלפון`);
    const shots = !wide && !tall && !p.scope ? '' : wide || tall ? `<div class="case-films${wide && tall ? '' : ' is-one'}">${wide}${tall}</div>` : `<div class="case-films is-one"><img src="/images/${p.slug}-desktop-20261004.webp" width="1440" height="1000" alt="עמוד הבית של ${esc(p.name)}" loading="lazy" decoding="async"></div>`;
    const svc = caseService(p), next = cases[(cases.findIndex(x => x.slug === p.slug) + 1) % cases.length];
    const notes = p.points ? `<dl class="facts">${p.points.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>` : `<p class="big">${p.text}</p>${p.idea ? `<h2>הרעיון</h2><p>${p.idea}</p>` : ''}${p.build ? `<h2>מה נבנה</h2><p>${p.build}</p>` : ''}`;
    const ask = `https://wa.me/${studio.tel.replace('+', '')}?text=${encodeURIComponent(`היי לירון, ראיתי את ${p.name} באתר שלכם ואשמח לדבר על משהו כזה לעסק שלי.`)}`;
    return shell({ path: `/work/${p.slug}/`, title: projectSearchTitles[p.slug] || `${p.name}: ${p.line || p.kind} | LA webs`, description: `${p.name}, ${p.tag}. ${p.line ? `${p.line} ` : ''}${p.text || p.points.map(x => x[0]).join(', ')}`.slice(0, 220), image: wide ? `/media/${p.slug}-wide.webp` : p.scope ? `/images/${p.slug}-desktop-20261004.webp` : undefined,
      body: `<article class="case"${p.light ? ` style="--l1:${p.light[0]};--l2:${p.light[1]}"` : ''}><header class="page-head">${crumbs([['בית', '/'], ['עבודות', '/#work'], [p.name, null]])}<h1>${esc(p.name)}</h1><p class="line">${p.line || p.kind}</p><p class="whose">${p.tag}</p><div class="end-act"><a class="btn" href="${p.url}" ${newTab}>לאתר החי ${out}</a><a class="call" href="${esc(ask)}" ${newTab}>רוצים משהו כזה?</a></div></header>
      ${shots}<div class="prose">${notes}<p>השירות המתאים: <a href="/services/${svc.slug}/">${esc(svc.name)}</a>. הפרויקט הבא: <a href="/work/${next.slug}/">${esc(next.name)}</a>.</p></div></article>` });
  }

  const serviceRows = `<ul class="rows" role="list">${services.map(s => `<li><h3><a href="/services/${s.slug}/">${esc(s.name)}</a></h3><p>${esc(s.intro)}</p></li>`).join('')}</ul>`;
  const servicePage = s => shell({ path: `/services/${s.slug}/`, title: s.title, description: s.description, body: `<article><header class="page-head">${crumbs([['בית', '/'], ['שירותים', '/services/'], [esc(s.name), null]])}<h1>${esc(s.name)}</h1><p class="big">${esc(s.intro)}</p></header>
    <div class="prose"><h2>למי זה מתאים?</h2><p>${esc(s.fit)}</p>${s.sections.map(([h, t]) => `<h2>${esc(h)}</h2><p>${esc(t)}</p>`).join('')}
    <h2>כבר בנינו</h2><p>${s.examples.map(slug => cases.find(c => c.slug === slug)).filter(Boolean).map(c => `<a href="/work/${c.slug}/">${esc(c.name)}</a>: ${esc(c.line || c.kind)}`).join('<br>')}</p>
    <h2>לפני שמתחילים</h2>${qa(s.questions.map(x => x.map(esc)))}</div></article>` });
  const hubPage = (title, description) => shell({ path: '/services/', title, description, body: `<header class="page-head">${crumbs([['בית', '/'], ['שירותים', null]])}<h1>מה צריך לבנות?</h1><p class="big">אתר שמציג את העסק, קטלוג שעושה סדר במוצרים או מערכת שמפשטת תהליך עבודה. מתחילים במה שצריך לקרות, ואחר כך בעיצוב ובפיתוח.</p></header>${serviceRows}
    <div class="prose"><h2>לא בטוחים מה מתאים?</h2><p>ספרו לנו על הפעילות ועל מי שישתמש באתר. בשיחה מגדירים את המסלול המרכזי: להכיר את העסק, לבחור מוצר, להירשם או לנהל מידע. אפשר להתחיל בגרסה ממוקדת ולהרחיב אותה בהמשך.</p></div>` });
  const aboutPage = (title, description) => shell({ path: '/about/', title, description, body: `<header class="page-head">${crumbs([['בית', '/'], ['על הסטודיו', null]])}<h1>לירון עטאר, מאחורי LA webs</h1><p class="big">אני מאפיין, מעצב ומפתח אתרים, חנויות ומערכות. אדם אחד שמכיר את כל הפרויקט, מהשיחה הראשונה ועד השרת.</p></header>
    <div class="prose"><h2>העבודות הן נקודת ההיכרות</h2><p>בתיק העבודות יש אתרים של לקוחות לצד מוצרים שבניתי בעצמי: חנות עם עורך עיצוב, מערכת הרשמה, כלי PDF שעובד בדפדפן ומשחק תלת־ממד. את כולם אפשר לפתוח ולבדוק.</p>
    <h2>מגדירים את הצורך לפני המסכים</h2><p>מתחילים בהיכרות עם העסק, הלקוחות והתהליך שצריך לעבוד. אחר כך מסכימים על היקף, תוכן וחיבורים, כדי שכל החלטה בעיצוב ובפיתוח תשרת את המטרה.</p>
    <h2>בודקים גם את הפרטים הקטנים</h2><p>קריאות בעברית, שימוש בטלפון ודרך ברורה ליצירת קשר הם חלק מהמוצר. במערכת עם הרשמה או תשלום מגדירים גם מה קורה כשמשהו משתבש.</p>
    <p>או בטלפון <a href="tel:${studio.tel}"><bdi>${studio.phone}</bdi></a></p><h2 id="works">כל העבודות</h2></div>
    <ul class="rows works" role="list">${inOrder.map(p => `<li><h3><a href="/work/${p.slug}/">${esc(p.name)}</a></h3><p>${esc(p.brief || p.line || p.kind)} <span class="whose">${esc(p.tag)}</span></p></li>`).join('')}</ul>` });
  const legalPage = l => shell({ path: `/${l.path}/`, title: l.title, description: l.description, body: `<header class="page-head"><h1>${l.h1}</h1><p class="whose">עודכן: ${l.updated}</p></header><div class="prose">${l.sections.map(([h, ps]) => `<h2>${h}</h2>${ps.map(p => `<p>${p}</p>`).join('')}`).join('')}</div>` });
  const notFound = () => shell({ path: '/404.html', title: 'העמוד לא נמצא | LA webs', description: 'העמוד שחיפשתם לא נמצא. אפשר לחזור לעבודות של LA webs.', body: '<header class="page-head"><h1>החוט הזה נקרע.</h1><p class="big">העמוד שחיפשתם לא נמצא. העבודות עדיין כאן.</p><div class="end-act"><a class="btn" href="/#work">לעבודות</a></div></header>' });
  return { casePage, servicePage, hubPage, aboutPage, legalPage, notFound };
}

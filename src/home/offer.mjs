// "Want an ad? Here is yours." Five full-screen scenes. Each asks one question and answers it with the thing itself,
// already running and dressed in the visitor's business. offer.js runs them, wall.js weaves one over the next.
// The order builds up: a surprise, money, control, free time, and then anything at all. The bot is a wink at the end
// of the questions (show.mjs), not a scene. Names, sums and conversations are samples.

const newTab = 'target="_blank" rel="noopener noreferrer"';

/** What flashes by in the last scene: [word, film]. Only films that exist are used. */
const anything = [['משחק', 'shay'], ['אתר מתנה', 'bestpresent'], ['מערכת הזמנות', 'pizza'], ['עורך מסמכים', 'pdf'], ['שירות שלם', 'alenu'], ['אפליקציה', 'seder']];

export function offerSection({ wa, icon, media }) {
  const ask = (id, question, want, words = '') => `<header class="ask-line"><h2 id="n-${id}">${question}</h2>${words}<a class="btn" href="${wa}" ${newTab} data-wa data-want="${want}" aria-label="רוצים ${want}? לשיחה בוואטסאפ, נפתח בחלון חדש">רוצים כזה</a></header>`;
  const pipeline = [['פנייה חדשה', [['נועה לוי', 1200], ['משפחת ברקת', 3400], ['אורית דגן', 900]]], ['בשיחה', [['דניאל כהן', 850]]], ['בעבודה', [['סטודיו גל', 4200]]], ['שולם', [['רותם שגיא', 2100]]]];
  const chain = [['ליד חדש מהאתר', 'נועה, 2 דקות אחרי חצות'], ['נכנסת למערכת', 'כרטיס לקוח נפתח'], ['וואטסאפ יוצא', '״קיבלנו, חוזרים מחר ב־9״'], ['פגישה ביומן', 'מחר, 09:00'], ['הצעת מחיר נשלחת', 'עם קישור לתשלום']];
  const flashes = anything.filter(([, slug]) => media[`${slug}-wide`]);
  const stop = what => `<button type="button" class="film-toggle" aria-label="עצירת ${what}">${icon.pause}</button>`;

  return `<section class="wall needs" id="offer" aria-label="מה אפשר לבנות לכם" style="--scenes:5"><div class="wall-stage">
  <article class="scene n-ad" aria-labelledby="n-ad"><div class="ad" aria-hidden="true"></div>${ask('ad', 'רוצים פרסומת?', 'פרסומת')}${stop('הפרסומת')}<button type="button" class="keep"><i aria-hidden="true"></i>${icon.down}<span>לשמור את הסרטון</span></button></article>
  <article class="scene n-sell" aria-labelledby="n-sell">${ask('sell', 'רוצים למכור?', 'חנות אונליין')}
    <div class="sell"><p class="till"><span>נכנס היום</span><output aria-live="off">0</output><b>₪</b></p><ul class="drops" role="list" aria-label="מכירות לדוגמה"></ul><button type="button" class="again">עוד אחת</button></div></article>
  <article class="scene n-crm" aria-labelledby="n-crm">${ask('crm', 'צריכים CRM?', 'CRM')}
    <div class="crm"><div class="crm-cols">${pipeline.map(([stage, people]) => `<div class="col"><h3>${stage} <span>${people.length}</span></h3><ul role="list" data-name="${stage}">${people.map(([who, sum]) => `<li data-sum="${sum}" data-who="${who}"><button type="button" aria-label="${who}: ${stage}. להעביר לשלב הבא"><b>${who}</b><small>${sum.toLocaleString('en-US')} ₪</small></button></li>`).join('')}</ul></div>`).join('')}</div>
      <p class="crm-sum"><span>נכנס החודש</span><output>2,100</output><b>₪</b></p></div></article>
  <article class="scene n-auto" aria-labelledby="n-auto">${ask('auto', 'צריכים אוטומציה?', 'אוטומציה')}
    <div class="auto"><svg class="yarn" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true"><path class="yarn-rest" d="M980 90C880 90 880 330 780 330S680 90 590 90 490 330 400 330 300 90 210 90 110 330 20 330"/><path class="yarn-run" pathLength="100" d="M980 90C880 90 880 330 780 330S680 90 590 90 490 330 400 330 300 90 210 90 110 330 20 330"/></svg>
      <ol role="list">${chain.map(([t, d], n) => `<li style="--n:${n}"><i aria-hidden="true">${icon.check}</i><b>${t}</b><span>${d}</span></li>`).join('')}</ol>
      <button type="button" class="again">עוד לקוח נכנס</button></div></article>
  <article class="scene n-any" aria-labelledby="n-any"><div class="flash" aria-hidden="true">${flashes.map(([word, slug], n) => `<div class="${n ? '' : 'is-on'}" data-word="${word}"><picture>${media[`${slug}-tall`] ? `<source media="(max-width:899px)" srcset="/media/${slug}-tall.webp">` : ''}<img src="/media/${slug}-wide.webp" width="${media[`${slug}-wide`].width}" height="${media[`${slug}-wide`].height}" alt="" loading="lazy" decoding="async"></picture><video muted loop playsinline preload="none" data-src="/media/${slug}-wide.mp4"${media[`${slug}-tall`] ? ` data-tall="/media/${slug}-tall.mp4"` : ''}></video></div>`).join('')}</div>
    ${ask('any', 'משהו אחר?', 'משהו אחר', `<p class="word" aria-hidden="true">${flashes[0]?.[0] || ''}</p>`)}${stop('הסרטונים')}</article>
</div></section>`;
}

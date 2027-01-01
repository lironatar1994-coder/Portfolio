// What a business can hand over, each shown at full size: five capabilities in the visitor's own field and name, the morning
// report, and two systems that run at the studio every day (Desk and Server Monitor, after the real screens, with made-up
// names). Each is a place on the thread (thread.js): a title, one line, a drawing, and one thing that lands there.
// Names, sums, hours and counts are samples.
import { ads } from './ads.js';
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = n => `${n.toLocaleString('en-US')} ₪`;

// ask and say: what a customer writes, and what the bot answers. news: what the business tells all its customers at once.
// meet: what is put in the diary. sums: what customers pay.
export const words = {
  food: { ask: 'אפשר מגש ל־12 איש לשישי?', say: 'בשמחה. מוכן בשישי ב־10:00. לשמור לך?', news: 'היום יצא מהתנור לחם חדש.', meet: 'האיסוף', sums: [280, 32, 46, 190, 64] },
  build: { ask: 'כמה עולה לשפץ מטבח?', say: 'תלוי בגודל. אפשר לקבוע מדידה. מתי נוח לך?', news: 'נפתח יומן המדידות לחודש הבא.', meet: 'המדידה', sums: [9500, 2400, 12800, 3600, 6200] },
  beauty: { ask: 'יש תור לתספורת ביום חמישי?', say: 'יש. ב־12:00 או ב־16:30. מה מתאים?', news: 'נפתחו תורים לשבוע הבא.', meet: 'התור', sums: [220, 140, 380, 290, 160] },
  shop: { ask: 'אפשר לחרוט שם על הכוס?', say: 'כן, עד 12 אותיות. איזה שם לחרוט?', news: 'סדרה חדשה הגיעה לחנות.', meet: 'המשלוח', sums: [89, 270, 165, 210, 420] },
  auto: { ask: 'נדלקה לי נורה אדומה. אפשר לנסוע?', say: 'עדיף לא. אפשר להגיע אלינו עוד היום?', news: 'נפתח היומן לטיפולי החורף.', meet: 'הכניסה למוסך', sums: [690, 480, 1280, 550, 320] },
  fit: { ask: 'יש אימון ניסיון למתחילים?', say: 'יש, ביום שלישי ב־19:30. לשמור לך מקום?', news: 'נפתחה קבוצת בוקר חדשה.', meet: 'האימון', sums: [390, 65, 550, 75, 390] },
  stay: { ask: 'פנוי אצלכם בסוף השבוע?', say: 'משישי עד ראשון פנוי. לשמור לכם?', news: 'נפתחו לילות חדשים לאביב.', meet: 'ההגעה', sums: [1900, 850, 1150, 990, 1700] },
  estate: { ask: 'הדירה עם הגינה עוד פנויה?', say: 'כן. אפשר לבוא לראות מחר ב־17:00?', news: 'דירה חדשה עלתה היום.', meet: 'הביקור', sums: [1200, 7800, 3400, 1200, 5600] },
  law: { ask: 'אפשר לבדוק לי חוזה שכירות?', say: 'כן. מחר ב־11:00 פנוי. לקבוע לך פגישה?', news: 'המשרד פתוח גם ביום שישי.', meet: 'הפגישה', sums: [450, 1200, 900, 450, 2600] },
  clinic: { ask: 'יש תור פנוי השבוע?', say: 'יש. רביעי ב־10:15 או חמישי ב־17:00?', news: 'נפתחו תורים לשבוע הבא.', meet: 'התור', sums: [320, 260, 240, 320, 150] },
  service: { ask: 'יש לי נזילה מתחת לכיור.', say: 'אפשר להגיע היום ב־14:00. מתאים לך?', news: 'מגיעים גם ביום שישי.', meet: 'הביקור', sums: [450, 380, 520, 1900, 290] },
  events: { ask: 'ה־12 ביוני פנוי אצלכם?', say: 'התאריך עוד פנוי. לקבוע לכם סיור?', news: 'נפתח יומן הקיץ.', meet: 'הסיור', sums: [4800, 2600, 9500, 1950, 3200] },
};
export const names = ['נועה', 'דניאל', 'מירב', 'איתי', 'רותם', 'שירה', 'אבי', 'מיכל', 'גיא', 'תמר', 'יואב', 'ליאת'];

const ticks = '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="m1 6.500 4 4 8-9M9 9l1.500 1.500 8-9"/></svg>';

/** title: one or two lines. line: the one short line under it. thing(words, name, field): [kind, html]. */
export const automations = [
  { id: 'bot', title: ['בוט משלכם.'], line: 'עונה לכולם, באותו רגע.', thing: (w, biz) => ['chat', `<p class="ch-ask">${w.ask}</p><p class="ch-say"><b>${biz}</b><span>${w.say}</span><i aria-hidden="true"><u></u><u></u><u></u></i></p>`] },
  { id: 'send', title: ['הודעות', 'ללקוחות.'], line: 'כותבים פעם אחת.', thing: (w, biz) => ['out', `<p>שלום, כאן ${biz}. ${w.news}</p>`] },
  { id: 'mail', title: ['מיילים', 'ללקוחות.'], line: 'בעיצוב של העסק.', thing: (w, biz, f) => ['mail', `<img src="/images/gen/${f}-hero-480.webp" width="480" height="320" alt="" loading="lazy" decoding="async"><b>${biz}</b><p>${w.news}</p><span>${ads[f].go}</span>`] },
  { id: 'remind', title: ['תזכורות.'], line: 'כל לקוח ביום שלו.', thing: (w, biz) => ['out', `<p><b class="rm-who">נועה</b>, ${w.meet} מחר ב־<b class="rm-at">10:00</b>. נתראה, ${biz}.</p>`] },
  { id: 'pay', title: ['תשלומים.'], line: 'קישור נשלח, קבלה יוצאת.', thing: w => ['total', `<small>שולם היום</small><strong><output aria-live="off">${w.sums.reduce((a, b) => a + b, 0).toLocaleString('en-US')}</output> ₪</strong>`] },
  { id: 'morning', title: ['דוח כל בוקר.'], line: 'כל מה שקרה, במבט אחד.', thing: (w, biz) => ['sum', `<p>בוקר טוב, ${biz}.</p><ul role="list"><li><strong>12</strong>פניות</li><li><strong>7</strong>ביומן</li><li><strong>${money(w.sums[0] + w.sums[1])}</strong>נכנסו</li></ul>`] },
  // Desk's Today screen: what needs a hand, from every business it is connected to.
  { id: 'desk', title: ['הכול', 'במסך אחד.'], line: 'Desk, המערכת שלנו.', thing: () => ['desk', `<div class="dk-rail"><b><i></i>Desk</b><span class="is-on">היום<em>4</em></span><span>וואטסאפ<em>1</em></span><span>לקוחות</span><span>עבודה</span><span>כסף</span></div>
    <div class="dk-main"><h4>היום</h4><ul role="list">${[['נב', 'נועה בר', 'מסמך הגיע', 'לפתוח'], ['אט', 'אורי טל', 'הודעת וואטסאפ', 'לשיחה'], ['פה', 'פיצה הדקל', 'הזמנה ממתינה', 'לאשר'], ['מל', 'מאיה לב', 'תשלום לבדיקה', 'לבדוק']].map(([k, who, what, act]) => `<li><i>${k}</i><div><b>${who}</b><small>${what}</small></div><u>${act}</u></li>`).join('')}</ul></div>`] },
  // Server Monitor checks every service from inside and from outside, and sends an alert after two failures in a row.
  { id: 'monitor', title: ['מישהו שומר,', 'גם בלילה.'], line: 'Server Monitor, המערכת שלנו.', thing: () => ['watch', '<i aria-hidden="true"></i><div><b>גלריית דנה</b><p><span class="wa-ok">תקין</span><span class="wa-down">לא זמין, נשלחה התראה</span><span class="wa-up">חזר לפעול</span></p></div><time>03:00</time>'] },
];

export const wordsOf = field => words[field] || words.food;
/** The thing of automation n for a business: [kind, html]. */
export const thingOf = (n, { name = '', field = 'food' } = {}) => automations[n].thing(wordsOf(field), esc(name || 'העסק שלכם'), words[field] ? field : 'food');

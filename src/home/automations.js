// Five automations a small business asks for, told in the words of the visitor's own field, and two that really run at the
// studio every day (Desk and Server Monitor, drawn after the real screens, with made-up names). Each one is a place on the
// thread (thread.js): a title of two beats, an hour, a drawing the thread makes, and the things that land there.
// Names, sums and hours are samples.
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = n => `${n.toLocaleString('en-US')} ₪`;

// job and price: what is billed. ask: how a customer opens. meet: what is put in the diary.
const words = {
  food: { job: 'מגש אירוח', price: 280, ask: 'אפשר מגש ל־12 איש לשישי?', meet: 'איסוף', praise: 'הכול נגמר תוך עשר דקות.' },
  build: { job: 'מקדמה, מטבח', price: 9500, ask: 'כמה עולה לשפץ מטבח?', meet: 'מדידה', praise: 'נקי, מסודר ובזמן.' },
  beauty: { job: 'תספורת ופן', price: 220, ask: 'יש תור לתספורת ביום חמישי?', meet: 'תור', praise: 'יצאתי אחרת לגמרי.' },
  shop: { job: 'סט צלחות', price: 270, ask: 'אפשר לחרוט שם על הכוס?', meet: 'משלוח', praise: 'יפה עוד יותר במציאות.' },
  auto: { job: 'טיפול ושמן', price: 690, ask: 'נדלקה לי נורה אדומה. אפשר לנסוע?', meet: 'כניסה למוסך', praise: 'הסבירו הכול לפני שנגעו.' },
  fit: { job: 'מנוי חודשי', price: 390, ask: 'יש אימון ניסיון למתחילים?', meet: 'אימון', praise: 'סוף סוף אימון שנשארים בו.' },
  stay: { job: 'סוף שבוע', price: 1900, ask: 'פנוי אצלכם בסוף השבוע?', meet: 'הגעה', praise: 'שקט שלא היה לנו מזמן.' },
  estate: { job: 'הערכת שווי', price: 1200, ask: 'הדירה עם הגינה עוד פנויה?', meet: 'ביקור בנכס', praise: 'ענו על כל שאלה.' },
  law: { job: 'פגישת ייעוץ', price: 450, ask: 'צריך לבדוק חוזה שכירות. מתי אפשר?', meet: 'פגישה', praise: 'הסבר ברור, במילים פשוטות.' },
  clinic: { job: 'בדיקה ראשונה', price: 320, ask: 'יש תור פנוי השבוע?', meet: 'תור', praise: 'הקשיבו לי באמת.' },
  service: { job: 'תיקון נזילה', price: 450, ask: 'יש לי נזילה מתחת לכיור.', meet: 'ביקור', praise: 'הגיעו, תיקנו, ניקו.' },
  events: { job: 'מקדמה לאירוע', price: 4800, ask: 'ה־12 ביוני פנוי אצלכם?', meet: 'פגישה', praise: 'כולם שאלו מי עשה את זה.' },
};

const ticks = '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="m1 6.500 4 4 8-9M9 9l1.500 1.500 8-9"/></svg>';
const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.200 3 6.500 7.100.9-5.200 4.900 1.300 7L12 18.100l-6.200 3.400 1.300-7L1.900 9.600 9 8.700z"/></svg>';
const said = (who, text, at) => ['in', `<b>${who}</b><p>${text}</p><small>${at}</small>`];
const sent = (text, at, action = '') => ['out', `<p>${text}</p><small>${at} ${ticks}</small>${action ? `<span>${action}</span>` : ''}`];

/** title: two beats. draws: what the thread makes there. things(words, name): [kind, html], in the order they land. */
export const automations = [
  { id: 'lead', hour: '00:02', title: ['חצות.', 'התשובה יצאה.'], things: (w, biz) => [
    said('נועה', w.ask, '00:02'), sent(`היי נועה, כאן ${biz}. קיבלנו, ונחזור אלייך בבוקר.`, '00:02')] },
  { id: 'move', hour: '10:07', title: ['לקוח מזיז.', 'היומן זז.'], things: w => [
    said('דניאל', 'אפשר להזיז לחמישי?', '10:07'), ['slot', `<b>חמישי</b><strong>15:30</strong><p>${w.meet}, דניאל</p><del>מחר 16:30</del>`]] },
  { id: 'bill', hour: 'יום 11', title: ['שכחו לשלם?', 'יצאה תזכורת.'], things: (w, biz) => [
    sent(`היי רותם, כאן ${biz}. החשבונית עוד פתוחה.`, '10:00', 'לתשלום'), ['bill', `<b>קבלה 877</b><p>${w.job}</p><strong>${money(w.price)}</strong><em>שולם</em>`]] },
  { id: 'review', hour: '18:41', title: ['סיימתם.', 'נשאל איך היה.'], things: (w, biz) => [
    sent(`תודה מירב! איך היה אצל ${biz}?`, '18:30'), ['stars', `<div role="img" aria-label="חמישה כוכבים">${star.repeat(5)}</div><p>״${w.praise}״</p><small>מירב, 18:41</small>`]] },
  { id: 'morning', hour: '07:00', title: ['שבע בבוקר.', 'הכול בהודעה אחת.'], things: (w, biz) => [
    ['sum', `<p>בוקר טוב, ${biz}.</p><ul role="list"><li><strong>3</strong>פניות</li><li><strong>5</strong>ביומן</li><li><strong>${money(w.price)}</strong>נכנסו</li></ul><small>07:00 ${ticks}</small>`]] },
  // Desk's Today screen: what needs a hand, from every business it is connected to.
  { id: 'desk', hour: 'היום', own: 'Desk, המערכת שלנו', title: ['מסך אחד.', 'לכל העסקים.'], things: () => [
    ['desk', `<div class="dk-rail"><b><i></i>Desk</b><span class="is-on">היום<em>4</em></span><span>וואטסאפ<em>1</em></span><span>לקוחות</span><span>עבודה</span><span>כסף</span></div>
    <div class="dk-main"><h4>היום</h4><p><span>4 לטיפול</span><span>2 פניות חדשות</span></p><ul role="list">${[['נב', 'נועה בר', 'מעברי דירה', 'מסמך הגיע', 'לפתוח'], ['אט', 'אורי טל', 'קורות חיים', 'הודעת וואטסאפ', 'לשיחה'], ['פה', 'פיצה הדקל', 'פיצריות', '2 הזמנות ממתינות', 'לאשר'], ['מל', 'מאיה לב', 'אתרי לקוחות', 'תשלום לבדיקה', 'לבדוק']].map(([k, who, from, what, act]) => `<li><i>${k}</i><div><b>${who}</b><small>${from}</small></div><span>${what}</span><u>${act}</u></li>`).join('')}</ul></div>`]] },
  // Server Monitor checks every service from inside and from outside, and sends an alert after two failures in a row.
  { id: 'monitor', hour: '03:00', own: 'Server Monitor, המערכת שלנו', title: ['אתר נפל.', 'הגיעה התראה.'], things: () => [
    ['monitor', `<h4>זמינות ומהירות</h4><ul role="list"><li class="mo-head"><span>שירות</span><span>7 ימים</span><span>תגובה</span></li>${[['גלריית דנה', '99.98%', '310 ms'], ['פיצה הדקל', '100%', '240 ms'], ['מרפאת אורן', '100%', '190 ms'], ['חנות הספרים', '99.99%', '280 ms']].map(([name, week, ms], i) => `<li${i ? '' : ' class="mo-it"'}><b><i></i>${name}</b><span dir="ltr">${week}</span><span dir="ltr">${i ? ms : `<q>${ms}</q><em>לא זמין</em>`}</span></li>`).join('')}</ul>`],
    ['push', '<b>לא זמין</b><p>גלריית דנה, מאז 03:00</p>'], ['push is-good', '<b>חזר לפעול</b><p>גלריית דנה, 03:12</p>']] },
];

/** The things of automation n for a business: [[kind, html], ...]. */
export const thingsOf = (n, { name = '', field = 'food' } = {}) => automations[n].things(words[field] || words.food, esc(name || 'העסק שלכם'));

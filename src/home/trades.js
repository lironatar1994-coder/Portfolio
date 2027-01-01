// "מה התחום?": every trade a visitor may type, and the field whose sites suit it. The search forgives a missing letter,
// a final letter, quotes and the word "ה" in front, in Hebrew and in English.
import own from './trade-data.js';
const trades = {
  food: ['סופר', 'סופרמרקט', 'מרכול', 'מכולת', 'ירקות ופירות', 'ירקן', 'מאפייה', 'קונדיטוריה', 'בית קפה', 'מסעדה', 'פיצרייה', 'פיצה', 'המבורגר', 'פלאפל', 'חומוסייה', 'סושי', 'גלידרייה', 'קייטרינג', 'שף פרטי', 'עוגות מעוצבות', 'אוכל ביתי', 'מעדנייה', 'קצבייה', 'פירות וירקות', 'שוקולד', 'יין', 'food truck', 'bakery', 'restaurant', 'cafe'],
  beauty: ['קעקועים', 'קעקוע', 'טאטו', 'פירסינג', 'מספרה', 'ברבר', 'קוסמטיקה', 'קוסמטיקאית', 'מניקור ופדיקור', 'לק ג׳ל', 'בניית ציפורניים', 'איפור', 'מאפרת', 'ריסים וגבות', 'הסרת שיער', 'ספא', 'עיסוי', 'טיפולי פנים', 'איפור קבוע', 'תסרוקות כלה', 'hair salon', 'barber', 'nails'],
  build: ['חלונות', 'קבלן שיפוצים', 'שיפוצים', 'קבלן', 'נגר', 'נגרייה', 'מטבחים', 'רצף', 'צבעי', 'גבס', 'איטום', 'אלומיניום', 'פרגולות', 'מסגרייה', 'עיצוב פנים', 'הום סטיילינג', 'בריכות', 'חיפוי אבן', 'renovation', 'carpenter', 'interior design'],
  shop: ['חנות', 'חנות אונליין', 'בוטיק', 'אופנה', 'בגדי ילדים', 'נעליים', 'תכשיטים', 'קרמיקה', 'מתנות', 'כלי בית', 'רהיטים', 'ספרים', 'צעצועים', 'יודאיקה', 'נרות וסבונים', 'חיות מחמד', 'אופטיקה', 'אלקטרוניקה', 'דפוס', 'מותג', 'jewelry', 'fashion', 'online store'],
  auto: ['מוסך', 'רכב', 'מכירת רכבים', 'סוכנות רכב', 'השכרת רכב', 'צמיגים', 'פנצ׳ריה', 'פחחות וצבע', 'פחח', 'חשמלאי רכב', 'שטיפת רכב', 'דיטיילינג', 'אופנועים', 'אופניים חשמליים', 'גרר', 'טסט', 'garage', 'car dealer'],
  fit: ['חדר כושר', 'מאמן כושר', 'מאמנת כושר', 'פילאטיס', 'יוגה', 'קרוספיט', 'סטודיו לריקוד', 'אומנויות לחימה', 'קרב מגע', 'ג׳ודו', 'אגרוף', 'שחייה', 'ריצה', 'טניס', 'סטודיו', 'gym', 'personal trainer', 'yoga', 'pilates'],
  stay: ['חוות סוסים', 'סוסים', 'צימר', 'בקתה', 'מלון', 'מלון בוטיק', 'דירת נופש', 'וילה להשכרה', 'אכסניה', 'גלמפינג', 'קמפינג', 'אירוח כפרי', 'סוויטה', 'טיולים', 'מדריך טיולים', 'חווה', 'hotel', 'airbnb', 'villa'],
  estate: ['נדל״ן', 'תיווך', 'מתווך', 'משרד תיווך', 'יזמות נדל״ן', 'ניהול נכסים', 'השכרת דירות', 'דירות למכירה', 'פרויקט מגורים', 'משרדים להשכרה', 'ועד בית', 'real estate', 'realtor'],
  law: ['עורך דין', 'עורכת דין', 'משרד עורכי דין', 'נוטריון', 'גישור', 'רואה חשבון', 'הנהלת חשבונות', 'יועץ מס', 'יועץ משכנתאות', 'ביטוח', 'פנסיה', 'יועץ עסקי', 'שמאי', 'אדריכל', 'מהנדס', 'משאבי אנוש', 'תרגום', 'הייטק', 'חברת תוכנה', 'שיווק', 'גרפיקאי', 'lawyer', 'accountant', 'consultant', 'startup'],
  clinic: ['קליניקה', 'רופא', 'רופא שיניים', 'מרפאת שיניים', 'אורתודונט', 'פיזיותרפיה', 'פסיכולוג', 'פסיכולוגית', 'מטפל זוגי', 'מטפלת רגשית', 'דיקור סיני', 'אוסטאופת', 'כירופרקט', 'רפלקסולוגיה', 'דיאטנית', 'תזונה', 'קלינאית תקשורת', 'ריפוי בעיסוק', 'וטרינר', 'רפואה משלימה', 'גן ילדים', 'מורה פרטי', 'חוגים', 'dentist', 'clinic', 'therapist', 'vet'],
  service: ['תיקון מחשבים', 'אינסטלטור', 'חשמלאי', 'מנעולן', 'טכנאי מזגנים', 'מיזוג אוויר', 'דודי שמש', 'הנדימן', 'ניקיון', 'חברת ניקיון', 'ניקוי ספות', 'הדברה', 'מדביר', 'הובלות', 'טכנאי מחשבים', 'תיקון טלפונים', 'גינון', 'גנן', 'שליחויות', 'מוניות', 'מצלמות אבטחה', 'plumber', 'electrician', 'cleaning', 'movers'],
  events: ['אולם אירועים', 'גן אירועים', 'הפקת אירועים', 'צלם', 'צלמת', 'צילום אירועים', 'צילום חתונות', 'די ג׳יי', 'להקה', 'זמר', 'מוזיקאי', 'קוסם', 'הפעלות לילדים', 'שמלות כלה', 'פרחים', 'חנות פרחים', 'עיצוב אירועים', 'בלונים', 'הזמנות לאירועים', 'photographer', 'dj', 'flowers', 'wedding'],
};
const LAST = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
const plain = text => text.toLowerCase().replace(/["'׳״`.,־-]/g, '').replace(/[ךםןףץ]/g, c => LAST[c]).replace(/\s+/g, ' ').trim();
// Trades with a site of their own come first; the twelve fields catch the rest.
const mine = own.flatMap(t => [t.label, ...t.words].map(name => ({ field: t.id, base: t.base, name, key: plain(name) }))), taken = new Set(mine.map(t => t.key));
const all = [...mine, ...Object.entries(trades).flatMap(([field, names]) => names.map(name => ({ field, base: field, name, key: plain(name) }))).filter(t => !taken.has(t.key))];
/** A trade that is written out in a business name: "פיצה רומא" is a pizzeria, "מספרת דנה" a hairdresser and "פרחי חן"
 * a florist. The longest words first. "ספר" alone may be a book as well as a barber, so it says nothing. */
const forms = w => [w, w.replace(/^ה(?=.{3})/, '')].flatMap(x => [x, x.replace(/ת$/, 'ה'), x.replace(/י$/, 'ימ')]);
export function tradeIn(name) {
  const w = plain(name).split(' ');
  for (let n = Math.min(3, w.length); n; n--) for (let i = 0; i + n <= w.length; i++) for (const key of forms(w.slice(i, i + n).join(' '))) {
    const hit = (key.length > 2 || key === 'שפ') && key !== 'ספר' && mine.find(t => t.key === key); if (hit) return { name: hit.name, field: hit.field };
  }
  return null;
}
/** One letter wrong, missing or extra. */
function close(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, slips = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++slips > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } }
  return slips + (a.length - i) + (b.length - j) <= 1;
}
/** findTrades('וטרינ') -> [{ name, field }], best first. sites: the instant sites, whose own word lists
 * catch the rest; without them only real trades are returned. */
export function findTrades(text, sites, limit = 6) {
  const q = plain(text), bare = q.replace(/^ה(?=.{3})/, '');
  if (q.length < 2) return [];
  const score = ({ key }) => key === q || key === bare ? 0 : key.startsWith(bare) ? 1 : key.split(' ').some(w => w.startsWith(bare)) ? 2 : key.includes(bare) ? 3 : bare.length > 3 && key.split(' ').some(w => close(w, bare) || (w.length > bare.length && close(w.slice(0, bare.length), bare))) ? 4 : bare.split(' ').some(w => w.length > 3 && key.split(' ').some(k => k.startsWith(w.slice(0, -1)))) ? 5 : 9;
  const found = all.map(t => ({ ...t, at: score(t) })).filter(t => t.at < 9).sort((a, b) => a.at - b.at || a.key.length - b.key.length);
  if (found.length && found[0].at < 2) found.splice(0, found.length, ...found.filter(t => t.at < 3));      // a real answer needs no guesses beside it
  if (!found.length && sites) for (const f of Object.values(sites)) if (f.match?.test(text)) found.push({ field: f.id, name: text.trim() });
  const seen = new Set();                                             // one line for each trade: the word that fits best
  return found.filter(t => t.field === (t.base || t.field) || !seen.has(t.field) && seen.add(t.field)).slice(0, limit).map(({ name, field, base = field }) => ({ name, field, base }));
}

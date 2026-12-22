// Clinics and therapy: a day as a string of beads. Small dots are taken, the big round ones are free and can be pressed.
// The photo is the largest bead, the next free appointment is the apricot one.
import { nextDays } from '../site-core.js';

// Advance widths of Varela Round in hundredths of an em, for fitting the name exactly (see heading).
const widths = Object.fromEntries([...'אבגדהוזחטיךכלםמןנסעףפץצקרשת ׳״\'"-־.&'].map((c, i) => [c, [66, 64, 41, 59, 66, 27, 42, 68, 70, 26, 53, 57, 54, 69, 69, 27, 35, 66, 57, 61, 63, 53, 61, 63, 56, 78, 70, 26, 19, 31, 22, 41, 41, 33, 26, 73][i]]));

// The empty edge each letter carries on its right, so the first letter lines up with the margin.
const edges = Object.fromEntries([...'אבגדהוזחטיךכלםמןנסעףפץצקרשת'].map((c, i) => [c, [6, 3, 9, 5, 8, 9, 3, 8, 7, 8, 8, 6, 5, 8, 8, 9, 8, 5, 7, 6, 5, 4, 6, 8, 8, 8, 8][i]]));
const plain = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/**
 * The name as a heading that fits any box. --w1..--w4 hold the width in em of its widest line when it is set in one to four
 * lines, and the CSS takes whichever is largest at the current size. Short words (של, ד״ר, &) stay with the word after them.
 */
function heading(escaped) {
  const parts = escaped.trim().split(/\s+/).reduce((out, word) => {
    const last = out[out.length - 1];
    if (last && /^(.{1,2}|.*["״].*)$/.test(plain(last)) && plain(last + word).length < 11) out[out.length - 1] = `${last}\u00a0${word}`;
    else out.push(word);
    return out;
  }, []);
  const ems = parts.map(w => [...plain(w).replace(/\u00a0/g, ' ')].reduce((sum, c) => sum + (widths[c] ?? (/[A-Z]/.test(c) ? 76 : 62)), 0) / 100);
  const best = (from, lines) => {
    let line = 0, out = Infinity;
    for (let i = from; i < ems.length; i++) {
      line += ems[i] + (i > from ? .26 : 0);
      out = Math.min(out, i === ems.length - 1 ? line : lines > 1 ? Math.max(line, best(i + 1, lines - 1)) : Infinity);
    }
    return out;
  };
  return `<h2 style="${[1, 2, 3, 4].map(n => `--w${n}:${(best(0, n) * 1.02).toFixed(2)}`).join(';')};--edge:${((edges[escaped[0]] ?? 5) / 100).toFixed(2)};--drop:${/[ךןףץקgjpqy,]/.test(plain(escaped)) ? 0 : -.09}">${parts.join(' ')}</h2>`;
}

const item = (name, note, minutes) => ({ name, note, tag: `${minutes} דק׳` });
// The same design speaks the practice the name gives away. Anything else is a general clinic.
const practices = [
  { is: /שיני|אורתודונט|דנטל|\bdent/i, ask: 'מה עושים הפעם?', say: 'לפני כל צעד אומרים לכם מה קורה, וכמה זמן זה ייקח.', items: [
    item('בדיקה וצילום', 'רואים מה המצב ומה דחוף', 30), item('ניקוי אצל שיננית', 'אבנית, ליטוש והדרכה', 40),
    item('סתימה', 'באלחוש מקומי', 45), item('כואב עכשיו', 'מתחילים ממה שמציק', 20)] },
  { is: /וטרינר|חיות|\bvet/i, ask: 'מה שלום החיה?', say: 'גם למי שרועד בדלת יש אצלנו סבלנות.', items: [
    item('בדיקה כללית', 'כלבים, חתולים וארנבים', 30), item('חיסון שנתי', 'כולל רישום בפנקס', 15),
    item('לא מרגיש טוב', 'מתארים לנו, ואנחנו נערכים', 30), item('ניקוי שיניים', 'מתחילים בבדיקה', 20)] },
  { is: /פיזיו|אוסטאופת|כירופרקט|שיקום|דיקור|רפלקסולוג|physio/i, ask: 'במה נתחיל?', say: 'מבינים מה כואב, ובונים יחד את הדרך לחזור לזוז.', items: [
    item('אבחון ראשון', 'מה כואב, ממתי ומה כבר ניסיתם', 45), item('המשך טיפול', 'ממשיכים מאיפה שעצרנו', 30),
    item('גב וצוואר', 'טיפול ותרגילים לבית', 45), item('אחרי ניתוח', 'בתיאום עם הרופא שלכם', 45)] },
  { is: /פסיכו|פסיכי|זוגי|רגשי|נפש|מיני|psych|counsel/i, ask: 'איזו פגישה מתאימה?', say: 'חדר שקט ושעה שהיא רק שלכם.', items: [
    item('פגישת היכרות', 'בודקים שנוח לכם איתנו', 50), item('טיפול אישי', 'שעה קבועה, כל שבוע', 50),
    item('טיפול זוגי', 'שניכם, ומישהו שמקשיב לשני הצדדים', 60), item('הדרכת הורים', 'אפשר לבוא בלי הילדים', 50)] },
  { is: /(?:)/, ask: 'למה באים?', say: 'בוחרים שעה שנוחה לכם, ואנחנו מפנים זמן להקשיב.', items: [
    item('בדיקה ראשונה', 'מכירים, שומעים ובודקים', 30), item('המשך טיפול', 'ממשיכים מאיפה שעצרנו', 20),
    item('תור לילדים', 'בקצב שלהם, ואתם בחדר', 30), item('ייעוץ בטלפון', 'כשלא חייבים להגיע', 15)] },
];

// Three days from morning to evening: a dot is a taken quarter, a time is free.
const board = ['. 10:20 . . 12:40 . 16:10 . .', '08:40 . 09:30 . . 13:00 . . 17:30 .', '. . 11:00 . 14:20 . . 15:40 . .'].map(day => day.split(' '));
const agenda = next => next(3, { friday: false }).map((d, i) => ({ day: d.label.split(',')[0], date: d.short, marks: board[i] }));
const flowFor = p => ({
  title: p.ask, next: 'ממשיכים לשעה', items: p.items,
  when: { title: 'מתי נוח לכם?', options: ({ nextDays: next }) => agenda(next).flatMap(d => d.marks.filter(m => m !== '.').map(m => `${d.day}, ${m}`)) },
  cta: 'קובעים תור', sent: 'הבקשה התקבלה', confirmed: 'התור נקבע',
});
const earlierFor = p => [['נועה', p.items[1].name, '08:15', 0], ['איתי', p.items[0].name, '08:50', 0]];
const general = practices[practices.length - 1];
let serial = 0;

export default {
  id: 'clinic', label: 'קליניקה וטיפול', demo: 'קליניקת שקד',
  match: /קליניק|מרפא[הת]|רופא|ד["״׳']+ר|דוקטור|שיניי?ם|רפואת שיני|אורתודונט|דנטל|פיזיו|תרפי|טיפול(?!י פנים|י יופי|ח)|מטפל|פסיכו|פסיכי|וטרינר|דיקור|אוסטאופת|כירופרקט|רפלקסולוג|דיאטנ|תזונ|קלינא|רפוא|שיקום|אופטומטר|ייעוץ (זוגי|מיני|הנקה)|clinic|\bdent|\bdr\b|doctor|therap|physio|psych|\bvet\b|veterin|medical/i,
  flow: flowFor(general),
  owner: { board: 'תורים', unit: 'תור חדש', action: 'מאשרים את התור', done: 'ביומן', earlier: earlierFor(general), reply: o => `קבענו לכם תור: ${o.when}. אם משהו משתנה, פשוט עונים להודעה הזאת.` },
  html: ({ name, f, icon }) => {
    const p = practices.find(x => x.is.test(plain(name))), uid = `cl${++serial}`;
    // The shell reads the flow when the sheet opens, so it follows the practice the name was read as.
    f.flow = flowFor(p); f.owner.earlier = earlierFor(p);
    const week = agenda(nextDays), soon = [week[0].day, week[0].marks.find(m => m !== '.')];
    const bead = (d, time) => `<label class="cl-bead ${+time.slice(0, 2) < 12 ? 'cl-am' : 'cl-pm'}"><button type="button" data-open="" aria-label="${d.day}, ${time}"></button><span data-when="${d.day}, ${time}">${time}</span></label>`;
    const part = (value, text, on) => `<label><input type="radio" name="${uid}" value="${value}"${on ? ' checked' : ''}><span>${text}</span></label>`;
    return `
    <div class="cl-photo"><img src="/images/gen/clinic-hero.webp" srcset="/images/gen/clinic-hero-800.webp 800w, /images/gen/clinic-hero.webp 1600w" sizes="(min-width:1000px) 1000px, 800px" width="1600" height="1067" alt=""></div>
    <label class="cl-soon"><button type="button" data-open="" aria-label="התור הקרוב: ${soon.join(', ')}"></button><span data-when="${soon.join(', ')}">התור הקרוב<b>${soon[1]}</b>${soon[0]}</span></label>
    <div class="cl-hello"><nav>${p.items.map((it, i) => `<button type="button" data-open="${i}">${it.name}</button>`).join('')}</nav>${heading(name)}<p>${p.say}</p></div>
    <section class="cl-pick"><header><h3>השעות הפנויות</h3><div role="radiogroup" aria-label="חלק היום">${part('all', 'כל היום', true)}${part('am', 'בוקר')}${part('pm', 'אחר הצהריים')}</div></header>
      ${week.map(d => `<div class="cl-day"><p><b>${d.day.replace('יום ', '')}</b> ${d.date}</p><div>${d.marks.map(m => m === '.' ? '<i></i>' : bead(d, m)).join('')}</div></div>`).join('')}</section>`;
  },
  // A bead is a label around a real button, so one press keeps the time (data-when) and then opens the sheet (data-open).
  css: `
@font-face{font-family:'Varela Round';src:url(/fonts/sites/varela-round-400.woff2) format('woff2');font-display:swap}
.s-clinic{--f-bg:#f7faf5;--f-ink:#1d4038;--f-line:rgb(29 64 56/.22);--f-go:#1d4038;--f-go-ink:#f7faf5;--f-font:'Varela Round',sans-serif;--f-head:'Varela Round',sans-serif;--f-radius:26px;
  --sage:#dce8da;--line:#a9c2ac;--deep:#1d4038;--apricot:#f6b48a;--pad:5cqw;--b:clamp(56px,8.2cqh,80px);--D:min(47cqw,74cqh);--S:clamp(100px,calc(var(--D)*.25),168px);--W:47cqw;--H:36cqh;--pick:calc(3*(var(--b) + 1.6cqh) + 11.5cqh);background:var(--sage);font-weight:400;font-synthesis:none}
.s-clinic b,.s-clinic h3{font-weight:400}
.s-clinic .cl-photo{position:absolute;left:-3.4cqw;top:-10cqh;width:var(--D);height:var(--D);border-radius:50%;overflow:hidden;background:#c9d8c8}
.s-clinic .cl-photo img{width:100%;height:100%;object-fit:cover;object-position:22% 60%}
.s-clinic .cl-soon{position:absolute;z-index:2;left:calc(-3.4cqw + var(--D)*.854 - var(--S)/2);top:calc(-10cqh + var(--D)*.854 - var(--S)/2);width:var(--S);height:var(--S);display:grid;place-items:center;border-radius:50%;cursor:pointer;transition:transform .4s cubic-bezier(.2,.9,.25,1)}
.s-clinic .cl-soon button{position:absolute;inset:0;border-radius:50%;background:var(--apricot);pointer-events:none}
.s-clinic .cl-soon::before{content:'';position:absolute;inset:0;border-radius:50%;background:var(--apricot);opacity:.5;animation:cl-breathe 5s ease-in-out infinite}
@keyframes cl-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.13)}}
.s-clinic .cl-soon span{position:relative;display:grid;place-content:center;justify-items:center;width:100%;height:100%;border-radius:50%;font-size:max(12.5px,calc(var(--S)*.108));line-height:1.2}
.s-clinic .cl-soon b{font-size:calc(var(--S)*.27);line-height:1.12}
.s-clinic .cl-hello{position:absolute;inset:0 var(--pad) calc(var(--pick) + 3cqh) auto;width:var(--W);display:flex;flex-direction:column}
.s-clinic nav{display:flex;gap:28px;margin-bottom:auto;padding-top:2.6cqh}
.s-clinic nav button{min-height:48px;font-size:17px;white-space:nowrap;text-decoration:underline transparent;text-underline-offset:7px;text-decoration-thickness:2px;transition:text-decoration-color .25s}
.s-clinic h2{--lh:.98;font-weight:400;line-height:var(--lh);letter-spacing:-.025em;text-wrap:balance;margin:0 calc((.025 - var(--edge))*1em) calc(var(--drop)*1em) 0;
  font-size:max(min(var(--W)/var(--w1),var(--H)/var(--lh)),min(var(--W)/var(--w2),var(--H)/(2*var(--lh))),min(var(--W)/var(--w3),var(--H)/(3*var(--lh))),min(var(--W)/var(--w4),var(--H)/(4*var(--lh))))}
.s-clinic .cl-hello p{margin-top:2cqh;max-width:25em;font-size:clamp(17px,1.6cqw,23px);line-height:1.4;text-wrap:balance}
.s-clinic .cl-pick{position:absolute;inset:auto 0 0;height:var(--pick);padding-inline-start:var(--pad)}
.s-clinic .cl-pick header{display:flex;align-items:center;gap:22px;height:8.6cqh;min-height:50px}
.s-clinic .cl-pick h3{font-size:clamp(20px,1.9cqw,27px);white-space:nowrap}
.s-clinic .cl-pick header div{display:flex;padding:3px;border-radius:99px;background:#c8d9c8}
.s-clinic .cl-pick input{position:absolute;opacity:0;width:1px;height:1px}
.s-clinic .cl-pick header span{display:grid;place-items:center;min-height:44px;padding:0 18px;border-radius:99px;font-size:16px;white-space:nowrap;cursor:pointer;transition:background .25s}
.s-clinic .cl-pick input:checked+span{background:#f7faf5}
.s-clinic .cl-pick input:focus-visible+span{outline:2px solid var(--deep);outline-offset:2px}
.s-clinic .cl-day{display:flex;align-items:center;height:calc(var(--b) + 1.6cqh)}
.s-clinic .cl-day p{flex:none;width:clamp(120px,10.5cqw,152px);font-size:16px;white-space:nowrap}
.s-clinic .cl-day b{margin-inline-end:.25em;font-size:clamp(18px,1.6cqw,23px)}
.s-clinic .cl-day>div{position:relative;flex:1;min-width:0;display:flex;align-items:center;justify-content:space-between;padding-inline-end:4cqw}
.s-clinic .cl-day>div::before{content:'';position:absolute;inset:calc(50% - 1px) 0 auto;height:2px;background:var(--line)}
.s-clinic .cl-day i{position:relative;flex:none;width:11px;height:11px;border-radius:50%;background:var(--line)}
.s-clinic .cl-bead{position:relative;flex:none;width:var(--b);height:var(--b);cursor:pointer;transition:transform .3s}
.s-clinic .cl-pick:has(input:focus) .cl-bead{transition:width .45s cubic-bezier(.3,.8,.3,1),height .45s cubic-bezier(.3,.8,.3,1),transform .3s}
.s-clinic .cl-bead button{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;background:#f7faf5;pointer-events:none;transition:background .3s}
.s-clinic .cl-bead span{position:absolute;inset:0;display:grid;place-items:center;border-radius:50%;font-size:clamp(14.5px,calc(var(--b)*.285),21px);transition:opacity .2s}
.s-clinic .cl-day:nth-of-type(1) .cl-bead:first-of-type button{background:var(--apricot)}
.s-clinic .cl-pick:has([value=am]:checked) .cl-pm,.s-clinic .cl-pick:has([value=pm]:checked) .cl-am{width:11px;height:11px;pointer-events:none}
.s-clinic .cl-pick:has([value=am]:checked) .cl-pm button,.s-clinic .cl-pick:has([value=pm]:checked) .cl-am button{background:var(--line);visibility:hidden}
.s-clinic .cl-pick:has([value=am]:checked) .cl-pm::before,.s-clinic .cl-pick:has([value=pm]:checked) .cl-am::before{content:'';position:absolute;inset:0;border-radius:50%;background:var(--line)}
.s-clinic .cl-pick:has([value=am]:checked) .cl-pm span,.s-clinic .cl-pick:has([value=pm]:checked) .cl-am span{opacity:0}
.s-clinic .flow-item,.s-clinic .flow-slot{padding:8px 16px}
@media (hover:hover){
  .s-clinic .cl-bead:hover{transform:scale(1.1)}.s-clinic .cl-bead:hover button{background:var(--apricot)}
  .s-clinic .cl-soon:hover{transform:scale(1.05)}
  .s-clinic nav button:hover{text-decoration-color:var(--apricot)}
}
/* A container cannot query itself, so the variables change on the children. */
@container site (max-width:1240px){
  .s-clinic nav button:nth-child(4){display:none}
  .s-clinic .cl-day p{display:grid;width:92px;font-size:15px;line-height:1.25}
}
/* Stacked: --V is the height left for the photo once the name, the line and the hours have their room. */
@container site (max-width:900px){
  .s-clinic>*{--pad:clamp(18px,4.6cqw,40px);--W:calc(100cqw - 2*var(--pad));--H:18cqh;--say:34px;--V:calc(100cqh - var(--pick) - var(--H) - var(--say) - 5cqh);--D:min(var(--V)*1.6,96cqw);--S:clamp(100px,calc(var(--D)*.27),136px)}
  .s-clinic .cl-photo{left:calc(var(--D)*-.14);top:calc(var(--V) - var(--D))}
  .s-clinic .cl-photo img{object-position:26% 60%}
  .s-clinic .cl-soon{left:calc(var(--D)*.714 - var(--S)/2);top:calc(var(--V) - var(--D)*.146 - var(--S)/2)}
  .s-clinic nav{flex-direction:column;align-items:flex-start;gap:0}.s-clinic nav button:nth-child(4){display:block}
  .s-clinic .cl-hello p{margin-top:8px;max-width:none}
}
@container site (max-width:700px){
  .s-clinic>*{--H:20cqh;--say:56px;--b:clamp(50px,7cqh,58px);--pick:calc(3*(var(--b) + 1.2cqh) + 70px)}
  .s-clinic nav{display:none}
  .s-clinic .cl-hello{justify-content:flex-end}
  .s-clinic .cl-pick header{height:56px;min-height:0}
  .s-clinic .cl-day{height:calc(var(--b) + 1.2cqh)}
  .s-clinic .cl-day p{width:62px;font-size:14px}
  .s-clinic .cl-day b{font-size:16.5px}
  .s-clinic .cl-day i{width:8px;height:8px}
  .s-clinic .cl-day i+i{display:none}
}
@container site (max-width:520px){
  .s-clinic .cl-pick h3{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .s-clinic .cl-pick header div{flex:1;margin-inline-end:var(--pad)}
  .s-clinic .cl-pick header label{flex:auto}
  .s-clinic .cl-pick header span{padding:0 10px}
}
@container site (max-width:700px) and (max-height:620px){
  .s-clinic>*{--H:29cqh;--say:0px;--b:54px;--pick:78px}
  .s-clinic .cl-pick header,.s-clinic .cl-day~.cl-day,.s-clinic .cl-hello p{display:none}
}
@media (prefers-reduced-motion:reduce){.s-clinic *,.s-clinic *::before{transition:none!important;animation:none!important}}`,
};

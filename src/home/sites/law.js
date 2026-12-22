// Law, accounting, architecture, consulting: a stairwell window in a Bauhaus building. The name is the facade,
// the ruled index is the way in, and its rules run on across the tall window as the bars between the panes.
import { nextDays } from '../site-core.js';

// Advance widths of Frank Ruhl Libre 700 in hundredths of an em, for fitting the name exactly (see heading).
const widths = Object.fromEntries([...'אבגדהוזחטיךכלםמןנסעףפץצקרשת ׳״\'"-־.&'].map((c, i) => [c, [55, 48, 38, 46, 53, 32, 29, 54, 55, 31, 50, 49, 50, 55, 54, 28, 35, 50, 48, 50, 50, 49, 50, 51, 49, 65, 57, 22, 20, 39, 23, 42, 39, 38, 30, 78][i]]));

// The empty edge each letter carries on its right, so the first letter lines up with the margin.
const edges = Object.fromEntries([...'אבגדהוזחטיךכלםמןנסעףפץצקרשת'].map((c, i) => [c, [4, 3, 3, 4, 6, 6, 4, 6, 4, 3, 6, 4, 4, 6, 4, 4, 4, 4, 3, 6, 4, 1, 4, 4, 6, 3, 6][i]]));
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
  const ems = parts.map(w => [...plain(w).replace(/\u00a0/g, ' ')].reduce((sum, c) => sum + (widths[c] ?? (/[A-Z]/.test(c) ? 74 : 58)), 0) / 100);
  const best = (from, lines) => {
    let line = 0, out = Infinity;
    for (let i = from; i < ems.length; i++) {
      line += ems[i] + (i > from ? .22 : 0);
      out = Math.min(out, i === ems.length - 1 ? line : lines > 1 ? Math.max(line, best(i + 1, lines - 1)) : Infinity);
    }
    return out;
  };
  return `<h2 style="${[1, 2, 3, 4].map(n => `--w${n}:${(best(0, n) * 1.02).toFixed(2)}`).join(';')};--edge:${((edges[escaped[0]] ?? 5) / 100).toFixed(2)};--drop:${/[ךןףץקgjpqy,]/.test(plain(escaped)) ? .09 : -.02}">${parts.join(' ')}</h2>`;
}

const item = (name, note, minutes) => ({ name, note, tag: `${minutes} דק׳` });
// The same design speaks the trade the name gives away. Anything else is a law office.
const trades = [
  { is: /רו["״׳']+ח|רוא[הית]+ חשבון|חשבונ|הנה["״]ח|מיסוי|יוע[צץ]\S* מס|\bcpa\b|accountan/i, say: 'אתם מנהלים את העסק. את המס תשאירו לנו.', items: [
    item('פתיחת עסק', 'עוסק פטור, עוסק מורשה או חברה', 45), item('דוחות שנתיים', 'לחברות, לעצמאים ולשכירים', 45),
    item('החזרי מס', 'בודקים עד שש שנים אחורה', 30), item('שכר וניכויים', 'תלושים, פנסיה ודיווח חודשי', 30)] },
  { is: /אדריכל|architect/i, say: 'לפני שמציירים קו, באים לראות את המקום.', items: [
    item('בית פרטי', 'מהמגרש הריק ועד המפתח', 60), item('שיפוץ דירה', 'קירות, אור ומקום לכולם', 60),
    item('משרד או חנות', 'מקום שעובד כמו העסק', 45), item('היתר בנייה', 'תוכניות, ועדות ולוחות זמנים', 45)] },
  { is: /ביטוח|פנסי|משכנת|פיננס|insurance|financ/i, say: 'שעה אחת של סדר, ויודעים על מה משלמים.', items: [
    item('פנסיה וחיסכון', 'דמי ניהול, מסלול ותחזית', 45), item('ביטוח בריאות וחיים', 'מה יש לכם, ומה מיותר', 45),
    item('דירה ורכב', 'כמה הצעות, זו מול זו', 30), item('משכנתא', 'חדשה או מחזור', 60)] },
  { is: /יוע[צץ]|יי?עוץ|consult/i, say: 'באים עם שאלה. יוצאים עם תוכנית.', items: [
    item('תוכנית עסקית', 'מספרים שהבנק יבין', 60), item('תמחור ורווח', 'מה באמת נשאר בסוף החודש', 45),
    item('גיוס וניהול', 'את מי לגייס, ומתי', 45), item('הצעד הבא', 'לגדול בלי לשרוף מזומנים', 60)] },
  { is: /(?:)/, say: 'קודם מבינים איפה אתם עומדים. אחר כך מחליטים.', items: [
    item('נדל״ן ומקרקעין', 'קונים, מוכרים או שוכרים', 45), item('חברות וחוזים', 'שותפים, ספקים ומשקיעים', 45),
    item('דיני עבודה', 'מעסיקים ועובדים, לפני ואחרי', 30), item('צוואות וירושה', 'לסדר בזמן, כדי שלא יריבו אחר כך', 60)] },
];
const slots = ({ nextDays: next }) => next(3, { friday: false }).flatMap((d, i) => [['09:30', '14:00'], ['11:15', '16:30'], ['10:00', '13:45']][i].map(t => `${d.label.split(',')[0]}, ${t}`));
const flowFor = trade => ({
  title: 'על מה נדבר?', next: 'בוחרים מועד', items: trade.items,
  when: { title: 'מתי נוח לכם?', options: slots },
  cta: 'מבקשים פגישה', sent: 'הבקשה אצלנו', confirmed: 'הפגישה נקבעה',
});
const earlierFor = trade => [['מיכל', trade.items[1].name, '08:40', 0], ['יואב', trade.items[0].name, '09:05', 0]];
const office = trades[trades.length - 1];

export default {
  id: 'law', label: 'משרד מקצועי', demo: 'ברק ושות׳',
  match: /עו["״׳']+ד|עורכ|עורך דין|משפט|נוטריון|פרקליט|גישור|מגשר|ושות|רו["״׳']+ח|רוא[הית]+ חשבון|חשבונ|הנה["״]ח|מיסוי|אדריכל|שמא[יו]|יוע[צץ]|יי?עוץ(?! זוגי| מיני| הנקה)|ביטוח|פנסי|משכנת|פיננס|^משרד\s(?!תיווך|נסיעות|פרסום|נדל)|\blaw\b|lawyer|legal|attorney|notary|accountan|\bcpa\b|consult|architect|insurance/i,
  flow: flowFor(office),
  owner: { board: 'פגישות', unit: 'בקשה לפגישה', action: 'מאשרים את הפגישה', done: 'ביומן', earlier: earlierFor(office), reply: o => `קבענו: ${o.when}, אצלנו במשרד. אם יש לכם מסמכים בנושא, כדאי להביא.` },
  html: ({ name, f, icon }) => {
    const trade = trades.find(t => t.is.test(plain(name)));
    // The shell reads the flow when the sheet opens, so it follows the trade the name was read as.
    f.flow = flowFor(trade); f.owner.earlier = earlierFor(trade);
    const soon = slots({ nextDays })[0];
    return `
    <div class="lw-window"><img src="/images/gen/law-hero.webp" srcset="/images/gen/law-hero-800.webp 800w, /images/gen/law-hero.webp 1600w" sizes="(min-width:1000px) 90vw, 800px" width="1600" height="1067" alt=""></div>
    <div class="lw-wall"><p class="lw-say">${trade.say.replace('. ', '.<br>')}</p>${heading(name)}</div>
    <ul class="lw-index" role="list">${trade.items.map((it, i) => `<li><button type="button" data-open="${i}"><b>${it.name}</b><span>${it.note}</span><em>${it.tag}</em>${icon.next}<i></i></button></li>`).join('')}</ul>
    <label class="lw-base"><span class="lw-soon" data-when="${soon}">הפגישה הפנויה הקרובה <b>${soon}</b></span><button type="button" data-open="">קובעים פגישה ${icon.next}</button></label>`;
  },
  // The label gives one press two effects in the shared shell: the time is kept (data-when), then the sheet opens (data-open).
  css: `
@font-face{font-family:'Frank Ruhl Libre';font-weight:400;src:url(/fonts/sites/frank-ruhl-libre-400.woff2) format('woff2');font-display:swap}
@font-face{font-family:'Frank Ruhl Libre';font-weight:700;src:url(/fonts/sites/frank-ruhl-libre-700.woff2) format('woff2');font-display:swap}
.s-law{--f-bg:#e9eee9;--f-ink:#13231c;--f-line:rgb(19 35 28/.24);--f-go:#13231c;--f-go-ink:#e9eee9;--f-head:'Frank Ruhl Libre',serif;--f-radius:0px;
  --stone:#d3dbd3;--ink:#13231c;--pad:4.4cqw;--col:23cqw;--row:max(48px,7.8cqh);--base:max(64px,9.6cqh);--W:calc(100cqw - var(--col) - 2*var(--pad));--H:38cqh;background:var(--stone)}
.s-law .lw-window{position:absolute;inset:0 auto var(--base) 0;width:var(--col);overflow:hidden;background:#8d9a8f}
.s-law .lw-window img{width:100%;height:100%;object-fit:cover;object-position:32% 50%}
.s-law .lw-window::after{content:'';position:absolute;inset:auto 0 0;height:calc(4*var(--row));background:repeating-linear-gradient(to top,transparent 0 calc(var(--row) - 3px),var(--stone) calc(var(--row) - 3px) var(--row))}
.s-law .lw-wall{position:absolute;inset:0 var(--pad) calc(var(--base) + 4*var(--row)) auto;width:var(--W);display:flex;flex-direction:column;justify-content:space-between}
.s-law .lw-say{padding-top:5.4cqh;font:400 clamp(20px,2.05cqw,31px)/1.24 'Frank Ruhl Libre',serif;text-wrap:balance}
.s-law h2{--lh:.86;font-family:'Frank Ruhl Libre',serif;font-weight:700;line-height:var(--lh);letter-spacing:-.012em;margin:0 calc((.012 - var(--edge))*1em) calc(var(--drop)*1em) 0;text-wrap:balance;
  font-size:max(min(var(--W)/var(--w1),var(--H)/var(--lh)),min(var(--W)/var(--w2),var(--H)/(2*var(--lh))),min(var(--W)/var(--w3),var(--H)/(3*var(--lh))),min(var(--W)/var(--w4),var(--H)/(4*var(--lh))))}
.s-law .lw-index{position:absolute;inset:auto var(--pad) var(--base) auto;width:var(--W)}
.s-law .lw-index li{height:var(--row);border-top:1px solid var(--ink)}
.s-law .lw-index li:first-child{border-top-width:5px}
.s-law .lw-index button{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr) auto 24px;align-items:center;gap:0 2cqw;width:100%;height:100%;transition:padding .35s cubic-bezier(.2,.9,.25,1)}
.s-law .lw-index b{font:700 clamp(21px,2.15cqw,32px)/1 'Frank Ruhl Libre',serif;white-space:nowrap}
.s-law .lw-index span{font-size:clamp(15px,1.25cqw,18px);line-height:1.2}
.s-law .lw-index em{font-style:normal;font-size:clamp(15px,1.25cqw,18px);white-space:nowrap}
.s-law .lw-index .i{transition:transform .35s cubic-bezier(.2,.9,.25,1)}
.s-law .lw-index i{position:absolute;top:0;bottom:2px;right:calc(100% + var(--pad));width:var(--col);background:var(--ink);opacity:0;pointer-events:none;transition:opacity .35s}
.s-law .lw-base{position:absolute;z-index:3;inset:auto 0 0;height:var(--base);display:flex;align-items:center;justify-content:space-between;gap:16px;padding-inline:var(--pad);color:#e9eee9;background:var(--ink);cursor:pointer}
.s-law .lw-soon{display:flex;align-items:baseline;gap:.7em;font-size:clamp(15px,1.3cqw,19px);line-height:1.15}
.s-law .lw-soon::after{content:'';position:absolute;inset:0;z-index:2}
.s-law .lw-soon b{font:700 clamp(23px,2.3cqw,34px)/1 'Frank Ruhl Libre',serif;white-space:nowrap}
.s-law .lw-base button{display:flex;align-items:center;gap:12px;min-height:48px;padding:0 20px 0 14px;font-weight:700;font-size:clamp(16px,1.3cqw,19px);white-space:nowrap;color:var(--ink);background:#e9eee9;transition:gap .35s cubic-bezier(.2,.9,.25,1)}
.s-law .lw-base button:focus-visible{outline-color:#e9eee9}
.s-law .flow-item,.s-law .flow-slot{padding:8px 14px}
@media (hover:hover){
  .s-law .lw-index button:hover{padding-inline-start:1.4cqw}
  .s-law .lw-index button:hover .i{transform:translateX(-8px)}
  .s-law .lw-index:has(button:hover) button:not(:hover) i{opacity:.62}
  .s-law .lw-base:hover button{gap:20px}
}
/* A container cannot query itself, so the variables change on the children. */
@container site (max-width:1000px){
  .s-law>*{--col:24cqw}
  .s-law .lw-index button{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) 24px}
  .s-law .lw-index em{display:none}
}
@container site (max-width:700px){
  .s-law>*{--pad:18px;--col:23cqw;--H:40cqh}
  .s-law .lw-index button{grid-template-columns:minmax(0,1fr) 24px}
  .s-law .lw-index span{display:none}
  .s-law .lw-say{padding-top:24px;font-size:20px}
}
@container site (max-width:460px){
  .s-law .lw-soon{display:grid;gap:4px;font-size:14px}
  .s-law .lw-base button{padding:0 14px 0 10px;gap:8px}
}
@container site (max-width:700px) and (max-height:560px){
  .s-law>*{--row:44px;--base:62px;--H:41cqh}
  .s-law .lw-wall{justify-content:flex-end}
  .s-law .lw-say{display:none}
}
@media (prefers-reduced-motion:reduce){.s-law *{transition:none!important}}`,
};

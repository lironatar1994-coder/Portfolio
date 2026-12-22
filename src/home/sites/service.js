// Plumber, electrician, locksmith, movers: something broke and someone has to come. The wall is yellow, the road is the button,
// the van with the visitor's own name on it pulls up at the door, and the arrival time is worked out from the clock.
// Letter widths in em, so any name is set as large as its own letters allow: --w1..3 is its widest line on 1, 2 or 3 lines.
const widths = Object.fromEntries(Object.entries({ '0.19': ' ', '0.25': ',׳', '0.27': 'ויןil.', '0.29': 'j', '0.31': 'I', '0.37': '־', '0.39': 'ז', '0.43': 'נfr', '0.45': 't-', '0.47': 'ג1״', '0.51': 'ל', '0.53': 'דךכץרsz', '0.55': 'ב7', '0.57': 'ףפצLacekvxy', '0.59': 'Fo', '0.61': 'אםעETbdgpq', '0.63': 'החטסZhnu23569', '0.65': 'מקJKPS08', '0.67': 'RVXY4', '0.69': 'תABCDGNOQ', '0.71': 'U', '0.73': 'H&', '0.75': 'ש', '0.81': 'MWw', '0.89': 'm' }).flatMap(([w, set]) => [...set].map(c => [c, +w])));
const wide = s => [...s].reduce((sum, c) => sum + (widths[c] ?? .6), 0);
const widest = (words, lines) => lines === 1 || words.length === 1 ? wide(words.join(' '))
  : Math.min(...words.slice(1).map((_, i) => Math.max(wide(words.slice(0, i + 1).join(' ')), widest(words.slice(i + 1), lines - 1))));
const fit = name => { const words = name.replace(/&#?\w+;/g, '&').split(/\s+/); return [1, 2, 3].map(n => `--w${n}:${Math.max(.8, widest(words, n)).toFixed(2)}`).join(';'); };

const pad = n => String(n).padStart(2, '0');
const clock = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const closes = d => (d.getDay() === 5 ? 14 : 20); // Friday closes early, Saturday is shut

/** The earliest arrival from now: { lead, time } for the button, { label, short } for the sheet. */
function soonest(now = new Date()) {
  const eta = new Date(Math.ceil((+now + 45 * 6e4) / 9e5) * 9e5);
  const sameDay = eta.getDate() === now.getDate();
  if (now.getDay() !== 6 && now.getHours() < 8) return { lead: 'אצלכם היום בשעה', time: '08:30', label: 'היום', short: 'ב־08:30', today: 9 };
  if (now.getDay() !== 6 && sameDay && eta.getHours() + eta.getMinutes() / 60 <= closes(now)) return { lead: 'אצלכם עד', time: clock(eta), label: 'היום', short: `עד ${clock(eta)}`, today: eta.getHours() + 1 };
  const sunday = now.getDay() === 5;
  return { lead: sunday ? 'אצלכם ביום ראשון בשעה' : 'אצלכם מחר בשעה', time: '08:00', label: sunday ? 'יום ראשון' : 'מחר', short: 'ב־08:00', today: 99 };
}
function slots({ nextDays }) {
  const now = new Date(), first = soonest(now), out = [{ label: first.label, short: first.short }];
  const later = [12, 14, 16, 18].find(h => h >= first.today && h + 2 <= closes(now));
  if (later) out.push({ label: 'היום', short: `${later}:00 עד ${later + 2}:00` });
  for (const d of nextDays(3)) for (const h of ['10:00 עד 12:00', '16:00 עד 18:00']) {
    if (out.length < 4 && !(d.label.endsWith('שישי') && h[1] === '6')) out.push({ label: d.label, short: h });
  }
  return out;
}

const urgent = 'דחוף';
const trades = [
  { is: /חשמל|electric/i, go: 'הזמינו חשמלאי', ask: 'מה קרה?', items: [['אין חשמל', 'בכל הבית או בחדר אחד', urgent], ['קצר', 'המפסק קופץ ולא עולה', urgent], ['שקע או מפסק', 'תיקון, הזזה או תוספת'], ['גוף תאורה', 'תלייה וחיווט']] },
  { is: /מזג|מיזוג|קירור|hvac|air con/i, go: 'הזמינו טכנאי', ask: 'מה קרה?', items: [['לא מקרר', 'עובד, אבל האוויר חם', urgent], ['מטפטף', 'מים מהיחידה הפנימית', urgent], ['ניקוי מזגן', 'פילטרים, סוללה וניקוז'], ['מזגן חדש', 'פירוק הישן והתקנה']] },
  { is: /מנעול|פורץ|פריצת|locksmith/i, go: 'הזמינו מנעולן', ask: 'מה קרה?', items: [['ננעלנו בחוץ', 'פתיחת דלת הבית', urgent], ['מפתח נשבר', 'בתוך הצילינדר', urgent], ['החלפת צילינדר', 'אחרי מעבר דירה או אובדן מפתח'], ['דלת לא נסגרת', 'כיוון ותיקון']] },
  { is: /ניקיון|נקיון|ניקוי|פוליש|clean/i, go: 'הזמינו ניקיון', ask: 'מה מנקים?', items: [['ניקיון שבועי', 'יום קבוע, אותו צוות'], ['אחרי שיפוץ', 'אבק, צבע ושאריות דבק'], ['לפני כניסה', 'דירה ריקה, מהתקרה עד הרצפה'], ['חלונות ותריסים', 'משני הצדדים']] },
  { is: /הובל|מובילי|מעברי דירה|moving|movers/i, go: 'הזמינו הובלה', ask: 'מה מעבירים?', items: [['דירה שלמה', 'כולל פירוק והרכבה'], ['פריט אחד', 'מקרר, ספה או פסנתר'], ['גם אריזה', 'אנחנו מביאים את הארגזים'], ['צריך מנוף', 'קומה גבוהה או מדרגות צרות']] },
  { is: /מוס[ךכ]|מכונא|פחח|פנצ|צמיג|גרר|garage/i, go: 'הזמינו מכונאי', ask: 'מה קרה לרכב?', items: [['לא מניע', 'בבית, בעבודה או בדרך', urgent], ['פנצ׳ר', 'תיקון או החלפה במקום', urgent], ['נורה בלוח', 'בדיקת מחשב'], ['טיפול שנתי', 'שמן, פילטרים ובלמים']] },
  { is: /הדבר|מדביר|pest/i, go: 'הזמינו מדביר', ask: 'מה ראיתם?', items: [['ג׳וקים', 'במטבח או בביוב'], ['נמלים', 'שורה אחת או קן שלם'], ['עכברים', 'בבית או בחצר', urgent], ['פשפשים', 'במיטה או בספה', urgent]] },
  { is: /אינסטל|שרברב|ביוב|נזיל|צנרת|סתימ|דודי? שמש|plumb/i, go: 'הזמינו אינסטלטור', ask: 'מה קרה?', items: [['נזילה', 'בקיר, בתקרה או מתחת לכיור', urgent], ['סתימה', 'כיור, מקלחת או ביוב', urgent], ['אין מים חמים', 'דוד חשמלי או דוד שמש'], ['ברז או אסלה', 'תיקון או החלפה']] },
  { is: /./, go: 'הזמינו טכנאי', ask: 'מה צריך?', items: [['לתקן', 'משהו בבית הפסיק לעבוד', urgent], ['להתקין', 'מכשיר, מדף או טלוויזיה'], ['להרכיב', 'ארון, מיטה או שולחן'], ['לבדוק', 'לפני שזה מתקלקל']] },
].map(t => ({ ...t, items: t.items.map(([name, note, tag]) => ({ name, note, tag })) }));
const van = '<svg viewBox="0 0 260 118" aria-hidden="true"><path class="sv-rack" d="M92 5h146M92 11h146M104 5v12M132 5v6M160 5v6M188 5v6M226 5v12"/><path d="M8 98V70q0-9 8-12l22-8 20-25q7-9 19-9h165q12 0 12 12v70z"/><path class="sv-glass" d="M50 50l15-19q4-5 10-5h13v24z"/><path class="sv-lamp" d="M9 72h9v9H8z"/><g class="sv-wheels"><circle cx="54" cy="98" r="19"/><circle cx="206" cy="98" r="19"/></g><g class="sv-hubs"><circle cx="54" cy="98" r="8"/><circle cx="206" cy="98" r="8"/></g></svg>';

export default {
  id: 'service', label: 'שירות עד הבית', demo: 'יוסי אינסטלציה',
  match: /אינסטל|שרברב|ביוב|נזיל|צנרת|סתימ|דודי? שמש|חשמל|מנעול|פורץ|פריצת|מזג|מיזוג|קירור|ניקיון|נקיון|ניקוי|פוליש|הדבר|מדביר|הובל|מובילי|מעברי דירה|מוס[ךכ]|מכונא|פחח|פנצ|צמיג|גרר|טכנאי|תיקו[ןנ]|הנדימן|plumb|electric|locksmith|handyman|clean|moving|movers|garage|hvac|pest|repair/i,
  flow: {
    title: 'מה קרה?', next: 'בוחרים שעה', items: trades.find(t => t.go.endsWith('אינסטלטור')).items,
    when: { title: 'מתי להגיע?', options: slots },
    cta: 'שולחים קריאה', sent: 'הקריאה נשלחה', confirmed: 'יוצאים אליכם',
  },
  owner: {
    board: 'קריאות', unit: 'קריאה חדשה', action: 'מאשרים ויוצאים', done: 'בדרך',
    earlier: [['מירב', 'סתימה', '08:20', 0], ['אלון', 'אין מים חמים', '09:05', 0]],
    reply: o => `קיבלנו את הקריאה. מגיעים אליכם ${o.when}.`,
  },
  html: ({ name, f, icon }) => {
    // The same yellow wall serves a dozen trades, so the questions follow the name: an electrician is not asked about leaks.
    const t = trades.find(x => x.is.test(name)), at = soonest();
    f.flow.title = t.ask; f.flow.items = t.items;
    f.owner.earlier = [['מירב', t.items[1].name, '08:20', 0], ['אלון', t.items[2].name, '09:05', 0]];
    return `<div class="sv-in">
    <h2 class="sv-name" data-box="name" style="${fit(name)}">${name}</h2>
    <div class="sv-side">
      <div class="sv-ask" data-box="ask"><p>${t.ask}</p><div>${t.items.map((it, i) => `<button type="button" data-open="${i}">${it.name}</button>`).join('')}</div></div>
      <div class="sv-van" data-box="van" aria-hidden="true">${van}<b style="${fit(name)}">${name}</b></div>
    </div>
    <img class="sv-photo" data-box="photo" src="/images/gen/service-hero.webp" srcset="/images/gen/service-hero-800.webp 800w, /images/gen/service-hero.webp 1600w" sizes="(max-width:700px) 100vw, 75vw" width="1600" height="1067" alt="">
    <button type="button" class="sv-go" data-box="go" data-open="" style="${fit(t.go)}"><b>${t.go}</b>${icon.next}<span><small><i></i>${at.lead}</small><strong>${at.time}</strong></span></button></div>`;
  },
  css: `
@font-face{font-family:'Rubik';src:url(/fonts/sites/rubik-400.woff2) format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:'Rubik';src:url(/fonts/sites/rubik-700.woff2) format('woff2');font-weight:700;font-display:swap}
.s-service{--f-bg:#fff;--f-ink:#0b1433;--f-line:rgb(11 20 51/.2);--f-go:#0b1433;--f-go-ink:#ffc80a;--f-font:'Rubik','Assistant',sans-serif;--f-head:var(--f-font);--f-radius:14px;
  --sun:#ffc80a;--navy:#0b1433;background:var(--sun);color:var(--navy)}
.s-service .sv-in{--bar:clamp(120px,23cqh,230px);--tall:calc(100cqh - var(--bar));--door:min(calc(var(--tall)*.82),42cqw);--text:calc(100cqw - var(--door) - 6.6cqw);
  position:absolute;inset:0;display:grid;grid-template:auto minmax(0,1fr) var(--bar)/minmax(0,1fr) var(--door)}
.s-service .sv-name{padding:5.4cqh 4cqw 0 2.5cqw;font-weight:700;line-height:.9;letter-spacing:-.03em;text-wrap:balance;font-size:max(min(calc(var(--text)/var(--w1)),30cqh),min(calc(var(--text)/var(--w2)),18.5cqh),min(calc(var(--text)/var(--w3)),12.6cqh))}
.s-service .sv-side{display:flex;flex-direction:column;justify-content:space-between;min-height:0;padding:3.4cqh 4cqw 0 2.5cqw}
.s-service .sv-ask p{font-size:clamp(18px,1.9cqw,28px);line-height:1.25}
.s-service .sv-ask div{display:flex;flex-wrap:wrap;gap:0 2.2cqw}
.s-service .sv-ask button{min-width:44px;min-height:48px;font-weight:700;font-size:clamp(20px,2.25cqw,34px);line-height:1.1;text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:.24em;transition:text-decoration-thickness .15s}
.s-service .sv-ask button:hover{text-decoration-thickness:7px}
.s-service .sv-van{position:relative;align-self:flex-end;font-size:min(1.4cqw,1.75cqh);width:26em;height:11.8em;margin-bottom:-.4em;animation:sv-drive 1.9s cubic-bezier(.12,.72,.2,1) .15s backwards}
.s-service .sv-van svg{display:block;width:100%;height:100%;fill:var(--navy);overflow:visible}
.s-service .sv-van .sv-rack{fill:none;stroke:var(--navy);stroke-width:2.6}
.s-service .sv-van .sv-glass,.s-service .sv-van .sv-lamp{fill:#fff3c4}
.s-service .sv-van .sv-wheels{stroke:var(--sun);stroke-width:5}
.s-service .sv-van .sv-hubs{fill:var(--sun)}
.s-service .sv-van b{position:absolute;inset:12% 5% 37% 37%;display:grid;place-content:center;text-align:center;color:var(--sun);line-height:1;letter-spacing:-.03em;text-wrap:balance;font-size:max(min(calc(14.4em/var(--w1)),4.6em),min(calc(14.4em/var(--w2)),2.8em),min(calc(14.4em/var(--w3)),1.8em))}
@keyframes sv-drive{from{transform:translateX(70cqw)}}
.s-service .sv-photo{grid-area:1/2/3/3;width:100%;height:100%;min-height:0;object-fit:cover;object-position:calc(-1*max(0px,var(--tall)*.365 - var(--door)/2)) 0}
.s-service .sv-go{grid-area:3/1/4/3;position:relative;z-index:2;display:flex;align-items:center;gap:2cqw;padding:0 4cqw;background:var(--navy);color:var(--sun);transition:background .2s}
.s-service .sv-go:hover{background:#14215a}
.s-service .sv-go:focus-visible{outline-offset:-8px;outline-width:4px}
.s-service .sv-go>b{font-size:min(calc(57cqw/var(--w1)),14cqh);line-height:1;letter-spacing:-.03em;white-space:nowrap}
.s-service .sv-go>.i{flex:1;width:auto;height:min(5cqw,8cqh);stroke-width:2.6;transition:transform .3s}
.s-service .sv-go:hover>.i{transform:translateX(-1.4cqw)}
.s-service .sv-go span{display:grid;justify-items:start;color:#fff}
.s-service .sv-go small{display:flex;align-items:center;gap:.5em;font-size:clamp(16px,1.6cqw,24px);line-height:1.2}
.s-service .sv-go i{width:.55em;height:.55em;border-radius:50%;background:var(--sun);animation:sv-blink 1.6s ease-in-out infinite}
@keyframes sv-blink{50%{opacity:.2}}
.s-service .sv-go strong{font-size:min(6.4cqw,9.6cqh);line-height:1;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.s-service .flow-head h3{font-size:26px}
.s-service .flow-item{padding:7px 12px}.s-service .flow-slot{padding:9px 13px}
.s-service .flow-item em{padding:3px 8px;border-radius:5px;background:var(--sun);font-size:13.5px}.s-service .flow-item em:empty{display:none}

@container site (max-width:699.9px){
  .s-service .sv-in{grid-template:auto minmax(0,1fr) auto/minmax(0,1fr) 56cqw;--text:calc(100cqw - 38px)}
  .s-service .sv-name{grid-column:1/3;padding:20px 18px 18px;font-size:max(min(calc(var(--text)/var(--w1)),19cqh),min(calc(var(--text)/var(--w2)),11cqh),min(calc(var(--text)/var(--w3)),7cqh))}
  .s-service .sv-side{padding:0 18px 0 8px}
  .s-service .sv-ask p{font-size:17px}
  .s-service .sv-ask div{flex-direction:column;align-items:flex-start}
  .s-service .sv-ask button{font-size:clamp(18px,5cqw,24px)}
  .s-service .sv-van{font-size:1.34cqw;margin-inline-end:-2px}
  .s-service .sv-photo{grid-area:2/2/3/3;object-position:18% 0}
  .s-service .sv-go{flex-wrap:wrap;gap:8px;padding:20px 18px 22px}
  .s-service .sv-go>b{width:100%;font-size:min(calc(var(--text)/var(--w1)),13cqh)}
  .s-service .sv-go>.i{display:none}
  .s-service .sv-go span{display:flex;align-items:baseline;gap:7px}
  .s-service .sv-go small{font-size:19px}.s-service .sv-go strong{font-size:26px}
}
@container site (max-width:699.9px) and (max-height:620px){
  .s-service .sv-side{display:none}
  .s-service .sv-photo{grid-area:2/1/3/3;object-position:0 6%}
  .s-service .sv-name{padding-block:16px 14px}
  .s-service .sv-go{padding-block:16px}
}
@media (prefers-reduced-motion:reduce){.s-service *{animation:none!important;transition:none!important}}`,
};

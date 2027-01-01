// Right after the hero: one scarlet thread that the scroll pulls through a dark world. It draws a bot, an envelope, a bell,
// a shekel, the morning sun, a screen and a heartbeat, and at each of them one big thing happens. thread.js runs it.
// Without scripts, or with reduced motion, the same eight are a plain list.
import { automations, thingOf } from './automations.js';

export function threadSection({ wa, icon }) {
  return `<section class="journey" id="auto" aria-labelledby="auto-title"><script>if(!document.documentElement.classList.contains('still'))document.currentScript.parentElement.classList.add('is-live')</script>
<div class="j-stage">
  <div class="j-dawn" aria-hidden="true"></div><div class="j-glow" aria-hidden="true"></div>
  <div class="st st-ask" data-st="0"><h2 id="auto-title"><span>צריכים</span> <span>אוטומציה?</span></h2></div>
  <canvas aria-hidden="true"></canvas>
  ${automations.map((a, n) => { const [kind, html] = thingOf(n); return `<article class="st st-${a.id}" data-st="${n + 1}"><div class="st-say"><h3>${a.title.map(t => `<span><b>${t}</b></span>`).join(' ')}</h3><p>${a.line}</p></div><div class="thing t-${kind}">${html}</div></article>`; }).join('\n  ')}
  <a class="btn j-want" href="${wa}" target="_blank" rel="noopener noreferrer" data-wa data-want="אוטומציה" aria-label="רוצים אוטומציה? לשיחה בוואטסאפ, נפתח בחלון חדש">${icon.chat} רוצים כזה</a>
</div></section>`;
}

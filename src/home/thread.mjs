// Right after the hero: one scarlet thread that the scroll pulls through a dark world. It draws a moon, a phone, a page of
// the diary, a shekel, a star, the morning sun, a screen and a heartbeat, and at each of them an automation happens. thread.js runs it.
// Without scripts, or with reduced motion, the same seven are a plain list.
import { automations, thingsOf } from './automations.js';

export function threadSection({ wa, icon }) {
  return `<section class="journey" id="auto" aria-labelledby="auto-title"><script>if(!document.documentElement.classList.contains('still'))document.currentScript.parentElement.classList.add('is-live')</script>
<div class="j-stage">
  <div class="j-dawn" aria-hidden="true"></div><div class="j-glow" aria-hidden="true"></div>
  <div class="st st-ask" data-st="0"><h2 id="auto-title"><span>צריכים</span> <span>אוטומציה?</span></h2></div>
  <canvas aria-hidden="true"></canvas>
  ${automations.map((a, n) => `<article class="st st-${a.id}" data-st="${n + 1}"><p class="st-hour">${a.hour}</p><h3>${a.own ? `<small>${a.own}</small>` : ''}<span><b>${a.title[0]}</b></span> <span><b>${a.title[1]}</b></span></h3>${thingsOf(n).map(([kind, html]) => `<div class="thing t-${kind}">${html}</div>`).join('')}</article>`).join('\n  ')}
  <a class="btn j-want" href="${wa}" target="_blank" rel="noopener noreferrer" data-wa data-want="אוטומציה" aria-label="רוצים אוטומציה? לשיחה בוואטסאפ, נפתח בחלון חדש">${icon.chat} רוצים כזה</a>
</div></section>`;
}

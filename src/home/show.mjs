// Real work in one screen: films that play one after another. Words are a name, one line and whose it is; anything
// longer lives on the project's own page. Below it, the price and the questions as a short conversation.
import { clients, products } from './work.mjs';

const newTab = 'target="_blank" rel="noopener noreferrer"';

export function reelSection({ media, film, icon }) {
  const own = products.filter(p => ['kaid', 'bestpresent'].includes(p.slug) && media[`${p.slug}-wide`]);
  const shown = [...clients, ...own];
  // Phones get the phone recording. A project without a film shows its whole page travelling past.
  const picture = p => film(p.slug, 'wide', `${p.name}: בשימוש`, { tall: !!media[`${p.slug}-tall`] }) || `<div class="film film-wide pan"><picture><source media="(max-width:899px)" srcset="/images/${p.slug}-mobile-full.webp"><img src="/images/${p.slug}-desktop-full.webp" width="1440" height="3400" alt="${p.name}" loading="lazy" decoding="async"></picture></div>`;
  return `<section class="proof-reel" id="work" aria-labelledby="work-title">
  <h2 id="work-title">וזה כבר באוויר.</h2>
  <div class="reel">
    <div class="reel-panels">${shown.map((p, n) => `<div class="panel" role="tabpanel" id="panel-${p.slug}" aria-labelledby="tab-${p.slug}"${n ? ' hidden' : ''}>${picture(p)}<div class="panel-copy"><b class="who" aria-hidden="true">${p.name}</b><h3>${p.brief || p.line}</h3><span class="whose">${p.tag}</span><a class="more" href="/work/${p.slug}/" aria-label="על הפרויקט ${p.name}">על הפרויקט</a><a class="btn" href="${p.url}" ${newTab} aria-label="להיכנס לאתר של ${p.name}, נפתח בחלון חדש">להיכנס ${icon.out}</a></div></div>`).join('')}</div>
    <div class="reel-tabs" role="tablist" aria-label="עבודות">${shown.map((p, n) => `<button type="button" role="tab" id="tab-${p.slug}" aria-controls="panel-${p.slug}" aria-selected="${!n}" tabindex="${n ? -1 : 0}"><b>${p.name}</b></button>`).join('')}</div>
  </div>
</section>`;
}

/** Price and questions as a conversation. Real <details>, so it works without scripts and search engines can read it. */
export function talkSection({ studio, wa, asks, icon }) {
  return `<section class="talk" id="price" aria-labelledby="price-title">
  <div class="talk-price"><h2 id="price-title">אתר לעסק מתחיל ב־</h2><p class="sum"><span data-count="${studio.priceFrom.replace(/\D/g, '')}">${studio.priceFrom}</span> <small>₪</small></p><p>כל השאר? מקבלים הצעה לפני שמתחילים.</p><a class="btn btn-white" href="${wa}" ${newTab} data-wa>${icon.chat} לקבל הצעה</a></div>
  <div class="talk-chat"><p class="talk-top"><b>LA webs</b><span>עונה עכשיו</span></p>${asks.map(([q, a], n) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}<p class="btw" aria-live="polite"><span>אגב, דיברתם עכשיו עם בוט.</span> <a href="${wa}" ${newTab} data-wa data-want="בוט">רוצים אחד כזה?</a></p></div>
</section>`;
}

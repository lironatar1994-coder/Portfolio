// Real work in one screen. Every project opens on its own hero, whole and flat: the computer's and beside it the phone's,
// both moving. The room takes the light of the site on it (light in work.mjs), and between two sites a length of the
// scarlet silk crosses the stage with the next one behind it. It is all CSS (show.css); home.js only chooses the panel.
// Films are recorded by scripts/record-sites.mjs.
import { stage } from './work.mjs';

const newTab = 'target="_blank" rel="noopener noreferrer"';
/** The name in letters that rise one after another. Latin words keep their own direction. */
const letters = name => { let n = 0; return name.split(' ').map(word => `<span${/[A-Za-z]/.test(word) ? ' dir="ltr"' : ''}>${[...word].map(c => `<i style="--n:${n++}">${c}</i>`).join('')}</span>`).join(' '); };

export function reelSection({ media, film, icon }) {
  const shown = stage.filter(p => media[`${p.slug}-wide`]);
  const light = p => `style="--l1:${p.light[0]};--l2:${p.light[1]}"`;
  return `<section class="proof-reel" id="work" aria-labelledby="work-title">
  <h2 id="work-title">וזה כבר באוויר.</h2>
  <div class="reel">
    <div class="reel-panels">${shown.map((p, n) => `<div class="panel" role="tabpanel" id="panel-${p.slug}" aria-labelledby="tab-${p.slug}" ${light(p)}${n ? ' hidden' : ''}><div class="room"><div class="stand">
      <div class="panel-copy"><b class="who" style="--w:${p.name.length}" aria-hidden="true">${letters(p.name)}</b><div class="what"><h3>${p.brief || p.line}</h3><span class="whose">${p.tag}</span></div><a class="more" href="/work/${p.page || p.slug}/" aria-label="על הפרויקט ${p.name}">על הפרויקט</a><a class="btn" href="${p.url}" ${newTab} aria-label="להיכנס לאתר של ${p.name}, נפתח בחלון חדש">להיכנס ${icon.out}</a></div>
      <div class="screens">${film(p.slug, 'wide', `${p.name}: האתר בשימוש`, { tall: !!media[`${p.slug}-tall`] })}${media[`${p.slug}-pocket`] ? film(p.slug, 'pocket', `${p.name}: אותו אתר בטלפון`) : ''}</div></div></div></div><img class="sweep" src="/images/silk-ribbon.webp" width="542" height="1100" alt="" loading="lazy" decoding="sync">`).join('')}</div>
    <div class="reel-tabs" role="tablist" aria-label="עבודות">${shown.map((p, n) => `<button type="button" role="tab" id="tab-${p.slug}" aria-controls="panel-${p.slug}" aria-selected="${!n}" tabindex="${n ? -1 : 0}"><b>${p.name}</b></button>`).join('')}</div>
  </div>
  <a class="older" href="/about/#works">עוד עבודות</a>
</section>`;
}

// The cloth of everyone, /cloth/: one endless dark cloth with the name of every business that asked to be in it.
// The names come from /live/api/cloth, and cloth.js weaves them. The list is the same cloth in words, for screen readers
// and for browsers that cannot draw it.
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const sign = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

export function clothPage({ studio, hash, head, title, description }) {
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${esc(title)}</title><meta name="description" content="${esc(description)}">${head}
<link rel="preload" href="/fonts/miriam-libre-700.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/h/${hash}/home.css"><link rel="stylesheet" href="/h/${hash}/rest.css"><link rel="stylesheet" href="/h/${hash}/cloth.css">
<script>if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('still')</script>
<script type="module" src="/h/${hash}/cloth.js"></script><noscript><style>.sew,.near{display:none}</style></noscript></head>
<body class="lw all"><a class="skip" href="#sew-name">דלגו לשדה השם</a>
<header class="tag"><a class="mark" href="/" aria-label="LA webs, לעמוד הבית">LA<span>webs</span></a><h1>הבד של כולם</h1></header>
<main id="main">
  <canvas class="bolt" tabindex="0" role="application" aria-label="הבד. החצים מזיזים אותו, פלוס ומינוס מקרבים ומרחיקים."></canvas>
  <ul class="names sr" id="names" role="list" aria-label="השמות שארוגים בבד"></ul>
  <noscript><p class="names">כדי לראות את הבד צריך להפעיל JavaScript. אפשר גם להתקשר אלינו: <a href="tel:${studio.tel}"><bdi>${studio.phone}</bdi></a></p></noscript>
  <div class="near"><button type="button" data-zoom="1.6" aria-label="להתקרב">${sign('M12 5v14M5 12h14')}</button><button type="button" data-zoom="0.625" aria-label="להתרחק">${sign('M5 12h14')}</button></div>
  <form class="sew" method="dialog" autocomplete="off">
    <div class="sew-row"><label class="sr" for="sew-name">שם העסק</label><input id="sew-name" type="text" maxlength="28" placeholder="שם העסק שלכם" enterkeyhint="go" spellcheck="false" aria-describedby="sew-note"><button class="btn" type="submit">לארוג אותי</button></div>
    <p class="sew-note" id="sew-note" role="status">השם יוצג לכולם באתר, אחרי אישור.</p>
  </form>
</main>
</body></html>`;
}

// Search and sharing: titles, canonical addresses, structured data, sitemap and robots.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { studio } from '../src/projects.mjs';

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const json = x => JSON.stringify(x).replaceAll('<', '\\u003c');
const absolute = (path, origin) => new URL(path, origin).href;
export const shareImage = '/images/la-webs-share-tekhelet-20261222.jpg';

export const texts = {
  cloth: ["הבד של כולם: העסקים שנארגו באתר | LA webs", "בד אחד גדול, ובו נארגים שמות של עסקים שביקרו באתר של LA webs. כתבו את השם שלכם, והוא ייארג לתוכו."],
  home: ["בניית אתרים לעסקים ופיתוח אפליקציות | LA webs", "LA webs — בניית אתרים לעסקים, דפי נחיתה, קטלוגים ואפליקציות ווב בעיצוב אישי. אפיון, עיצוב ופיתוח עם לירון עטאר. צפו בעבודות ודברו איתנו."],
  hub: ["שירותי בניית אתרים ופיתוח אפליקציות | LA webs", "אתרי תדמית, דפי נחיתה, קטלוגים דיגיטליים ואפליקציות ווב. הכירו את שירותי LA webs, את דרך העבודה ואת הפרויקטים הרלוונטיים לעסק שלכם."],
  about: ["על LA webs — לירון עטאר, עיצוב ופיתוח אתרים", "לירון עטאר, מאחורי LA webs: אפיון, עיצוב ופיתוח אתרים ואפליקציות ווב. הכירו את דרך העבודה וצפו בפרויקטים שבנינו."],
  landing: ["בניית אתר לעסק — עיצוב אישי, מושלם בטלפון | LA webs", "אתר שמציג את העסק שלכם ומקל על הלקוחות לפנות: אפיון, עיצוב ופיתוח בהתאמה אישית. צפו בעבודות של LA webs ודברו איתנו על האתר הבא שלכם."],
};

function schema({ title, description, pathname, origin, kind }) {
  const organization = { '@id': absolute('/#organization', origin) };
  const page = { '@type': pathname === '/about/' ? 'AboutPage' : 'WebPage', '@id': `${absolute(pathname, origin)}#page`, url: absolute(pathname, origin), name: title, description, inLanguage: 'he-IL', isPartOf: { '@id': absolute('/#website', origin) }, publisher: organization };
  if (kind === 'home') return [
    { '@type': 'Organization', ...organization, name: studio.name, url: `${origin}/`, logo: absolute('/la-monogram-192-v2.png', origin), telephone: studio.tel, founder: { '@type': 'Person', name: 'לירון עטאר' } },
    { '@type': 'WebSite', '@id': absolute('/#website', origin), name: 'LA webs', alternateName: 'LA Webs', url: `${origin}/`, inLanguage: 'he-IL', publisher: organization }, page];
  const parts = pathname.split('/').filter(Boolean), short = title.split(' | ')[0];
  const trail = [['בית', '/']];
  if (parts[0] === 'work') trail.push(['עבודות', '/#work']);
  if (parts[0] === 'services' && parts[1]) trail.push(['שירותים', '/services/']);
  trail.push([short, pathname]);
  const nodes = [page, { '@type': 'BreadcrumbList', itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absolute(path, origin) })) }];
  if (parts[0] === 'services' && parts[1]) nodes.push({ '@type': 'Service', '@id': `${absolute(pathname, origin)}#service`, name: short, serviceType: short, description, url: absolute(pathname, origin), provider: organization });
  return nodes;
}

/** Everything in <head> that describes a page to search engines and to WhatsApp previews. */
export function describe({ title, description, pathname = '/', image = shareImage, origin, kind, themeColor = '#ffffff' }) {
  const jpg = image.endsWith('.jpg');
  return `<meta name="theme-color" content="${themeColor}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:locale" content="he_IL"><meta property="og:site_name" content="LA webs"><meta name="twitter:card" content="summary_large_image">
${origin && pathname !== '/404.html' ? `<link rel="canonical" href="${esc(absolute(pathname, origin))}"><meta property="og:url" content="${esc(absolute(pathname, origin))}"><meta property="og:image" content="${esc(absolute(image, origin))}">${jpg ? '<meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ''}<script type="application/ld+json" data-seo="schema">${json({ '@context': 'https://schema.org', '@graph': schema({ title, description, pathname, origin, kind }) })}</script>` : '<meta name="robots" content="noindex,nofollow">'}
<link rel="icon" href="/favicon.svg?v=tekhelet" type="image/svg+xml"><link rel="icon" href="/la-icon-tekhelet-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/la-icon-tekhelet-180.png" sizes="180x180">`;
}

export async function finishSite(folder, { origin, paths }) {
  // The full landing page is the one search engines keep; its short campaign variant points to it.
  if (origin) for (const path of ['/lp/', '/lp/short/']) {
    const file = resolve(folder, `.${path}`, 'index.html'), [title, description] = texts.landing;
    let html = await readFile(file, 'utf8');
    html = html.replace(/<meta name="robots" content="noindex,follow">/g, '<meta name="robots" content="index,follow">')
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`).replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`)
      .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`).replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`)
      .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${absolute('/lp/', origin)}">`).replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${absolute('/lp/', origin)}">`)
      .replace('</head>', `<script type="application/ld+json" data-seo="schema">${json({ '@context': 'https://schema.org', '@graph': schema({ title, description, pathname: '/lp/', origin }) })}</script></head>`);
    html = html.replace(/<img ([^>]*src="(\/images\/[^"/]+-card-20261004)\.webp"[^>]*)>/g, (tag, attrs, base) => attrs.includes('srcset=') ? tag : `<img ${attrs} srcset="${base}-150w.webp 150w, ${base}-300w.webp 300w, ${base}.webp 585w" sizes="${attrs.includes('loading="lazy"') ? 'auto, ' : ''}(max-width:760px) 300px, 220px">`);
    await writeFile(file, html);
  }
  if (!origin) { await writeFile(resolve(folder, 'robots.txt'), 'User-agent: *\nDisallow: /\n'); return; }
  await writeFile(resolve(folder, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(path => `<url><loc>${esc(absolute(path, origin))}</loc></url>`).join('')}</urlset>`);
  const maps = ['/sitemap.xml', '/seder/sitemap.xml', '/cv/sitemap.xml', '/alenu/sitemap.xml', '/Koralevents/sitemap.xml', '/pdf-studio/sitemap.xml', '/sitemap-sites.xml'];
  await writeFile(resolve(folder, 'robots.txt'), `User-agent: *\nAllow: /\n${maps.map(m => `Sitemap: ${absolute(m, origin)}`).join('\n')}\n`);
}

// Builds the whole site into dist/. No dependencies: the server runs this file with plain Node on every release.
//   home            src/home/page.mjs + work.mjs + sites/        -> /
//   inner pages     src/home/inner.mjs                           -> /work/*, /services/*, /about/, legal, 404
//   paid landings   scripts/landing.mjs (old design, unchanged)  -> /lp/, /lp/short/
import { readFile, writeFile, mkdir, cp, readdir, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { studio } from '../src/projects.mjs';
import { services } from '../src/seo-content.mjs';
import { homePage, homeFooter } from '../src/home/page.mjs';
import { createInner, cases } from '../src/home/inner.mjs';
import { landingPage } from './landing.mjs';
import { clothPage } from '../src/home/cloth.mjs';
import { finishSite, describe, texts } from './seo.mjs';
import { legalPages } from '../src/legal.mjs';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const destination = resolve(root, 'dist');
const from = (...p) => resolve(root, ...p), to = (...p) => resolve(destination, ...p);
const clean = html => html.replace(/[\t ]+$/gm, '');

async function filesIn(folder, base = '') {
  const all = await readdir(resolve(folder, base), { withFileTypes: true });
  return (await Promise.all(all.map(e => e.isDirectory() ? filesIn(folder, `${base}${e.name}/`) : `${base}${e.name}`))).flat();
}
/** Size of an MP4's picture, read from its track header, so every video reserves its space. */
async function videoSize(file) {
  const data = await readFile(file);
  for (let i = data.indexOf('tkhd'); i > 0; i = data.indexOf('tkhd', i + 4)) {
    const at = i + 4 + (data[i + 4] === 1 ? 88 : 76), width = data.readUInt32BE(at) >>> 16, height = data.readUInt32BE(at + 4) >>> 16;
    if (width && height) return { width, height };
  }
  return null;
}

export async function build() {
  const origin = process.env.SITE_ORIGIN || null;
  // Writes over an older dist and removes nothing. Releases start empty: .gitattributes keeps dist out of the archive
  // the server builds from.
  await mkdir(destination, { recursive: true });
  await cp(from('public'), destination, { recursive: true });
  for (const file of ['styles.css', 'app.js']) await cp(from('src', file), to(file));

  // Browser modules live under a folder named by their content, so a release never mixes old and new files.
  const home = from('src/home'), browser = (await filesIn(home)).filter(f => /\.(js|css)$/.test(f)).sort();
  // What the first screen wears, and what everything below it wears: the second never holds up the first.
  const hero = ['home.css', 'site-core.css'], later = ['show.css', 'offer.css', 'thread.css', 'phone.css', 'finale.css'].filter(f => browser.includes(f));
  const digest = createHash('sha256');
  for (const f of browser) digest.update(f).update(await readFile(resolve(home, f)));
  const hash = digest.digest('hex').slice(0, 12);
  for (const f of browser.filter(f => ![...hero, ...later].includes(f))) { await mkdir(dirname(to('h', hash, f)), { recursive: true }); await cp(resolve(home, f), to('h', hash, f)); }
  const join = async list => (await Promise.all(list.map(f => readFile(resolve(home, f), 'utf8')))).join('\n');
  await writeFile(to('h', hash, 'home.css'), await join(hero)); await writeFile(to('h', hash, 'rest.css'), await join(later));

  const media = {};
  for (const f of await readdir(from('public/media')).catch(() => [])) if (f.endsWith('.mp4')) {
    const name = f.slice(0, -4);
    const size = await videoSize(from('public/media', f));
    if (!size) { console.warn(`Skipped ${f}: not a finished film`); continue; }      // check.mjs refuses to release this
    await stat(from('public/media', `${name}.webp`));
    media[name] = size;
  }

  // What the first screen needs, so the browser asks for all of it at once instead of finding it file by file.
  const first = ['home.js', 'stage.js', 'hall.js', 'silk.js', 'looks.js', 'site-core.js', 'ads.js', 'owner.js', 'tell.js', ...browser.filter(f => f.startsWith('sites/'))];

  const write = async (path, html) => { const file = path.endsWith('.html') ? to(`.${path}`) : to(`.${path}`, 'index.html'); await mkdir(dirname(file), { recursive: true }); await writeFile(file, clean(html)); };
  const head = (title, description, options = {}) => describe({ title, description, origin, ...options });
  await write('/', homePage({ studio, title: texts.home[0], description: texts.home[1], head: head(...texts.home, { pathname: '/', kind: 'home' }), hash, media, first }).replace('<!--FOOTER-->', homeFooter(studio)));

  const inner = createInner({ studio, hash, media, head });
  for (const p of cases) await write(`/work/${p.slug}/`, inner.casePage(p));
  for (const s of services) await write(`/services/${s.slug}/`, inner.servicePage(s));
  await write('/services/', inner.hubPage(...texts.hub));
  await write('/about/', inner.aboutPage(...texts.about));
  for (const l of legalPages(studio)) await write(`/${l.path}/`, inner.legalPage(l));
  await write('/cloth/', clothPage({ studio, hash, title: texts.cloth[0], description: texts.cloth[1], head: head(...texts.cloth, { pathname: '/cloth/' }) }));
  await write('/404.html', inner.notFound());
  // The game was called KAID until 23 December 2026: its old project page leads to the new one.
  await write('/work/kaid/', '<!doctype html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="robots" content="noindex"><link rel="canonical" href="https://lawebs.co.il/work/shay/"><meta http-equiv="refresh" content="0;url=/work/shay/"><title>SHAY | LA webs</title></head><body><h1>SHAY</h1><p><a href="/work/shay/">לעמוד המשחק</a></p></body></html>');
  // Libi Diamonds' site was switched off (it answers 410), so its project page now leads to the work itself.
  await write('/work/libi/', '<!doctype html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/#work"><title>העבודות | LA webs</title></head><body><h1>העבודות של LA webs</h1><p><a href="/">לעמוד הבית</a></p></body></html>');

  await write('/lp/', landingPage());
  await write('/lp/short/', landingPage({ short: true }));
  await finishSite(destination, { origin, paths: ['/', ...cases.map(p => `/work/${p.slug}/`), '/services/', ...services.map(s => `/services/${s.slug}/`), '/about/', '/cloth/', '/lp/'] });
  console.log(`Built the homepage, ${cases.length} project pages and ${services.length + 1} service pages (${hash}).`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();

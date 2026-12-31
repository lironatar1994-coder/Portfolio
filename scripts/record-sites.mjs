// Records the films of the work section: each live public site, starting on its own hero, then a calm look around.
//   node scripts/record-sites.mjs [gifts|bestpresent|bestpresent-en|life|reuven|shay|koral ...] [--wide|--tall] [--out <folder>]
// It only looks and touches as a visitor: nothing is sent, ordered or signed up for. Life is filmed in its public demo.
// Films go to public/media/<slug>-wide.mp4 (1280x800) and -tall.mp4 (540x1168), each with a .webp poster of the hero.
// The small phone beside the computer on the homepage (-pocket.mp4, 360x778) is made from the tall film.
import { chromium } from '@playwright/test';
import { mkdtemp, writeFile, rm, stat, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const args = process.argv.slice(2), outAt = args.indexOf('--out');
const out = outAt >= 0 ? args.splice(outAt, 2)[1] : fileURLToPath(new URL('../public/media', import.meta.url));
const shapes = args.includes('--wide') ? ['wide'] : args.includes('--tall') ? ['tall'] : ['wide', 'tall'], only = args.filter(a => !a.startsWith('--'));
const ffmpeg = process.env.FFMPEG || 'C:/Program Files/DownloadHelper CoApp/ffmpeg.exe';
await mkdir(out, { recursive: true });

const wait = ms => new Promise(r => setTimeout(r, ms));
/** A slow, even glide of the page, as a hand on a trackpad would do it. */
const glide = (page, to, ms) => page.evaluate(([to, ms]) => new Promise(done => {
  const at = typeof to === 'number' ? to : document.querySelector(to[0]).getBoundingClientRect().top + scrollY + to[1], from = scrollY, t0 = performance.now();
  const step = now => { const t = Math.min(1, (now - t0) / ms), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; scrollTo({ top: from + (at - from) * e, behavior: 'instant' }); t < 1 ? requestAnimationFrame(step) : done(); };
  requestAnimationFrame(step);
}), [to, ms]);

const sites = {
  gifts: { url: 'https://lawebs.co.il/beautifulgifts/', async play(p, tall) { await wait(5200); await glide(p, tall ? 900 : 1080, 2600); await wait(500); await glide(p, tall ? 1750 : 1980, 2400); await wait(900); } },
  bestpresent: { url: 'https://bestpresent.co.il/', async play(p) { await wait(3000); await glide(p, ['.wf-watch', -90], 1900); await wait(1500); await glide(p, ['.op', -30], 2000); await wait(3200); } },
  'bestpresent-en': { url: 'https://bestpresent.gift/', locale: 'en-US', async play(p) { await wait(5200); await glide(p, ['.band.op', -20], 2200); await wait(1700); await glide(p, ['.wf-watch', -80], 1700); await wait(1000); } },
  life: {
    url: 'https://lawebs.co.il/life/', zone: process.env.LIFE_ZONE || 'America/New_York',      // the scenery follows the hour: this one is its evening
    async before(p) { for (const name of ['לא הערב', 'לא עכשיו']) await p.getByRole('button', { name }).click({ timeout: 2500 }).catch(() => {}); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(1200); },
    async play(p) { await wait(2400); await p.getByRole('button', { name: /^אימון, יום/ }).click({ timeout: 3000 }); await wait(4600); await p.getByRole('button', { name: 'נתונים', exact: true }).first().click({ timeout: 3000 }); await wait(3000); },
  },
  reuven: { url: 'https://www.dfusreuven.co.il/', async play(p, tall) { await wait(3400); await glide(p, ['.ho-try', tall ? -70 : -110], 2400); await wait(500); const box = p.locator('.ho-try #name'); await box.click({ timeout: 5000 }); for (const c of 'נועה') { await p.keyboard.type(c); await wait(230); } await wait(2600); } },
  koral: { url: 'https://lawebs.co.il/Koralevents', async play(p) { await wait(5000); await glide(p, ['.k-coming', -10], 2800); await wait(2400); } },
  // The game opens on its own first screen. SHAY_TAIL=<an earlier film with a fight in it> adds a few seconds of play after it.
  shay: { url: 'https://lawebs.co.il/shay/', async before(p) { await wait(9000); }, async play() { await wait(5000); }, tail: { from: 1.9, long: 4.2 }, shapes: ['wide'] },
};

function pocket(slug) {
  const to = join(out, `${slug}-pocket`);
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', join(out, `${slug}-tall.mp4`), '-vf', 'scale=360:778:flags=lanczos,setsar=1', '-an', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '29', '-movflags', '+faststart', `${to}.mp4`]);
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', `${to}.mp4`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '78', `${to}.webp`]);
}
async function record(browser, slug, shape) {
  const s = sites[slug], tall = shape === 'tall';
  const context = await browser.newContext({ ...(tall ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } }), locale: s.locale || 'he-IL', timezoneId: s.zone || 'Asia/Jerusalem' });
  const page = await context.newPage(), cdp = await context.newCDPSession(page), folder = await mkdtemp(join(tmpdir(), 'film-')), frames = [], writes = [];
  try {
    await page.goto(s.url, { waitUntil: 'load', timeout: 60000 }); await page.evaluate(() => document.fonts.ready); await wait(500);
    await s.before?.(page);
    cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
      const name = `${String(frames.length).padStart(5, '0')}.jpg`; frames.push([name, metadata.timestamp]); writes.push(writeFile(join(folder, name), Buffer.from(data, 'base64')));
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 94, maxWidth: tall ? 780 : 1440, maxHeight: tall ? 1688 : 900 });
    const t0 = Date.now(); await s.play(page, tall); const long = (Date.now() - t0) / 1000;
    await cdp.send('Page.stopScreencast'); await Promise.all(writes);
    // Every frame stays until the next one came; a still page sends none.
    const list = frames.map(([name, at], n) => `file '${name}'\nduration ${Math.max(.001, (n + 1 < frames.length ? frames[n + 1][1] : frames[0][1] + long) - at).toFixed(4)}`).join('\n') + `\nfile '${frames.at(-1)[0]}'\n`;
    await writeFile(join(folder, 'list.txt'), list);
    // The computer's film runs at 60: with two films of 30 on the page Chrome slows the whole page down to 30 as well.
    const film = join(out, `${slug}-${shape}.mp4`), size = tall ? '540:1168' : '1280:800', fit = `scale=${size}:flags=lanczos,fps=${tall ? 30 : 60},format=yuv420p,setsar=1`;
    const input = ['-f', 'concat', '-safe', '0', '-i', 'list.txt'], tail = s.tail && process.env.SHAY_TAIL ? ['-ss', `${s.tail.from}`, '-t', `${s.tail.long}`, '-i', process.env.SHAY_TAIL] : [];
    const graph = tail.length ? ['-filter_complex', `[0:v]${fit}[a];[1:v]${fit}[b];[a][b]concat=n=2:v=1[v]`, '-map', '[v]'] : ['-vf', fit];
    for (let crf = 25; crf <= 34; crf += 2) {
      execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...input, ...tail, ...graph, '-an', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-crf', `${crf}`, '-g', '180', '-movflags', '+faststart', film], { cwd: folder });
      if ((await stat(film)).size < (tall ? 1.05e6 : 1.45e6)) break;
    }
    execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', '0', '-i', film, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '80', join(out, `${slug}-${shape}.webp`)]);
    if (tall) pocket(slug);
    console.log(`${slug}-${shape}: ${frames.length} frames, ${long.toFixed(1)}s, ${Math.round((await stat(film)).size / 1024)} KB, poster ${Math.round((await stat(join(out, `${slug}-${shape}.webp`))).size / 1024)} KB`);
  } finally { await context.close(); await rm(folder, { recursive: true, force: true }); }
}

const jobs = Object.keys(sites).filter(k => !only.length || only.includes(k)).flatMap(k => (sites[k].shapes || ['wide', 'tall']).filter(x => shapes.includes(x)).map(x => [k, x]));
const line = async () => { const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }); for (let job; (job = jobs.shift());) await record(browser, ...job).catch(e => console.log(job.join('-'), 'FAILED', e.message.slice(0, 300))); await browser.close(); };
await Promise.all([line(), line(), line()]);

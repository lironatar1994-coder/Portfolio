// Renders the picture people see when the link is shared: the real cloth, woven by the site itself.
//   node scripts/build.mjs, serve dist on http://127.0.0.1:4173, then: node scripts/render-share.mjs
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { stat } from 'node:fs/promises';
import { shareImage } from './seo.mjs';

const out = resolve(fileURLToPath(new URL('../public', import.meta.url)), `.${shareImage}`);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${process.env.BASE || 'http://127.0.0.1:4173'}/#b=${encodeURIComponent('העסק שלכם')}&f=food`);
await page.addStyleTag({ content: `.top,.label{display:none!important}.opening{padding:54px 64px 60px!important;grid-template-rows:auto minmax(0,1fr)!important}.open-copy p{display:none}.open-copy h1{font-size:58px!important}.open-copy::after{content:'LA webs';direction:ltr;font:700 40px/1 'Miriam Libre';letter-spacing:-.05em;align-self:flex-start}.name-space{margin:26px 0 0!important}` });
await page.setViewportSize({ width: 1201, height: 630 }); await page.setViewportSize({ width: 1200, height: 630 });
await page.waitForTimeout(3600);
await page.screenshot({ path: out, type: 'jpeg', quality: 84 });
await browser.close();
console.log(`${out} (${Math.round((await stat(out)).size / 1024)} KB)`);

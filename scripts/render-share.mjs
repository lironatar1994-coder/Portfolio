// Renders the pictures that stand for the site elsewhere: the one people see when the link is shared (the real hero, with
// its wall of live sites) and the app icons, drawn from public/favicon.svg.
//   npm run dev, then: node scripts/render-share.mjs [icons|share]
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import { shareImage } from './seo.mjs';

const home = fileURLToPath(new URL('../public', import.meta.url)), only = process.argv[2];
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const told = async file => console.log(`${file} (${Math.round((await stat(file)).size / 1024)} KB)`);

if (only !== 'share') {
  const svg = await readFile(resolve(home, 'favicon.svg'), 'utf8');
  for (const size of [180, 192]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } }), out = resolve(home, `la-icon-shani-${size}.png`);
    // Phones cut the corners of an icon themselves, so the colour runs to the edge.
    await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg.replace('rx="72"', 'rx="0"')}`);
    await page.screenshot({ path: out }); await page.close(); await told(out);
  }
}
if (only !== 'icons') {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } }), out = resolve(home, `.${shareImage}`);
  await page.goto(process.env.BASE || 'http://127.0.0.1:4173/');
  await page.addStyleTag({ content: `.top,.sound-float,.opening form,.opening .steps,.open-copy p{display:none!important}.opening{padding:36px 40px 30px!important}.open-copy h1{font-size:104px!important}.open-copy::after{content:'LA webs';display:block;margin-top:10px;direction:ltr;font:700 34px/1 'Miriam Libre';letter-spacing:-.05em}.hall-space{width:132%!important;margin:22px 0 0!important}` });
  // The page measures its middle card when the window changes.
  await page.setViewportSize({ width: 1240, height: 630 }); await page.waitForTimeout(400); await page.setViewportSize({ width: 1200, height: 630 });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: out, type: 'jpeg', quality: 86 }); await told(out);
}
await browser.close();

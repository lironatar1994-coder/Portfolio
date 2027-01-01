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
  // The hero as a visitor meets it: the red car, the question, and the thread that waits. Without the menu, and standing still.
  await page.addStyleTag({ content: `.top nav{display:none!important}.pen::after{animation:none!important}.top .mark{font-size:34px!important}.opening h1{right:calc(var(--gut) + 200px)!important;font-size:22px!important}.pl-q{top:96px!important}.pl-name{top:164px!important}.pen{top:390px!important}.plate img{transform:translateX(-46px)}` });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: out, type: 'jpeg', quality: 86 }); await told(out);
}
await browser.close();

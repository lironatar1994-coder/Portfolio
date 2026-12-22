// The two paid landing pages. Their design is separate from the homepage; campaigns point at them.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

function observeErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(`JavaScript: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') errors.push(`Console: ${message.text()}`); });
  page.on('response', response => {
    if (response.url().startsWith('http://127.0.0.1:4173') && response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`);
  });
  return errors;
}

async function ready(page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  // Let entrance animations finish (scroll-driven ones never "finish", so they are skipped and a 2.5s cap applies).
  await page.evaluate(() => Promise.race([
    Promise.allSettled(document.getAnimations().filter(a => !(typeof ScrollTimeline !== 'undefined' && a.timeline instanceof ScrollTimeline)).map(a => a.finished)),
    new Promise(resolve => setTimeout(resolve, 2500)),
  ]));
}

async function expectImages(page) {
  const images = page.locator('img');
  expect(await images.count()).toBeGreaterThan(0);
  for (const image of await images.all()) {
    if (await image.isVisible()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0), {
        message: `Image should load: ${await image.getAttribute('src')}`,
      }).toBe(true);
    }
  }
}

async function settleScroll(page) {
  await page.evaluate(() => new Promise(resolve => {
    let last = scrollY, since = performance.now();
    const tick = now => {
      if (scrollY !== last) { last = scrollY; since = now; }
      if (now - since >= 150) resolve(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }));
}

async function expectNoOverflow(page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document, `Document overflow at ${dimensions.viewport}px`).toBeLessThanOrEqual(dimensions.viewport + 1);
  expect(dimensions.body, `Body overflow at ${dimensions.viewport}px`).toBeLessThanOrEqual(dimensions.viewport + 1);
}

async function expectAccessible(page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = results.violations.filter(item => ['serious', 'critical'].includes(item.impact));
  expect(serious.map(item => ({
    id: item.id, impact: item.impact, help: item.help,
    nodes: item.nodes.map(node => ({ target: node.target, summary: node.failureSummary })),
  }))).toEqual([]);
}

test('ads landing page matches the ad group and writes the WhatsApp message from the form', async ({ page, context }) => {
  const errors = observeErrors(page);
  await page.goto('/lp/?t=hazmanot');
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', 'index,follow');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://lawebs.co.il/lp/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('מערכת הזמנות אונליין' + 'לעסק שלך.');
  await expect(page.locator('form.lead:visible input[name="w"]:checked')).toHaveValue('מערכת הזמנות');
  await expect(page.locator('.site-nav')).toHaveCount(0); // no navigation leaks on the ad page
  // the form is a conversation: one question at a time, each answer sent with Enter, the need as a quick reply
  const form = page.locator('form.lead:visible');
  await form.scrollIntoViewIfNeeded();
  await expect(form.locator('input[name="b"]')).toBeHidden();
  await form.locator('input[name="n"]').press('Enter'); // an empty answer does not move on
  await expect(form.locator('input[name="b"]')).toBeHidden();
  await form.locator('input[name="n"]').fill('דנה');
  await form.locator('input[name="n"]').press('Enter');
  await expect(form.locator('[data-echo]')).toHaveText(', דנה');
  await form.locator('input[name="b"]').fill('פיצרייה ברמת גן');
  await form.locator('input[name="b"]').press('Enter');
  await form.locator('.chip', { hasText: 'מערכת הזמנות' }).click();
  await expect(form.locator('.lead-bubble')).toContainText('אני דנה (פיצרייה ברמת גן)');
  const [popup] = await Promise.all([context.waitForEvent('page'), page.locator('form.lead:visible .lead-submit').click()]);
  expect(decodeURIComponent(popup.url()).replaceAll('+', ' ')).toContain('אשמח לשמוע על מערכת הזמנות לעסק שלי'); // WhatsApp's redirect encodes spaces as +
  await popup.close();
  await page.goto('/lp/?t=<script>');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('אתר שנבנה לעסק שלך' + 'ומביא אליו פניות.');
  await expectNoOverflow(page);
  expect(errors).toEqual([]);
});

test('landing page has no serious or critical WCAG violations', async ({ page }) => {
  await page.goto('/lp/');
  await page.locator('.lead-deck').scrollIntoViewIfNeeded();
  await expect(page.locator('.lead-deck')).toHaveClass(/is-dealt/);
  await page.waitForTimeout(1200); // let the deal land
  await expectAccessible(page);
});

test('on phones the landing page shows proof before the form', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Phone order only');
  await page.goto('/lp/');
  await expect(page.locator('.lead-deck .lead')).toBeHidden();
  await expect(page.locator('.lp-deck-cta')).toBeVisible();
  const form = page.locator('#lead-m');
  await expect(form).toBeAttached();
  // the phone form comes after the work and the process
  const order = await page.evaluate(() => ['.lp-work', '#process', '#lead-m'].map(s => document.querySelector(s).getBoundingClientRect().top + scrollY));
  expect(order[0]).toBeLessThan(order[2]);
  expect(order[1]).toBeLessThan(order[2]);
  await page.locator('.lp-deck-cta').click();
  await expect(form).toBeInViewport();
});

test('short landing page shows each project once and ends in the form on phones', async ({ page }, testInfo) => {
  const errors = observeErrors(page);
  const response = await page.goto('/lp/short/');
  expect(response.status()).toBe(200);
  await ready(page);
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', 'index,follow');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://lawebs.co.il/lp/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('אתר שנבנה לעסק שלך');
  await expect(page.locator('.scene')).toHaveCount(0);
  await expect(page.locator('.inc-stage')).toHaveCount(0);
  await expect(page.locator('#faq details.qa')).toHaveCount(5);
  await expect(page.locator('.lp-cards .lp-card')).toHaveCount(4);
  if (testInfo.project.name === 'mobile') {
    await expect(page.locator('.deck-card').first()).toBeVisible(); // the deck is the work on phones
    await expect(page.locator('.lp-work')).toBeHidden();
    await expect(page.locator('.deck-names a[target="_blank"]')).toHaveCount(4);
    await expect(page.locator('#contact')).toBeHidden();
    const faqTop = await page.locator('#faq').evaluate(el => el.getBoundingClientRect().top + scrollY);
    const formTop = await page.locator('.lp-lead-m').evaluate(el => el.getBoundingClientRect().top + scrollY);
    expect(formTop).toBeGreaterThan(faqTop);
  } else {
    await expect(page.locator('.lead-deck .lead')).toBeVisible();
  }
  await expectImages(page);
  await expectNoOverflow(page);
  expect(errors).toEqual([]);
  await expectAccessible(page);
});

import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The homepage sells by doing: a typed name becomes a working site, and an order sent from it reaches the owner's
// screen. These tests walk that road, and check the page still works for someone who takes none of it.

const watch = page => {
  const problems = [];
  page.on('pageerror', error => problems.push(error.message));
  page.on('response', response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
  return problems;
};
const toDemo = page => page.evaluate(() => scrollTo(0, innerHeight * 2.2));

test('a typed name becomes a working site, and its order reaches the owner and comes back', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/');
  await page.locator('#biz').fill('ברק שיפוצים');
  await expect(page.locator('input[name=field][value=build]')).toBeChecked();
  await page.getByRole('button', { name: 'לארוג לי אתר' }).click();
  await expect(page.locator('.site h2').first()).toHaveText('ברק שיפוצים');
  await expect(page.locator('.theatre')).toHaveClass(/is-site/, { timeout: 9000 });
  await toDemo(page);
  await expect(page.locator('.theatre')).toHaveClass(/is-demo/);

  await page.locator('.site [data-open]:visible').first().click();
  const sheet = page.locator('.site .flow');
  await expect(sheet).toBeVisible();
  if (await sheet.locator('[data-go=when]').isDisabled()) await sheet.locator('[data-pick]').first().click();
  await sheet.locator('[data-go=when]').click();
  await sheet.locator('[data-when]').first().click();
  await sheet.locator('[data-go=send]').click();
  const approve = page.locator('.board [data-ok]');
  await expect(approve).toBeVisible();
  await approve.click();
  await expect(page.locator('.bd-chat .is-in')).toBeVisible();
  await expect(sheet.locator('.is-ok')).toHaveCount(1);

  const message = decodeURIComponent(await page.locator('.verse-end [data-wa]').getAttribute('href'));
  expect(message).toContain('ברק שיפוצים');
  expect(message).toContain('wa.me/972508611888');
  expect(problems).toEqual([]);
});

test('the page stays at the top while loading and while a name is typed', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.locator('#biz').fill('עו״ד כהן');
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => scrollY)).toBeLessThan(60);
  await expect(page.locator('input[name=field][value=law]')).toBeChecked();
});

test('an order sent early still reaches the owner, and a name typed without the button is kept', async ({ page }) => {
  await page.goto('/');
  await page.locator('#biz').fill('בית קפה תמר');
  await page.getByRole('button', { name: 'לארוג לי אתר' }).click();
  await expect(page.locator('.theatre')).toHaveClass(/is-site/, { timeout: 9000 });
  await page.waitForTimeout(900);
  await page.locator('.site [data-open]:visible').first().click();
  const sheet = page.locator('.site .flow');
  if (await sheet.locator('[data-go=when]').isDisabled()) await sheet.locator('[data-pick]').first().click();
  await sheet.locator('[data-go=when]').click(); await sheet.locator('[data-when]').first().click(); await sheet.locator('[data-go=send]').click();
  await page.locator('.board [data-ok]').click();
  await expect(page.locator('.bd-chat .is-in')).toHaveCount(1);

  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(900);
  await page.locator('#biz').fill('נגריית דוד');
  await page.locator('#biz').blur();
  await page.evaluate(() => scrollTo(0, innerHeight * 1.05));
  await expect(page.locator('.site h2').first()).toContainText('נגריית דוד');
  expect(decodeURIComponent(await page.locator('.verse-end [data-wa]').getAttribute('href'))).toContain('נגריית דוד');
});

test('on a phone the client films are stories, and the first screen says what to do', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'phones only');
  await page.setViewportSize({ width: 360, height: 620 });
  await page.goto('/');
  await expect(page.getByText('כתבו את שם העסק, ותראו אותו הופך לאתר.')).toBeInViewport();
  await expect(page.locator('.chips')).toBeInViewport();
  await page.evaluate(() => { const e = document.querySelector('.proof-reel'); scrollTo(0, e.getBoundingClientRect().top + scrollY); });
  await expect(page.locator('#panel-reuven .who')).toBeVisible();
  await page.touchscreen.tap(80, 300);
  await expect(page.locator('#panel-koral .who')).toBeVisible();
  await page.touchscreen.tap(330, 300);
  await expect(page.locator('#panel-reuven .who')).toBeVisible();
});

test('broken links in the address do not break the page', async ({ page }) => {
  const problems = watch(page);
  await page.goto(`/#b=${encodeURIComponent('א'.repeat(27) + '😀😀')}&f=constructor`);
  await page.evaluate(() => scrollTo(0, innerHeight * 1.05));
  await expect(page.locator('.site h2').first()).toBeVisible();
  expect(problems).toEqual([]);
});

test('a shared link opens with the name in place, and markup in a name stays text', async ({ page }) => {
  await page.goto(`/#b=${encodeURIComponent('<img src=x onerror=1>')}&f=shop`);
  await page.evaluate(() => scrollTo(0, innerHeight * 1.05));
  await expect(page.locator('.site.s-shop')).toBeVisible();
  await expect(page.locator('.site h2').first()).toContainText('<img');
  expect(await page.locator('.site img[src=x]').count()).toBe(0);
});

test('ask for an ad, sales or a CRM, and it is running for this business; the bot is a wink at the end', async ({ page }) => {
  const problems = watch(page);
  const scene = n => page.evaluate(n => { const e = document.querySelector('.needs'); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * (n * 1.1 + .25)); }, n);
  await page.goto(`/#b=${encodeURIComponent('גלריה תמר')}&f=shop`);
  await page.evaluate(() => scrollTo(0, innerHeight * 1.05)); await page.waitForTimeout(300);
  await scene(0);
  await expect(page.locator('.shot-end.is-on .card b')).toHaveText('גלריה תמר', { timeout: 8000 });       // the ad ends on their name
  await scene(1);
  await expect(page.locator('.drops li').nth(2)).toBeAttached({ timeout: 7000 });                           // sales arrive by themselves
  await scene(2);
  await expect(page.locator('.crm-sum output')).not.toHaveText('2,100', { timeout: 9000 });
  expect(decodeURIComponent(await page.locator('.n-ad [data-wa]').getAttribute('href'))).toContain('אני רוצה פרסומת');
  await expect(page.locator('.btw')).toBeHidden();
  await page.locator('.talk-chat summary').first().click();
  await expect(page.locator('.btw')).toBeVisible({ timeout: 4000 });
  expect(problems).toEqual([]);
});

test('every field builds a site that stays inside its frame at every width', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'sizes are set by hand here');
  await page.goto('/');
  await page.evaluate(() => scrollTo(0, innerHeight * 1.05));
  for (const field of await page.locator('#tools-field option').evaluateAll(all => all.map(o => o.value))) {
    await page.locator('#tools-field').selectOption(field);
    const spill = await page.evaluate(async () => {
      const frame = document.querySelector('.frame'), site = document.querySelector('.site'), out = [];
      const keep = frame.style.cssText;
      for (const [w, h] of [[1440, 836], [1100, 760], [760, 820], [390, 780]]) {
        frame.style.width = `${w}px`; frame.style.height = `${h}px`; frame.style.transform = 'none';
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const name = site.querySelector('h2').getBoundingClientRect(), box = site.getBoundingClientRect();
        if (name.left < box.left - 2 || name.right > box.right + 2 || name.top < box.top - 2 || name.bottom > box.bottom + 2) out.push(`${w}: name outside`);
      }
      frame.style.cssText = keep; return out;
    });
    expect(spill, field).toEqual([]);
  }
});

test('the page has no sideways scroll, and no serious accessibility problems', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  for (const stop of [0, 1.05, 2.2]) {
    await page.evaluate(v => scrollTo(0, innerHeight * v), stop); await page.waitForTimeout(900);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => `${stop}: ${v.id} ${v.nodes.map(n => n.target).slice(0, 4)}`)).toEqual([]);
  }
});

test('with reduced motion everything is on the page, flat and usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.board')).toBeVisible();
  await expect(page.locator('.verse-end h2')).toBeVisible();
  await page.locator('.site [data-open]:visible').first().click();
  await expect(page.locator('.site .flow')).toBeVisible();
});

test('without scripts the work, the prices and the contact are all readable', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/');
  for (const text of ['רוצים פרסומת?', 'צריכים CRM?', 'וזה כבר באוויר.']) await expect(page.getByRole('heading', { name: text })).toBeVisible();
  await expect(page.locator('.verse-end [data-wa]')).toBeVisible();
  await context.close();
});

test('project and service pages carry the new design and lead somewhere', async ({ page }) => {
  const problems = watch(page);
  for (const path of ['/work/reuven/', '/work/kaid/', '/work/sos/', '/services/', '/services/web-apps/', '/about/', '/privacy/']) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'נדבר על הפרויקט שלכם' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
  expect(problems).toEqual([]);
});

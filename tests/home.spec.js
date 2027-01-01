import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The homepage sells by doing: a typed name becomes a working site, and an order sent from it reaches the owner's
// screen. These tests walk that road, and check the page still works for someone who takes none of it.
// The hero is pinned for 2.16 screens (stage.js, SWAP): scrolling there only swaps the site in the middle.

const watch = page => {
  const problems = [];
  page.on('pageerror', error => problems.push(error.message));
  page.on('response', response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
  return problems;
};
const INTRO = 1, HERO = INTRO, to = (page, screens) => page.evaluate(v => scrollTo(0, innerHeight * v), HERO + screens);
const toDemo = page => to(page, 2.2);
const mine = page => page.locator('.frame > .site:not(.site-old):not(.site-pass)');
const asked = (page, n) => expect(page.locator('.theatre')).toHaveAttribute('data-ask', `${n}`);
/** From the first screen to the second, where there is a line to write on. */
const toLine = async page => { await page.evaluate(v => { if (document.querySelector('.theatre').classList.contains('is-intro')) scrollTo(0, innerHeight * v); }, INTRO); await expect(page.locator('.theatre')).not.toHaveClass(/is-intro/); await page.waitForTimeout(250); };
/** The two questions, as a visitor answers them: the name, Enter, the field (already written when the name says it), Enter. */
async function answer(page, name, trade) {
  await toLine(page);
  await page.locator('#biz').fill(name); await page.keyboard.press('Enter'); await asked(page, 2);
  if (trade) { await page.locator('#trade').fill(trade); await expect(page.getByRole('option').first()).toBeVisible(); }
  else await expect(page.locator('#trade')).not.toHaveValue('');
  await page.keyboard.press('Enter'); await asked(page, 3);
  await expect(mine(page).locator('h2').first()).toContainText(name); await page.waitForTimeout(2600);      // their site arrives
}
/** Into the site, by pressing it. */
async function goIn(page) { await page.locator('.dive').click(); await expect(page.locator('.theatre')).toHaveClass(/is-site/, { timeout: 9000 }); }

// The sections under the hero arrive a moment after it (class "bare" on <html> until then).
const whole = page => page.waitForFunction(() => !document.documentElement.classList.contains('bare'));
const open = async (page, path) => { await page.goto(path); await whole(page); };

test('a typed name becomes a working site, and its order reaches the owner and comes back', async ({ page }) => {
  const problems = watch(page);
  await open(page, '/');
  await answer(page, 'ברק שיפוצים');
  await expect(page.locator('#tools-field')).toHaveValue('renovation');
  await goIn(page);
  await toDemo(page);
  await expect(page.locator('.theatre')).toHaveClass(/is-demo/);

  await page.locator('.frame > .site [data-open]:visible').first().click();
  const sheet = page.locator('.frame > .site .flow');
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
  await open(page, '/');
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator('#top-bar .mark')).toBeInViewport();                 // the bar once hid while the lower sections were on their way
  await page.waitForTimeout(2200);
  await expect(page.locator('#top-bar .mark')).toBeInViewport();
  await toLine(page); await page.locator('#biz').fill('עו״ד כהן');
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => scrollY / innerHeight)).toBeCloseTo(INTRO, 1);
  await expect(page.locator('#tools-field')).toHaveValue('law');
});

test('an order sent early still reaches the owner, and the name can be changed afterwards', async ({ page }) => {
  test.setTimeout(60_000);                                                                        // the whole road, twice
  await open(page, '/');
  await answer(page, 'בית קפה תמר'); await goIn(page);
  await page.waitForTimeout(900);
  await page.locator('.frame > .site [data-open]:visible').first().click();
  const sheet = page.locator('.frame > .site .flow');
  await sheet.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));                // it slides in; a click before that makes the robot scroll the page
  if (await sheet.locator('[data-go=when]').isDisabled()) await sheet.locator('[data-pick]').first().click();
  await sheet.locator('[data-go=when]').click(); await sheet.locator('[data-when]').first().click(); await sheet.locator('[data-go=send]').click();
  await page.locator('.board [data-ok]').click();
  await expect(page.locator('.bd-chat .is-in')).toHaveCount(1);

  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(900);
  await page.getByRole('button', { name: 'שם אחר' }).first().click(); await asked(page, 1);
  await answer(page, 'נגריית דוד');
  await expect(page.locator('.frame > .site h2').first()).toContainText('נגריית דוד');
  expect(decodeURIComponent(await page.locator('.verse-end [data-wa]').getAttribute('href'))).toContain('נגריית דוד');
});

test('on a phone the client films are stories, and the first screen says what to do', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'phones only');
  await page.setViewportSize({ width: 360, height: 620 });
  await open(page, '/');
  await expect(page.locator('#hero-title')).toBeInViewport({ ratio: 1 }); await expect(page.locator('.go-on')).toBeInViewport({ ratio: 1 });
  await page.locator('.go-on').click(); await expect(page.locator('.theatre')).not.toHaveClass(/is-intro/); await page.waitForTimeout(900);
  await expect(page.getByRole('heading', { name: 'בואו נעשה לכם את זה.' })).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.plate .pl-q1').last()).toBeInViewport();
  await expect(page.locator('#biz')).toBeInViewport();
  await page.evaluate(() => { const e = document.querySelector('.proof-reel'); scrollTo(0, e.getBoundingClientRect().top + scrollY); });
  await expect(page.locator('#panel-gifts .who')).toBeVisible();
  await page.touchscreen.tap(80, 300);
  await expect(page.locator('#panel-bestpresent .who')).toBeVisible();
  await page.touchscreen.tap(330, 300);
  await expect(page.locator('#panel-gifts .who')).toBeVisible();
});

test('broken links in the address do not break the page', async ({ page }) => {
  const problems = watch(page);
  await open(page, `/#b=${encodeURIComponent('א'.repeat(27) + '😀😀')}&f=constructor`);
  await to(page, 1.05);
  await expect(page.locator('.frame > .site h2').first()).toBeVisible();
  expect(problems).toEqual([]);
});

test('a shared link opens with the name in place, and markup in a name stays text', async ({ page }) => {
  await open(page, `/#b=${encodeURIComponent('<img src=x onerror=1>')}&f=shop`);
  await to(page, 1.05);
  await expect(page.locator('.frame > .site.s-shop:not(.site-old)')).toBeVisible();
  await expect(page.locator('.frame > .site h2').first()).toContainText('<img');
  expect(await page.locator('.site img[src=x]').count()).toBe(0);
});

test('ask for an ad, sales or a CRM, and it is running for this business', async ({ page }) => {
  const problems = watch(page);
  const scene = n => page.evaluate(n => { const e = document.querySelector('.needs'); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * (n * 1.1 + .25)); }, n);
  await open(page, `/#b=${encodeURIComponent('גלריה תמר')}&f=shop`);
  await to(page, 1.05); await page.waitForTimeout(300);
  await scene(0);
  await expect(page.locator('.shot-end.is-on .card b')).toHaveText('גלריה תמר', { timeout: 14_000 });     // the ad ends on their name
  await scene(1);
  await expect(page.locator('.drops li').nth(2)).toBeAttached({ timeout: 7000 });                           // sales arrive by themselves
  await scene(2);
  await expect(page.locator('.crm-sum output')).not.toHaveText('2,100', { timeout: 9000 });
  expect(decodeURIComponent(await page.locator('.n-ad [data-wa]').getAttribute('href'))).toContain('אני רוצה פרסומת');
  expect(problems).toEqual([]);
});

test('every field builds a site that stays inside its frame at every width', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'sizes are set by hand here');
  test.setTimeout(60_000);
  await open(page, `/#b=${encodeURIComponent('הסטודיו של נועה')}&f=food`);
  await to(page, 1.05);
  const spills = () => page.evaluate(async () => {
    const frame = document.querySelector('.frame'), site = document.querySelector('.frame > .site'), out = [], keep = frame.style.cssText;
    document.querySelector('.site-old')?.remove();
    for (const [w, h] of [[1440, 836], [1100, 760], [760, 820], [390, 780]]) {
      frame.style.width = `${w}px`; frame.style.height = `${h}px`; frame.style.transform = 'none';
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const name = site.querySelector('h2').getBoundingClientRect(), box = site.getBoundingClientRect();
      if (name.left < box.left - 2 || name.right > box.right + 2 || name.top < box.top - 2 || name.bottom > box.bottom + 2) out.push(`${w}: name outside`);
    }
    frame.style.cssText = keep; return out;
  });
  for (const field of await page.locator('#tools-field option').evaluateAll(all => all.map(o => o.value))) {
    await page.locator('#tools-field').selectOption(field);
    expect(await spills(), field).toEqual([]);
  }
  for (const trade of ['pizza', 'barber', 'moving', 'dentist', 'swim', 'yoga']) {                 // one of every layout, and the signs
    await page.goto('about:blank'); await open(page, '/#b=' + encodeURIComponent('ד״ר אביגיל בן־דוד ובניה') + '&f=' + trade); await asked(page, 3); await page.evaluate(() => document.fonts.ready);
    expect(await spills(), trade).toEqual([]);
  }
});

test('the first screen says who and what, before any script; then the line to write on; somebody who only scrolls sees the logo weave a sample, then others', async ({ page }) => {
  const problems = watch(page);
  let go; const wait = new Promise(done => { go = done; });
  await page.route('**/home.js', async route => { await wait; await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  const logo = page.locator('.logo svg:visible'), title = page.getByRole('heading', { level: 1 });
  await expect(logo).toBeInViewport({ ratio: .9 }); await expect(title).toBeInViewport({ ratio: 1 });
  await expect(title).toContainText('בניית אתרים, אוטומציה עסקית ומערכות לחזון שלכם.');
  const a = await logo.boundingBox(), b = await title.boundingBox(); expect(b.y).toBeGreaterThan(a.y + a.height - 14);             // the words stand under the letters
  const still = a; go(); await whole(page); await page.waitForTimeout(700);
  const live = await page.locator('.logo').boundingBox(); for (const side of ['x', 'y', 'width']) expect(Math.abs(live[side] - still[side])).toBeLessThan(2);

  await toLine(page);
  await expect(page.getByRole('heading', { name: 'בואו נעשה לכם את זה.' })).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.pl-q1')).toHaveText('מה שם העסק שלכם?'); await expect(title).toBeHidden(); await asked(page, 1);

  const names = new Set();
  for (const step of [.45, .85, 1.2]) {
    await page.evaluate(v => scrollTo(0, innerHeight * v), INTRO + step);
    await asked(page, 3); await page.waitForTimeout(step < .5 ? 2600 : 1100);
    names.add(await mine(page).locator('h2').first().textContent());
  }
  expect(names.size).toBe(3);
  await expect(page.locator('#biz')).toHaveValue('');
  await expect(page.locator('#top-bar .mark')).toBeVisible();
  await page.evaluate(v => scrollTo(0, innerHeight * v), INTRO); await asked(page, 1);
  await expect(page.locator('.pl-name')).toHaveText('כתבו כאן');
  await page.evaluate(() => scrollTo(0, 0)); await expect(title).toBeVisible();
  await page.evaluate(v => scrollTo(0, innerHeight * v), INTRO + .45); await asked(page, 3); await page.waitForTimeout(2600);
  await page.getByRole('button', { name: 'עכשיו עם השם שלכם' }).click(); await asked(page, 1);
  await expect(page.locator('#biz')).toBeFocused();
  await answer(page, 'ברבר גלעד'); await page.waitForTimeout(1500);
  await expect(mine(page)).toHaveClass(/s-trade/);                                                // their first design, not one from the middle of the road
  expect(problems).toEqual([]);
});

test('the name, then the field in their own words, and then the scroll goes straight into their site', async ({ page }) => {
  await open(page, '/');
  await toLine(page); await page.locator('#biz').fill('גלעד ובניו'); await page.keyboard.press('Enter'); await asked(page, 2);
  await expect(page.locator('#trade')).toBeFocused(); await expect(page.locator('#trade')).toHaveValue('');       // the name says nothing about it
  await page.locator('#trade').fill('וטרנר');                                                     // a letter is missing
  await expect(page.getByRole('option').first()).toContainText('וטרינר');
  await page.locator('#trade').fill('קסדות לחלל');
  await expect(page.getByText('מה הכי קרוב?')).toBeVisible();
  await page.locator('#trade').fill('חשמלאי'); await page.keyboard.press('Enter'); await asked(page, 3);
  await page.waitForTimeout(2600);
  await expect(mine(page)).toHaveClass(/s-trade/); await expect(page.locator('.steps')).toContainText('גוללים פנימה');
  await page.evaluate(v => scrollTo(0, innerHeight * v), INTRO + 1.05); await expect(page.locator('.theatre')).toHaveClass(/is-site/, { timeout: 9000 });
  await expect(mine(page).locator('h2').first()).toContainText('גלעד ובניו');
  await expect(page.locator('#tools-field')).toHaveValue('electrician');
  expect(decodeURIComponent(await page.locator('.fin-go').getAttribute('href'))).toContain('חשמלאי');
});

test('when the name already says the field it is written for them, and the first key writes over it', async ({ page }) => {
  await open(page, '/');
  await toLine(page); await page.locator('#biz').fill('ברק ושות׳'); await page.keyboard.press('Enter'); await asked(page, 2);
  await expect(page.locator('#trade')).toHaveValue('משרד מקצועי');
  await page.waitForTimeout(1800);                                                                // the name is still on its way up
  await page.keyboard.type('פיצה');
  await expect(page.locator('#trade')).toHaveValue('פיצה');
  await page.keyboard.press('Enter'); await asked(page, 3);
  await expect(page.locator('#tools-field')).toHaveValue('pizza');
});

test('Enter keeps the field that was written for them, and a new name is a new business', async ({ page }) => {
  await open(page, '/');
  await answer(page, 'עו״ד כהן');
  await expect(page.locator('#tools-field')).toHaveValue('law');                                  // "משרד" once led to an estate agency
  await page.getByRole('button', { name: 'שם אחר' }).first().click(); await asked(page, 1);
  await answer(page, 'מאפיית תמר');
  await expect(page.locator('#tools-field')).toHaveValue('food');
  expect(decodeURIComponent(await page.locator('.fin-go').getAttribute('href'))).toContain('מאפיית תמר');
});

test('a trade has a site of its own, made before their eyes, and none of its pictures is loaded before they write', async ({ page }) => {
  const asks = []; page.on('request', r => asks.push(r.url()));
  await open(page, '/'); await page.waitForTimeout(1500);
  expect(asks.filter(u => /-art|gen\/(?!auto|food|shop|stay|events|beauty)/.test(u))).toEqual([]);             // the words may come in the quiet, a picture may not
  await answer(page, 'הדג של אבי', 'סושי');
  await expect(mine(page)).toHaveClass(/s-trade/);
  await page.goto('/#b=' + encodeURIComponent('הדג של אבי') + '&f=sushi'); await page.reload();
  const site = page.locator('.frame > .site');
  await expect(site).toHaveClass(/s-trade/);
  await expect(site.locator('h2')).toHaveText('הדג של אבי');
  await expect(page.locator('#tools-field')).toHaveValue('sushi');
  await expect.poll(() => site.locator('.tr-art img').evaluateAll(all => all.some(i => i.offsetWidth && i.naturalWidth > 300))).toBe(true);
  await expect.poll(() => page.locator('.fin-go').getAttribute('href').then(decodeURIComponent)).toContain('סושי');
});

test('the name alone is enough to know the trade, and the thread is drawn while the site is built', async ({ page }) => {
  await open(page, '/');
  await toLine(page); await page.locator('#biz').fill('סושי אורן'); await page.keyboard.press('Enter'); await asked(page, 2);
  await expect(page.locator('#trade')).toHaveValue('סושי'); await page.waitForTimeout(900);
  await page.keyboard.press('Enter');
  await expect(page.locator('.is-making .mk-line')).toBeAttached();
  await expect(page.getByText('בונים את האתר של', { exact: true })).toBeVisible();
  await asked(page, 3);
  await expect(page.locator('.mk-line')).toHaveCount(0);
  await expect(page.locator('.frame > .site')).toHaveClass(/s-trade/);
});

test('another name, pressed early or after a shared link: the logo is written again and the rope weaves again', async ({ page }) => {
  test.setTimeout(60_000);
  const made = async () => { await answer(page, 'ברק שיפוצים'); await expect(mine(page).locator('h2').first()).toContainText('ברק'); };
  const ready = async () => { await asked(page, 1); await page.waitForTimeout(500); await expect(page.locator('.rope')).toHaveCSS('visibility', 'visible'); await expect(page.locator('.rope')).toHaveCSS('opacity', '1'); await expect(page.locator('.theatre')).not.toHaveClass(/is-making/); await expect(page.locator('#biz')).toBeFocused(); };
  await open(page, '/');
  await answer(page, 'פיצה רומא'); await page.waitForTimeout(500);                                // the rope is still on its way out
  await page.getByRole('button', { name: 'שם אחר' }).first().click({ force: true }); await ready(); await made();
  await page.goto('/#b=' + encodeURIComponent('פיצה נאפולי') + '&f=pizza'); await page.reload(); await whole(page); await asked(page, 3);
  await page.getByRole('button', { name: 'שם אחר' }).first().click(); await ready(); await made();
  await page.getByRole('button', { name: 'שם אחר' }).first().click({ force: true }); await page.locator('#biz').fill('');
  expect(page.url()).not.toContain('#b=');
});

test('the promise waits until it has come true, and a shared link opens clean and sharp', async ({ page }) => {
  await open(page, '/');
  const promise = page.getByText('החזון שלכם כבר כאן.');
  await expect(promise).toHaveCSS('opacity', '0');
  await page.goto('/#b=' + encodeURIComponent('הקרמיקה של דנה') + '&f=shop&d=2-1'); await page.reload();
  await expect(promise).toHaveCSS('opacity', '1');
  await expect(page.locator('.frame .next')).toBeHidden();                                        // it once stayed there, on the photograph
  await expect.poll(() => page.locator('.frame .site img[src*="shop-hero"]').first().evaluate(i => i.src.includes('-800') && !i.srcset)).toBe(false);
});

test('after the hero one red thread leads through the automations, in the name of the business, and ends at the button', async ({ page }) => {
  const problems = watch(page);
  await open(page, '/');
  await toLine(page); await page.locator('#biz').fill('מאפיית תמר'); await page.locator('#biz').blur();
  const along = (section, part) => page.evaluate(([s, part]) => { const e = document.querySelector(s); scrollTo(0, e.getBoundingClientRect().top + scrollY + (e.offsetHeight - innerHeight) * part); }, [section, part]);
  await along('.journey', .02);
  await expect(page.getByRole('heading', { name: 'צריכים אוטומציה?' })).toBeInViewport();       // nobody chose a site, so nothing stands between
  await along('.journey', .755);
  await expect(page.locator('.st.is-here .thing.is-on').first()).toContainText('מאפיית תמר');
  await along('.journey', .99);
  await expect(page.locator('.st.is-here')).toContainText('Server Monitor');
  await along('.rise', 1);
  await expect(page.locator('.fin')).toHaveClass(/is-tied/, { timeout: 9000 });                  // the thread has written the words and holds the button
  expect(decodeURIComponent(await page.locator('.fin-go').getAttribute('href'))).toContain('מאפיית תמר');
  expect(problems).toEqual([]);
});

test('the page has no sideways scroll, and no serious accessibility problems', async ({ page }) => {
  await open(page, '/');
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  for (const stop of [0, INTRO, HERO + 1.05, HERO + 2.2]) {
    await page.evaluate(v => scrollTo(0, innerHeight * v), stop); await page.waitForTimeout(900);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => `${stop}: ${v.id} ${v.nodes.map(n => n.target).slice(0, 4)}`)).toEqual([]);
  }
});

test('with reduced motion everything is on the page, flat and usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/');
  await expect(page.locator('.board')).toBeVisible();
  await expect(page.locator('.verse-end h2')).toBeVisible();
  await page.locator('.frame > .site [data-open]:visible').first().click();
  await expect(page.locator('.frame > .site .flow')).toBeVisible();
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
  for (const path of ['/work/reuven/', '/work/shay/', '/work/sos/', '/services/', '/services/web-apps/', '/about/', '/privacy/']) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'נדבר על הפרויקט שלכם' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
  expect(problems).toEqual([]);
});

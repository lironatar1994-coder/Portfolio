import { test, expect } from '@playwright/test';

// What only this site does: an order from the visitor's own phone, an ad they can keep, a sky that knows the hour.
// The first test needs the small service: ADMIN_KEY=local-test npm run live

const pack = text => Buffer.from(text).toString('base64url');

// The sections under the hero arrive a moment after it (class "bare" on <html> until then).
const whole = page => page.waitForFunction(() => !document.documentElement.classList.contains('bare'));
const open = async (page, path) => { await page.goto(path); await whole(page); };

test('an order tapped on a scanned phone lands on the big screen, and the approval goes back', async ({ page, browser, request, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop', 'the big screen is a computer');
  const health = await request.get('/live/api/health').catch(() => null);
  test.skip(!health?.ok(), 'the live service is not running');

  const made = page.waitForResponse(r => r.url().endsWith('/live/api/rooms') && r.request().method() === 'POST');
  await open(page, `/#b=${encodeURIComponent('נגריית דוד')}&f=build`);
  await page.waitForTimeout(400);
  await page.evaluate(() => scrollTo(0, innerHeight * 5.36));
  const { id } = await (await made).json();
  await expect(page.locator('.scan svg')).toBeVisible();

  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 744 }, isMobile: true, hasTouch: true });
  const phone = await context.newPage();
  await phone.goto(`/#r=${id}&f=build&n=${pack('<img src=x onerror=alert(1)>')}`);
  await expect(phone.locator('.guest .site h2').first()).toContainText('<img src=x');      // a name is only ever text
  await phone.goto('about:blank');
  await phone.goto(`/#r=${id}&f=build&n=${pack('נגריית דוד')}`);
  await expect(page.locator('.scan')).toHaveClass(/is-linked/);

  await phone.locator('.guest .site [data-open]:visible').first().click();
  if (await phone.locator('.guest [data-go=when]').isDisabled()) await phone.locator('.guest [data-pick]').first().click();
  await phone.locator('.guest [data-go=when]').click();
  await phone.locator('.guest [data-when]').nth(1).click();
  await phone.locator('.guest [data-go=send]').click();
  await expect(page.locator('.board [data-ok]')).toBeVisible();

  // A second phone in the same room is not told about the first one's order.
  const other = await context.newPage();
  await other.goto(`/#r=${id}&f=build&n=${pack('נגריית דוד')}`);
  await expect(other.locator('.guest-bar b')).toHaveText('אתם הלקוח. תזמינו.');
  await page.locator('.board [data-ok]').click();
  await expect(phone.locator('.guest .is-ok')).toBeVisible();
  await page.waitForTimeout(400);
  await expect(other.locator('.guest-bar b')).toHaveText('אתם הלקוח. תזמינו.');

  // Another field is another business: the old code goes, and the phone is told.
  await page.evaluate(() => { const f = document.querySelector('#tools-field'); f.value = 'law'; f.dispatchEvent(new Event('change', { bubbles: true })); });
  await expect(page.locator('.scan')).toBeHidden();
  await context.close();
});

test('the ad is kept as a real film of the business on the page', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one film is enough');
  await open(page, `/#b=${encodeURIComponent('קפה תמר')}&f=food`);
  await page.waitForTimeout(400);
  await page.evaluate(() => scrollTo(0, innerHeight * 4.21));
  await page.waitForTimeout(400);
  await page.evaluate(() => { const e = document.querySelector('.needs'); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * .2); });
  const saved = page.waitForEvent('download');
  await page.locator('.keep').click();
  expect((await saved).suggestedFilename()).toMatch(/^קפה-תמר.*\.(mp4|webm)$/);
  await expect(page.locator('.keep')).toHaveAttribute('data-state', 'saved');
});

test('the last sky follows the hour in Israel, and Shabbat gets its wish', async ({ page }) => {
  await page.goto('/?now=2026-12-25T18:30%2B02:00');
  await expect(page.locator('.rest')).not.toHaveAttribute('hidden', '');
  await page.goto('/?now=2026-12-23T12:00%2B02:00');
  await expect(page.locator('.rest')).toHaveAttribute('hidden', '');
});

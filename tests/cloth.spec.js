import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The cloth of everyone. The names are stubbed, so nothing here ever reaches the real service.
const names = ['דפוס ראובן', 'פיצה דליש', 'מאפיית אורי', 'SHAY', 'Café Noa', 'עורכי דין כהן ובניו'];
async function open(page, hash = '', answer = { status: 202, json: { ok: true } }) {
  const sent = [];
  await page.route('**/live/api/cloth', route => {
    if (route.request().method() !== 'POST') return route.fulfill({ json: { names: names.map(n => ({ n })), count: names.length } });
    sent.push(route.request().postDataJSON()); return route.fulfill(answer);
  });
  await page.goto(`/cloth/${hash}`);
  await expect(page.locator('#names li')).toHaveCount(names.length);
  return sent;
}
const note = page => page.locator('#sew-note');

test('a name is sent only when asked for, is woven in, and is not sent twice', async ({ page }) => {
  const sent = await open(page, `#b=${encodeURIComponent('חומוס אליהו')}`);
  await expect(page.locator('#sew-name')).toHaveValue('חומוס אליהו');
  expect(sent).toEqual([]);
  await page.getByRole('button', { name: 'לארוג אותי' }).click();
  await expect(note(page)).toHaveText('נארג. אחרי אישור כולם יראו אותו.', { timeout: 15_000 });
  await expect(page.locator('#names li').last()).toHaveText('חומוס אליהו');
  await page.locator('#sew-name').fill(' חומוס  אליהו ');
  await page.getByRole('button', { name: 'לארוג אותי' }).click();
  await expect(note(page)).toHaveText('אתם כבר בבד. הנה.');
  expect(sent).toEqual([{ name: 'חומוס אליהו' }]);
});

test('a refusal is shown in the words of the service, and nothing is woven', async ({ page }) => {
  await open(page, '', { status: 400, json: { error: 'את השם הזה אי אפשר לארוג.' } });
  await page.locator('#sew-name').fill('משהו');
  await page.locator('#sew-name').press('Enter');
  await expect(note(page)).toHaveText('את השם הזה אי אפשר לארוג.');
  await expect(page.locator('#names li')).toHaveCount(names.length);
});

test('every name has its own place, and a new one moves nobody', async ({ page }) => {
  await open(page);
  const found = await page.evaluate(async () => {
    const { createLayout } = await import(document.querySelector('script[type=module]').src);
    const list = Array.from({ length: 600 }, (_, i) => `${['קפה', 'מוסך', 'סטודיו', 'Bar', 'מאפיית האחים'][i % 5]} ${['נועה', 'לוי', 'הצפון', 'בן דוד ובניו'][i * 7 % 4]} ${i}`);
    return [false, true].map(tall => {
      const place = l => l.items.map(i => [i.name, i.x0, i.y0, i.size].join());
      const a = createLayout({ tall }), b = createLayout({ tall });
      list.forEach(n => a.add(n)); list.slice(0, 599).forEach(n => b.add(n));
      const before = place(b); b.add(list[599]);
      const clash = a.items.some(i => a.items.some(j => i !== j && i.x0 < j.x1 && j.x0 < i.x1 && i.y0 < j.y1 && j.y0 < i.y1));
      return { clash, stayed: before.join('|') === place(b).slice(0, 599).join('|'), same: place(a).join('|') === place(b).join('|') };
    });
  });
  expect(found).toEqual([{ clash: false, stayed: true, same: true }, { clash: false, stayed: true, same: true }]);
});

test('without WebGL the names are plain large text, and a new one joins them', async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type === 'webgl2' ? null : get.call(this, type, ...rest); }; });
  await open(page);
  await expect(page.locator('#names')).not.toHaveClass(/sr/);
  await page.locator('#sew-name').fill('יקב הגליל');
  await page.getByRole('button', { name: 'לארוג אותי' }).click();
  await expect(note(page)).toHaveText('נארג. אחרי אישור כולם יראו אותו.');
  await expect(page.locator('#names li').last()).toBeInViewport();
});

test('no accessibility problems, and the page never scrolls sideways', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' ')}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

import { test, expect } from '@playwright/test';

// Sound waits to be asked, and when it speaks it is soft and clean. Nobody can listen here, so the second test renders
// the same voices offline and measures them.

/** The sound module as the page serves it, on a button of its own. */
const own = async page => {
  await page.goto('/404.html');
  const home = await (await page.request.get('/')).text(), folder = home.match(/\/h\/[0-9a-f]+\//)[0];
  await page.evaluate(async src => {
    const button = document.body.appendChild(document.createElement('button')); button.id = 'own';
    button.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:99999;width:60px;height:60px';
    window.made = []; const Real = AudioContext; window.AudioContext = class extends Real { constructor(...a) { super(...a); made.push(this); } };
    window.sound = (await import(`${src}sound.js`)).startSound(button);
  }, folder);
  return folder;
};
const say = (page, name, detail) => page.evaluate(([n, d]) => document.dispatchEvent(new CustomEvent(`lw:${n}`, { detail: d })), [name, detail]);
const state = page => page.evaluate(() => ({ made: made.length, state: made[0]?.state, playing: sound.playing }));

test('nothing exists until the button is pressed, and it is remembered but waits for a touch', async ({ page }) => {
  const problems = [];
  page.on('pageerror', error => problems.push(error.message));
  await own(page);
  const button = page.locator('#own');
  await expect(button).toHaveAttribute('aria-label', 'להפעיל צליל');
  await say(page, 'key', { i: 0, n: 1 }); await page.locator('h1').first().click();
  expect(await state(page)).toEqual({ made: 0, state: undefined, playing: false });

  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(button).toHaveAttribute('aria-label', 'לכבות צליל');
  await expect.poll(() => state(page)).toEqual({ made: 1, state: 'running', playing: true });
  for (const [name, detail] of [['key', { i: 3, n: 4 }], ['key', null], ['open'], ['order'], ['arrive'], ['confirm'], ['scene', { n: 9 }], ['cut', { n: 3 }], ['sale', { k: 40, price: 'x' }], ['move', { paid: true }], ['stop', {}], ['flash'], ['sky', { p: .5 }], ['quiet']]) await say(page, name, detail);
  await button.click();
  await expect.poll(() => state(page)).toEqual({ made: 1, state: 'suspended', playing: false });

  await button.click();
  await own(page);
  await expect(page.locator('#own')).toHaveAttribute('aria-pressed', 'true');
  expect((await state(page)).made).toBe(0);
  await page.locator('h1').first().click();
  await expect.poll(async () => (await state(page)).playing).toBe(true);
  expect(problems).toEqual([]);
});

test('every moment is heard, soft, clean and over when it is over', async ({ page }) => {
  const folder = await own(page);
  const heard = await page.evaluate(async src => {
    const { loom } = await import(`${src}sound.js`), rate = 44100, block = rate * .4, result = {};
    const one = { hello: {}, key: { i: 4 }, open: {}, order: {}, arrive: {}, confirm: {}, scene: { n: 2 }, cut: { n: 3 }, sale: { k: 6, price: 200 }, move: { paid: true }, stop: { n: 4 }, flash: {} };
    const takes = Object.fromEntries(Object.entries(one).map(([m, d]) => [m, [[m, d, .05]]]));
    takes.sky = [...Array.from({ length: 240 }, (_, n) => ['sky', { p: n / 239 }, n / 60]), ['quiet', {}, 4]];
    // Everything at once: a visitor who scrolls and types like mad.
    takes.all = [...Object.entries(one).map(([m, d], n) => [m, d, .05 + n * .01]), ...Array.from({ length: 25 }, (_, i) => ['key', { i }, .2 + i * .03]), ...Array.from({ length: 14 }, (_, k) => ['sale', { k, price: 900 }, .3 + k * .15])];
    for (const [name, events] of Object.entries(takes)) {
      const ctx = new OfflineAudioContext(2, rate * 9, rate), room = loom(ctx);
      events.forEach(([m, d, t]) => room.play(m, d, t));
      const sound = await ctx.startRendering(), sides = [sound.getChannelData(0), sound.getChannelData(1)];
      let peak = 0, jump = 0, loud = 0, power = 0, tail = 0;
      for (let n = 1; n < sound.length; n++) {
        for (const d of sides) { const a = Math.abs(d[n]); if (!(a <= peak)) peak = a; jump = Math.max(jump, Math.abs(d[n] - d[n - 1])); power += d[n] ** 2; if (n > rate * 8.5) tail = Math.max(tail, a); }
        if (n % block === 0) { loud = Math.max(loud, power / block); power = 0; }
      }
      result[name] = { peak, jump, tail, loud: 10 * Math.log10(loud) };
    }
    return result;
  }, folder);
  for (const [name, { peak, jump, tail, loud }] of Object.entries(heard)) {
    expect(peak, `${name}: heard`).toBeGreaterThan(.03); expect(peak, `${name}: far from the limit`).toBeLessThan(.5);
    expect(loud, `${name}: loudest moment, dB`).toBeLessThan(-16);
    expect(jump, `${name}: no click`).toBeLessThan(.12); expect(tail, `${name}: ends in silence`).toBeLessThan(.001);
  }
});

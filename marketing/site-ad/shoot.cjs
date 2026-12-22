// Films the new LA webs homepage for a vertical ad, frame by frame on a frozen clock. node shoot.cjs a|b|c|d
// a: the name is woven and becomes a site, then an order   b: the ad and the sales   c: CRM, automation, anything   d: sky
const { open } = require('./lib.cjs');
const part = process.argv[2], NAME = 'ברק שיפוצים', URL = 'http://127.0.0.1:4173/';
const init = () => { HTMLMediaElement.prototype.play = function () { this.dataset.want = '1'; return Promise.resolve(); }; const pause = HTMLMediaElement.prototype.pause; HTMLMediaElement.prototype.pause = function () { delete this.dataset.want; return pause.call(this); }; };
const css = '.film-toggle{display:none!important}.top .btn{visibility:hidden!important}';

(async () => {
  const hash = part === 'a' ? '' : `#b=${encodeURIComponent(NAME)}&f=build`;
  const r = await open(`promo-${part}`, 'tall', URL + hash, { dsf: 2.5, init, channel: 'chrome' });
  const p = r.page;
  const marks = { taps: [], keys: [] }; const tap = r.tapAt.bind(r); r.tapAt = async (...x) => { await tap(...x); marks.taps.push(r.n / 30); };
  r.type = async (text, per) => { for (const c of text) { await p.keyboard.insertText(c); if (c !== ' ') marks.keys.push(r.n / 30); await r.run(per); } };
  await p.addStyleTag({ content: css });
  // Films inside the page are stepped with the same clock as everything else.
  const shot = r.shot.bind(r);
  r.shot = async () => { await p.evaluate(async dt => { await Promise.all([...document.querySelectorAll('video[data-want]')].filter(v => v.checkVisibility() && v.readyState > 0).map(v => new Promise(done => { const t = setTimeout; v.addEventListener('seeked', done, { once: true }); v.currentTime = (v.currentTime + dt) % Math.max(1, v.duration - .1); }))); }, (r.dt * (r.speed || 1) * .5) / 1000).catch(() => {}); await shot(); };
  const top = sel => p.evaluate(s => document.querySelector(s).getBoundingClientRect().top + scrollY, sel);
  const jump = y => p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y);
  const H = 768;

  if (part === 'a') {
    await p.waitForTimeout(400);
    // rest the cloth on an empty field: the first thing woven should be the name we type
    await p.evaluate(() => { document.querySelector('#biz').focus({ preventScroll: true }); document.querySelector('#biz').blur(); });
    await p.waitForTimeout(2600);
    await p.locator('#biz').focus(); await p.waitForTimeout(900); await jump(0);
    await r.start();
    await r.run(.45);
    await r.tapAt(p.locator('#biz'), .25);
    await r.type(NAME, .134);
    await r.run(.3);
    await r.tapAt(p.locator('.label .btn'), .25);              // submit near 3.4 s, the site stands open near 6.0 s
    r.log = r.n / 30; console.log('submit', r.log.toFixed(2));
    while (r.n < 6.5 * 30) await r.tick();
    r.speed = 1.6;
    const y = await top('.act');
    r.scrollY(y + H * 2.2, .9);
    await r.run(1.0);
    await r.tapAt(p.locator('.site [data-open]:visible').last(), .2); await r.run(.4);
    const need = await p.locator('.flow [data-go=when]').isDisabled(); if (need) await r.tapAt(p.locator('.flow [data-pick]').first(), .2);
    await r.tapAt(p.locator('[data-go=when]'), .2); await r.run(.15);
    await r.tapAt(p.locator('[data-when]').nth(1), .2);
    await r.tapAt(p.locator('[data-go=send]'), .2);
    await r.run(1.0); console.log('board', (r.n / 30).toFixed(2));
    await r.tapAt(p.locator('.board [data-ok]'), .3);
    while (r.n < 11 * 30) await r.tick();
  }
  if (part === 'b') {
    await p.waitForTimeout(300); await jump(H * 1.05); await p.waitForTimeout(500);
    const y = await top('.needs');
    await jump(y + H * 2.4); await p.waitForTimeout(700);      // load the pictures of both scenes
    await jump(y - H * .3); await p.waitForTimeout(500);
    await p.locator('.shot-wide img').first().evaluate(i => i.decode()).catch(() => {});
    await jump(y + 40);
    await p.waitForTimeout(60);
    await r.start();
    // the four shots of the ad, each stretched to land on the beat
    const until = async cls => { let n = 0; while (!(await p.locator(`.shot-${cls}.is-on`).count()) && n++ < 260) await r.tick(false); };
    await until('end'); await until('wide');
    r.n = 0;
    for (const [real, want] of [[1.75, 1.5], [1.65, 1.5], [1.5, 1], [2.35, 2]]) { r.speed = real / want; await r.run(want); }
    r.speed = 1; r.scrollY(y + H * 1.35, .55); await r.run(.55);
    r.speed = 2.6; await r.run(2.95);
  }
  if (part === 'c') {
    await p.waitForTimeout(300); await jump(H * 1.05); await p.waitForTimeout(400);
    const y = await top('.needs');
    await jump(y + H * 4.9); await p.waitForTimeout(1600);
    await jump(y + H * 1.35); await p.waitForTimeout(900);
    await p.evaluate(() => document.querySelectorAll('.flash video').forEach(v => { if (!v.src) { v.preload = 'auto'; v.src = v.dataset.tall || v.dataset.src; } })); await p.waitForTimeout(2000);
    await r.start();
    r.scrollY(y + H * 2.45, .5); await r.run(.5); r.speed = 2.1; await r.run(1.5);
    r.speed = 1; r.scrollY(y + H * 3.55, .5); await r.run(.5); r.speed = 3; await r.run(1.5);
    r.speed = 1; r.scrollY(y + H * 4.75, .5); await r.run(.5); r.speed = 3.4; await r.run(3);
  }
  if (part === 'd') {
    await p.waitForTimeout(300); await jump(H * 1.05); await p.waitForTimeout(400);
    await jump(await top('.proof-reel')); await p.waitForTimeout(2500);
    await p.evaluate(() => {
      const v = document.querySelector('.verse-end');
      v.innerHTML = '<h2>היכולת שלנו.</h2><p style="font-size:27px;font-weight:700;margin-top:26px;max-width:none">ואיך ייראה העסק שלכם?</p><p style="margin-top:22px"><span style="display:inline-block;padding:17px 30px;border-radius:6px;background:#1646a8;color:#fff;font:700 38px/1 \'Miriam Libre\';letter-spacing:-.03em;direction:ltr">lawebs.co.il</span></p>';
    });
    const y = await top('.rise'), room = await p.evaluate(() => document.querySelector('.rise').offsetHeight - innerHeight);
    const at = q => y + room * .93 * q;
    await jump(at(.16)); await p.waitForTimeout(1200);
    await r.start();
    await r.run(.6);
    r.scrollY(at(.45), 1.0); await r.run(1.4);
    r.scrollY(at(1.06), 1.6); await r.run(4.5);
  }
  require('fs').writeFileSync(__dirname + `/marks-${part}.json`, JSON.stringify(marks));
  await r.close();
})().catch(e => { console.error(part, e); process.exit(1); });

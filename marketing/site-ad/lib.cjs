const { createRequire } = require('module');
const fs = require('fs'), path = require('path'), { spawnSync, spawn } = require('child_process');
const W = 'C:/Users/liron/OneDrive/שולחן העבודה/Liron/Work';
const req = createRequire(W + '/Portfolio/package.json');
const { chromium } = req('playwright');
const S = __dirname, OUT = W + '/LAWEBS/public/media', FF = 'C:/Program Files/DownloadHelper CoApp/ffmpeg.exe';
const UA_M = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

// Virtual clock: real time until __clk.freeze(), then only __clk.step(ms) moves the page.
function clockInit() {
  if (window.__clk) return;
  const w = window, RD = Date, rnow = performance.now.bind(performance);
  const rst = w.setTimeout.bind(w), rct = w.clearTimeout.bind(w), rraf = w.requestAnimationFrame.bind(w);
  let frozen = false, vt = 0, offset = 0, id = 1e6;
  const wall0 = RD.now() - rnow();
  const now = () => frozen ? vt : rnow() + offset;
  let rafs = new Map(), pumping = false; const timers = new Map();
  const report = e => { rst(() => { throw e; }, 0); };
  function drain(t) { const q = rafs; rafs = new Map(); for (const f of q.values()) { try { f(t); } catch (e) { report(e); } } }
  function pump() { if (pumping || frozen) return; pumping = true; rraf(() => { pumping = false; if (frozen) return; drain(now()); if (rafs.size) pump(); }); }
  w.requestAnimationFrame = f => { const i = ++id; rafs.set(i, f); pump(); return i; };
  w.cancelAnimationFrame = i => { rafs.delete(i); };
  function arm(t) { if (frozen) return; t.h = rst(() => fire(t), Math.max(0, t.due - now())); }
  function fire(t) { if (!timers.has(t.i)) return; if (t.every == null) timers.delete(t.i); else { t.due = Math.max(t.due + t.every, frozen ? 0 : now()); arm(t); } try { typeof t.f === 'function' ? t.f(...t.a) : (0, eval)(t.f); } catch (e) { report(e); } }
  const add = (f, d, a, every) => { const i = ++id, t = { i, f, a, due: now() + Math.max(0, +d || 0), every: every ? Math.max(4, +d || 0) : null }; timers.set(i, t); arm(t); return i; };
  w.setTimeout = (f, d, ...a) => add(f, d, a, false); w.setInterval = (f, d, ...a) => add(f, d, a, true);
  w.clearTimeout = w.clearInterval = i => { const t = timers.get(i); if (t) { rct(t.h); timers.delete(i); } };
  w.requestIdleCallback = (f, o) => add(() => f({ didTimeout: false, timeRemaining: () => 12 }), 1, [], false); w.cancelIdleCallback = w.clearTimeout;
  performance.now = now;
  const VD = function (...a) { if (!new.target) return new RD(wall0 + now()).toString(); return a.length ? Reflect.construct(RD, a, new.target) : Reflect.construct(RD, [wall0 + now()], new.target); };
  VD.prototype = RD.prototype; Object.setPrototypeOf(VD, RD); VD.now = () => Math.floor(wall0 + now()); VD.UTC = RD.UTC; VD.parse = RD.parse; w.Date = VD;
  w.__clk = {
    now, freeze() { if (frozen) return; vt = now(); frozen = true; for (const t of timers.values()) rct(t.h); },
    thaw() { if (!frozen) return; offset = vt - rnow(); frozen = false; for (const t of timers.values()) arm(t); pump(); },
    step(ms, sub = 1) {
      for (let s = 0; s < sub; s++) {
        const end = vt + ms / sub; let n = 0;
        while (n++ < 3000) { let b = null; for (const t of timers.values()) if (t.due <= end && (!b || t.due < b.due)) b = t; if (!b) break; vt = Math.max(vt, b.due); fire(b); }
        vt = end;
        try { for (const a of document.getAnimations()) if (a.playState === 'running' && a.currentTime != null && a.timeline === document.timeline) a.currentTime = Number(a.currentTime) + ms / sub * a.playbackRate; } catch (e) {}
        drain(vt);
      }
    },
  };
}
function cursorInit() {
  if (window.top !== window) return;
  window.__cur = { set(x, y, o, press, touch) {
    let e = document.getElementById('__cur'); 
    if (!e) { e = document.createElement('div'); e.id = '__cur'; e.setAttribute('popover', 'manual'); e.setAttribute('aria-hidden', 'true');
      e.style.cssText = 'all:initial;position:fixed;left:0;top:0;width:0;height:0;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;z-index:2147483647;display:block';
      e.innerHTML = touch ? '<div style="position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:rgba(40,48,66,.26);border:2px solid rgba(255,255,255,.85);box-sizing:border-box;box-shadow:0 2px 10px rgba(0,0,0,.25)"></div>'
       : '<svg width="30" height="34" viewBox="0 0 30 34" style="position:absolute;left:-4px;top:-3px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))"><path d="M4 3 L4 25.5 L9.6 20.4 L13.4 29 L17.4 27.2 L13.7 18.9 L21.4 18.4 Z" fill="#111" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"/></svg>';
      document.documentElement.appendChild(e); try { e.showPopover(); } catch (_) {} }
    e.style.transform = `translate(${x}px,${y}px) scale(${touch ? 1.12 - press * .3 : 1 - press * .14})`; e.style.opacity = o; e.style.transition = 'none';
  }, top() { const e = document.getElementById('__cur'); if (e) try { e.hidePopover(); e.showPopover(); } catch (_) {} } };
}
const ease = { io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, sine: t => -(Math.cos(Math.PI * t) - 1) / 2, out: t => 1 - Math.pow(1 - t, 3), lin: t => t, quint: t => t < .5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2 };

async function open(slug, kind, url, o = {}) {
  const tall = kind === 'tall', dir = path.join(S, 'prof', slug + '-' + kind); fs.mkdirSync(dir, { recursive: true });
  const ctx = await chromium.launchPersistentContext(dir, {
    channel: o.channel || 'chrome', headless: o.headless !== false, viewport: tall ? { width: 432, height: 768 } : { width: 1280, height: 800 },
    deviceScaleFactor: o.dsf || 2, isMobile: tall, hasTouch: tall, userAgent: tall ? UA_M : undefined, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'light', reducedMotion: 'no-preference',
    args: ['--hide-scrollbars', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--disable-features=Translate', '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...(o.args || [])],
  });
  await ctx.addInitScript(clockInit); await ctx.addInitScript(cursorInit);
  if (o.init) await ctx.addInitScript(o.init, o.initArg);
  // safety: only reads reach the servers
  await ctx.route('**/*', r => { const q = r.request(), m = q.method(); if (m !== 'GET' && m !== 'HEAD') { console.log('  blocked', m, q.url().slice(0, 110)); return o.post ? o.post(r) : r.abort(); }
    if (/googletagmanager|google-analytics|doubleclick|facebook|clarity|hotjar|vee-visitor/.test(q.url())) return r.abort(); return r.continue(); });
  const page = ctx.pages()[0] || await ctx.newPage(); page.setDefaultTimeout(o.timeout || 60000);
  page.on('pageerror', e => console.log('  pageerror', String(e).slice(0, 160)));
  o.css = '*{-webkit-tap-highlight-color:transparent!important;scrollbar-width:none!important}::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}html{scrollbar-gutter:auto!important}' + (o.css || ''); if (o.css) await ctx.addInitScript(css => { const f = () => { const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s); }; document.documentElement ? f() : addEventListener('DOMContentLoaded', f); addEventListener('DOMContentLoaded', f); }, o.css);
  for (let i = 0; ; i++) { try { await page.goto(url, { waitUntil: o.wait || 'load', timeout: 90000 }); break; } catch (e) { console.log('  goto retry', String(e).slice(0, 100)); if (i > 3) throw e; await new Promise(r => setTimeout(r, 2500)); } }
  await page.evaluate(() => document.fonts.ready.then(() => 1)).catch(() => {});
  const cdp = await ctx.newCDPSession(page);
  return new Rec({ ctx, page, cdp, slug, kind, tall, o });
}
class Rec {
  constructor(a) { Object.assign(this, a); this.n = 0; this.fps = 30; this.dt = 1000 / 30; this.mx = this.tall ? 216 : 640; this.my = this.tall ? 640 : 520; this.co = 0; this.pr = 0; this.down = false; this.tracks = []; this.dir = path.join(S, 'fr', this.slug + '-' + this.kind); }
  async warm(y1 = null, step = 500, ms = 180) { // scroll through once so lazy images are in, then back
    const h = y1 ?? await this.page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= h; y += step) { await this.page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), y); await this.page.waitForTimeout(ms); }
    await this.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await this.page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {}); await this.page.waitForTimeout(600);
  }
  async each(fn, arg) { await Promise.all(this.page.frames().map(f => Promise.race([f.evaluate(fn, arg).catch(() => {}), new Promise(r => setTimeout(r, 4000))]))); }
  async start() { fs.rmSync(this.dir, { recursive: true, force: true }); fs.mkdirSync(this.dir, { recursive: true });
    const v = this.page.viewportSize(); await this.cdp.send('Emulation.setDeviceMetricsOverride', { width: v.width, height: v.height, deviceScaleFactor: this.o.dsf || 2, mobile: this.tall });
    await this.cdp.send('Emulation.setScrollbarsHidden', { hidden: true }).catch(() => {});
    await this.cdp.send('Animation.enable'); await this.cdp.send('Animation.setPlaybackRate', { playbackRate: 0 }); await this.each(() => window.__clk && window.__clk.freeze()); this.on = true; this.t0 = Date.now(); }
  // any number of parallel tracks: {frames, fn(p)}; tick runs one frame
  async tick(shoot = true, sub = this.o.sub || 2) {
    for (const t of this.tracks) { t.k++; await t.fn(Math.min(1, t.k / t.n), t); } this.tracks = this.tracks.filter(t => t.k < t.n);
    if (this.co > 0 || this.curShown) { this.curShown = true; await this.page.evaluate(([x, y, o, p, t]) => window.__cur && window.__cur.set(x, y, o, p, t), [this.mx, this.my, this.co, this.pr, this.tall]).catch(() => {}); }
    await this.each(([ms, s]) => { if (window.__clk) { window.__clk.freeze(); window.__clk.step(ms, s); } }, [this.dt * (this.speed || 1), sub]);
    if (shoot) await this.shot();
  }
  async shot() { const r = await this.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true }); fs.writeFileSync(path.join(this.dir, String(this.n++).padStart(5, '0') + '.jpg'), Buffer.from(r.data, 'base64')); }
  async run(sec) { const n = Math.round(sec * this.fps); for (let i = 0; i < n; i++) await this.tick(); }
  async skip(sec) { const n = Math.round(sec * this.fps); for (let i = 0; i < n; i++) await this.tick(false); }
  track(sec, fn) { this.tracks.push({ k: 0, n: Math.max(1, Math.round(sec * this.fps)), fn }); }
  scrollY(to, sec, e = 'io', sel = null) { let from = null; this.track(sec, async p => { from ??= await this.page.evaluate(s => s ? document.querySelector(s).scrollTop : window.scrollY, sel); const y = from + (to - from) * ease[e](p);
    await this.page.evaluate(([y, s]) => { if (s) document.querySelector(s).scrollTo({ top: y, behavior: 'instant' }); else window.scrollTo({ top: y, behavior: 'instant' }); }, [y, sel]); }); }
  cursor(x, y, sec, e = 'io') { let fx, fy, first = true; this.track(sec, async p => { if (first) { fx = this.mx; fy = this.my; first = false; } const q = ease[e](p), bow = Math.sin(Math.PI * q) * Math.min(26, Math.hypot(x - fx, y - fy) * .06);
    this.mx = fx + (x - fx) * q; this.my = fy + (y - fy) * q - bow; if (!this.tall || this.down) await this.page.mouse.move(this.mx, this.my); }); }
  fade(o, sec = .25) { let f = null; this.track(sec, async p => { f ??= this.co; this.co = f + (o - f) * p; }); }
  async center(loc, dx = .5, dy = .5) { const b = await loc.boundingBox(); if (!b) throw new Error('no box'); return [b.x + b.width * dx, b.y + b.height * dy]; }
  async move(loc, sec = .7, dx, dy) { const [x, y] = Array.isArray(loc) ? loc : await this.center(loc, dx, dy); if (this.co < 1) this.fade(1, .2); this.cursor(x, y, sec); await this.run(sec); }
  async press() { this.track(.1, async p => { this.pr = p; }); await this.run(.1); if (this.tall && !this.o.mouse) await this.page.touchscreen.tap(this.mx, this.my); else { await this.page.mouse.down(); await this.page.mouse.up(); } await this.page.evaluate(() => window.__cur && window.__cur.top()).catch(() => {}); this.track(.16, async p => { this.pr = 1 - p; }); }
  async click(loc, sec = .7, dx, dy) { if (this.tall) return this.tapAt(loc, sec, dx, dy); await this.move(loc, sec, dx, dy); await this.press(); }
  async tapAt(loc, sec, dx, dy) { const [x, y] = Array.isArray(loc) ? loc : await this.center(loc, dx, dy); if (sec > .2) await this.run(sec - .2); this.mx = x; this.my = y; this.fade(.95, .13); await this.run(.13); await this.press(); this.fade(0, .3); }
  top() { return this.page.evaluate(() => window.__cur && window.__cur.top()).catch(() => {}); }
  // presses at the first point and drags along pts (viewport px) in sec, many moves a frame, the way a hand does
  async drag(pts, sec, e = 'sine', per = 6) { const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const at = q => { const L = q * len[len.length - 1]; let i = 1; while (i < len.length - 1 && len[i] < L) i++; const k = (L - len[i - 1]) / ((len[i] - len[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; };
    if (this.tall) { [this.mx, this.my] = pts[0]; this.fade(.95, .15); await this.run(.15); }
    await this.page.mouse.move(...pts[0]); await this.page.mouse.down(); this.pr = 1; let q0 = 0;
    this.track(sec, async p => { const q1 = ease[e](p); for (let j = 1; j <= per; j++) { [this.mx, this.my] = at(q0 + (q1 - q0) * j / per); await this.page.mouse.move(this.mx, this.my); } q0 = q1; });
    await this.run(sec); await this.page.mouse.up(); this.track(.15, async p => { this.pr = 1 - p; }); if (this.tall) this.fade(0, .3); }
  async type(text, per = .075) { for (const c of text) { await this.page.keyboard.insertText(c); await this.run(per); } }
  async close() { console.log(`  ${this.slug}-${this.kind}: ${this.n} frames (${(this.n / 30).toFixed(1)}s) in ${((Date.now() - this.t0) / 1000).toFixed(0)}s`); await this.ctx.close(); }
}
module.exports = { open, ease, S, OUT, FF, W, fs, path, spawnSync };

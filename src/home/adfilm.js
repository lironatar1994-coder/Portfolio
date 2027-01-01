// The ad they keep: the page's ad, drawn again on a canvas for a standing phone and saved as a real MP4 with sound.
// Everything happens in the visitor's browser; the name and the film never leave it. Load this module only when asked for.
// Pictures are encoded with WebCodecs, as fast as the device can. The sound is a finished AAC track that is copied in as it
// is, because iPhones cannot encode sound. Browsers without WebCodecs record the canvas in real time instead.
import { ads } from './ads.js';
import { mp4, readAac } from './vendor/mp4.js';

// Everything is cut to the music: 52 frames are one bar of scripts/make-ad-track.py. Change them together.
const FPS = 30, BAR = 52 / FPS, BEAT = BAR / 4, CUTS = [0, 1, 2, 3, 5].map(n => n * BAR), FRAMES = 318;
const W = 1080, H = 1920, SIDE = 84, FLOOR = 1560;             // stories put their own buttons over the bottom, so words stay above FLOOR
const HEAD = '"Miriam Libre","Assistant",Arial,sans-serif', TEXT = '"Assistant","Segoe UI",Arial,sans-serif';
const INK = '#1a0c0d', DYE = '#d5191b';

// Where to look in each field's photograph: [centre x, centre y, width], as parts of the picture. The frame is always 9:16.
// `cells` are for fields with one photograph, which get four different crops of it.
const LENS = {
  food: { wide: [.2, .5], close: [.27, .63, .25] },
  build: { wide: [.37, .5], close: [.43, .55, .25] },
  beauty: { wide: [.31, .5], close: [.3, .74, .2] },
  shop: { wide: [.2, .5], close: [.18, .38, .23] },
  events: { wide: [.4, .5], close: [.36, .74, .2] },
  trade: { wide: [.3, .55], close: [.3, .6, .34] },                    // every trade's wide picture has its subject on the left
  law: { wide: [.25, .5], close: [.115, .62, .2], cells: [[.41, .72, .17], [.27, .55, .17], [.36, .27, .18], [.62, .8, .16]] },
  clinic: { wide: [.38, .5], close: [.4, .42, .23], cells: [[.46, .72, .15], [.29, .5, .16], [.12, .3, .18], [.62, .84, .15]] },
  service: { wide: [.27, .5], close: [.275, .3, .21], cells: [[.13, .82, .15], [.275, .2, .14], [.05, .5, .16], [.36, .66, .16]] },
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
/** The same curves as the page's CSS. */
function bezier(x1, y1, x2, y2) {
  const at = (a, b, s) => ((1 + 3 * a - 3 * b) * s + 3 * b - 6 * a) * s * s + 3 * a * s;
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1; for (let k = 0; k < 18; k++) { const s = (lo + hi) / 2; if (at(x1, x2, s) < x) lo = s; else hi = s; } return at(y1, y2, lo); };
}
const push = bezier(.2, .6, .3, 1), track = bezier(.3, .5, .4, 1), drop = bezier(.2, .9, .25, 1), slam = bezier(.15, .9, .25, 1);
const smooth = t => t * t * (3 - 2 * t);
/** Goes a little past the end and settles, for things that pop. */
const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(t * 9);

/* ---------- words ---------- */
const REF = 200;                                              // letters are measured at this size and scaled
const pen = document.createElement('canvas').getContext('2d');
const letters = 'Segmenter' in Intl ? s => [...new Intl.Segmenter('he').segment(s)].map(g => g.segment) : s => [...s];
const isHebrew = s => /[\u0590-\u06ff]/.test(s);

/** The browser sets the lines, with its own bidi and kerning, and tells where it put every letter. Canvas letter spacing is
 *  missing on iPhones, and separate letters can also be thrown in one by one. Sizes come back for a font of 1px. */
function measure(lines, font, spacing, rtl) {
  const bench = document.createElement('div'), range = document.createRange(); let word = 0;
  bench.style.cssText = `all:initial;position:fixed;top:0;left:0;display:block;visibility:hidden;white-space:pre;direction:${rtl ? 'rtl' : 'ltr'};font:${font(REF)};letter-spacing:${spacing * REF}px;-webkit-text-size-adjust:none`;
  for (const line of lines) { const row = document.createElement('div'); row.style.cssText = 'width:max-content'; row.textContent = line; bench.append(row); }
  document.body.append(bench);
  pen.font = font(REF); pen.direction = rtl ? 'rtl' : 'ltr'; pen.textAlign = 'left';
  const set = [...bench.children].map(row => {
    const node = row.firstChild, words = [[]]; let at = 0;
    for (const ch of letters(node.data)) {
      range.setStart(node, at); range.setEnd(node, at += ch.length);
      if (!ch.trim()) { words.push([]); continue; }
      const { left } = range.getBoundingClientRect(), ink = pen.measureText(ch);
      words.at(-1).push({ ch, x: left / REF, from: (left - ink.actualBoundingBoxLeft) / REF, to: (left + ink.actualBoundingBoxRight) / REF, low: ink.actualBoundingBoxDescent / REF });
    }
    const all = words.flat(), from = Math.min(...all.map(g => g.from)), to = Math.max(...all.map(g => g.to));
    return { width: to - from, low: Math.max(0, ...all.map(g => g.low)), words: words.filter(w => w.length).map(w => ({ n: word++, middle: (Math.min(...w.map(g => g.from)) + Math.max(...w.map(g => g.to))) / 2 - from, glyphs: w.map(g => ({ ch: g.ch, x: g.x - from })) })) };
  });
  bench.remove();
  return set;
}

/** The biggest setting of some words that fits a box, trying every way to break them into lines. */
function fit(words, { width, height = 1e4, cap, family = HEAD, weight = 700, spacing = -.06, leading = .92, most = 5 }) {
  const font = size => `${weight} ${size}px ${family}`, rtl = isHebrew(words);
  const parts = words.replace(/([-\u05be/])(?=\S)/g, '$1\u200b').split(/( +|\u200b)/), tokens = parts.filter((_, n) => n % 2 === 0).slice(0, 10), gaps = parts.filter((_, n) => n % 2).map(g => g.trim() === '' && g !== '\u200b' ? ' ' : '');
  if (parts.length > 19) tokens[9] += parts.slice(19).join('').replace(/\u200b/g, '');
  const wide = measure(tokens, font, spacing, rtl).map(line => line.width), space = .25 + spacing;
  let best;
  for (let cut = 0; cut < 1 << tokens.length - 1; cut++) {
    const lines = [tokens[0]], widths = [wide[0]];
    for (let n = 1; n < tokens.length; n++) if (cut >> n - 1 & 1) { lines.push(tokens[n]); widths.push(wide[n]); } else { lines[lines.length - 1] += gaps[n - 1] + tokens[n]; widths[widths.length - 1] += (gaps[n - 1] ? space : 0) + wide[n]; }
    if (lines.length > most) continue;
    const size = Math.min(cap, width / Math.max(...widths), height / ((lines.length - 1) * leading + .72));
    const score = size * (1 - .035 * (lines.length - 1)) * (.93 + .07 * Math.min(...widths) / Math.max(...widths));      // few, even lines
    if (!best || score > best.score) best = { score, lines };
  }
  const lines = measure(best.lines, font, spacing, rtl), widest = Math.max(...lines.map(l => l.width));
  const size = Math.min(cap, width / widest, height / ((lines.length - 1) * leading + .72));
  pen.font = font(REF); const tall = pen.measureText(rtl ? 'ה' : 'H').actualBoundingBoxAscent / REF;
  return { lines, size, leading, rtl, font: font(size), width: widest * size, tall: tall * size, height: ((lines.length - 1) * leading + tall) * size, low: lines.at(-1).low * size };
}

/** Draws set words. (x, y) is the baseline of the last line, at the right edge, the left edge or the middle. `move` says how
 *  far each word has arrived: { alpha, scale, dy }. */
function write(ctx, set, x, y, colour, align, move) {
  ctx.font = set.font; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.direction = set.rtl ? 'rtl' : 'ltr'; ctx.fillStyle = colour;
  const ghost = ctx.globalAlpha;
  set.lines.forEach((line, n) => {
    const base = y - (set.lines.length - 1 - n) * set.leading * set.size, left = x - line.width * set.size * (align === 'right' ? 1 : align === 'left' ? 0 : .5);
    for (const word of line.words) {
      const { alpha = 1, scale = 1, dy = 0 } = move ? move(word.n) : {};
      if (alpha <= 0) continue;
      const cx = left + word.middle * set.size, cy = base - set.tall / 2;
      ctx.save(); ctx.globalAlpha = ghost * alpha; ctx.translate(cx, cy + dy); ctx.scale(scale, scale); ctx.translate(-cx, -cy);
      for (const g of word.glyphs) ctx.fillText(g.ch, left + g.x * set.size, base);
      ctx.restore();
    }
  });
  ctx.globalAlpha = ghost;
}

/* ---------- pictures ---------- */
/** The photographs are smaller than the film, so their edges are sharpened a little before they are enlarged. */
async function photo(src) {
  const img = new Image(); img.src = src; await img.decode();
  const canvas = document.createElement('canvas'), w = canvas.width = img.naturalWidth, h = canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
  const from = ctx.getImageData(0, 0, w, h), to = ctx.createImageData(w, h), a = from.data, b = to.data, row = w * 4, K = .32;
  for (let i = 0; i < a.length; i++) {
    const inside = i >= row + 4 && i < a.length - row - 4;
    b[i] = inside && (i & 3) !== 3 ? a[i] + K * (4 * a[i] - a[i - 4] - a[i + 4] - a[i - row] - a[i + row]) * .5 : a[i];
  }
  ctx.putImageData(to, 0, 0);
  return canvas;
}
/** Fills a box with the part of a picture around (cx, cy), `part` of its width wide, never past its edges. */
function shoot(ctx, img, [cx, cy, part], x, y, w, h) {
  const most = Math.min(1, img.height * w / h / img.width), sw = Math.min(part, most) * img.width, sh = sw * h / w;
  ctx.drawImage(img, clamp(cx * img.width - sw / 2, 0, img.width - sw), clamp(cy * img.height - sh / 2, 0, img.height - sh), sw, sh, x, y, w, h);
}
const pill = (ctx, w, h) => { ctx.beginPath(); ctx.arc((w - h) / 2, 0, h / 2, -Math.PI / 2, Math.PI / 2); ctx.arc((h - w) / 2, 0, h / 2, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); };
/** White linen: threads both ways, no two alike, each crossing over one and under the next. */
function linen(ctx) {
  const tile = document.createElement('canvas'), t = tile.getContext('2d'), T = 6, N = 60; tile.width = tile.height = T * N;
  t.fillStyle = '#fff'; t.fillRect(0, 0, T * N, T * N);
  for (let n = 0; n < N; n++) for (const along of [0, 1]) {
    const thick = .03 + Math.random() ** 2 * .075, gap = 1 + Math.random() * 1.6;
    for (let m = 0; m < N; m++) { t.fillStyle = `rgb(122 70 62 / ${(thick * ((n + m) % 2 === along ? 1 : .45)).toFixed(3)})`; if (along) t.fillRect(m * T, n * T, T, gap); else t.fillRect(n * T, m * T, gap, T); }
  }
  return ctx.createPattern(tile, 'repeat');
}

/* ---------- the film ---------- */
async function fonts(name) {
  const need = [['Miriam Libre', '700', 'miriam-libre-700', name, 'U+0-10FFFF'], ['Assistant', '200 800', 'assistant-hebrew', 'נעשה', 'U+0590-05FF,U+200C-2010,U+20AA'], ['Assistant', '200 800', 'assistant-latin', 'lawebs', 'U+0000-00FF,U+2011-206F']];
  for (const [family, weight, file, sample, unicodeRange] of need) {
    if ((await document.fonts.load(`${weight.split(' ').at(-1)} 100px "${family}"`, sample)).length) continue;
    document.fonts.add(await new FontFace(family, `url(/fonts/${file}.woff2)`, { weight, unicodeRange }).load());       // a page that does not use our fonts
  }
}

/** Loads all that a film needs and returns paint(ctx, seconds), which draws one moment of it. */
async function direct(name, field) {
  const a = ads[field], look = LENS[field] || LENS.trade;
  const [hero, ...items] = (await Promise.all([photo(`/images/gen/${field}-hero.webp`), ...a.pics.map(photo), fonts(name)])).slice(0, 1 + a.pics.length);
  const cells = items.length ? items.map(img => [img, [.5, .5, .56]]) : look.cells.map(crop => [hero, crop]);
  const lines = a.lines.map(line => fit(line, { width: W - SIDE * 2, height: 800, cap: 318, leading: .9, most: 3 }));
  const title = fit(name, { width: W - 150, height: 830, cap: 620, leading: .9 }), go = fit(a.go, { width: 700, cap: 70, family: TEXT, weight: 800, spacing: -.01, most: 1 });
  const small = fit(name, { width: 860, cap: 74, spacing: -.045, most: 2, leading: 1.05 }), by = fit('נעשה ב־lawebs.co.il', { width: 800, cap: 58, family: TEXT, weight: 700, spacing: -.01, most: 1 });
  const la = fit('LA', { width: 900, cap: 188, spacing: -.05, most: 1 }), webs = fit('webs', { width: 900, cap: 188, spacing: -.05, most: 1 });
  let shade, cloth;

  const dyed = parseInt(a.bg.slice(1, 3), 16) > 220 ? .13 : .22;             // how much of the photograph shows through the colour; less on a light one
  const word = (t, start, from = 1.42) => { const p = (t - start) / .42, e = slam(p); return { alpha: clamp(p * 5), scale: mix(from, 1, e), dy: (1 - e) * 90 }; };
  const say = (ctx, line, t, dark = 1) => { ctx.globalAlpha = dark; ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; write(ctx, lines[line], W - SIDE, FLOOR, '#fff', 'right', n => word(t, .07 + n * BEAT / 2)); };

  function wide(ctx, t) { shoot(ctx, hero, [...look.wide, mix(.282, .368, push(t / 1.9))], 0, 0, W, H); say(ctx, 0, t); }
  function strips(ctx, t) {
    const w = W / 2, h = H / 2;
    ctx.fillStyle = a.bg; ctx.fillRect(0, 0, W, H);
    cells.forEach(([img, [x, y, part]], n) => {
      const e = drop((t - n * BEAT / 4) / .5), right = n % 2 === 0;       // the first one is on the right, as Hebrew reads
      ctx.save(); ctx.beginPath(); ctx.rect(right ? w : 0, n > 1 ? h : 0, w, h); ctx.clip();
      shoot(ctx, img, [x, y, part * mix(.86, 1, push(t / 1.8))], right ? w : 0, (n > 1 ? h : 0) + (1 - e) * h * (right ? -1 : 1), w, h); ctx.restore();
    });
    say(ctx, 1, t, .82);
  }
  function close(ctx, t) { const e = track(t / BAR), [x, y, part] = look.close; shoot(ctx, hero, [x + mix(.035, -.02, e), y, part * mix(.92, 1.05, e)], 0, 0, W, H); say(ctx, 2, t); }
  function end(ctx, t) {
    ctx.fillStyle = a.bg; ctx.fillRect(0, 0, W, H);
    // The field's photograph comes up through the colour, dyed in it.
    ctx.save(); ctx.globalCompositeOperation = 'luminosity'; ctx.globalAlpha *= dyed * smooth(clamp((t - .1) / .9)); shoot(ctx, hero, [...look.wide, mix(.36, .32, t / 3.5)], 0, 0, W, H); ctx.restore();
    // The name lands, the frame shakes with it, and then everything keeps creeping closer.
    const e = slam(t / .5), shake = Math.exp(-t * 11) * 26, creep = 1 + t * .012;
    const button = 148, tall = title.height + 100 + title.low * .8 + button, top = (H - tall) / 2 - 30;
    ctx.save(); ctx.translate(W / 2 + Math.sin(t * 83) * shake, H / 2 + Math.cos(t * 71) * shake); ctx.scale(creep, creep); ctx.translate(-W / 2, -H / 2);
    ctx.save(); ctx.translate(W / 2, top + title.height / 2); ctx.scale(mix(2.1, 1, e), mix(2.1, 1, e)); ctx.translate(-W / 2, -top - title.height / 2);
    ctx.globalAlpha *= clamp(.6 + t * 12); write(ctx, title, W / 2, top + title.height, a.fg, 'middle'); ctx.restore();
    // The button pops on the next beat, and is pressed.
    const pop = spring((t - BEAT) / .5), press = t - BEAT * 4, held = press > 0 && press < .45 ? Math.sin(Math.min(1, press / .32) * Math.PI) * .09 : 0;
    if (pop > 0) {
      const w = go.width + 130, y = top + tall - button / 2;
      ctx.translate(W / 2, y); ctx.scale(pop * (1 - held), pop * (1 - held));
      if (press > .08 && press < .9) { const r = drop((press - .08) / .8) * 74, was = ctx.globalAlpha; ctx.globalAlpha = was * (1 - r / 74); ctx.strokeStyle = a.fg; ctx.lineWidth = 7; pill(ctx, w + r * 2, button + r * 2); ctx.stroke(); ctx.globalAlpha = was; }
      ctx.fillStyle = a.fg; pill(ctx, w, button); ctx.fill();
      write(ctx, go, 0, go.tall / 2, a.bg, 'middle');
    }
    ctx.restore();
  }
  /** The studio's sign: the page's own weave closes over the ad, and one blue thread is pulled through. */
  function sign(ctx, t) {
    const rows = 15, rib = H / rows;
    ctx.save(); ctx.beginPath();
    for (let n = 0; n < rows; n++) { const w = smooth(clamp((t + .42 - n * .008) / .36)) * W; ctx.rect(n % 2 ? 0 : W - w, n * rib, w, rib + .6); }
    ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const rise = (start, far = 46) => { const p = (t - start) / .5, e = drop(p); return () => ({ alpha: clamp(p * 3), dy: (1 - e) * far }); };
    const gap = la.size * .16, mark = la.width + gap + webs.width, left = (W - mark) / 2, base = 1010;
    write(ctx, small, W / 2, 716, INK, 'middle', rise(-.04));
    write(ctx, la, left, base, INK, 'left', rise(.14, 80)); write(ctx, webs, left + la.width + gap, base, DYE, 'left', rise(.22, 80));
    write(ctx, by, W / 2, 1138, INK, 'middle', rise(.36));
    // A running stitch from right to left.
    const from = W / 2 + 190, pulled = drop((t - .06) / .9) * 380, stitch = 34, step = 49;
    ctx.lineCap = 'round';
    for (let x = 0; x < 380; x += step) { const long = Math.min(stitch, pulled - x); if (long <= 0) break; for (const [colour, wide, up] of [[DYE, 9, 0], ['rgb(255 255 255 / .34)', 2, -2]]) { ctx.strokeStyle = colour; ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(from - x, 792 + up); ctx.lineTo(from - x - long, 792 + up); ctx.stroke(); } }
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = cloth; ctx.fillRect(0, 0, W, H);       // the cloth shows through the letters: they are woven in
    ctx.restore();
  }
  const shots = [wide, strips, close, end];
  return function paint(ctx, seconds) {
    if (!shade) { shade = ctx.createLinearGradient(0, 0, 0, H); for (const [at, dark] of [[0, .16], [.2, 0], [.42, .05], [.68, .5], [1, .74]]) shade.addColorStop(at, `rgb(6 9 16 / ${dark})`); cloth = linen(ctx); }
    const n = CUTS.findLastIndex(cut => seconds >= cut - 1e-6);
    if (seconds < CUTS[4] + .15) shots[Math.min(n, 3)](ctx, seconds - CUTS[Math.min(n, 3)]);
    if (seconds > CUTS[4] - .43) sign(ctx, seconds - CUTS[4]);
  };
}

/** A canvas that shows any frame of the film, with real motion blur where things move fast: eight moments of half a frame. */
function camera(paint, width) {
  const make = () => { const c = document.createElement('canvas'); c.width = width; c.height = width * H / W; const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; return [c, ctx]; };
  const [canvas, out] = make(), [still, draft] = make(), scale = width / W, SUB = 8;
  const fast = t => CUTS.some((cut, n) => n < 4 ? t >= cut && t < cut + (n === 1 ? .8 : .42) : t > cut - .45 && t < cut + .1) || [0, 1, 2].some(n => { const q = (t - CUTS[n] - .07) % (BEAT / 2); return t < CUTS[n + 1] && t > CUTS[n] && t < CUTS[n] + BEAT * 2 && q < .14; });
  const draw = t => { draft.setTransform(scale, 0, 0, scale, 0, 0); paint(draft, t); };
  return { canvas, show(frame, blur = true) {
    const t = frame / FPS, shots = blur && fast(t) ? SUB : 1;
    for (let k = 0; k < shots; k++) { draw(t + k / SUB / FPS / 2); out.globalAlpha = 1 / (k + 1); out.drawImage(still, 0, 0); }
  } };
}

/* ---------- saving it ---------- */
const breathe = () => new Promise(done => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); done(); }; port2.postMessage(0); });
const halt = signal => { if (signal?.aborted) throw signal.reason ?? new DOMException('The film was stopped', 'AbortError'); };
const RATE = { 1080: 8e6, 720: 4.5e6 };

async function encode(paint, width, how, sound, tell, signal) {
  const height = width * H / W, frames = []; let config, space, broken;
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
      frames.push({ data, key: chunk.type === 'key', at: Math.round(chunk.timestamp * FPS / 1e6) });
      const c = meta?.decoderConfig; if (c?.description) { config ||= ArrayBuffer.isView(c.description) ? new Uint8Array(c.description.buffer, c.description.byteOffset, c.description.byteLength).slice() : new Uint8Array(c.description.slice(0)); space ||= c.colorSpace; }
    },
    error(e) { broken = e; },
  });
  try {
    encoder.configure(how);
    const { canvas, show } = camera(paint, width), cuts = new Set(CUTS.map(t => Math.round(t * FPS)));
    let rested = performance.now(), began;
    for (let n = 0; n < FRAMES; n++) {
      show(n);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      encoder.encode(frame, { keyFrame: cuts.has(n) || n % 60 === 0 }); frame.close();
      while (encoder.encodeQueueSize > 4 && !broken) await new Promise(done => { const go = () => { clearTimeout(timer); encoder.removeEventListener('dequeue', go); done(); }, timer = setTimeout(go, 30); encoder.addEventListener('dequeue', go); });
      if (performance.now() - rested > 10) { await breathe(); rested = performance.now(); }
      halt(signal); if (broken) throw broken;
      if (n === 10) began = performance.now();
      if (n === 40 && width > 720 && (performance.now() - began) / 30 * FRAMES > 30_000) throw new Error('Too slow at this size');
      tell(n / FRAMES);
    }
    await encoder.flush(); halt(signal); if (broken) throw broken;
    if (!config || frames.length !== FRAMES) throw new Error('The encoder lost pictures');
    return new Blob(mp4({ video: { width, height, fps: FPS, config, space, frames }, audio: sound }), { type: 'video/mp4' });
  } finally { if (encoder.state !== 'closed') encoder.close(); }
}

/** For browsers without WebCodecs: play the film once and record it. Takes as long as the film. */
async function record(paint, track, tell, signal) {
  const kind = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(k => MediaRecorder.isTypeSupported(k));
  if (!kind) throw new Error('This browser cannot save a film');
  const { canvas, show } = camera(paint, 720), chunks = [], stream = canvas.captureStream(FPS);
  const speaker = new (window.AudioContext || window.webkitAudioContext)(), source = speaker.createBufferSource(), wire = speaker.createMediaStreamDestination();
  try {
    source.buffer = await speaker.decodeAudioData(track.slice(0)); source.connect(wire); stream.addTrack(wire.stream.getAudioTracks()[0]);
    await Promise.race([speaker.resume(), new Promise(done => setTimeout(done, 400))]);
    show(0, false);
    const recorder = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 6e6, audioBitsPerSecond: 160e3 }); let broken;
    const done = new Promise(finish => { recorder.onstop = finish; recorder.onerror = e => { broken = e.error || new Error('Recording failed'); finish(); }; });
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.start(); source.start();
    for (const began = performance.now(); !broken;) {
      const n = Math.floor((performance.now() - began) / 1000 * FPS); if (n >= FRAMES + FPS || signal?.aborted) break;      // the sign stays a second longer: recorders drop the last second of sound
      show(Math.min(n, FRAMES - 1), false); tell(n / (FRAMES + FPS)); await new Promise(next => setTimeout(next, 12));
    }
    if (recorder.state !== 'inactive') recorder.stop();
    await done; halt(signal); if (broken) throw broken;
    return new Blob(chunks, { type: kind.split(';')[0] });
  } finally { stream.getTracks().forEach(t => t.stop()); speaker.close(); }
}

/** Can this browser save the film at all? */
export function canFilm() {
  return typeof VideoEncoder === 'function' && typeof VideoFrame === 'function' || typeof MediaRecorder === 'function' && 'captureStream' in HTMLCanvasElement.prototype;
}

/** Makes the ad for one business and returns it as a File. onProgress gets 0 to 1. Stop it with an AbortController's signal. */
export async function filmAd({ name, field, onProgress, signal } = {}) {
  const business = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'העסק שלכם', kind = ads[field] ? field : 'food';
  let far = 0; const tell = part => { if (part > far) onProgress?.(far = part); };       // never backwards, also after a second try
  halt(signal); tell(.01);
  const [paint, track] = await Promise.all([direct(business, kind), fetch('/audio/ad-track.aac').then(r => { if (!r.ok) throw new Error('The sound did not load'); return r.arrayBuffer(); })]);
  halt(signal); tell(.05);
  let film;
  // The browser's own software encoder comes first: on Windows with an Intel chip, Edge's hardware encoder left small black
  // marks at the side of a few frames of every film, and was slower too. Phones usually have only the hardware one.
  if (typeof VideoEncoder === 'function') for (const hardwareAcceleration of ['prefer-software', 'no-preference']) tries: for (const [width, level] of [[1080, '28'], [720, '1f']]) for (const profile of ['6400', '4d00', '42e0']) {
    if (film) break;
    const how = { codec: `avc1.${profile}${level}`, width, height: width * H / W, bitrate: RATE[width], framerate: FPS, latencyMode: 'quality', hardwareAcceleration, avc: { format: 'avc' } };
    try {
      if ((await VideoEncoder.isConfigSupported(how)).supported) film = await encode(paint, width, how, readAac(track), part => tell(.05 + part * .93), signal);
    } catch (problem) { halt(signal); if (/slow/.test(problem.message)) continue tries; }       // the next profile, then the smaller size
  }
  if (!film) { if (typeof MediaRecorder !== 'function') throw new Error('This browser cannot save a film'); film = await record(paint, track, part => tell(.05 + part * .93), signal); }
  tell(1);
  const file = business.replace(/[\\/:*?"<>|\u0000-\u001f\u200e\u200f\u202a-\u202e]/g, '').replace(/^[.\s]+|[.\s]+$/g, '').replace(/ /g, '-') || 'ad';
  return new File([film], `${file}-lawebs.${film.type.endsWith('webm') ? 'webm' : 'mp4'}`, { type: film.type });
}

/** Opens the phone's own share sheet (WhatsApp, a story). A computer, or a phone without one, saves the file. Call it straight from a
 *  tap: browsers open the sheet only then, and making the film takes longer than a tap is remembered.
 *  Returns 'shared' or 'saved', or 'closed' when the visitor closed the sheet without choosing. */
export async function shareFilm(file) {
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (problem) { if (problem.name === 'AbortError') return 'closed'; }
  }
  const url = URL.createObjectURL(file), link = Object.assign(document.createElement('a'), { href: url, download: file.name });
  document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'saved';
}

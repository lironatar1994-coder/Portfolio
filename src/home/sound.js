// Sound you can feel: a loom, a wooden room and the sea, made in the browser from nothing. No files.
// It says nothing until the visitor asks for it, and then it answers the moments tell.js announces.
// loom() needs only a BaseAudioContext, so the very same voices are rendered offline and measured in tests/sound.spec.js.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
const num = v => Number.isFinite(+v) ? +v : 0;
// One scale for everything: E minor pentatonic and G major pentatonic are the same five notes, so whatever overlaps
// agrees. Step 0 is the G below middle C. Nothing starts under 160 Hz, where a phone has no voice.
const STEPS = [0, 2, 4, 7, 9];
const note = k => 196 * 2 ** (Math.floor(k / 5) + STEPS[(k % 5 + 5) % 5] / 12);
/** Climb one step at a time, and wander near the top once there. */
const climb = (i, top) => i <= top ? Math.max(0, i) : top - [1, 2, 3, 2, 1, 0][(i - top - 1) % 6];

const VOICES = 22;
// The same moment twice in a blink is one moment. Seconds.
const GAP = { hello: .3, key: .045, open: 1.5, order: .3, arrive: .2, confirm: .2, scene: .25, cut: .1, sale: .07, move: .09, stop: .06, flash: .25 };

/** The instrument. play(moment, detail, when), hush(seconds), fade(to, seconds), warm(). */
export function loom(ctx, end = ctx.destination) {
  const rate = ctx.sampleRate, baked = new Map(), last = {};
  let seed = 7, live = [], sea = null, turn = 0;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) | 0) / 2147483648;             // the same threads every visit
  const gain = (value, to) => { const g = ctx.createGain(); g.gain.value = value; if (to) g.connect(to); return g; };
  const filter = (type, frequency, Q, to) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = Q; f.connect(to); return f; };
  /** Draw a sound once, keep it. */
  function bake(key, seconds, draw, sides = 1) {
    if (!baked.has(key)) { const b = ctx.createBuffer(sides, Math.ceil(rate * seconds), rate); for (let s = 0; s < sides; s++) draw(b.getChannelData(s), s); baked.set(key, b); }
    return baked.get(key);
  }
  /** Even out the peak, and take the first and last moments to silence so nothing clicks. */
  function finish(d, peak, rise, fall) {
    let top = 0; for (const x of d) top = Math.max(top, Math.abs(x));
    const a = rate * rise, b = rate * fall;
    for (let n = 0; n < d.length; n++) d[n] *= peak / top * Math.min(1, n / a, (d.length - 1 - n) / b);
  }

  /* ---------- the way out: room, softened highs, limiter, fader ---------- */
  const fader = gain(1, end), clip = ctx.createWaveShaper(), press = ctx.createDynamicsCompressor();
  // Straight up to half scale, then it bends and never passes .75.
  clip.curve = Float32Array.from({ length: 2049 }, (_, n) => { const x = n / 1024 - 1, a = Math.abs(x); return a < .5 ? x : Math.sign(x) * (.5 + .25 * Math.tanh((a - .5) / .25)); });
  clip.connect(fader);
  Object.entries({ threshold: -15, knee: 0, ratio: 20, attack: .003, release: .18 }).forEach(([k, v]) => { press[k].value = v; });
  press.connect(gain(10 ** (-.6 * 14.25 / 20), clip));                             // browsers add this much make-up by themselves
  const soft = filter('highshelf', 4200, .7, press); soft.gain.value = -9;
  const out = filter('highpass', 120, .7, soft), room = ctx.createConvolver(), bus = gain(1, out);
  room.buffer = bake('room', 1.3, (d, side) => {
    let low = 0, high = .5, level = 1; const dull = Math.exp(-7 / rate), die = Math.exp(-5.6 / rate), from = rate * .009, whole = rate * .012;
    for (let n = 0; n < d.length; n++) { low += (rand() - low) * (.1 + (high *= dull)); level *= die; if (n > from) d[n] = low * level * Math.min(1, (n - from) / whole); }
    for (const [ms, a] of side ? [[13, .5], [23, -.34], [37, .22]] : [[11, .5], [19, .36], [41, -.2]]) d[Math.round(rate * ms / 1000)] += a;      // walls
    for (let n = 1; n < rate * .05; n++) d[d.length - n] *= n / (rate * .05);
  }, 2);
  bus.connect(gain(.5, room)); room.connect(out);

  /* ---------- voices ---------- */
  /** A place to play into, from one side to another (1 is right). When there are too many, the oldest one gives way. */
  function voice(t, length, level, from = 0, to = from) {
    live = live.filter(v => v.end > ctx.currentTime);
    const busy = live.filter(v => v.start <= t && v.end > t);
    if (busy.length >= VOICES) { busy[0].end = t; busy[0].in.gain.setTargetAtTime(0, t, .012); }
    const v = { in: gain(level), start: t, end: t + length };
    if (ctx.createStereoPanner) {
      const side = ctx.createStereoPanner(); side.pan.setValueAtTime(from, t);
      if (to !== from) side.pan.linearRampToValueAtTime(to, t + length);
      v.in.connect(side); side.connect(bus);
    } else v.in.connect(bus);
    live.push(v); return v.in;
  }
  const shape = (param, t, level, attack, length) => { param.setValueAtTime(0, t); param.linearRampToValueAtTime(level, t + attack); param.exponentialRampToValueAtTime(level / 1500, t + length); param.linearRampToValueAtTime(0, t + length + .01); };
  function tone(to, type, from, t, level, attack, length, bend = from) {
    const o = ctx.createOscillator(), g = gain(0, to); o.type = type; o.frequency.setValueAtTime(from, t);
    if (bend !== from) o.frequency.exponentialRampToValueAtTime(bend, t + length * .8);
    shape(g.gain, t, level, attack, length); o.connect(g); o.start(t); o.stop(t + length + .02);
  }
  function sample(to, buffer, t, speed = 1, bend = speed) {
    const s = ctx.createBufferSource(); s.buffer = buffer; s.playbackRate.setValueAtTime(speed, t);
    if (bend !== speed) s.playbackRate.linearRampToValueAtTime(bend, t + buffer.duration / speed);
    s.connect(to); s.start(t);
  }

  // A plucked thread. One period is drawn from its harmonics, and where it is plucked decides which are missing; then it
  // runs round a Karplus-Strong loop, which lets the high ones go first, as a real string does.
  const thread = (k, at = .22, ring = 1.15) => bake(`thread ${k} ${at} ${ring}`, ring, d => {
    const f = note(k), period = rate / f, N = Math.floor(period - .6), rest = period - .5 - N, c = (1 - rest) / (1 + rest), keep = .001 ** (period / rate / ring);
    for (let n = 0; n <= N; n++) { let x = rand() * .05; for (let h = 1; h * f < 5200; h++) x += Math.sin(Math.PI * h * at) / h ** 1.25 * Math.sin(2 * Math.PI * h * n / period); d[n] = x; }
    for (let n = N + 1, was = 0, y = 0; n < d.length; n++) { const x = (d[n - N] + d[n - N - 1]) / 2; y = c * x + was - c * y; was = x; d[n] = keep * y; }
    finish(d, .9, .0022, ring * .3);
  });
  const pluck = (t, k, level, pan, at, ring = 1.15) => sample(voice(t, ring, level, pan), thread(k, at, ring), t);
  const letter = i => [2 + climb(i, 11), .14 + i % 3 * .05];                       // its note, and where on the thread it is plucked
  // A thread leaving the cloth: breath held in tune by its own length, catching on every crossing it passes.
  const zip = k => bake(`zip ${k}`, .5, d => {
    const N = Math.round(rate / note(k) - .5); let low = 0;
    for (let n = 0; n < d.length; n++) { const cross = (n / rate * 58) % 1; low += (rand() * (.25 + .75 * (1 - cross) ** 3) - low) * .25; d[n] = low + (n > N ? .4825 * (d[n - N] + d[n - N - 1]) : 0); }
    finish(d, .9, .11, .33);
  });
  // Wood on wood: three damped modes and the scrape of the first touch.
  const wood = () => bake('wood', .22, d => { for (let n = 0; n < d.length; n++) { const t = n / rate; d[n] = Math.sin(2 * Math.PI * 430 * t) * Math.exp(-t * 38) + .5 * Math.sin(2 * Math.PI * 1010 * t) * Math.exp(-t * 62) + .2 * Math.sin(2 * Math.PI * 1720 * t) * Math.exp(-t * 95) + rand() * .16 * Math.exp(-t * 320); } finish(d, .9, .0012, .06); });
  const knock = (t, level, speed = 1, pan = 0) => sample(voice(t, .22 / speed, level, pan), wood(), t, speed);
  const white = () => bake('white', 1.2, d => { for (let n = 0; n < d.length; n++) d[n] = rand() * .5; });
  /** Cloth moving through the air, from one side to the other. */
  function brush(t, length, level, from, to, pan, pan2) {
    const g = gain(0, voice(t, length, level, pan, pan2)), f = filter('bandpass', from, .9, g), s = ctx.createBufferSource();
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + length * .4); g.gain.linearRampToValueAtTime(0, t + length);
    s.buffer = white(); s.connect(f); s.start(t, turn++ % 5 * .1); s.stop(t + length + .01);
  }
  function bell(t, k, level, pan, length = 1.5) {
    const v = voice(t, length, level, pan), f = note(k);
    tone(v, 'sine', f, t, 1, .004, length); tone(v, 'sine', f * 2, t, .3, .004, length * .55); tone(v, 'sine', f * 2.76, t, .09, .003, length * .2);
  }
  // Low notes carry their octave and high ones do not, so a run climbs without getting sharp.
  function coin(t, k, level, pan, length) {
    const v = voice(t, length, level, pan), f = note(k), high = clamp((k - 3) / 11);
    tone(v, 'sine', f, t, 1 - .35 * high, .003, length); tone(v, 'sine', f * 2, t, .55 * (1 - high) ** 1.4 + .02, .003, length * .7);
  }
  /** Warm notes that swell together and close again. */
  function bloom(t, ks, level, attack, length, open = 1300) {
    const f = filter('lowpass', 300, .4, voice(t, length, level / ks.length));
    f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(open, t + attack * 1.3); f.frequency.exponentialRampToValueAtTime(350, t + length);
    for (const k of ks) { tone(f, 'triangle', note(k) - .3, t, 1, attack, length); tone(f, 'triangle', note(k) + .4, t, .5, attack * 1.4, length); }
  }

  /* ---------- the sea and the sky: they stay for as long as they are on the screen ---------- */
  const water = () => bake('water', 4, d => {
    const over = Math.round(rate * .5), start = new Float32Array(over); let a = 0, b = 0, c = 0;
    for (let n = 0; n < d.length + over; n++) {
      const w = rand(); a = .99765 * a + w * .099; b = .963 * b + w * .2965; c = .57 * c + w * 1.0527;        // pink: as much in every octave
      const x = (a + b + c + w * .1848) * .14;
      if (n < over) start[n] = x; else d[n - over] = x;
    }
    for (let n = 0, m = d.length - over; n < over; n++) { const g = n / over * Math.PI / 2; d[m + n] = d[m + n] * Math.cos(g) + start[n] * Math.sin(g); }      // the end becomes the beginning
  });
  function shore(t) {
    const parts = [], run = s => { s.start(t); parts.push(s); }, wet = gain(0, out), lid = filter('lowpass', 600, .3, gain(1, bus));
    // A wave rises quicker than it drains, and rolls from the right to the left: the left side hears it a second later.
    [[.125, .92, .65, 0], [.121, 1.09, -.65, .8]].forEach(([beat, speed, pan, late]) => {
      const s = ctx.createBufferSource(), o = ctx.createOscillator(), side = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1);
      if (side.pan) side.pan.value = pan;
      side.connect(wet);
      const wave = gain(.46, side), f = filter('lowpass', 780, .2, wave), low = filter('highpass', 190, .5, f);
      s.buffer = water(); s.loop = true; s.playbackRate.value = speed; s.connect(low);
      const part = turned => Float32Array.from([0, 1, .42, .16], (a, h) => a * turned(h * late));
      o.setPeriodicWave(ctx.createPeriodicWave(part(x => -Math.sin(x)), part(Math.cos))); o.frequency.value = beat;
      o.connect(gain(.42, wave.gain)); o.connect(gain(560, f.frequency)); run(s); run(o);
    });
    const notes = [[0, -.5], [3, .6], [7, -.7], [8, .35], [11, .75]].map(([k, pan]) => {
      const g = gain(0), side = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1);
      if (side.pan) side.pan.value = pan;
      g.connect(side); side.connect(lid);
      for (const [off, level] of [[-.25, 1], [.3, .45]]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = note(k) + off; o.connect(gain(level, g)); run(o); }
      return g.gain;
    });
    return { p: -1, wet: wet.gain, lid: lid.frequency, notes, stop: at => parts.forEach(s => s.stop(at)) };
  }
  function drift(p, t) {
    if (!sea && p < .02) return;
    sea ||= shore(t);
    if (Math.abs(p - sea.p) < .006) return;
    sea.p = p;
    sea.wet.setTargetAtTime(.6 * smooth(p / .5) * (1 - .72 * smooth((p - .6) / .36)), t, .3);
    sea.lid.setTargetAtTime(500 + 2100 * smooth((p - .55) / .45), t, .5);
    sea.notes.forEach((g, n) => g.setTargetAtTime([.05, .045, .036, .03, .02][n] * smooth((p - .54 - n * .05) / .24), t, .6));
  }
  function ebb(t, seconds) {
    if (!sea) return;
    for (const g of [sea.wet, ...sea.notes]) g.setTargetAtTime(0, t, seconds / 4);
    sea.stop(t + seconds * 2); sea = null;
  }

  /* ---------- what each moment sounds like ---------- */
  const moments = {
    hello: t => { pluck(t, 5, .3, .15); pluck(t + .14, 8, .3, -.15); },
    // The name is written from the right, and climbs as it grows.
    key: (t, { i }) => { i = Math.max(0, Math.round(num(i))); const [k, at] = letter(i); pluck(t, k, .27, clamp(.55 - i * .1, -.55, .55), at); knock(t, .035, 1.7, .2); },
    // Threads slide out from the right, a few, then many; behind them the site, low and warm.
    open: t => {
      for (let n = 0; n < 38; n++) {
        const way = n / 37, at = t + 1.8 * way ** .56, k = 5 + Math.round(way * 4) + n * 3 % 5, speed = .86 + (rand() + 1) * .05;
        sample(voice(at, .6, .17 - .02 * way, .85 - way * 1.3 + rand() * .15), zip(k), at, speed, speed * 1.16);
      }
      bloom(t + 1.6, [-1, 2, 3, 5, 7], .95, .5, 3.2, 1500);
      pluck(t + 2.05, 4, .13, .2, .3, 1.7); pluck(t + 2.12, 7, .11, -.25, .3, 1.7);
    },
    order: t => {
      knock(t, .2, .9, .45);
      const v = voice(t + .05, .85, .13, .5, -.45); tone(v, 'sine', note(7), t + .05, 1, .12, .85, note(9)); tone(v, 'triangle', note(7) / 2, t + .05, .4, .12, .7, note(9) / 2);
      brush(t + .04, .75, .09, 700, 1500, .5, -.45);
    },
    arrive: t => { knock(t, .34, .95, -.35); knock(t + .085, .16, 1.12, -.35); bell(t + .1, 10, .16, -.3, 1.7); bell(t + .1, 8, .07, -.2, 1.3); },
    confirm: t => { [7, 8, 10].forEach((k, n) => pluck(t + n * .085, k, .27 - n * .02, -.35 + n * .25)); bloom(t + .1, [0, 3, 5, 7], .34, .16, 1.5); },
    // The shuttle crosses, odd scenes from the right and even ones from the left, and the beater closes the row.
    scene: (t, { n }) => {
      n = clamp(Math.round(num(n)), 0, 4); const way = n % 2 ? 1 : -1;
      knock(t, .1, 1.35, way * .6); brush(t, .42, .2, 520, 1300, way * .8, way * -.8); knock(t + .34, .26, .62, way * -.4);
      [[-1, 2], [0, 3], [1, 4], [2, 5], [0, 3, 7]][n].forEach((k, m) => { pluck(t + .34 + m * .03, k, .22, m * .3 - .15, .3, 1.7); pluck(t + .36 + m * .03, k + 5, .1, .15 - m * .3, .2, 1.5); });
    },
    cut: (t, { n }) => {
      n = num(n);
      if (n < 3) { knock(t, .24, .7); pluck(t, [4, 5, 6][clamp(Math.round(n), 0, 2)], .21, 0, .3, 1.7); return; }
      // The name lands: the table, then the whole chord at once.
      knock(t, .5, .5); tone(voice(t, .5, .3), 'triangle', 262, t, 1, .004, .45, 196);
      [0, 3, 5, 7].forEach((k, m) => pluck(t + m * .014, k, .27, m * .3 - .45, .26, 1.7)); bloom(t, [0, 3, 5], .4, .06, 1.6);
    },
    // Coins of light. The faster they fall the lighter and shorter they are.
    sale: (t, { k, price }, since) => {
      const pace = clamp(since / .6, .3, 1), step = 3 + climb(num(k), 13);
      coin(t, step, (.2 + .02 * clamp(Math.log10(Math.max(1, num(price))) - 1, 0, 3)) * (.5 + .5 * pace), k % 2 ? .3 : -.3, .24 + .6 * pace);
    },
    move: (t, { paid }) => {
      brush(t, .3, .1, 900, 600, .4, -.2);
      if (paid) { knock(t + .28, .16, 1, -.25); coin(t + .28, 8, .13, -.25, .6); coin(t + .37, 10, .17, -.3, 1); }
      else { knock(t + .28, .17, 1.2, -.15); pluck(t + .28, [5, 7, 6, 8][turn % 4], .1, -.15); }
    },
    // One string, held at five points: a third, a fourth, a fifth, the octave. It is left to ring, so the five add up.
    stop: (t, { n }) => {
      n = clamp(Math.round(num(n)), 0, 4); pluck(t, [4, 5, 6, 7, 9][n], .27, .45 - n * .22, [.5, .34, .26, .21, .15][n], 2.2);
      if (n === 4) { pluck(t + .02, 4, .13, .1, .5, 2.2); bell(t + .02, 9, .045, -.4, 1.6); }
    },
    flash: t => { const side = turn % 2 ? .4 : -.4; brush(t, .16, .1, 800, 1500, side, -side); knock(t, .07, 1.5, side); bell(t + .02, [10, 8, 11, 9, 7][turn % 5], .055, -side, .7); },
  };

  /** Let everything that still rings go. */
  function hush(seconds, t = ctx.currentTime) { live.forEach(v => v.in.gain.setTargetAtTime(0, Math.max(t, 0), seconds / 5)); live = []; }
  function play(moment, detail, t = ctx.currentTime + .008) {
    detail ||= {};
    if (moment === 'sky') { drift(clamp(num(detail.p)), t); return; }
    if (moment === 'quiet') { hush(.7, t); ebb(t, 1.4); return; }
    if (!moments[moment]) return;
    let since = t - (last[moment] ?? -9);
    if (since < GAP[moment]) {
      if (moment !== 'key' || since < -.3) return;
      t += GAP.key - since; since = GAP.key;                                                          // two fast letters are still two threads
    }
    last[moment] = t; turn++; moments[moment](t, detail, since);
  }
  return {
    play, hush,
    still() { hush(.1); ebb(ctx.currentTime, .1); },
    fade(to, seconds) { const now = ctx.currentTime, g = fader.gain, from = g.value; g.cancelScheduledValues(now); g.setValueAtTime(from, now); g.linearRampToValueAtTime(to, now + seconds); },
    /** Drawing the sounds takes a few milliseconds each. Do it in the gaps, not when they are needed. */
    warm(soon) { const jobs = [wood, white, ...Array.from({ length: 12 }, (_, i) => () => thread(...letter(i))), ...Array.from({ length: 9 }, (_, k) => () => zip(k + 5)), ...[-1, 0, 2, 3, 4, 7].map(k => () => thread(k, .3, 1.7)), water]; const next = () => { const job = jobs.shift(); if (job) { job(); soon(next); } }; soon(next); },
  };
}

/**
 * Wires the button. Returns { on, off, playing }; call on() only inside a tap, as browsers ask.
 * Nothing exists before the first press: no AudioContext, no listeners.
 */
export function startSound(button) {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext, KEY = 'lw-sound';
  const gone = () => { if (button) { button.hidden = true; button.style.display = 'none'; } };
  if (!button || !Context) { gone(); return { on() {}, off() {}, playing: false }; }
  const remember = v => { try { if (v === undefined) return sessionStorage.getItem(KEY); sessionStorage.setItem(KEY, v); } catch { /* storage is blocked: ask again next page */ } };
  const soon = fn => (globalThis.requestIdleCallback || (f => setTimeout(f, 60)))(fn);
  const session = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* older iPhones */ } };
  let ctx = null, sound = null, wanted = false, resting = 0;

  const hear = event => { if (ctx?.state === 'running' && !document.hidden) sound.play(event.type.slice(3), event.detail); };
  /** Must run inside the tap itself: an iPhone lets nothing start a moment later. */
  function wake() {
    clearTimeout(resting);
    try {
      if (!ctx) { ctx = new Context(); sound = loom(ctx); sound.warm(soon); }
      session('playback');                              // the visitor asked for sound, so the phone's silent switch does not swallow it
      ctx.resume()?.catch?.(() => {});
    } catch { off(); gone(); return false; }
    return true;
  }
  // Remembered from the last page, or stopped by a phone call: the next touch anywhere brings it back.
  const touch = event => { if (wanted && ctx?.state !== 'running' && !button.contains(event.target) && wake()) sound.fade(1, .05); };
  function hide() {
    if (!ctx || !wanted) return;
    if (document.hidden) { sound.hush(.06); sound.fade(0, .06); clearTimeout(resting); resting = setTimeout(() => ctx.suspend(), 90); }
    else { clearTimeout(resting); ctx.resume()?.catch?.(() => {}); sound.fade(1, .3); }
  }
  function listen(yes) {
    const way = yes ? 'addEventListener' : 'removeEventListener';
    for (const m of [...Object.keys(GAP).slice(1), 'sky', 'quiet']) document[way](`lw:${m}`, hear);
    for (const e of ['pointerup', 'touchend', 'click', 'keydown']) document[way](e, touch, true);
    document[way]('visibilitychange', hide);
  }
  function show(yes) {
    if (yes !== wanted) listen(yes);
    wanted = yes;
    button.setAttribute('aria-pressed', yes); button.setAttribute('aria-label', yes ? 'לכבות צליל' : 'להפעיל צליל');
  }
  function on() {
    show(true); remember('1');
    if (wake()) { sound.fade(1, .02); sound.play('hello'); }
  }
  function off() {
    show(false); remember('0');
    if (!sound) return;
    sound.still(); sound.fade(0, .15); clearTimeout(resting);
    resting = setTimeout(() => { ctx.suspend(); session('auto'); }, 200);
  }
  button.addEventListener('click', () => wanted ? off() : on());
  show(remember() === '1' && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  return { on, off, get playing() { return wanted && ctx?.state === 'running'; } };
}

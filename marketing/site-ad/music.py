# Original soundtrack for the LA webs ad, synthesized from scratch: nothing sampled, nothing to license.
# 120 BPM. Quiet plucks while the name is woven, a rise as the threads open, and the beat lands when the site appears.
# Usage: python music.py timeline.json out.wav     timeline: {duration, drop, cuts[], taps[], keys[], sales[], stops[], sky, end}
import sys, json, wave
import numpy as np
from scipy.signal import fftconvolve

SRC = 'C:/Users/liron/OneDrive/שולחן העבודה/Liron/Work/maavar/ad-alenu/soundtrack.py'      # our own instruments
text = open(SRC, encoding='utf-8').read()
meta = json.load(open(sys.argv[1], encoding='utf-8'))
SR = 48000; DUR = meta['duration']; N = int(DUR * SR); B = .5; BAR = 2.0; S16 = B / 4
rng = np.random.default_rng(7)
head = 'from scipy.signal import butter, sosfilt, lfilter, fftconvolve\n'
exec(head + text[text.index('T = lambda n'):text.index('# ---------------- music arrangement')], globals())

def clap(vel=1.0):
    n = int(.2 * SR); t = T(n); x = np.zeros(n)
    for d in (0, .011, .021):
        k = int(d * SR); x[k:] += bp(noise(n - k), 900, 5200) * np.exp(-T(n - k) * (55 if d < .02 else 22))
    return x * .34 * vel
def hat(vel=1.0, open_=False):
    n = int((.22 if open_ else .05) * SR); t = T(n)
    return hp(noise(n), 7500) * np.exp(-t * (16 if open_ else 85)) * .16 * vel
def thump(vel=1.0):
    n = int(.8 * SR); t = T(n); f = 38 + 70 * np.exp(-t * 9)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) * 1.8) * .8 * vel
def rise(dur):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    return sweep_noise(dur, 350, 7500, 1.6, t ** 2.2) * .9

# E minor lifted to G: Em, C, G, D. Bright, forward, a little proud.
CH = [([164.81, 196.00, 246.94, 329.63], 82.41, [329.63, 392.00, 493.88, 659.26, 783.99]),
      ([130.81, 196.00, 261.63, 329.63], 65.41, [261.63, 329.63, 392.00, 523.25, 659.26]),
      ([196.00, 246.94, 293.66, 392.00], 98.00, [392.00, 493.88, 587.33, 783.99, 987.77]),
      ([146.83, 220.00, 293.66, 369.99], 73.42, [293.66, 369.99, 440.00, 587.33, 739.99])]
drop, sky, end = meta['drop'], meta['sky'], meta['end']
off = drop % BAR - BAR; bars = int(np.ceil((DUR - off) / BAR))       # the grid is hung on the moment the site appears
for i in range(bars):
    s0 = off + i * BAR; v, b, arp = CH[(i - int(round((drop - off) / BAR))) % 4]
    calm = s0 < drop - .01 or s0 >= sky - .01
    if s0 >= end: break
    place('music', supersaw(v, BAR + .3, 1300 if calm else 2700, .35 if calm else .05, .5), s0, .42 if calm else .5, rev=.4)
    order = [0, 2, 4, 2, 1, 3, 4, 3]
    for s in range(8):
        place('music', pluck(arp[order[s]] * (1 if calm else 2 if s % 4 == 3 else 1), .7, .3 if calm else .5), s0 + s * .25, (.24 if calm else .36) * (1 if s % 2 == 0 else .75), .3 if s % 2 else -.3, rev=.3, dly=.25)
    if not calm:
        for k in range(4):
            place('kick', kick(1.0), s0 + k * B)
            place('drums', hat(1.0), s0 + k * B + .25, .9, .25)
            for q in (1, 3): place('drums', hat(.5), s0 + k * B + q * S16, .7, -.25)
        for k in (1, 3): place('drums', clap(), s0 + k * B, .8, 0, rev=.2)
        for k, d in ((0, .4), (.75, .2), (1.0, .4), (1.5, .4)): place('bass', bass(b * (2 if k == .75 else 1), d), s0 + k, 1.0)
    else:
        place('bass', bass(b, BAR * .95), s0, .5)
place('fx', rise(min(3.0, drop - .1)), drop - min(3.0, drop - .1), .5, rev=.25)
place('kick', thump(1.0), drop, 1.0); place('fx', noise(int(1.6 * SR)) * np.exp(-T(int(1.6 * SR)) * 3.4) * .11, drop, 1.0, rev=.4)
NOTE = [659.26, 783.99, 987.77, 1174.66, 1318.51]
for k, t in enumerate(meta['keys']): place('fx', click(.9), t, .5, (k % 3 - 1) * .3); place('fx', pluck(NOTE[k % 5], .5, .6), t, .28, (k % 3 - 1) * .3, rev=.4)
for t in meta['taps']: place('fx', click(1.0), t, .8)
for c in meta['cuts']: place('fx', air(.55), c - .32, .5, rev=.3); place('kick', thump(.55), c, .7)
for k, t in enumerate(meta['sales']): place('fx', bell(NOTE[2 + k % 3] * (2 if k > 6 else 1), .7, 1.0, .9), t, .3, .35 if k % 2 else -.35, rev=.3)
for k, t in enumerate(meta['stops']): place('fx', bell(NOTE[k % 5], .9, .8, .9), t, .34, (k - 2) * .25, rev=.4)
place('fx', rise(1.6), sky - 1.6, .28, rev=.3)
for k, f in enumerate([392.00, 493.88, 587.33, 783.99, 987.77]): place('music', bell(f * 2, 2.6, .9, .9), end + k * .125, .3, (k - 2) * .3, rev=.6, dly=.3)
place('music', supersaw([98.0, 196.0, 293.66, 392.0, 493.88], min(3.4, DUR - end), 2600, .02, 2.4), end, .75, rev=.5); place('kick', thump(1.0), end, .9)

def ir(rt=2.4):
    n = int(rt * SR); d = np.exp(-6.9 * T(n) / rt)
    x = np.stack([lp(noise(n) * d, 5600) for _ in range(2)], 1); return x / np.sqrt(np.sum(x ** 2) / 2)
h = ir(); wet = np.stack([fftconvolve(BUS['rev'][:, c], h[:, c])[:N] for c in range(2)], 1) * .3
dl = np.zeros((N, 2)); src = BUS['dly']; step = int(.375 * SR)
for k in range(1, 5): dl[k * step:, ::(1 if k % 2 else -1)] += src[:N - k * step] * .42 ** k
duck = np.ones(N)                                    # everything leans back a little on each kick after the drop
for t in np.arange(drop, sky, B):
    i = int(t * SR); m = min(N - i, int(.24 * SR)); duck[i:i + m] = np.minimum(duck[i:i + m], .55 + .45 * (np.arange(m) / m) ** .7)
mix = BUS['kick'] * .95 + BUS['drums'] * .8 + (BUS['bass'] * .85 + (BUS['music'] + dl) * .8 + wet) * duck[:, None] + BUS['fx'] * .85
fade = np.clip((DUR - np.arange(N) / SR) / 1.2, 0, 1)[:, None]; mix = np.tanh(hp(mix.T, 28).T * 1.15) * fade
mix = mix / np.max(np.abs(mix)) * .89
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
rms = lambda a, b: 20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-9)
print(f'{DUR:.1f}s  quiet part {rms(0, drop):.1f} dB, after the drop {rms(drop, sky):.1f} dB, sky {rms(sky, DUR):.1f} dB')

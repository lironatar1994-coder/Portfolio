# The sound of the ad visitors keep (src/home/adfilm.js): 10.6 s, composed and synthesized here, nothing sampled or licensed.
# One bar is 52 frames of the film, so every cut lands on a bar: three shots, the name (the beat drops), the studio's sign.
# Usage: python scripts/make-ad-track.py            writes public/audio/ad-track.aac (AAC, -14 LUFS); needs numpy, scipy, ffmpeg.
# The instruments come from our own marketing/site-ad/music.py and the soundtrack it borrows from.
import os, re, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import fftconvolve

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BORROWED = os.path.join(os.path.dirname(ROOT), 'maavar', 'ad-alenu', 'soundtrack.py')
FFMPEG = 'C:/Program Files/DownloadHelper CoApp/ffmpeg.exe'
SR, FPS, BAR, DUR = 48000, 30, 52 / 30, 318 / 30
N, B, E, S = int(DUR * SR), BAR / 4, BAR / 8, BAR / 16       # length, beat, eighth, sixteenth
rng = np.random.default_rng(11)
text = open(BORROWED, encoding='utf-8').read()
exec('from scipy.signal import butter, sosfilt, lfilter\n' + text[text.index('T = lambda n'):text.index('# ---------------- music arrangement')], globals())
own = open(os.path.join(ROOT, 'marketing', 'site-ad', 'music.py'), encoding='utf-8').read()
exec(own[own.index('def clap('):own.index('# E minor lifted')], globals())       # clap, hat, thump, rise

def boom(vel=1.0):                                   # a big soft drum: the cut itself
    n = int(1.3 * SR); t = T(n); f = 41 + 95 * np.exp(-t * 16)
    skin = bp(noise(n), 120, 900) * np.exp(-t * 26) * .5
    return np.tanh((np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.4) + skin) * 1.9) * .85 * vel
def tom(f, vel=1.0):
    n = int(.4 * SR); t = T(n); p = f * (1 + .5 * np.exp(-t * 30))
    return np.tanh(np.sin(2 * np.pi * np.cumsum(p) / SR) * np.exp(-t * 9) * 1.6 + bp(noise(n), 700, 3000) * np.exp(-t * 90) * .3) * .5 * vel
def back(dur):                                       # a cymbal played backwards, into the drop
    n = int(dur * SR); return hp(noise(n), 3500) * np.linspace(0, 1, n) ** 3 * .22

at = lambda bar, beat=0.0: bar * BAR + beat * B
# Em, C, D and home to G when the name lands; C and D again, and G once more under the sign.
CH = {'Em': ([164.81, 196.00, 246.94, 329.63], 82.41, [329.63, 392.00, 493.88, 659.26, 783.99]), 'C': ([130.81, 196.00, 261.63, 329.63], 65.41, [261.63, 329.63, 392.00, 523.25, 659.26]),
      'D': ([146.83, 220.00, 293.66, 369.99], 73.42, [293.66, 369.99, 440.00, 587.33, 739.99]), 'G': ([196.00, 246.94, 293.66, 392.00], 98.00, [392.00, 493.88, 587.33, 783.99, 987.77])}

# Three shots: a hit on each cut, plucks that climb, and a word on every half beat.
for bar, (name, words) in enumerate([('Em', 3), ('C', 3), ('D', 3)]):
    v, b, arp = CH[name]
    place('kick', boom(1.0), at(bar), 1.0); place('drums', clap(1.0), at(bar, 2), .85, 0, rev=.35)
    place('bass', bass(b, BAR * .9), at(bar), .9)
    place('music', supersaw(v, BAR + .15, 1100 + bar * 500, .04, .3), at(bar), .5, rev=.35)
    for s, k in enumerate([0, 2, 4, 2, 3, 4, 3, 4]): place('music', pluck(arp[k] * (2 if bar == 2 and s > 3 else 1), .7, .45), at(bar) + s * E, .34 * (1 if s % 2 == 0 else .75), .35 if s % 2 else -.35, rev=.25, dly=.3)
    for s in range(1, 8, 2): place('drums', hat(1.0), at(bar) + s * E, .8, .25)
    if bar: place('kick', kick(.8), at(bar, 2.5), .8)
    for k in range(words): place('fx', tom(150 - k * 12, .7), at(bar) + .07 + k * E, .34, (.25, -.1, -.3)[k])
for k, f in enumerate([196, 165, 147, 123]): place('kick', tom(f, 1.0), at(1) + k * S + .03, .7, (.5, -.5, .5, -.5)[k])       # the four pictures fall into place
for bar in (1, 2): place('fx', air(.5), at(bar) - .34, .55, rev=.25)
place('fx', rise(BAR), at(2), .42, rev=.2); place('fx', back(BAR * .7), at(3) - BAR * .7, .9)
for k in range(8): place('drums', tom(180 + k * 12, .35 + k * .08), at(2, 2) + k * S, .5, 0)                                    # a short roll

# The name. Everything lands together, then two bars of a clear, proud beat.
place('kick', boom(1.0), at(3), 1.15); place('kick', thump(.8), at(3), .8); place('fx', noise(int(1.5 * SR)) * np.exp(-T(int(1.5 * SR)) * 3.6) * .13, at(3), 1.0, rev=.5)
for bar, half, name in [(3, 0, 'G'), (3, 2, 'G'), (4, 0, 'C'), (4, 2, 'D')]:
    v, b, arp = CH[name]; t0 = at(bar, half)
    place('music', supersaw(v + [v[0] * 2], B * 2 + .1, 3400, .008, .2), t0, .66, rev=.35)
    for d, g in ((0, 1), (.75, .7), (1.25, .8)): place('bass', bass(b * (2 if d == .75 else 1), B * .6), t0 + d * B, g)
    for k, s in zip([0, 2, 4, 3], range(4)): place('music', pluck(arp[k] * 2, .6, .6), t0 + s * E, .34, .3 if s % 2 else -.3, rev=.3, dly=.3)
for k in range(8):
    if k not in (0, 7): place('kick', kick(1.0), at(3) + k * B)
    if k % 2: place('drums', clap(1.0), at(3) + k * B, .85, 0, rev=.2)
    place('drums', hat(1.0, k % 4 == 3), at(3) + k * B + E, .95, .25)
place('fx', bell(1174.66, 1.0, 1.0, .9), at(3, 1), .3, .2, rev=.4); place('fx', bell(1567.98, 1.0, 1.0, .9), at(3, 1) + .06, .26, -.2, rev=.4)      # the button pops
place('fx', click(1.0), at(4), 1.0); place('fx', bell(1975.5, .9, .8, .8), at(4) + .05, .2, .1, rev=.4)                                             # and is pressed

# The sign: ribbons of cloth close over the ad, one thread is pulled through, and the chord rings out.
place('fx', air(.55, .7, -.7), at(5) - .45, .8, rev=.3)
for k in range(9): place('fx', pluck([392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98, 1975.5, 2349.3][k], .5, .6), at(5) + .06 + k * .06, .17, .6 - k * .15, rev=.4)
place('kick', boom(.8), at(5), .85); place('bass', bass(98.0, 1.7), at(5), .7)
place('music', supersaw([196.0, 293.66, 392.0, 493.88, 587.33], DUR - at(5), 2300, .01, 1.5), at(5), .72, rev=.5)
for k, f in enumerate([783.99, 987.77, 1174.66, 1567.98]): place('music', bell(f, 1.9, .9, .9), at(5) + .14 + k * E * .5, .3, (k - 1.5) * .3, rev=.55, dly=.25)

def ir(rt=1.7):
    n = int(rt * SR); d = np.exp(-6.9 * T(n) / rt); x = np.stack([lp(noise(n) * d, 6000) for _ in range(2)], 1); return x / np.sqrt(np.sum(x ** 2) / 2)
h = ir(); wet = np.stack([fftconvolve(BUS['rev'][:, c], h[:, c])[:N] for c in range(2)], 1) * .3
dl = np.zeros((N, 2)); step = int(E * 1.5 * SR)
for k in range(1, 5): dl[k * step:, ::(1 if k % 2 else -1)] += BUS['dly'][:N - k * step] * .4 ** k
duck = np.ones(N)                                    # the chords lean back on every hit
for t in [at(0), at(1), at(2)] + [at(3) + k * B for k in range(7)] + [at(5)]:
    i = int(t * SR); m = min(N - i, int(.26 * SR)); duck[i:i + m] = np.minimum(duck[i:i + m], .5 + .5 * (np.arange(m) / m) ** .7)
mix = BUS['kick'] * .8 + BUS['drums'] * .85 + (BUS['bass'] * .8 + (BUS['music'] + dl) * .95 + wet) * duck[:, None] + BUS['fx'] * .9
mix[int((at(3) - .1) * SR):int(at(3) * SR)] *= np.linspace(1, .04, int(at(3) * SR) - int((at(3) - .1) * SR))[:, None]      # a breath before the name
mix = hp(mix.T, 32).T * np.clip((DUR - np.arange(N) / SR) / .7, 0, 1)[:, None] ** 1.5
mix /= np.max(np.abs(mix))

def limit(x, ceiling):                               # looks 4 ms ahead, lets go over 90 ms
    need = np.minimum(1, ceiling / np.maximum(1e-9, np.max(np.abs(x), 1))); ahead = int(.004 * SR)
    held = np.array([need[i:i + ahead].min() for i in range(0, len(need), 24)]); g = np.empty(len(held)); now = 1.0; let = 1 - np.exp(-24 / SR / .09)
    for i, v in enumerate(held): now = v if v < now else now + (v - now) * let; g[i] = now
    smooth = np.convolve(np.interp(np.arange(len(x)), np.arange(len(held)) * 24, g), np.ones(96) / 96, 'same')
    return np.clip(x * smooth[:, None], -ceiling, ceiling)
def save(x, path):
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
def loudness(path):
    log = subprocess.run([FFMPEG, '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=60).stderr
    tail = log[log.rindex('Summary:'):]; return float(re.search(r'I:\s+(-?[\d.]+) LUFS', tail)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', tail)[1])

wav = os.path.join(tempfile.mkdtemp(), 'ad-track.wav'); gain = 1.0
for _ in range(6):                                   # louder or quieter until it measures -14 LUFS
    out = limit(np.tanh(mix * gain * 1.1) / 1.1 if gain > 1 else mix * gain, .80); save(out, wav); level, peak = loudness(wav)
    if abs(level + 14) < .1: break
    gain *= 10 ** ((-14 - level) / 20)
target = os.path.join(ROOT, 'public', 'audio', 'ad-track.aac'); os.makedirs(os.path.dirname(target), exist_ok=True)
subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'aac', '-b:a', '160k', '-f', 'adts', target], check=True, timeout=60)
if len(sys.argv) > 1: save(out, sys.argv[1])
level, peak = loudness(target)
print(f'{DUR:.1f} s, {level} LUFS, true peak {peak} dBFS, {os.path.getsize(target) // 1024} KB')

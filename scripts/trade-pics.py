"""Turns the studio's trade pictures into what the page loads, and measures them.
   python scripts/trade-pics.py <folder with trades.json, list.json, all/, wide/, four/>
Every trade with all three pictures gets, in public/images/gen: <id>-art (portrait), <id>-hero (wide) and <id>-items-1..4,
each in the sizes the designs ask for. The words, colours and measured places go to src/home/trade-data.js; the prompts
and where they came from to docs/trade-pictures.json. Trades whose pictures are missing are left out, so nothing half
made is ever offered."""
import json, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops, ImageFilter
home = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); work = sys.argv[1]; gen = os.path.join(home, 'public', 'images', 'gen')
read = lambda f: json.load(open(f, encoding='utf-8'))
trades = read(os.path.join(work, 'trades.json')); base = {x['id']: x['field'] for x in read(os.path.join(work, 'list.json'))}
pic = lambda kind, i: os.path.join(work, kind, i + '.png')
hexed = lambda c: '#%02x%02x%02x' % tuple(int(round(v)) for v in c)
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def light(c):
    f = lambda v: v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
    r, g, b = (f(v / 255) for v in c); return .2126 * r + .7152 * g + .0722 * b
def contrast(a, b): a, b = light(a), light(b); return (max(a, b) + .05) / (min(a, b) + .05)
def mean(im, box):
    w, h = im.size; return im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h))).resize((1, 1), Image.BOX).getpixel((0, 0))
def sign(im):
    """The blank object waiting for the name: from its middle outwards, as far as the colour stays the same."""
    s = im.resize((256, 384), Image.BOX); px = s.load(); cx, cy = 128, int(.275 * 384); c = mean(im, (.42, .25, .58, .30)); near = lambda x, y: sum(abs(a - b) for a, b in zip(px[x, y], c)) < (46 if sum(c) > 150 else 26)
    def run(dx, dy, lines):
        ends = []
        for o in lines:
            x, y = (cx, cy + o) if dx else (cx + o, cy); miss = 0
            while 0 <= x + dx < 256 and 0 <= y + dy < 384 and miss < 3: x += dx; y += dy; miss = 0 if near(x, y) else miss + 1
            ends.append((x if dx else y) - 3 * (dx or dy))
        return sorted(ends)[len(ends) // 2]
    rows, cols = range(-16, 17, 4), range(-60, 61, 12)
    return [round(run(-1, 0, rows) / 256, 3), round(run(0, -1, cols) / 384, 3), round(run(1, 0, rows) / 256, 3), round(run(0, 1, cols) / 384, 3)], c
# Where a blank sign stayed part of the wide scene, a point inside it: the name is set there too.
MARKS = {'moving': (.31, .17), 'swim': (.28, .53), 'wine': (.28, .34)}
def mark(im, seed):
    s = im.resize((384, 256), Image.BOX); px = s.load(); at = (int(seed[0] * 384), int(seed[1] * 256)); c = px[at]; seen, todo = {at}, [at]
    while todo:
        x, y = todo.pop()
        for p in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= p[0] < 384 and 0 <= p[1] < 256 and p not in seen and sum(abs(a - b) for a, b in zip(px[p], c)) < 60: seen.add(p); todo.append(p)
    n = len(seen); xs, ys = sorted(p[0] for p in seen), sorted(p[1] for p in seen); a, b = int(n * .004), int(n * .996) - 1
    return [round(xs[a] / 384, 3), round(ys[a] / 256, 3), round((xs[b] + 1) / 384, 3), round((ys[b] + 1) / 256, 3)]
def calm(im, wall):
    """The colour the lower part dissolves into, under the prices: its own when it is quiet, the wall's when a lot happens there."""
    w, h = im.size; s = im.crop((int(.1 * w), int(.76 * h), int(.9 * w), int(.98 * h))).resize((24, 10), Image.BOX); own = mean(im, (.1, .76, .9, .98)); px = [s.getpixel((x, y)) for x in range(24) for y in range(10)]
    busy = (sum(sum((a - b) ** 2 for a, b in zip(p, own)) for p in px) / len(px)) ** .5; return own if busy < 44 else wall
def save(im, name, width, q):
    h = round(im.height * width / im.width); im.resize((width, h), Image.LANCZOS).save(os.path.join(gen, name), 'WEBP', quality=q, method=6)
def over(i, kind, width):
    """The subject cut out of its picture, to stand in front of the name: its edge drawn in by a hair, and the soft shadow it throws on the letters."""
    cut = Image.open(os.path.join(work, 'over', f'{i}-{kind}.png')).convert('RGBA'); a = cut.getchannel('A').filter(ImageFilter.GaussianBlur(1.1)).point(lambda v: max(0, min(255, int((v - 118) * 2.1))))
    cut.putalpha(a); out = Image.new('RGBA', cut.size); shade = Image.new('RGBA', cut.size, (38, 3, 4, 255)); soft = ImageChops.offset(a, 9, 15).filter(ImageFilter.GaussianBlur(11)).point(lambda v: int(v * .42)); shade.putalpha(soft); out.alpha_composite(shade); out.alpha_composite(cut)
    h = round(out.height * width / out.width); out.resize((width, h), Image.LANCZOS).save(os.path.join(gen, f'{i}-{kind}-over.webp'), 'WEBP', quality=78, method=6, alpha_quality=88)
def make(t):
    i = t['id']
    if not all(os.path.exists(pic(k, i)) for k in ('all', 'wide', 'four')): return None
    art, wide, four = (Image.open(pic(k, i)).convert('RGB') for k in ('all', 'wide', 'four'))
    if '--data' not in sys.argv:
        fine = 14 if t.get('over') else 0                                  # a smooth wall needs more, or it shows in steps
        for w, q, s in ((1024, 76 + fine, ''), (800, 70 + fine, '-800'), (480, 64, '-480')): save(art, f'{i}-art{s}.webp', w, q)
        for w, q, s in ((1536, 74 + fine, ''), (800, 70 + fine, '-800'), (480, 64, '-480')): save(wide, f'{i}-hero{s}.webp', w, q)
        if t.get('over'): over(i, 'art', 900); over(i, 'hero', 1400)
        W, H = four.size; x, y, e = W // 2, H // 2, 5                      # a few pixels off the cuts, in case they are not sharp
        for n, b in enumerate(((0, 0, x - e, y - e), (x + e, 0, W, y - e), (0, y + e, x - e, H), (x + e, y + e, W, H))):
            c = four.crop(b); m = min(c.size); c = c.crop(((c.width - m) // 2, (c.height - m) // 2, (c.width + m) // 2, (c.height + m) // 2)); save(c, f'{i}-items-{n + 1}.webp', 480, 74); save(c, f'{i}-items-{n + 1}-s.webp', 160, 64)
    ink, wall = rgb(t['ink']), mean(art, (.14, .03, .86, .14)); low = calm(art, wall); side = mean(wide, (.64, .1, .96, .7)); box = None; face = wall
    if t['place'] == 'object': box, face = sign(art)
    paper, black = (255, 250, 243), (22, 14, 12)
    under = lambda c: paper if contrast(paper, c) > contrast(black, c) else black
    notes = [f'{n} {contrast(ink, c):.1f}' for n, c in (('name', face), ('wall', wall), ('side', side)) if contrast(ink, c) < 3.9]
    if box and not (.06 < box[0] < .2 and .8 < box[2] < .94 and box[3] - box[1] > .13): notes.append(f'sign {box}')
    if notes: print(i, '|', ', '.join(notes))
    out = {'id': i, 'base': base[i], 'label': t['label'], 'words': t['words'], 'demo': t['demo'], 'line': t['line'], 'ad': t['ad'], 'go': t['go'], 'ask': t['ask'],
           'items': [[x['name'], x['note'], x['price'] or 0, 1 if x['from'] else 0] for x in t['items']], 'font': t['font'], 'mid': 1 if t['align'] == 'center' else 0,
           'wall': hexed(wall), 'ink': t['ink'].lower(), 'go1': t['accent'].lower(), 'go2': t['onAccent'].lower(), 'low': hexed(low), 'text': hexed(under(low)), 'side': hexed(side)}
    # Over the plain wall of the other two places the ink may need help; then the lighter or darker of the two papers is used.
    if contrast(ink, wall) < 3.9: out['onWall'] = hexed(under(wall))
    if contrast(ink, side) < 3.9: out['onSide'] = hexed(under(side))
    if t.get('over'): out['over'] = 1; out['tag'] = t['tag']
    if box: out['sign'] = box
    if i in MARKS: out['mark'] = mark(wide, MARKS[i])
    # A colour of its own that can be read on white paper
    out['deep'] = next((hexed(c) for c in (wall, rgb(t['accent']), rgb(t['onAccent']), ink) if contrast(c, (247, 244, 240)) >= 4.5), '#17120f')
    return out
with ThreadPoolExecutor(8) as pool: done = [x for x in pool.map(make, trades) if x]
line = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(home, 'src', 'home', 'trade-data.js'), 'w', encoding='utf-8', newline='\n').write('// The trades that have a site of their own: words, colours, sample prices and measured places. Written by scripts/trade-pics.py.\n// items: name, note, price (0: none), 1 when the price is "from". sign: where the blank sign stands in the art (left, top, right, bottom).\nexport default [\n' + ',\n'.join(line(x) for x in done) + '\n];\n')
def thread(kind, i):
    f = os.path.join(work, kind, i + '.log'); s = open(f, encoding='utf-8', errors='ignore').read() if os.path.exists(f) else ''
    m = re.search(r'"thread_id":"([^"]+)"', s); return m.group(1) if m else None
ids = {x['id'] for x in done}
json.dump({'tool': 'Codex image_generation, directed by gpt-6.3-astra', 'date': '2027-01-01', 'wide and items': 'made from the portrait art as the only reference; the prompts are in scripts/trade-pictures.md', 'art': {t['id']: {'prompt': t['prompt'], 'thread': thread('all', t['id']), 'wide': thread('wide', t['id']), 'items': thread('four', t['id'])} for t in trades if t['id'] in ids}}, open(os.path.join(home, 'docs', 'trade-pictures.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
size = sum(os.path.getsize(os.path.join(gen, f)) for f in os.listdir(gen) if f.split('-')[0] in ids); print(len(done), 'trades', round(size / 1e6, 1), 'MB')

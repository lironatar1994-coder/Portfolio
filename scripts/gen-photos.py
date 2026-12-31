"""Turns the raw pictures of the instant sites into the files the page uses.
   python scripts/gen-photos.py <folder with <field>-hero.png and <field>-items.png>
   Without a folder it only makes the small versions of what is already in public/images/gen.
   <field>-hero.webp 1600x1067, -hero-800.webp, -hero-480.webp; <field>-items-1..4.webp 600x600, -items-n-s.webp 200x200."""
import glob, os, sys
from PIL import Image
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'images', 'gen')
save = lambda im, name, q: im.save(os.path.join(out, name), 'WEBP', quality=q, method=6)

def cover(im, w, h):
    k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

for f in (glob.glob(os.path.join(sys.argv[1], '*.png')) if len(sys.argv) > 1 else []):
    name = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGB')
    if name.endswith('-hero'):
        save(cover(im, 1600, 1067), f'{name}.webp', 80); save(cover(im, 800, 533), f'{name}-800.webp', 78)
    elif name.endswith('-items'):
        half = im.width // 2, im.height // 2; trim = round(im.width * .016)      # the white gutter and its soft edge
        for n in range(4):
            x, y = (n % 2) * half[0], (n // 2) * half[1]
            save(cover(im.crop((x + trim, y + trim, x + half[0] - trim, y + half[1] - trim)), 600, 600), f'{name}-{n + 1}.webp', 80)
for f in glob.glob(os.path.join(out, '*-hero.webp')):
    save(cover(Image.open(f), 480, 320), os.path.basename(f).replace('.webp', '-480.webp'), 72)
for f in glob.glob(os.path.join(out, '*-items-[1-4].webp')):
    save(cover(Image.open(f), 200, 200), os.path.basename(f).replace('.webp', '-s.webp'), 72)
print(len(os.listdir(out)), 'files')

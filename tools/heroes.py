"""python3 tools/heroes.py in-dir   Cuts the photographs of tools/heroes.mjs out of their backgrounds into client/public/hero. Needs numpy and Pillow."""
import sys, glob, os
import numpy as np
from PIL import Image
src = sys.argv[1]; out = os.path.join(os.path.dirname(__file__), '../client/public/hero'); os.makedirs(out, exist_ok=True)
for k in sorted(glob.glob(src + '/*-k.png')):
    b = np.asarray(Image.open(k).convert('RGB')).astype(float); w = np.asarray(Image.open(k.replace('-k.', '-w.')).convert('RGB')).astype(float)
    a = np.clip(1 - (w - b).mean(2) / 255, 0, 1); c = np.clip(b / np.maximum(a, .02)[..., None], 0, 255)
    im = Image.fromarray(np.dstack([c, a * 255]).round().astype('uint8'), 'RGBA'); box = im.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox(); im = im.crop(box); s = min(1, 860 / im.height, 760 / im.width); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    name = os.path.basename(k)[:-6]; im.save(f'{out}/{name}.webp', quality=84, method=6); print(name, im.size, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')

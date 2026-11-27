# Pomocnik obrazów dla budowy modeli: skalowanie i konwersja tekstur (PIL).
# Użycie: python3 img.py <wejście> <wyjście> <rozmiar> [jpg|png] [tint r,g,b]
import sys
from PIL import Image

src, dst, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
fmt = sys.argv[4] if len(sys.argv) > 4 else 'jpg'
tint = [float(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 else None
im = Image.open(src)
if fmt == 'jpg':
    im = im.convert('RGB')
else:
    im = im.convert('RGBA')
if im.size[0] != size:
    im = im.resize((size, size), Image.LANCZOS)
if tint:
    bands = list(im.split())
    for i in range(3):
        bands[i] = bands[i].point(lambda v, t=tint[i]: max(0, min(255, int(v * t))))
    im = Image.merge(im.mode, bands)
if fmt == 'jpg':
    im.save(dst, 'JPEG', quality=90, optimize=True)
else:
    im.save(dst, 'PNG', optimize=True)

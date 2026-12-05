"""Import grafik HD (np. z generatora obrazów) do gry Blazer.

Użycie:
  python3 tools/hd_import.py sheet  <src.png> <out.png> [skala]   # arkusz 3 kolumny x 4 rzędy (dół, lewo, prawo, góra)
  python3 tools/hd_import.py face   <src.png> <out.png>            # portret do okna rozmowy (512x512)

Tło musi być jednolicie zielone (chroma key). Klatki arkusza są wyrównywane do stóp i środka tułowia,
kolumny przestawiane na kolejność silnika (0 = krok, 1 = stoi, 2 = krok).
"""
import sys
import numpy as np
from PIL import Image

K = 6            # pikseli HD na piksel świata
FW, FH = 24, 36  # rozmiar klatki w pikselach świata


def key(im):
    a = np.array(im.convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = g - np.maximum(r, b)
    alpha = np.where(k > 60, 0, np.where(k < 25, 255, (255 * (60 - k) / 35))).astype(np.uint8)
    # usuwanie zielonej poświaty z krawędzi
    g2 = np.where(k > 0, np.maximum(r, b), g)
    out = np.dstack([r, g2, b, alpha]).clip(0, 255).astype(np.uint8)
    return out


def bands(v, minlen=6):
    out, s = [], None
    for i, x in enumerate(v):
        if x and s is None: s = i
        if not x and s is not None:
            if i - s > minlen: out.append((s, i))
            s = None
    if s is not None: out.append((s, len(v)))
    return out


def sheet(src, dst, scale=None):
    rgba = key(Image.open(src))
    fg = rgba[..., 3] > 128
    rows, cols = bands(fg.any(1)), bands(fg.any(0))
    assert len(rows) == 4 and len(cols) == 3, (rows, cols)
    cells = []
    for (y0, y1) in rows:
        for (x0, x1) in cols:
            sub = fg[y0:y1, x0:x1]
            yy, xx = np.where(sub.any(1))[0], np.where(sub.any(0))[0]
            cells.append((x0 + xx[0], y0 + yy[0], x0 + xx[-1] + 1, y0 + yy[-1] + 1))
    hmax = max(c[3] - c[1] for c in cells)
    if scale is None: scale = (FH - 1.5) * K / hmax
    out = Image.new('RGBA', (FW * K * 3, FH * K * 4), (0, 0, 0, 0))
    order = [1, 0, 2]  # kolumna silnika -> kolumna źródła (źródło: 0 stoi, 1 i 2 kroki)
    for row in range(4):
        for col in range(3):
            x0, y0, x1, y1 = cells[row * 3 + order[col]]
            crop = Image.fromarray(rgba[y0:y1, x0:x1])
            a = np.array(crop)[..., 3] > 128
            h = a.shape[0]
            band = a[int(h * 0.42):int(h * 0.72)]
            ys, xs = np.nonzero(band)
            cxs = xs.mean() if len(xs) else a.shape[1] / 2
            w2, h2 = max(1, round(crop.width * scale)), max(1, round(crop.height * scale))
            crop = crop.resize((w2, h2), Image.LANCZOS)
            px = col * FW * K + round(FW * K / 2 - cxs * scale)
            py = row * FH * K + FH * K - K // 2 - h2
            out.alpha_composite(crop, (px, py))
    out.save(dst, optimize=True)
    print('arkusz', dst, out.size, 'skala %.3f' % scale)


def face(src, dst, size=512):
    rgba = Image.fromarray(key(Image.open(src)))
    w, h = rgba.size
    # kadr głowa + ramiona (80% boku, od góry), żeby mina była dobrze widoczna w okienku rozmowy
    s = int(min(w, h) * 0.8)
    x0 = (w - s) // 2
    rgba = rgba.crop((x0, 0, x0 + s, s)).resize((size, size), Image.LANCZOS)
    # tło portretu: miękki gradient
    bg = Image.new('RGBA', (size, size))
    g = np.zeros((size, size, 4), np.uint8)
    t = np.linspace(0, 1, size)[:, None]
    top, bot = np.array([74, 92, 128]), np.array([30, 38, 58])
    g[..., :3] = (top * (1 - t) + bot * t)[:, None, :].repeat(1, 1).astype(np.uint8)
    g[..., 3] = 255
    bg = Image.fromarray(g)
    bg.alpha_composite(rgba)
    bg.convert('RGB').save(dst, optimize=True)
    print('portret', dst, bg.size)


if __name__ == '__main__':
    mode, src, dst = sys.argv[1:4]
    if mode == 'sheet': sheet(src, dst, float(sys.argv[4]) if len(sys.argv) > 4 else None)
    else: face(src, dst)

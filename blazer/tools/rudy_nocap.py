#!/usr/bin/env python3
"""Rudy bez kaszkietu: z arkusza HD (www/img/rudy_walk.png) robi
   www/img/rudy_nocap_walk.png (włosy zamiast kaszkietu) i www/img/rudy_cap.png (sam kaszkiet).

   python3 tools/rudy_nocap.py
"""
import math
import random
from PIL import Image

SRC = 'www/img/rudy_walk.png'
FW, FH = 144, 216
B = 4  # blok piksela (siatka pixel-artu)

OUT = (24, 13, 8)
DARK = (58, 32, 19)
MID = (86, 50, 28)
LIGHT = (120, 74, 42)
HI = (150, 98, 58)


def is_cap(p):
    r, g, b, a = p
    if a < 100:
        return False
    mx, mn = max(r, g, b), min(r, g, b)
    return mx < 0x48 and mx - mn < 0x16


def is_skin(p):
    r, g, b, a = p
    return a > 200 and r > 0xa8 and g > 0x60 and r - b > 0x40


def frame_box(col, row):
    return (col * FW, row * FH, col * FW + FW, row * FH + FH)


def analyse(f, row):
    W, H = f.size
    px = f.load()
    top = next(y for y in range(H) if any(px[x, y][3] > 100 for x in range(W)))
    # dolna krawędź kaszkietu: ostatni wiersz, w którym kaszkiet dominuje
    cb = top
    for y in range(top, top + 70):
        solid = [px[x, y] for x in range(W) if px[x, y][3] > 100]
        if not solid:
            continue
        frac = sum(is_cap(p) for p in solid) / len(solid)
        if frac > (0.5 if row != 3 else 0.6):
            cb = y
        elif y > top + 20:
            break
    # skóra pod kaszkietem
    sk = [(x, y) for y in range(cb, cb + 40) for x in range(W) if is_skin(px[x, y])]
    # korona kaszkietu w połowie wysokości
    my = (top + cb) // 2
    xs = [x for x in range(W) if is_cap(px[x, my]) or px[x, my][3] > 100]
    cx0, cx1 = min(xs), max(xs)
    return top, cb, sk, cx0, cx1


def hair_frame(f, row, seed):
    rnd = random.Random(seed)
    W, H = f.size
    px = f.load()
    top, cb, sk, cx0, cx1 = analyse(f, row)
    capmask = [[False] * W for _ in range(H)]
    for y in range(0, cb + 10):
        for x in range(W):
            if is_cap(px[x, y]) and (y <= cb or capmask[y - 1][x]):
                capmask[y][x] = True
    # geometria włosów
    if sk:
        sx0 = min(x for x, _ in sk); sx1 = max(x for x, _ in sk)
    else:
        sx0, sx1 = cx0 + 10, cx1 - 10
    if row == 0:  # przód
        x0, x1 = sx0 - 6, sx1 + 6
        fringe = 6
    elif row == 3:  # tył
        x0, x1 = cx0 + 4, cx1 - 4
        fringe = 8
    elif row == 1:  # w lewo: twarz po lewej
        x0, x1 = sx0 + 2, cx1 - 6
        fringe = 7
    else:  # w prawo
        x0, x1 = cx0 + 6, sx1 - 2
        fringe = 7
    cx = (x0 + x1) / 2
    rx = (x1 - x0) / 2
    base = cb + 2
    ry = (base - top) * 0.78
    face_dir = {0: 0, 1: -1, 2: 1, 3: 0}[row]

    def inside(x, y):
        if y <= base:
            dx = (x - cx) / rx
            dy = (y - base) / ry
            # lekko spłaszczony wierzch, nierówny brzeg (kosmyki)
            e = dx * dx + dy * dy
            jag = 0.06 * math.sin(x * 0.9 + seed) + 0.05 * math.sin(x * 0.37 + y * 0.2)
            return e < 1 + jag
        # grzywka / boki pod linią kaszkietu
        dx = (x - cx) / rx
        if abs(dx) > 1:
            return False
        depth = fringe
        if row == 3:
            depth = fringe
        elif face_dir == 0:
            # grzywka postrzępiona, dłuższa po bokach
            depth = fringe * (0.55 + 0.45 * abs(dx)) + 3 * math.sin(x * 0.55 + seed)
        elif face_dir != 0:
            t = (x - cx) / rx * face_dir  # >0 przód głowy
            depth = fringe * (0.6 if t > 0.2 else 1.6) + 2.5 * math.sin(x * 0.6 + seed)
        return y - base < depth

    out = f.copy()
    op = out.load()
    # usuń kaszkiet
    for y in range(H):
        for x in range(W):
            if capmask[y][x]:
                op[x, y] = (0, 0, 0, 0)
    # maluj włosy w blokach B×B
    grid = {}
    for by in range(0, cb + 16, B):
        for bx in range(0, W, B):
            x, y = bx + B / 2, by + B / 2
            if not inside(x, y):
                continue
            # nie zamalowuj twarzy/okularów poniżej linii kaszkietu
            if y > base:
                orig = px[int(x), int(y)]
                if orig[3] > 100 and not is_cap(orig) and not (orig[0] < 0x70 and orig[0] - orig[2] > 0x10):
                    continue
            grid[(bx, by)] = True
    for y in range(0, base + 3):
        for x in range(W):
            if (x - x % B, y - y % B) in grid:
                continue
            p = op[x, y]
            if p[3] and (y < base - 2 or p[3] < 200 or is_cap(p)):
                if not is_skin(p) and not (min(p[:3]) > 0x90):
                    op[x, y] = (0, 0, 0, 0)
    for (bx, by) in grid:
        x, y = bx + B / 2, by + B / 2
        edge = any((bx + dx * B, by + dy * B) not in grid for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        if edge and (y < base or row == 3) and not (row == 3 and y > base):
            c = OUT
        else:
            # pasma: kąt od czubka głowy, szum
            ang = math.atan2(y - (top + 4), (x - cx) + face_dir * 6)
            strand = math.sin(ang * 14 + seed + rnd.random() * 0.9)
            light = -(x - cx) / rx * 0.35 - (y - top) / (base - top + 1) * 0.6 + 0.35
            v = light + strand * 0.35 + rnd.uniform(-0.12, 0.12)
            c = HI if v > 0.55 else LIGHT if v > 0.15 else MID if v > -0.3 else DARK
            if edge:
                c = DARK
        for yy in range(by, min(by + B, H)):
            for xx in range(bx, min(bx + B, W)):
                op[xx, yy] = c + (255,)
    return out, capmask, cb


def main():
    sheet = Image.open(SRC).convert('RGBA')
    out = Image.new('RGBA', sheet.size, (0, 0, 0, 0))
    cap_img = None
    for row in range(4):
        for col in range(3):
            f = sheet.crop(frame_box(col, row))
            nf, capmask, cb = hair_frame(f, row, seed=row * 3 + 1)
            out.paste(nf, frame_box(col, row)[:2])
            if row == 0 and col == 1:
                W, H = f.size
                c = Image.new('RGBA', f.size, (0, 0, 0, 0))
                fp, cp = f.load(), c.load()
                for y in range(H):
                    for x in range(W):
                        if capmask[y][x] and y <= cb:
                            cp[x, y] = fp[x, y]
                bb = c.getbbox()
                cap_img = c.crop((bb[0], bb[1], bb[2], bb[3] - 7))
    out.save('www/img/rudy_nocap_walk.png')
    cap_img.save('www/img/rudy_cap.png')
    print('ok', cap_img.size)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Wycina tło (niebieski gradient) z portretów HD do filmowych zbliżeń: www/img/<name>.png -> www/img/cut/<name>.png.
   Wypełnienie od krawędzi obrazu po pikselach podobnych do tła, potem miękka krawędź (1 px).

   python3 tools/face_cut.py blazer_face_scared rudy_face_scared ...
"""
import sys
from collections import deque
from PIL import Image, ImageFilter

def is_bg(p, ref):
    r, g, b, a = p
    # tło: chłodny granat, b wyraźnie większe od r
    return b > r + 18 and b > g + 4 and abs(r - ref[0]) < 60 and abs(b - ref[2]) < 70 and max(r, g, b) < 150

def cut(name):
    im = Image.open(f'www/img/{name}.png').convert('RGBA')
    W, H = im.size
    px = im.load()
    seen = bytearray(W * H)
    q = deque()
    for x in range(W):
        q.append((x, 0))
    for y in range(H):
        q.append((0, y)); q.append((W - 1, y))
    mask = Image.new('L', (W, H), 255)
    mp = mask.load()
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= W or y >= H or seen[y * W + x]:
            continue
        seen[y * W + x] = 1
        p = px[x, y]
        ref = px[x, 0] if y < H // 2 else px[x, H - 1]
        if not is_bg(p, px[0, y]):
            continue
        mp[x, y] = 0
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    # wysepki tła zamknięte między kosmykami: wyraźnie granatowe piksele w całym obrazie
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if b > r + 30 and b > g + 14 and b < 150 and r < 90:
                mp[x, y] = 0
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(mask)
    im.save(f'www/img/cut/{name}.png')
    print(name, 'ok')

if __name__ == '__main__':
    import os
    os.makedirs('www/img/cut', exist_ok=True)
    for n in sys.argv[1:]:
        cut(n)

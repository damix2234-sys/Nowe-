# Domalowanie linii włosów w teksturze skóry: obszar pod fryzurą (wielokąty UV) w kolorze włosów, miękkie brzegi.
# Użycie: python3 scalp.py <skóra> <tekstura włosów> <job.json> <wyjście.jpg> <rozmiar>
import sys, json
from PIL import Image, ImageDraw, ImageFilter

skin_f, hair_f, job_f, out_f, size = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5])
job = json.load(open(job_f))
skin = Image.open(skin_f).convert('RGB').resize((size, size), Image.LANCZOS)
hair = Image.open(hair_f).convert('RGBA').resize((128, 128))
t = job['tint']
px = [p for p in list(hair.getdata()) if p[3] > 200] or [(60, 45, 35, 255)]
col = tuple(int(min(255, sum(p[i] for p in px) / len(px) * t[i] * 0.8)) for i in range(3))
mask = Image.new('L', (size, size), 0)
d = ImageDraw.Draw(mask)
for poly in job['polys']:
    d.polygon([(u * size, (1 - v) * size) for u, v in poly], fill=235)
mask = mask.filter(ImageFilter.GaussianBlur(size / 170))
# lekka faktura włosów: szum z tekstury włosów zamiast płaskiego koloru
tex = Image.open(hair_f).convert('RGB').resize((size, size), Image.LANCZOS)
tex = Image.blend(Image.new('RGB', (size, size), col), tex.point(lambda v: v), 0.25)
out = Image.composite(tex, skin, mask)
out.save(out_f, 'JPEG', quality=90, optimize=True)

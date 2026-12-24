"""Membandingkan pasangan potret dari uji/mutu.mjs dan menyusun bagian yang paling berbeda (atas asli, bawah GLB). python uji/mutu.py <folder>"""
import sys, glob, re
from PIL import Image, ImageChops, ImageFilter
F = sys.argv[1]; terburuk = []
def beda(a, b): r, g, k = ImageChops.difference(a, b).split(); return ImageChops.lighter(ImageChops.lighter(r, g), k)
for a in sorted(glob.glob(F + '/q-*-bengkel.png')):
    A, B = Image.open(a).convert('RGB'), Image.open(a.replace('bengkel', 'papan')).convert('RGB'); H = beda(A, B).histogram(); n = sum(H)
    h = beda(A.filter(ImageFilter.BoxBlur(2)), B.filter(ImageFilter.BoxBlur(2))); nama = re.search(r'q-(.*)-bengkel', a)[1]
    print(f'{nama}: rata {sum(i * v for i, v in enumerate(H)) / n:.3f}/255, piksel beda >24: {sum(H[25:]) / n * 100:.3f}%, wilayah beda >24: {sum(h.histogram()[25:])} piksel')
    k = h.point(lambda v: v if v > 8 else 0).resize((A.width // 100, A.height // 75), Image.BOX)
    v, x, y = max((k.getpixel((x, y)), x, y) for x in range(k.width) for y in range(k.height)); x, y = min(max(0, x * 100 - 50), A.width - 200), min(max(0, y * 75 - 37), A.height - 150)
    terburuk.append((v, nama, A.crop((x, y, x + 200, y + 150)), B.crop((x, y, x + 200, y + 150))))
terburuk.sort(key=lambda t: -t[0]); o = Image.new('RGB', (4 * 408, 3 * 612), '#888')
for k, (_, n, a, b) in enumerate(terburuk[:12]):
    x, y = k % 4 * 408, k // 4 * 612; o.paste(a.resize((400, 300), Image.LANCZOS), (x, y)); o.paste(b.resize((400, 300), Image.LANCZOS), (x, y + 303))
o.save(F + '/mutu.png')

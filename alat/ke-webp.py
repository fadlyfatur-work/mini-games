"""Mengubah PNG dan GIF yang dipakai permainan menjadi WebP tanpa kehilangan mutu, lalu mencocokkan setiap piksel.
python alat/ke-webp.py          (hanya menulis .webp; berkas asal tidak dihapus)"""
import pathlib, concurrent.futures as cf
from PIL import Image, ImageChops
P = pathlib.Path(__file__).resolve().parent.parent / 'publik' / 'ular-tangga'
def sama(a, b):  # warna di balik piksel yang sepenuhnya tembus pandang tidak terlihat, jadi tidak dihitung
    hitam = Image.new('RGBA', a.size, (0, 0, 0, 0)); putih = lambda i: Image.composite(i, hitam, i.getchannel('A').point(lambda v: 255 if v else 0))
    return ImageChops.difference(putih(a), putih(b)).getbbox(alpha_only=False) is None
def satu(f):
    o = f.with_suffix('.webp'); i = Image.open(f); n = getattr(i, 'n_frames', 1); B, D = [], []
    for k in range(n): i.seek(k); B.append(i.convert('RGBA')); D.append(i.info.get('duration', 40))
    if n == 1: B[0].save(o, lossless=True, quality=100, method=6)
    else: B[0].save(o, save_all=True, append_images=B[1:], duration=D, loop=0, lossless=True, quality=60, method=4, minimize_size=True)
    w = Image.open(o); t = 0; awal = []; 
    for d in D: awal.append(t); t += d
    if n == 1: cocok = sama(B[0], w.convert('RGBA'))
    else:  # bingkai yang sama berturut-turut digabung, jadi dicocokkan menurut waktu
        cocok, t2, k = True, 0, 0
        for j in range(w.n_frames):
            w.seek(j); c = w.convert('RGBA'); t2 += w.info['duration']
            while k < n and awal[k] < t2: cocok &= sama(B[k], c); k += 1
        cocok &= k == n and t2 == t
    return f.relative_to(P).as_posix(), f.stat().st_size, o.stat().st_size, cocok
if __name__ == '__main__':
    F = sorted([*P.rglob('*.png'), *P.rglob('*.gif')])
    with cf.ProcessPoolExecutor(5) as e: H = list(e.map(satu, F))
    for j in ('.png', '.gif'):
        L = [h for h in H if h[0].endswith(j)]; a, b = sum(h[1] for h in L), sum(h[2] for h in L)
        print(f"{j}: {len(L)} berkas, {a/1048576:.2f} MB menjadi {b/1048576:.2f} MB, piksel sama: {sum(h[3] for h in L)}/{len(L)}")
    for h in H:
        if not h[3]: print('  BEDA', h)
        elif h[2] > h[1]: print('  lebih besar', h[0], h[1], h[2])

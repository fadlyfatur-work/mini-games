"""Rincian ukuran GLB papan menurut jenis data dan pemilik. python alat/isi-glb.py santai-1"""
import gzip, json, struct, sys, zlib, pathlib
from collections import Counter
f = (pathlib.Path(__file__).parent.parent / f'publik/ular-tangga/aset/papan/{sys.argv[1]}.glb.gz').read_bytes(); besar = len(f); f = gzip.decompress(f); n = struct.unpack('<I', f[12:16])[0]; J = json.loads(f[20:20+n]); B = f[28+n:]
def byte(v): b = J['bufferViews'][v]; e = b.get('extensions', {}).get('EXT_meshopt_compression'); return (e or b)['byteLength'], (e or b).get('byteOffset', 0)
A = J['accessors']; tampak = {}; jenis = Counter(); milik = Counter(); padat = Counter()
def catat(a, s, t):
    if A[a]['bufferView'] in tampak: return
    v = A[a]['bufferView']; tampak[v] = 1; b, o = byte(v); jenis[s] += b; milik[t] += b; padat[s] += len(zlib.compress(B[o:o+b], 6))
for x in J['nodes']:
    if 'mesh' not in x: continue
    t = ''.join(c for c in str(x.get('extras', {}).get('tag') or ('jauh' if 'jauh' in x.get('extras', {}) else '?')) if not c.isdigit())
    for p in J['meshes'][x['mesh']]['primitives']:
        'indices' in p and catat(p['indices'], 'indeks', t); [catat(a, s, t) for s, a in p['attributes'].items()]
    for s, a in x.get('extensions', {}).get('EXT_mesh_gpu_instancing', {}).get('attributes', {}).items(): catat(a, 'inst ' + s, t)
kb = lambda c: {k: v // 1024 for k, v in c.most_common()}
print('total KB', len(f) // 1024, 'json', n // 1024, 'gzip seluruhnya', besar // 1024); print('jenis', kb(jenis)); print('sesudah gzip', kb(padat)); print('milik', kb(milik)); print('gambar', sum(byte(i['bufferView'])[0] for i in J['images']) // 1024)

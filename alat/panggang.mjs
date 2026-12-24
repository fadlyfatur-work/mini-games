// Membuat aset/papan/<mode>-<1..4>.glb.gz dari bengkel.html. Perlu `npm run dev`. node alat/panggang.mjs [santai-1 ...] [--beda=0.0007] [--latar=0.0005]
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { NodeIO, Accessor } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import { bukaChrome } from '../uji/peramban.mjs'
const KE = join(dirname(fileURLToPath(import.meta.url)), '../publik/ular-tangga/aset/papan'), A = process.argv.slice(2), nilai = (n, b) => +(A.find(a => a.startsWith(`--${n}=`))?.split('=')[1] ?? b), beda = nilai('beda', 0.0007), latar = nilai('latar', 0.0005)
const daftar = A.filter(a => !a.startsWith('--')), semua = daftar.length ? daftar : ['santai', 'gelut'].flatMap(m => [1, 2, 3, 4].map(n => `${m}-${n}`))
mkdirSync(KE, { recursive: true }); await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]); const ch = await bukaChrome()
async function padatkan(glb) {
  const a = Date.now(), t = x => process.env.RINCI && console.log(x, Date.now() - a)
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), D = await io.readBinary(glb), R = D.getRoot()
  t('baca ' + R.listTextures().map(t => (t.getSize() ?? []).join('x')).join(' '))
  // gambar: WebP tanpa kehilangan mutu
  D.createExtension(EXTTextureWebP).setRequired(true); for (const t of R.listTextures()) t.setImage(await sharp(t.getImage()).webp({ lossless: true, effort: 6, exact: true }).toBuffer()).setMimeType('image/webp')
  t('gambar')
  for (const m of R.listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) if (s.startsWith('_') || (s.startsWith('TEXCOORD') && !p.getMaterial()?.getBaseColorTexture())) p.setAttribute(s, null)   // data yang tidak dipakai
  for (const a of R.listAccessors()) if (a.listParents().length < 2) a.dispose()
  // urutan titik dirapikan supaya padat dan cepat digambar
  const sudah = new Set(); for (const m of R.listMeshes()) for (const p of m.listPrimitives()) {
    const i = p.getIndices(), L = p.listAttributes(); if (!i || L.some(a => sudah.has(a)) || sudah.has(i)) continue; sudah.add(i)
    const I = Uint32Array.from(i.getArray()), [ubah, n] = MeshoptEncoder.reorderMesh(I, true, true); i.setArray(n > 65535 ? I : Uint16Array.from(I))
    for (const a of L) { sudah.add(a); const s = a.getElementSize(), x = a.getArray(), y = new x.constructor(n * s); for (let v = 0; v < ubah.length; v++) if (ubah[v] !== 0xffffffff) for (let c = 0; c < s; c++) y[ubah[v] * s + c] = x[v * s + c]; a.setArray(y) }
  }
  t('urut')
  // arah permukaan dan warna 16 bit; letak titik tetap pecahan, dibulatkan jauh di bawah satu piksel supaya padat
  D.createExtension(KHRMeshQuantization).setRequired(true); const jenis = new Map(); for (const m of R.listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) jenis.set(p.getAttribute(s), s)
  for (const [a, s] of jenis) {
    const x = a.getArray(); if (!(x instanceof Float32Array)) continue
    if (s === 'NORMAL') a.setArray(Int16Array.from(x, v => Math.round(Math.max(-1, Math.min(1, v)) * 32767))).setNormalized(true)
    else if (s.startsWith('COLOR') && x.every(v => v >= 0 && v <= 1)) a.setArray(Uint16Array.from(x, v => Math.round(v * 65535))).setNormalized(true)
    else { const q = 2 ** (17 - Math.ceil(Math.log2(x.reduce((b, v) => Math.max(b, Math.abs(v)), 1e-6)))); for (let k = 0; k < x.length; k++) x[k] = Math.round(x[k] * q) / q }
  }
  t('bulat'); D.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); return gzipSync(await io.writeBinary(D), { level: 9 })
}
try {
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (semua.length) {
      const n = semua.shift(), [m, p] = n.split('-'), a = Date.now(), h = await ch.perangkat(`http://localhost:8787/ular-tangga/bengkel.html?mode=${m}&papan=${p}&w=960&h=540`, { w: 960, h: 540, hp: false })
      try { await h.sampai('!!window.PANGGANG', 80000); if (process.env.RINCI) console.log(n, 'siap', Date.now() - a); const besar = await h.js(`PANGGANG(${beda},${latar}).then(x => (window.HASIL = x).length)`), T = []; for (let i = 0; i < besar; i += 1 << 20) T.push(await h.js(`HASIL.slice(${i},${i + (1 << 20)})`)); if (process.env.RINCI) console.log(n, 'terkirim', Date.now() - a); const glb = Buffer.from(T.join(''), 'base64'), z = await padatkan(glb); writeFileSync(join(KE, n + '.glb.gz'), z); console.log(`${n}: ${(glb.length / 1048576).toFixed(1)} MB menjadi ${(z.length / 1048576).toFixed(2)} MB (${((Date.now() - a) / 1000).toFixed(0)} dtk)`) }
      catch (e) { console.log('GAGAL', n, e.stack?.slice(0, 700), h.galat.slice(0, 3)); process.exitCode = 1 } finally { await h.tutup() }
    }
  }))
} finally { await ch.tutup() }

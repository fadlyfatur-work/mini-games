// Bengkel desain Perang Petasan.
//   node alat/desain.mjs          melayani publik/ di http://localhost:8931/perang-petasan/bengkel.html
//   node alat/desain.mjs foto     memotret robot, peta, dan layar HP/TV ke docs/desain/
import { createServer } from 'node:http'
import { mkdirSync, readFile } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bukaChrome } from '../uji/peramban.mjs'

const AKAR = fileURLToPath(new URL('../publik', import.meta.url)), FOTO = fileURLToPath(new URL('../docs/desain', import.meta.url)), PORT = Number(process.env.PORT ?? 8931)
const JENIS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png' }
const server = createServer((req, res) => {
  const berkas = join(AKAR, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)))
  if (!berkas.startsWith(AKAR)) { res.writeHead(403); return res.end() }
  readFile(berkas, (e, isi) => { res.writeHead(e ? 404 : 200, { 'content-type': JENIS[extname(berkas)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(e ? '' : isi) })
}).listen(PORT, '127.0.0.1')

const ALAMAT = `http://localhost:${PORT}/perang-petasan/bengkel.html`
if (process.argv[2] !== 'foto') console.log(ALAMAT)
else {
  mkdirSync(FOTO, { recursive: true }); const ch = await bukaChrome(), temuan = []
  const semua = [['robot', 'lihat=robot', 1800, 1200], ['ledakan', 'lihat=ledakan', 1800, 1000], ['item', 'lihat=item', 1600, 800], ['penonton', 'lihat=penonton', 1800, 520], ...['gudang', 'horeg', 'cfd', 'jajanan'].flatMap(a => [[`peta-${a}`, `lihat=peta&arena=${a}`, 1600, 1000], [`hp-${a}`, `lihat=peta&arena=${a}&kamera=hp`, 1200, 555]])], layar = [...['gabung', 'pilih', 'main', 'akhir', 'gugur', 'putus', 'hasil'].map(n => [`layar-hp-${n}`, `layar=${n}`, 844, 390, true]), ...['kosong', 'lobi', 'main', 'hasil'].map(n => [`layar-tv-${n}`, `layar=tv-${n}`, 1920, 1080, false])], daftar = [...semua, ...layar].filter(([n]) => n.startsWith(process.argv[3] ?? ''))
  try {
    for (const [nama, q, w, h, hp] of daftar) {
      const rancang = nama.startsWith('layar-'), p = await ch.perangkat(`${rancang ? ALAMAT.replace('bengkel', 'rancangan') : ALAMAT}?${q}&foto`, { w, h, hp: !!hp, skala: hp ? 1.5 : 1 }); await p.sampai(rancang ? "document.body.dataset.siap === '1' && document.fonts.status === 'loaded'" : "document.title === 'selesai'", 60000); await p.potret(join(FOTO, `${nama}.png`))
      temuan.push(...p.galat.filter(x => !x.includes('favicon')).map(x => `${nama}: ${x}`)); await p.tutup()
    }
  } catch (e) { temuan.push(e.message) }
  console.log(temuan.length ? temuan.join('\n') : `${daftar.length} gambar di ${FOTO}`); await ch.tutup(); server.close(); process.exit(temuan.length ? 1 : 0)
}

// Bengkel desain Perang Petasan.
//   node alat/desain.mjs          melayani publik/ di http://localhost:8931/perang-petasan/bengkel.html
//   node alat/desain.mjs foto     memotret robot, peta, dan layar HP/TV ke docs/desain/
//   node alat/desain.mjs gif      merekam semua gerakan robot ke docs/desain/gerak/ (perlu ffmpeg)
import { createServer } from 'node:http'
import { mkdirSync, mkdtempSync, readFile, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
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
if (process.argv[2] === 'gif') await rekam(process.argv[3] ?? '')
else if (process.argv[2] !== 'foto') console.log(ALAMAT)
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

/** Tiap gerakan diputar bingkai demi bingkai (bukan direkam langsung), jadi hasilnya sama di komputer lambat. */
async function rekam(saring) {
  const HASIL = join(FOTO, 'gerak'), FPS = 18, SKILL = ['tameng', 'gelombang', 'kebal', 'klon', 'pulih', 'pancing'], temuan = []
  mkdirSync(HASIL, { recursive: true }); const ch = await bukaChrome()
  const { GERAK, LEDAK } = await import('../publik/perang-petasan/animasi.js')
  const { ADEGAN_PENONTON } = await import('../publik/perang-petasan/gaya-penonton.js')
  // saring: awalan nama, mis. 'ledak' untuk semua adegan ledakan
  for (const nama of Object.keys({ ...GERAK, ...LEDAK, ...ADEGAN_PENONTON }).filter(n => n.startsWith(saring))) {
    const skill = SKILL.includes(nama) || nama in LEDAK, dekat = nama in ADEGAN_PENONTON && nama !== 'penonton-tribun', p = await ch.perangkat(`${ALAMAT.replace('bengkel', 'gerak')}?g=${nama}&foto`, { w: skill ? 800 : 900, h: skill ? 520 : dekat ? 440 : GERAK[nama]?.jauh || GERAK[nama]?.tinggi ? 720 : 600, hp: false })
    const dir = mkdtempSync(join(tmpdir(), 'gerak-'))
    try {
      await p.sampai("document.title === 'siap'", 60000)
      const total = await p.js('total'), n = Math.round(total * FPS)
      for (let i = 0; i < n; i++) { await p.js(`bingkai(${i / FPS})`); await p.potret(join(dir, `${String(i).padStart(3, '0')}.png`)) }
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(dir, '%03d.png'), '-vf', 'split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', join(HASIL, `${nama}.gif`)])
      temuan.push(...p.galat.filter(x => !x.includes('favicon')).map(x => `${nama}: ${x}`)); console.log(`${nama}: ${n} bingkai`)
    } catch (e) { temuan.push(`${nama}: ${e.message}`) }
    await p.tutup(); rmSync(dir, { recursive: true, force: true })
  }
  console.log(temuan.length ? temuan.join('\n') : `GIF di ${HASIL}`); await ch.tutup(); server.close(); process.exit(temuan.length ? 1 : 0)
}

// Membuat GIF dari adegan.js. Jalankan: node docs/animasi/buat-gif.mjs
// Butuh Chrome atau Edge, dan ffmpeg di PATH.
import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'

const sini = dirname(fileURLToPath(import.meta.url)), keluar = join(sini, '..', 'gambar-mockup', 'animasi')
const kerja = mkdtempSync(join(tmpdir(), 'gif-'))
mkdirSync(keluar, { recursive: true })

const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + join(kerja, 'profil'), '--allow-file-access-from-files', 'about:blank'])
const alamat = await new Promise(ok => chrome.stderr.on('data', d => { const m = String(d).match(/ws:\/\/\S+/); if (m) ok(m[0]) }))
const ws = new WebSocket(alamat); await new Promise(ok => ws.onopen = ok)
let no = 0, sesi; const tunggu = new Map()
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) tunggu.get(m.id)(m) }
const kirim = (method, params = {}) => new Promise((ok, gagal) => { const id = ++no; tunggu.set(id, m => m.error ? gagal(new Error(method + ': ' + m.error.message)) : ok(m.result)); ws.send(JSON.stringify({ id, method, params, sessionId: sesi })) })
const nilai = async expression => {
  const r = await kirim('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
  return r.result.value
}
const { targetId } = await kirim('Target.createTarget', { url: 'about:blank' })
sesi = (await kirim('Target.attachToTarget', { targetId, flatten: true })).sessionId
await kirim('Page.enable')
await kirim('Page.navigate', { url: pathToFileURL(join(sini, '..', 'mockup-adu-candi.html')).href })
await new Promise(ok => setTimeout(ok, 1500))
await nilai(readFileSync(join(sini, 'adegan.js'), 'utf8'))
await nilai('adegan.siap().then(() => 1)')

const [daftar, biasa, lama] = await nilai('[adegan.nama, adegan.jumlah, adegan.lama]')
for (const [urut, nama] of daftar.entries()) {
  const folder = join(kerja, nama), jumlah = lama[nama] ?? biasa; mkdirSync(folder)
  for (let t = 0; t < jumlah; t++) {
    const png = Buffer.from((await nilai(`adegan.bingkai('${nama}', ${t})`)).split(',')[1], 'base64')
    writeFileSync(join(folder, String(t).padStart(3, '0') + '.png'), png)
    if (t === 22 && !nama.startsWith('hp-')) writeFileSync(join(kerja, `contoh-${String(urut).padStart(2, '0')}.png`), png)
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', join(folder, '%03d.png'), '-vf', 'split[a][b];[a]palettegen=reserve_transparent=0[p];[b][p]paletteuse=dither=none', '-loop', '0', join(keluar, nama + '.gif')])
}
// lembar periksa: satu bingkai tiap adegan
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(kerja, 'contoh-%02d.png'), '-vf', 'scale=384:256:flags=neighbor,tile=3x5:padding=6:color=white', '-frames:v', '1', join(keluar, 'lembar-periksa.png')])

chrome.kill(); ws.close()
await new Promise(ok => setTimeout(ok, 800))
try { rmSync(kerja, { recursive: true, force: true }) } catch { /* profil Chrome kadang masih terkunci di Windows */ }
console.log(daftar.length, 'GIF di', keluar)
process.exit(0)

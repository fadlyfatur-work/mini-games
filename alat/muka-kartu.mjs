// Muka kartu menjadi satu gambar: bingkai, kelompok, ilustrasi, nama, dan label langka. Hanya teks efek dan kilau yang tetap HTML.
// Hasilnya publik/ular-tangga/png/kartu/<id>.webp dan <id>-kecil.webp, tiga kali ukuran tampil, tanpa kehilangan mutu. Server harus menyala.
// Ulangi setelah nama, kelangkaan, kelompok, atau model 3D kartu berubah. node alat/muka-kartu.mjs [id ...]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { bukaChrome } from '../uji/peramban.mjs'
import { KARTU, NAMA_KELOMPOK } from '../publik/ular-tangga/data.js'
const P = new URL('../publik/ular-tangga/', import.meta.url), KE = new URL('png/kartu/', P), gaya = readFileSync(new URL('kartu.css', P), 'utf8') + readFileSync(new URL('muka-kartu.css', import.meta.url), 'utf8'), pilih = process.argv.slice(2), L = KARTU.filter(c => !pilih.length || pilih.includes(c.id)); mkdirSync(KE, { recursive: true })
const muka = (c, kecil) => `<div class="bingkai${kecil ? ' kecil' : ''}"><article class="kartu ${c.k}"><div class="isi"><div class="seni"><img src="SENI"><span class="kelompok">${NAMA_KELOMPOK[c.k]}</span></div><h3 class="nama">${c.nama}</h3></div>${c.langka ? `<span class="langka">${c.langka}</span>` : ''}</article></div>`
const ch = await bukaChrome(); let besar = 0; const T = []
try {
  const h = await ch.perangkat('http://localhost:8787/ular-tangga/bengkel.html', { w: 400, h: 500, skala: 3, hp: false }); await h.sampai("document.readyState==='complete'"); await h.C('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
  await h.js(`import('/ular-tangga/kartu.js').then(async m=>{window.M=m;await Promise.all(['31px "Lilita One"','800 13px Nunito'].map(f=>document.fonts.load(f)));document.querySelectorAll('style').forEach(s=>s.remove());const s=document.createElement('style');s.textContent=${JSON.stringify(gaya)};document.head.append(s)})`)
  for (const c of L) {
    await h.js(`window.SENI=M.render(M.BUILD['${c.id}'],M.ARAH['${c.id}'],undefined,undefined,[786,708]);void 0`)
    for (const kecil of [false, true]) {
      await h.js(`(async()=>{document.body.innerHTML=${JSON.stringify(muka(c, kecil))}.replace('SENI',SENI);await document.querySelector('.seni img').decode()})()`)
      const r = await h.C('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: kecil ? 180 : 320, height: kecil ? 298 : 450, scale: 1 } }), ke = new URL(c.id + (kecil ? '-kecil' : '') + '.webp', KE); T.push(sharp(Buffer.from(r.result.data, 'base64')).webp({ lossless: true, effort: 4 }).toBuffer().then(b => { besar += b.length; writeFileSync(ke, b) }))
    }
  }
  await Promise.all(T); console.log(`${L.length} kartu, ${(besar / 1048576).toFixed(2)} MB`, h.galat.slice(0, 2))
} finally { await ch.tutup() }
process.exit()

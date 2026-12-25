// Memotret papan santai dan gelut untuk preview mode di lobi: node alat/gambar-mode.mjs <folder>, lalu ubah PNG-nya ke publik/ular-tangga/png/mode-*.webp (mutu 90). Jalankan lagi bila tampilan papan berubah. Server harus menyala.
import { bukaChrome, tidur } from '../uji/peramban.mjs'
const F = process.argv[2], ch = await bukaChrome(), nama = ['Ayah', 'Ibu', 'Dika', 'Sari'].map((nama, i) => ({ nama, karakter: [0, 3, 5, 6][i] }))
const T = { santai: [47, 28, 52, 34], gelut: [66, 38, 94, 52] }
try {
  for (const mode of ['santai', 'gelut']) {
    const h = await ch.perangkat(`http://localhost:8787/ular-tangga/papan.html?mode=${mode}&papan=1&tetap`, { w: 1110, h: 278, skala: 1.5, hp: false, awal: `window.PEMAIN_PAPAN=${JSON.stringify(nama)}` }); await h.sampai('!!window.PAPAN', 60000)
    const s = { giliran: 0, terbuka: [], kotakHilang: [], istirahat: [], urutan: null, pemain: T[mode].map(petak => ({ petak, kartu: 0, tidur: false, lewat: 0, duaDadu: 0 })) }
    await h.js(`PAPAN.pasang(${JSON.stringify({ no: 1, s, tanya: null, sisa: 1 })});PAPAN.kunci('papan');void 0`); await tidur(3500); await h.potret(`${F}/mode-${mode}.png`); console.log(mode, h.galat)
  }
} finally { await ch.tutup() } process.exit()

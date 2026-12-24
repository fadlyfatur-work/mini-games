// Memotret layar permainan sungguhan untuk tutorial di ruang baru: node alat/gambar-tutorial.mjs <folder>, lalu ubah PNG-nya ke publik/tutorial/*.webp (mutu 90). Jalankan lagi bila tampilan berubah. Server harus menyala.
// Foldernya di luar publik: server lokal memuat ulang setiap ada berkas baru di publik, dan koneksi permainannya putus.
import { bukaChrome, tidur } from '../uji/peramban.mjs'
const U = 'http://localhost:8787', F = process.argv[2], ch = await bukaChrome(), HP = { w: 390, h: 780, skala: 2 }
try {
  const { kode, kunci } = await (await fetch(U + '/api/ruang', { method: 'POST' })).json()
  const L = await ch.perangkat(`${U}/layar/${kode}`, { w: 1280, h: 720, skala: 1.25, hp: false, awal: `localStorage.setItem('layar:${kode}','${kunci}')` }); await L.sampai('!!UJI.R')
  const H = await ch.perangkat(`${U}/gabung/${kode}`, HP); await H.sampai("!!document.querySelector('#nama')"); await H.js("document.querySelector('#nama').value='Ayah';document.activeElement.blur()"); await tidur(500); await H.potret(F + '/hp-gabung.png')
  await H.js("document.querySelector('form .tombol').click()"); await H.sampai('UJI.R?.aku===0'); for (let i = 0; i < 3; i++) { await L.js("document.querySelector('[data-a=tambahBot]').click()"); await L.sampai(`UJI.R.orang.length===${i + 2}`) }
  await H.js("document.querySelector('[data-a=mulai]').click()"); await H.sampai("UJI.R.status==='karakter'"); await H.js("document.querySelector('[data-v=\"0\"]').click();document.querySelector('[data-a=karakter]').click()")
  await L.sampai('!!UJI.papan()', 60000); await H.sampai('!!UJI.K', 40000)
  await H.sampai("!document.querySelector('#dadu').hidden&&UJI.D.fase==='siap'", 60000)
  // Keadaan di tengah permainan, dikirim ke layar dan HP sekaligus supaya posisi, giliran, dan namanya cocok
  const aku = await H.js('UJI.R.aku'), T = [47, 28, 52, 34], s = { giliran: aku, terbuka: [], kotakHilang: [], urutan: null, pemain: T.map(petak => ({ petak, kartu: 0, tidur: false, lewat: 0, duaDadu: 0, landmark: [] })) }
  const kirim = (h, no, tanya) => h.js(`UJI.pesan(${JSON.stringify({ t: 'keadaan', no, s, kartu: [], intip: null, tanya: { pemain: [aku], ...tanya }, sisa: tanya.detik * 900, jawabku: null, kejadian: [] })});void 0`), G = { jenis: 'giliran', kartu: [], dadu: 1, detik: 20 }
  await kirim(H, 9001, G); await tidur(900); await H.potret(F + '/hp-dadu.png'); await kirim(H, 9002, { jenis: 'misteri', kartu: 'sepeda', bisa: true, penuh: false, detik: 5 }); await tidur(500); await H.potret(F + '/hp-kartu.png')
  await L.js(`UJI.pesan(${JSON.stringify({ t: 'papan', no: 9001, s, tanya: { ...G, pemain: [aku] }, sisa: 15000, sudah: [], kejadian: [] })});void 0`); await tidur(2500); await L.potret(F + '/papan.png')
  console.log(L.galat, H.galat)
} finally { await ch.tutup() } process.exit()

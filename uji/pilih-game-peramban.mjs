// Layar TV tiap game punya tombol "Pilih game" yang membawa kembali ke halaman utama.
// Jalankan: ALAMAT=http://localhost:8787 node uji/pilih-game-peramban.mjs <folderPotret>
import assert from 'node:assert/strict'
import { bukaChrome } from './peramban.mjs'
import { ALAMAT, kunciBaru, sampai, tunggu as tidur } from './pemain-tiruan.mjs'

const folder = process.argv[2] ?? '.'
const chrome = await bukaChrome(), soket = []
const buat = async api => (await fetch(`${ALAMAT}/api/${api}`, { method: 'POST' })).json()
const diBeranda = "location.pathname === '/' && !!document.querySelector('#beranda:not([hidden]) .rak-game')"
const TOMBOL = "[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Pilih game' && b.getClientRects().length)"
/** Ketuk tombol "Pilih game" yang terlihat, dengan penunjuk sungguhan. */
async function tekanPilih(tv) {
  await tv.sampai(`!!${TOMBOL} && document.getElementById('muat')?.hidden !== false`)   // tirai muat Perang Petasan menutupi tombol
  await tv.js(`${TOMBOL}.id ||= 'uji-pilih'`); const id = await tv.js(`${TOMBOL}.id`); await tv.klik('#' + id)
}
try {
  for (const [nama, api, kunciSimpan, jalur] of [['ular', 'ruang', 'layar:', '/layar/'], ['candi', 'candi', 'candi-layar:', '/adu-candi/layar/'], ['petasan', 'petasan', 'petasan:', '/perang-petasan/?kode=']]) {
    const tv = await chrome.perangkat(`${ALAMAT}/`, { w: 1280, h: 720, hp: false })
    const { kode, kunci } = await buat(api)
    await tv.js(`localStorage.setItem('${kunciSimpan}${kode}', '${kunci}'); location.href = '${jalur}${kode}'`)
    await tv.sampai(`!!${TOMBOL}`, 30000); await tidur(500); await tv.potret(`${folder}/pilih-${nama}.png`)
    await tekanPilih(tv); await tv.sampai(diBeranda, 20000); console.log(`lolos  ${nama}: dari lobi kembali ke pilih game`)
    await tv.tutup()
  }

  // saat ronde Perang Petasan berjalan: ditanya dulu
  const tv = await chrome.perangkat(`${ALAMAT}/`, { w: 1280, h: 720, hp: false }), { kode, kunci } = await buat('petasan')
  await tv.js(`localStorage.setItem('petasan:${kode}', '${kunci}'); location.href = '/perang-petasan/?kode=${kode}'`)
  await tv.sampai(`document.querySelector('#kode')?.textContent === '${kode}' && document.querySelector('#muat').hidden`, 30000)
  const hp = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/petasan/${kode}/ws?jenis=hp&kunci=${kunciBaru()}`); soket.push(hp); let ruang
  hp.onmessage = e => { if (e.data !== 'pong') { const m = JSON.parse(e.data); if (m.t === 'ruang') ruang = m } }; await new Promise(r => { hp.onopen = r })
  hp.send(JSON.stringify({ t: 'gabung', nama: 'Ketua' })); await sampai(() => ruang?.aku === 0, 5000, 'gabung'); hp.send(JSON.stringify({ t: 'siap' })); hp.send(JSON.stringify({ t: 'bot', tambah: true }))
  await sampai(() => ruang.orang.length === 2, 5000, 'bot'); hp.send(JSON.stringify({ t: 'mulai' })); await sampai(() => ruang.fase === 'hitung' || ruang.fase === 'main', 8000, 'mulai')
  await tv.sampai("!document.querySelector('#papan').hidden", 15000)
  await tekanPilih(tv); await tv.sampai("document.querySelector('#tanya-pilih').open"); await tv.potret(`${folder}/pilih-tanya.png`)
  await tv.klik('#tanya-pilih [value=tetap]'); await tv.sampai("!document.querySelector('#tanya-pilih').open"); assert.ok((await tv.js('location.pathname')).includes('perang-petasan'))
  await tekanPilih(tv); await tv.sampai("document.querySelector('#tanya-pilih').open"); await tv.klik('#tanya-pilih [value=ya]'); await tv.sampai(diBeranda, 20000)
  console.log('lolos  petasan: saat ronde berjalan ditanya dulu')
} finally { for (const s of soket) s.close(); await chrome.tutup() }

// Di lobi HP ada tombol keluar; sesudahnya bisa memindai atau mengetik kode ruang lain.
// Jalankan: ALAMAT=http://localhost:8787 node uji/keluar-lobi-peramban.mjs <folderPotret>
import assert from 'node:assert/strict'
import { bukaChrome } from './peramban.mjs'
import { ALAMAT, sampai } from './pemain-tiruan.mjs'

const folder = process.argv[2] ?? '.'
const chrome = await bukaChrome(), soket = []
/** Ruang baru beserta layar tiruan yang mencatat daftar pemainnya. */
async function ruang(api) {
  const { kode, kunci } = await (await fetch(`${ALAMAT}/api/${api}`, { method: 'POST' })).json(), r = { kode }
  const ws = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/${api}/${kode}/ws?jenis=layar&kunci=${kunci}`); soket.push(ws)
  ws.onmessage = e => { if (e.data !== 'pong') { const m = JSON.parse(e.data); if (m.t === 'ruang') r.isi = m } }
  await new Promise(x => { ws.onopen = x }); await sampai(() => r.isi, 5000, 'ruang'); return r
}
const TOMBOL = "[...document.querySelectorAll('button')].find(b => /^Keluar( dari ruang)?$/.test(b.textContent.trim()) && b.getClientRects().length)"
const KODE = "[...document.querySelectorAll('input#kode')].find(i => i.getClientRects().length)"
const ketik = (hp, sel, nilai) => hp.js(`(() => { const e = document.querySelector('${sel}'); if (!e) return; e.value = '${nilai}'; e.dispatchEvent(new Event('input', { bubbles: true })) })()`)
const siapIsi = "!!document.querySelector('#nama')?.getClientRects().length && document.getElementById('muat')?.hidden !== false"

async function ikut(hp, nama, tombolIkut) { await hp.sampai(siapIsi, 30000); await ketik(hp, '#nama', nama); await hp.klik(tombolIkut) }
async function uji(nama, api, jalur, tombolIkut, { bot = false } = {}) {
  const a = await ruang(api), b = await ruang(api), hp = await chrome.perangkat(`${ALAMAT}${jalur}${a.kode}`, { w: 390, h: 844 })
  if (bot) await hp.C('Emulation.setDeviceMetricsOverride', { width: 812, height: 375, deviceScaleFactor: 1, mobile: true })
  await ikut(hp, 'Tamu', tombolIkut); await sampai(() => a.isi.orang.length === 1, 15000, `${nama}: masuk`)
  await hp.sampai(`!!${TOMBOL} && document.getElementById('muat')?.hidden !== false`, 30000); await hp.potret(`${folder}/lobi-${nama}.png`)
  await hp.js(`${TOMBOL}.id ||= 'uji-keluar'`); await hp.klik('#' + await hp.js(`${TOMBOL}.id`))
  await sampai(() => a.isi.orang.length === 0, 8000, `${nama}: kursi kosong`); await hp.sampai(`!!${KODE}`, 20000); await hp.potret(`${folder}/keluar-${nama}.png`)
  assert.match(await hp.js('document.body.innerText'), /Pindai/i, `${nama}: tidak ada petunjuk memindai`)
  // ketik kode ruang lain lalu masuk
  await hp.sampai("document.getElementById('muat')?.hidden !== false")
  await ketik(hp, '#kode', b.kode); await ketik(hp, '#nama', 'Tamu'); await hp.js("document.querySelector('#kode').form.requestSubmit()")
  await sampai(async () => b.isi.orang.length === 1 || (await hp.js(siapIsi).catch(() => false) && await hp.js(`location.pathname.endsWith('/${b.kode}')`).catch(() => false)), 20000, `${nama}: ruang baru`)
  if (!b.isi.orang.length) await ikut(hp, 'Tamu', tombolIkut)
  await sampai(() => b.isi.orang.length === 1, 15000, `${nama}: masuk ruang baru`)
  console.log(`lolos  ${nama}: keluar dari lobi lalu masuk ruang lain`); await hp.tutup()
}
try {
  await uji('ular', 'ruang', '/gabung/', 'form[data-f=nama] button')
  await uji('candi', 'candi', '/adu-candi/gabung/', '#masuk')
  await uji('petasan', 'petasan', '/perang-petasan/gabung/', '#gabung button', { bot: true })
} finally { for (const s of soket) s.close(); await chrome.tutup() }

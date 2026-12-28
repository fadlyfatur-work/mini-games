// Saat pertama dibuka dan selagi data dimuat, layar tertutup spinner; sesudah siap, spinner hilang.
// Jalankan: ALAMAT=http://localhost:8787 node uji/petasan-muat-peramban.mjs <folderPotret>
import assert from 'node:assert/strict'
import { bukaChrome } from './peramban.mjs'
import { ALAMAT } from './pemain-tiruan.mjs'

const folder = process.argv[2] ?? '.'
const chrome = await bukaChrome()
// catat setiap kali tirai muat tampil atau hilang, sejak halaman mulai diurai
const catat = `window.__muat = []; new MutationObserver(() => { const m = document.getElementById('muat'); if (!m) return; const s = m.hidden ? 'hilang' : m.textContent.trim(); if (window.__muat.at(-1) !== s) window.__muat.push(s) }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true })`
const buka = async (url, ukuran) => { const p = await chrome.perangkat('about:blank', ukuran); await p.C('Page.addScriptToEvaluateOnNewDocument', { source: catat }); await p.C('Page.navigate', { url }); return p }
try {
  const tv = await buka(`${ALAMAT}/perang-petasan/`, { w: 1280, h: 720 })
  await tv.sampai("document.getElementById('muat')?.hidden === true && /^[A-Z]{4}$/.test(document.getElementById('kode').textContent)", 30000)
  assert.equal((await tv.js('window.__muat'))[0], 'Menyiapkan ruang...'); console.log('lolos  TV: spinner sejak awal, hilang saat ruang siap')
  const kode = await tv.js("document.getElementById('kode').textContent")

  const hp = await buka(`${ALAMAT}/perang-petasan/gabung/${kode}`, { w: 812, h: 375, hp: true })
  await hp.sampai("document.getElementById('muat')?.hidden === true && !!document.querySelector('#gabung button')", 30000)
  assert.equal((await hp.js('window.__muat'))[0], 'Menyambung...'); console.log('lolos  HP: spinner sejak awal, hilang saat bisa bergabung')
  await hp.js("window.__muat = []; document.getElementById('nama').value = 'Muat'"); await hp.klik('#gabung button')
  await hp.sampai("document.querySelectorAll('#daftar button').length === 6 && document.getElementById('muat').hidden", 40000)
  assert.ok((await hp.js('window.__muat')).includes('Memuat arena...'), JSON.stringify(await hp.js('window.__muat'))); console.log('lolos  HP: spinner selagi arena dimuat')

  await hp.js("const m = document.getElementById('muat'); m.hidden = false"); await hp.potret(`${folder}/hp-muat.png`)
  await tv.js("document.getElementById('muat').hidden = false"); await tv.potret(`${folder}/tv-muat.png`)
  for (const p of [tv, hp]) assert.deepEqual(p.galat ?? [], [])

  const kosong = await buka(`${ALAMAT}/perang-petasan/hp.html`, { w: 812, h: 375, hp: true })
  await kosong.sampai("document.getElementById('muat')?.hidden === true && !document.getElementById('kode').hidden", 30000)
  console.log('lolos  HP tanpa kode: tidak ada yang dimuat, spinner langsung hilang')
} finally { await chrome.tutup() }

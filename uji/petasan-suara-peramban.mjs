// Bunyi satu ronde di Chrome tiruan: satu TV, satu HP, satu bot. Yang diperiksa urutan bunyi yang diminta, bukan suaranya.
// Perlu server dengan ronde pendek: npx wrangler dev --port 8792 --var PETASAN_DURASI:30
//   ALAMAT=http://localhost:8792 node uji/petasan-suara-peramban.mjs [folderGambar]
import assert from 'node:assert/strict'
import { ALAMAT } from './pemain-tiruan.mjs'
import { bukaChrome, tidur } from './peramban.mjs'

const folder = process.argv[2]
const chrome = await bukaChrome()
try {
  const lolos = t => console.log('lolos  ' + t)
  const terlihat = sel => `(e => !!e && e.getClientRects().length > 0)(document.querySelector(${JSON.stringify(sel)}))`
  const uji = async d => JSON.parse(await d.js("import('/perang-petasan/suara.js').then(m => JSON.stringify(m.suara.uji))"))
  const sampaiBunyi = async (d, id, ms = 8000) => {
    const a = Date.now()
    while (Date.now() - a < ms) { if ((await uji(d)).riwayat.includes(id)) return; await tidur(100) }
    throw new Error(`tidak berbunyi: ${id}; riwayat: ${(await uji(d)).riwayat.join(' ')}`)
  }

  const tv = await chrome.perangkat(`${ALAMAT}/perang-petasan/`, { w: 1280, h: 720, hp: false })
  await tv.sampai("document.querySelector('#kode').textContent.length === 4", 20000)
  const kode = await tv.js("document.querySelector('#kode').textContent")
  assert.ok(await tv.js(terlihat('#ketuk-suara')), 'sebelum diklik, TV memberi tahu cara menyalakan suara')
  await tv.klik('h1'); await tv.sampai(`!${terlihat('#ketuk-suara')}`, 4000)
  lolos('TV: ajakan klik hilang sesudah satu klik')

  const hp = await chrome.perangkat(`${ALAMAT}/perang-petasan/gabung/${kode}`, { w: 812, h: 375, hp: true })
  await hp.sampai("document.querySelector('#gabung button') && document.querySelector('#status').textContent === ''", 15000)
  await hp.js("document.querySelector('#nama').value = 'Ayah'"); await hp.klik('#gabung button')
  await hp.sampai(`${terlihat('#pilih')} && document.querySelectorAll('#daftar button').length === 6`, 40000)
  await hp.klik('[data-robot="horeg"]')
  await sampaiBunyi(hp, 'pilih'); await sampaiBunyi(tv, 'horeg-tema')
  await hp.klik('#siap'); await sampaiBunyi(hp, 'tombol')
  lolos('lobi: HP berbunyi saat memilih, TV memutar tema robot yang dipilih')

  await tv.klik('#bot'); await tv.sampai("document.querySelectorAll('#kursi li:not(.kosong)').length === 2")
  if (folder) await tv.potret(`${folder}/suara-lobi.png`)
  await tv.klik('#mulai'); await sampaiBunyi(tv, 'mulai')
  await hp.sampai(terlihat('#main'), 10000)
  await tv.sampai("import('/perang-petasan/suara.js').then(m => m.suara.uji.musik === 'musik')", 9000)
  lolos('hitung mundur lalu musik ronde')

  await hp.klik('#petasan'); await sampaiBunyi(hp, 'taruh'); await sampaiBunyi(tv, 'taruh'); await sampaiBunyi(tv, 'sumbu')
  const tekan = jenis => hp.js(`document.dispatchEvent(new KeyboardEvent('${jenis}', { key: 'ArrowRight', bubbles: true }))`)
  await tekan('keydown'); await sampaiBunyi(hp, 'langkah'); await tidur(700); await tekan('keyup')
  assert.ok(!(await uji(tv)).riwayat.includes('langkah'), 'TV tidak membunyikan langkah')
  lolos('petasan dan langkah berbunyi di perangkat yang semestinya')

  await tv.klik('#jeda'); await tidur(600)
  assert.equal((await uji(tv)).keadaan, 'suspended'); assert.equal((await uji(hp)).keadaan, 'suspended')
  assert.ok(await tv.js("!document.querySelector('.alat [data-suara]').classList.contains('bisu')"), 'jeda bukan berarti suara dimatikan')
  if (folder) await tv.potret(`${folder}/suara-jeda.png`)
  await tv.klik('#lanjut'); await tidur(600)
  assert.equal((await uji(tv)).keadaan, 'running'); assert.equal((await uji(hp)).keadaan, 'running')
  lolos('jeda membekukan suara TV dan HP, lanjut menghidupkannya')

  await hp.klik('#main [data-suara]'); assert.equal((await uji(hp)).nyala, false)
  assert.ok(await hp.js("document.querySelector('#main [data-suara]').classList.contains('bisu')"))
  if (folder) await hp.potret(`${folder}/suara-hp.png`)
  await hp.klik('#main [data-suara]'); assert.equal((await uji(hp)).nyala, true)
  lolos('tombol suara membisukan dan menyalakan')

  await sampaiBunyi(tv, 'ledak', 6000).catch(() => sampaiBunyi(tv, 'rantai', 100))
  await tv.sampai(terlihat('#hasil'), 60000)
  const akhir = await uji(tv), bunyiHp = (await uji(hp)).riwayat
  assert.ok(akhir.riwayat.includes('menang') || akhir.riwayat.includes('seri'), akhir.riwayat.join(' '))
  assert.equal(akhir.musik, null); assert.equal(akhir.sumbu, 0, 'tidak ada sumbu tertinggal')
  lolos('akhir ronde: bunyi menang atau seri, musik berhenti')
  console.log('TV :', [...new Set(akhir.riwayat)].join(' ')); console.log('HP :', [...new Set(bunyiHp)].join(' '))

  await tv.klik('#lagi'); await hp.sampai(terlihat('#pilih'), 8000)
  for (const [nama, d] of [['TV', tv], ['HP', hp]]) { assert.deepEqual(d.galat, [], nama); assert.deepEqual(d.peringatan.filter(p => !/fonts\.g/.test(p)), [], nama) }
  lolos('tanpa galat konsol')
} finally { await chrome.tutup() }

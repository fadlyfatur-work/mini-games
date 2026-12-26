// Satu ronde penuh: satu TV dan dua HP di Chrome tiruan, satu bot, satu HP putus di tengah jalan, sampai hasil, lalu "Main lagi".
// Perlu server dengan ronde pendek: ALAMAT=http://localhost:8792 node uji/petasan-ronde-peramban.mjs [folderGambar]
import assert from 'node:assert/strict'
import { ALAMAT } from './pemain-tiruan.mjs'
import { bukaChrome, tidur } from './peramban.mjs'

const folder = process.argv[2]
const chrome = await bukaChrome()
try {
  const lolos = t => console.log('lolos  ' + t)
  const terlihat = sel => `(e => !!e && e.getClientRects().length > 0)(document.querySelector(${JSON.stringify(sel)}))`
  const tv = await chrome.perangkat(`${ALAMAT}/perang-petasan/`, { w: 1280, h: 720, hp: false })
  await tv.sampai("document.querySelector('#kode').textContent.length === 4", 20000)
  const kode = await tv.js("document.querySelector('#kode').textContent")

  const gabung = async (nama, robot) => {
    const hp = await chrome.perangkat(`${ALAMAT}/perang-petasan/gabung/${kode}`, { w: 812, h: 375, hp: true })
    await hp.sampai("document.querySelector('#gabung button') && document.querySelector('#status').textContent === ''", 15000)
    await hp.js(`document.querySelector('#nama').value = '${nama}'`); await hp.klik('#gabung button')
    await hp.sampai(`${terlihat('#pilih')} && document.querySelectorAll('#daftar button').length === 6`, 40000)
    await hp.klik(`[data-robot="${robot}"]`); await hp.sampai(`document.querySelector('[data-robot="${robot}"]').getAttribute('aria-pressed') === 'true'`)
    await hp.klik('#siap'); await hp.sampai("document.querySelector('#siap').disabled")
    return hp
  }
  const ayah = await gabung('Ayah', 'streamer'), ibu = await gabung('Ibu', 'pendaki'); lolos('dua HP bergabung, memilih robot, dan siap')
  await tv.klik('#bot'); await tv.sampai("document.querySelectorAll('#kursi li:not(.kosong)').length === 3")
  assert.equal(await tv.js("document.querySelectorAll('#kursi small')[0].textContent + document.querySelectorAll('#kursi small')[1].textContent"), 'ketua, siapsiap')
  if (folder) await tv.potret(`${folder}/ronde-lobi.png`)
  await tv.klik('#mulai'); await tv.sampai(terlihat('#hitung'), 6000)
  for (const hp of [ayah, ibu]) await hp.sampai(terlihat('#main'), 10000)
  lolos('ronde dimulai di TV dan kedua HP')

  await tidur(6000); if (folder) { await tv.potret(`${folder}/ronde-tv.png`); await ayah.potret(`${folder}/ronde-hp.png`) }
  await ibu.tutup(); lolos('satu HP diputus di tengah ronde')
  await tv.sampai(terlihat('#hasil'), 60000); assert.equal(await tv.js("document.querySelectorAll('#peringkat li').length"), 3)
  await ayah.sampai(terlihat('#hasil'), 8000); lolos('hasil tampil di TV dan di HP yang tersisa')
  if (folder) await tv.potret(`${folder}/ronde-hasil.png`)

  await tv.klik('#lagi'); await ayah.sampai(terlihat('#pilih'), 8000)
  assert.ok(!await tv.js(terlihat('#mulai')), 'belum siap, belum ada tombol mulai')
  await ayah.klik('#siap'); await tv.sampai(terlihat('#mulai'), 6000); await tv.klik('#mulai'); await tv.sampai(terlihat('#hitung'), 8000); await ayah.sampai(terlihat('#main'), 10000)
  await tv.sampai("document.querySelectorAll('.pemain').length === 2", 8000); lolos('main lagi: siap dulu, lalu ronde baru tanpa HP yang putus')
  await tidur(5000); assert.ok(await ayah.js("/^\\d+$/.test(document.querySelector('#hp').textContent)"))

  for (const [nama, d] of [['TV', tv], ['HP', ayah]]) { assert.deepEqual(d.galat, [], nama); assert.deepEqual(d.peringatan.filter(p => !/fonts\.g/.test(p)), [], nama) }
  lolos('tanpa galat konsol')
} finally { await chrome.tutup() }

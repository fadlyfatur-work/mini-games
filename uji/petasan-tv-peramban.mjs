// Layar TV di Chrome tiruan pada 1280 x 720 dan 1920 x 1080: tiap tombol ditekan dan akibatnya diperiksa.
// Perlu server dengan ronde pendek: ALAMAT=http://localhost:8792 node uji/petasan-tv-peramban.mjs [folderGambar]
import assert from 'node:assert/strict'
import { ALAMAT, kunciBaru, sampai } from './pemain-tiruan.mjs'
import { bukaChrome, tidur } from './peramban.mjs'

const folder = process.argv[2]
const chrome = await bukaChrome(); let ws, denyut
try {
  const tv = await chrome.perangkat('about:blank', { w: 1280, h: 720, hp: false })
  const lolos = t => console.log('lolos  ' + t)
  const terlihat = sel => `(e => !!e && e.getClientRects().length > 0)(document.querySelector(${JSON.stringify(sel)}))`
  const teks = sel => tv.js(`document.querySelector(${JSON.stringify(sel)}).textContent`)
  const tekan = async (sel, tombol) => { await tv.js(`document.querySelector(${JSON.stringify(sel)}).focus()`); assert.equal(await tv.js(`document.activeElement === document.querySelector(${JSON.stringify(sel)})`), true, `${sel} tidak bisa difokus`); await tv.tombol(tombol, tombol === ' ' ? 'Space' : tombol) }
  /** Semua yang terlihat berada di dalam bingkainya dan tidak ada tulisan yang terpotong, termasuk nama 12 huruf. */
  const foto = async nama => {
    await tidur(400)
    const rusak = await tv.js(`[...document.querySelectorAll('#ui *')].filter(e => e.getClientRects().length && !e.closest('svg')).flatMap(e => {
      const r = e.getBoundingClientRect(), p = e.parentElement.closest('.plat')?.getBoundingClientRect() ?? { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
      const luar = r.left < p.left - 1 || r.top < p.top - 1 || r.right > p.right + 1 || r.bottom > p.bottom + 1
      const potong = e.childNodes.length === 1 && e.firstChild.nodeType === 3 && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 4) && e.clientWidth > 0
      return luar || potong ? [(e.id || e.className || e.tagName) + (luar ? ' keluar dari bingkainya' : ' terpotong') + ': ' + e.textContent.slice(0, 30)] : [] })`)
    assert.deepEqual(rusak, [], nama)
    if (folder) await tv.potret(`${folder}/tv-${nama}.png`)
    lolos(nama)
  }

  // selama layar.js belum jalan (muat pertama), panel sudah harus pas di layar
  await tv.C('Network.setBlockedURLs', { urls: ['*/perang-petasan/layar.js'] }); await tv.C('Page.navigate', { url: `${ALAMAT}/perang-petasan/` }); await tv.sampai("!!document.querySelector('#ui')"); await tidur(800)
  const [l, t, r, b, lebar, tinggi] = await tv.js("(() => { const k = document.querySelector('#ui').getBoundingClientRect(); return [k.left, k.top, k.right, k.bottom, innerWidth, innerHeight] })()")
  assert.ok(l >= -1 && t >= -1 && r <= lebar + 1 && b <= tinggi + 1, `panel keluar layar saat memuat: ${[l, t, r, b].map(Math.round)} di ${lebar}x${tinggi}`)
  await tv.C('Network.setBlockedURLs', { urls: [] }); tv.galat.length = 0; tv.peringatan.length = 0; console.log('lolos  ukuran pas saat memuat')

  // server menolak membuat ruang: pesan dan tombol coba lagi
  await tv.C('Network.setBlockedURLs', { urls: ['*/api/petasan'] })
  await tv.C('Page.navigate', { url: `${ALAMAT}/perang-petasan/` })
  await tv.sampai(terlihat('#ulang'), 20000); await foto('gagal'); assert.ok(!await tv.js(terlihat('#mulai')))
  await tv.C('Network.setBlockedURLs', { urls: [] }); tv.galat.length = 0; tv.peringatan.length = 0
  await tv.klik('#ulang'); await tv.sampai("document.querySelector('#kode').textContent.length === 4"); lolos('coba lagi membuat ruang')
  const kode = await teks('#kode')

  assert.ok(!await tv.js(terlihat('#mulai'))); await foto('lobi-kosong')
  await tekan('#bot', 'Enter'); await tv.sampai("document.querySelectorAll('#kursi li:not(.kosong)').length === 1")
  assert.ok(!await tv.js(terlihat('#mulai')), 'satu bot saja belum cukup')
  await tv.klik('#bot'); await tv.sampai("document.querySelectorAll('#kursi li:not(.kosong)').length === 2")
  assert.ok(!await tv.js(terlihat('#mulai')), 'dua bot tanpa pemain belum boleh mulai')
  await tv.klik('#kursi li:nth-child(1) button'); await tv.sampai("document.querySelectorAll('#kursi li:not(.kosong)').length === 1"); lolos('tambah dan hapus bot')

  ws = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/petasan/${kode}/ws?jenis=hp&kunci=${kunciBaru()}`); await new Promise(r => { ws.onopen = r }); denyut = setInterval(() => ws.send('ping'), 3000)
  ws.send(JSON.stringify({ t: 'gabung', nama: 'Nenek Rahayu' }))
  await tv.sampai("/Menunggu 1 pemain siap/.test(document.querySelector('#syarat').textContent)", 6000); assert.ok(!await tv.js(terlihat('#mulai'))); assert.ok(await tv.js("[...document.querySelectorAll('#kursi small')].some(e => e.textContent === 'ketua')"))
  ws.send(JSON.stringify({ t: 'siap' })); await tv.sampai(terlihat('#mulai'), 6000); lolos('tombol mulai muncul sesudah semua siap')
  for (let n = 0; n < 3; n++) { const sebelum = await tv.js("document.querySelectorAll('#kursi li:not(.kosong)').length"); await tv.klik('#bot'); await tv.sampai(`document.querySelectorAll('#kursi li:not(.kosong)').length > ${sebelum}`) }
  assert.equal(await tv.js("document.querySelector('#bot').disabled"), true, 'ruang penuh'); await foto('lobi-penuh')
  for (const id of ['horeg', 'cfd', 'jajanan', 'gudang']) {
    await tv.klik(`[data-arena="${id}"]`); await tv.sampai(`document.querySelector('[data-arena="${id}"]').getAttribute('aria-pressed') === 'true'`, 6000)
    await tv.js("document.querySelector('#ui').style.opacity = 0"); await tidur(1500)
    if (folder) await tv.potret(`${folder}/arena-${id}.png`)
    await tv.js("document.querySelector('#ui').style.opacity = 1")
  }
  lolos('pilih keempat arena')
  await tv.klik('[data-arena="cfd"]'); await tv.sampai(`document.querySelector('[data-arena="cfd"]').getAttribute('aria-pressed') === 'true'`)

  await tekan('#mulai', ' '); await tv.sampai(terlihat('#hitung'), 6000); await foto('hitung')
  await tv.sampai(`!${terlihat('#hitung')} && document.querySelectorAll('.pemain').length === 5 && /^\\d:\\d\\d$/.test(document.querySelector('#waktu').textContent)`, 8000)
  await tidur(4000); await foto('main')
  // nama 12 huruf tetap utuh saat pemiliknya gugur ("Gugur" lebih lebar daripada angka HP)
  assert.deepEqual(await tv.js(`[...document.querySelectorAll('.pemain .baris')].filter(b => { const [n, h] = b.children, lama = h.textContent; h.textContent = 'Gugur'; const potong = n.scrollWidth > n.clientWidth; h.textContent = lama; return potong }).map(b => b.children[0].textContent)`), [], 'nama terpotong saat gugur')
  await tv.klik('#jeda'); await tv.sampai(terlihat('#dijeda'), 3000); const beku = await teks('#waktu'); await foto('jeda'); await tidur(1600); assert.equal(await teks('#waktu'), beku)
  await tv.klik('#lanjut'); await tv.sampai(`!${terlihat('#dijeda')} && document.querySelector('#waktu').textContent !== '${beku}'`, 4000); lolos('jeda dan lanjutkan')
  await tv.klik('#jeda'); await tv.sampai(terlihat('#dijeda'), 3000); await tv.tombol('Escape'); await tv.sampai(`!${terlihat('#dijeda')}`, 3000); lolos('Escape melanjutkan di TV')
  await tv.klik('#penuh'); await tv.sampai('!!document.fullscreenElement', 4000); await tv.klik('#penuh'); await tv.sampai('!document.fullscreenElement', 4000); lolos('layar penuh')
  await tv.sampai(terlihat('#awas'), 30000); await foto('menyempit')
  await tv.sampai(terlihat('#hasil'), 45000); assert.equal(await tv.js('document.activeElement.id'), 'lagi'); assert.equal(await tv.js("document.querySelectorAll('#peringkat li').length"), 5); await foto('hasil')
  await tv.C('Page.reload'); await tv.sampai(`${terlihat('#hasil')} && document.querySelectorAll('#peringkat li').length === 5`, 20000); lolos('muat ulang di layar hasil')
  await tekan('#lagi', 'Enter'); await tv.sampai(`${terlihat('#lobi')} && !${terlihat('#hasil')}`, 6000); lolos('main lagi kembali ke lobi')

  await tv.C('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false }); await tidur(300); await foto('1920-lobi')
  ws.send(JSON.stringify({ t: 'siap' })); await tv.sampai(terlihat('#mulai'), 6000); await tv.klik('#mulai'); await tv.sampai(`document.querySelectorAll('.pemain').length === 5 && !${terlihat('#hitung')}`, 10000); await tidur(3000); await foto('1920-main')
  await tv.sampai(terlihat('#hasil'), 45000); await foto('1920-hasil')

  assert.deepEqual(tv.galat, []); assert.deepEqual(tv.peringatan.filter(p => !/fonts\.g/.test(p)), [])
  lolos('tanpa galat konsol')
} finally { clearInterval(denyut); ws?.close(); await chrome.tutup() }

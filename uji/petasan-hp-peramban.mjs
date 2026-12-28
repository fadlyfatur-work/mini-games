// Layar HP di Chrome tiruan 812 x 375: tiap layar dilewati sungguhan dan diperiksa ke keadaan server.
// Perlu server dengan ronde pendek: ALAMAT=http://localhost:8792 node uji/petasan-hp-peramban.mjs [folderGambar]
import assert from 'node:assert/strict'
import { ALAMAT, kunciBaru, sampai, tunggu } from './pemain-tiruan.mjs'
import { bukaChrome } from './peramban.mjs'

const folder = process.argv[2]
const { kode, kunci } = await (await fetch(`${ALAMAT}/api/petasan`, { method: 'POST' })).json()
const tv = { S: null, ruang: null, kejadian: [] }
const ws = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/petasan/${kode}/ws?jenis=layar&kunci=${kunci}`)
ws.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.t === 'keadaan') { tv.S = m.S; tv.kejadian.push(...m.kejadian) } if (m.t === 'ruang') tv.ruang = m }
await new Promise(r => { ws.onopen = r }); const denyut = setInterval(() => ws.send('ping'), 3000)
const layar = m => ws.send(JSON.stringify(m))

const chrome = await bukaChrome()
try {
  const hp = await chrome.perangkat(`${ALAMAT}/perang-petasan/gabung/${kode}`, { w: 812, h: 375, hp: true })
  const foto = async nama => {
    const [lebar, tinggi] = await hp.js('[document.documentElement.scrollWidth, innerWidth]'); assert.ok(lebar <= tinggi, `${nama}: gulir mendatar ${lebar} > ${tinggi}`)
    if (folder) await hp.potret(`${folder}/hp-${nama}.png`)
    console.log(`lolos  ${nama}`)
  }
  const terlihat = sel => `(e => !!e && e.getClientRects().length > 0)(document.querySelector(${JSON.stringify(sel)}))`
  const pusat = sel => hp.js(`(b => [b.x + b.width / 2, b.y + b.height / 2])(document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect())`)
  const aku = () => tv.ruang.orang.findIndex(o => o.nama === 'Ayah'), saya = () => tv.S.R[aku()]
  const sentuh = (type, titik) => hp.C('Input.dispatchTouchEvent', { type, touchPoints: titik.map(([x, y, id]) => ({ x, y, id })) })

  await hp.sampai("document.querySelector('#gabung button') && document.querySelector('#status').textContent === ''", 15000)   // tersambung: skripnya sudah jalan
  await foto('gabung')
  await hp.js("document.querySelector('#nama').value = 'Ayah'"); await hp.klik('#gabung button')
  await hp.sampai(`${terlihat('#pilih')} && document.querySelectorAll('#daftar button').length === 6`, 30000)
  await hp.sampai('!!document.fullscreenElement', 4000); console.log('lolos  ketukan pertama membuka layar penuh')
  assert.equal(await hp.js(`document.querySelector('[data-robot="streamer"] span span').textContent`), 'Si Gamer')
  await hp.klik('[data-robot="horeg"]'); await sampai(() => tv.ruang.orang[aku()]?.robot === 'horeg', 5000, 'pilih')
  // HP pertama adalah ketua ruang: arena, bot, dan mulai dari sini
  await hp.sampai(terlihat('#ketua'))
  for (let n = 0; n < 2; n++) { await hp.klik('#ketua-bot'); await hp.sampai(`document.querySelectorAll('#daftar button:disabled').length === ${n + 1}`) }
  await hp.klik('#ketua-bot'); await hp.sampai("document.querySelectorAll('#daftar button:disabled').length === 3"); await hp.klik('#ketua-hapus'); await hp.sampai("document.querySelectorAll('#daftar button:disabled').length === 2")
  for (const id of ['cfd', 'gudang']) { await hp.js(`(s => { s.value = '${id}'; s.dispatchEvent(new Event('change')) })(document.querySelector('#ketua-arena'))`); await sampai(() => tv.ruang.arena === id, 4000, 'arena dari HP') }
  assert.equal(await hp.js("[...document.querySelectorAll('#daftar button')].filter(b => b.getBoundingClientRect().bottom > innerHeight).length"), 0, 'robot di bawah layar')
  assert.ok(!await hp.js(terlihat('#ketua-mulai')), 'tombol mulai sebelum semua siap')
  await hp.klik('#siap'); await hp.sampai(`document.querySelector('#siap').disabled && ${terlihat('#ketua-mulai')}`)
  await foto('pilih')

  await hp.klik('#ketua-mulai'); await hp.sampai(terlihat('#hitung'), 8000); await foto('hitung')
  await sampai(() => tv.ruang.fase === 'main', 8000, 'main'); await hp.sampai("/^\\d:\\d\\d$/.test(document.querySelector('#waktu').textContent)")
  await tunggu(400)

  // ringkas: kontroler tanpa teks, tombol tetap cukup besar untuk jempol, dan paling banyak 18% layar tertutup
  assert.deepEqual(await hp.js("['#gerak', '#petasan'].map(s => document.querySelector(s).textContent.trim())"), ['', ''])
  assert.equal(await hp.js("document.querySelectorAll('#gerak b, #petasan b, #jurus b').length"), 0)
  const [kecil, tutup] = await hp.js(`(() => { const k = ['.kartu-saya', '.atas-tengah', '.alat', '#peta', '#gerak', '#petasan', '#jurus'].map(s => document.querySelector(s).getBoundingClientRect()); return [[...document.querySelectorAll('#main button, #gerak')].filter(b => b.getClientRects().length && Math.min(b.offsetWidth, b.offsetHeight) < 44).map(b => b.id), k.reduce((n, r) => n + r.width * r.height, 0) / (innerWidth * innerHeight)] })()`)
  assert.deepEqual(kecil, []); assert.ok(tutup <= 0.18, `tertutup ${(tutup * 100).toFixed(1)}%`); console.log(`lolos  ringkas (${(tutup * 100).toFixed(1)}% layar)`)

  await hp.klik('#jeda'); await hp.sampai(terlihat('#dijeda'), 3000); const beku = tv.S.t; await foto('jeda'); await tunggu(800); assert.equal(tv.S.t, beku)
  await hp.klik('#lanjut'); await hp.sampai(`!${terlihat('#dijeda')}`, 3000); await sampai(() => tv.S.t > beku, 3000, 'lanjut'); console.log('lolos  jeda dan lanjutkan dari HP')
  await hp.klik('#jeda'); await hp.sampai(`document.activeElement.id === 'lanjut'`, 3000); await hp.tombol('Escape'); await hp.sampai(`!${terlihat('#dijeda')}`, 3000); console.log('lolos  Escape melanjutkan di HP')
  await hp.klik('#penuh'); await hp.sampai('!document.fullscreenElement', 4000); await hp.klik('#keluar'); await hp.tombol('Escape'); assert.ok(!await hp.js('!!document.fullscreenElement'), 'sesudah ditutup sendiri, tidak dipaksa penuh lagi'); await hp.klik('#penuh'); await hp.sampai('!!document.fullscreenElement', 4000); await hp.klik('#penuh'); await hp.sampai('!document.fullscreenElement', 4000); console.log('lolos  layar penuh')

  await hp.klik('#keluar'); await hp.sampai("document.querySelector('#tanya').open"); await hp.tombol('Escape'); await hp.sampai("!document.querySelector('#tanya').open"); console.log('lolos  Escape menutup dialog')

  await hp.klik('#keluar'); await hp.sampai("document.querySelector('#tanya').open"); await foto('tanya-keluar')
  await hp.klik('#tanya button[value=tetap]'); await hp.sampai("!document.querySelector('#tanya').open")

  await hp.C('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true })
  await tunggu(500)
  // HP tegak: halaman diputar sendiri, tetap digambar 812 x 375, dan analog mengikuti arah halaman
  assert.deepEqual(await hp.js("[document.querySelector('#c').clientWidth, document.querySelector('#c').clientHeight]"), [812, 375])
  const keluarLayar = await hp.js("['.kartu-saya', '.alat', '#peta', '#gerak', '#petasan', '#jurus'].filter(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 })")
  assert.deepEqual(keluarLayar, [])
  const [tx, ty] = await pusat('#gerak'); assert.ok(tx < 190 && ty < 190, `analog gerak di kiri bawah halaman = kiri atas layar: ${tx},${ty}`)
  await sentuh('touchStart', [[tx, ty, 9]]); await sentuh('touchMove', [[tx, ty + 50, 9]]); await tunggu(100)
  const [kx, kz] = await hp.js("['--x', '--y'].map(v => parseFloat(document.querySelector('#gerak').style.getPropertyValue(v)))"); await sentuh('touchEnd', [])
  assert.ok(kx > 10 && Math.abs(kz) < 3, `jari turun harus jadi kanan: ${kx},${kz}`)
  await foto('tegak')
  await hp.klik('#keluar'); await hp.sampai("document.querySelector('#tanya').open"); await tunggu(300)
  assert.ok(await hp.js("(r => r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.height > r.width)(document.querySelector('#tanya').getBoundingClientRect())"), 'dialog keluar tidak ikut diputar')
  await foto('tegak-tanya'); await hp.klik('#tanya button[value=tetap]'); await hp.sampai("!document.querySelector('#tanya').open")
  await hp.C('Emulation.setDeviceMetricsOverride', { width: 812, height: 375, deviceScaleFactor: 1, mobile: true }); await tunggu(300)

  // geser di luar kontroler mengintip arena; dilepas, pandangan kembali ke robot
  const geserKini = () => hp.js("(document.querySelector('#c').dataset.geser ?? '0,0').split(',').map(Number)")
  const arahJari = saya().x < 7.5 ? -1 : 1   // ke sisi arena yang lebih lapang
  await sentuh('touchStart', [[420, 230, 7]]); await sentuh('touchMove', [[420 + arahJari * 110, 230, 7]]); await tunggu(250)
  const [ix] = await geserKini(); assert.ok(ix * -arahJari > 1, `kamera tidak tergeser: ${ix}`); await foto('intip')
  await sentuh('touchEnd', []); await hp.sampai("document.querySelector('#c').dataset.geser === '0,0'", 2000)
  const [ax, ay] = await pusat('#gerak'); await sentuh('touchStart', [[ax, ay, 8]]); await sentuh('touchMove', [[ax, ay + 8, 8]]); await tunggu(150); assert.deepEqual(await geserKini(), [0, 0], 'analog ikut menggeser kamera'); await sentuh('touchEnd', [])
  console.log('lolos  geser kamera lalu kembali ke robot')

  // kamera: ikut robot atau seluruh arena, pilihannya diingat
  await hp.klik('#kamera'); await hp.sampai("document.querySelector('#kamera').getAttribute('aria-pressed') === 'true'"); await tunggu(300); await foto('seluruh')
  assert.equal(await hp.js("localStorage.getItem('petasan-kamera')"), 'seluruh')
  await hp.klik('#kamera'); assert.equal(await hp.js("document.querySelector('#kamera').getAttribute('aria-pressed')"), 'false'); console.log('lolos  pilihan kamera')

  // skill masih jeda di awal ronde; tunggu sampai tombolnya hidup
  assert.ok(await hp.js("document.querySelector('#jurus').disabled && +document.querySelector('#jurus .angka').textContent > 0"))
  await hp.sampai("!document.querySelector('#jurus').disabled", 25000).catch(e => { throw new Error(`${e.message}: t ${tv.S.t} ${JSON.stringify(saya())}`) })
  // jari pertama menahan analog gerak, jari kedua menekan skill
  const [gx, gy] = await pusat('#gerak'), [jx, jy] = await pusat('#jurus'), awal = { ...saya() }
  await sentuh('touchStart', [[gx, gy, 1]]); await sentuh('touchMove', [[gx + 60, gy, 1]]); await tunggu(150)
  await sentuh('touchStart', [[gx + 60, gy, 1], [jx, jy, 2]]); await tunggu(120); await sentuh('touchEnd', [[gx + 60, gy, 1]])
  await sampai(() => tv.kejadian.some(k => k.jenis === 'skill' && k.i === aku()), 3000, 'skill jari kedua')
  // arah kanan bisa saja terhalang tumpukan atau pagar: tekan ulang analog ke tiap arah sampai robot bergerak
  const geser = () => Math.hypot(saya().x - awal.x, saya().z - awal.z)
  await sentuh('touchCancel', [])
  for (const [ux, uz] of [[0, 60], [-60, 0], [0, -60], [60, 0]]) {
    if (geser() > 0.4) break
    await sentuh('touchStart', [[gx, gy, 1]]); await sentuh('touchMove', [[gx + ux, gy + uz, 1]]); await tunggu(500); await sentuh('touchEnd', []); await tunggu(150)
  }
  await sampai(() => geser() > 0.4, 2000, 'bergerak')
  await hp.sampai("document.querySelector('#jurus').disabled", 3000)
  console.log('lolos  gerak sambil menekan skill dengan jari kedua')
  const taruh = () => tv.kejadian.filter(k => k.jenis === 'taruh' && k.i === aku()).length
  const sebelum = taruh(); await hp.klik('#petasan'); await sampai(() => taruh() > sebelum, 3000, 'ketuk menaruh'); await tunggu(3500); await foto('main')
  const [px, py] = await pusat('#petasan'), lempar = () => tv.kejadian.filter(k => k.jenis === 'lempar' && k.i === aku()).length
  if (saya().hidup) {
    await sentuh('touchStart', [[px, py, 3]]); await sentuh('touchMove', [[px - 55, py, 3]]); await tunggu(120); await sentuh('touchEnd', [])
    await sampai(() => lempar() > 0 || !saya().hidup, 3000, 'geser melempar').catch(e => { throw new Error(`${e.message}: ${JSON.stringify(saya())} bom ${JSON.stringify(tv.S.bom.filter(b => b.pemilik === aku()))}`) }); console.log('lolos  geser tombol petasan melempar')
  }

  // keyboard: panah menggerakkan, f menaruh petasan, Escape menutup dialog
  if (saya().hidup) {
    const tahan = async (key, ms) => { await hp.C('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key }); await tunggu(ms); await hp.C('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key }) }
    await tunggu(3300); const dari = { ...saya() }, jauh = () => Math.hypot(saya().x - dari.x, saya().z - dari.z)
    for (const k of ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']) { await tahan(k, 350); await tunggu(150); if (jauh() > 0.3) break }
    await sampai(() => jauh() > 0.3 || !saya().hidup, 2000, 'panah')
    const n = taruh(); await hp.tombol('f', 'KeyF'); await sampai(() => taruh() > n || !saya().hidup, 3000, 'tombol f'); console.log('lolos  keyboard: panah dan f')
  }

  await sampai(() => tv.ruang.fase === 'hasil', 40000, 'hasil'); await hp.sampai(terlihat('#hasil'), 5000); await foto('hasil')
  await hp.klik('#lagi'); await sampai(() => tv.ruang.fase === 'lobi', 5000, 'ketua mengembalikan ke lobi')
  await hp.sampai(`${terlihat('#pilih')} && document.querySelector('#siap').textContent === 'Siap' && !document.querySelector('#siap').disabled`)
  console.log('lolos  main lagi dari HP ketua membuka lobi')
  await hp.klik('#siap'); await hp.sampai(terlihat('#ketua-mulai')); await hp.klik('#ketua-mulai'); await sampai(() => tv.ruang.fase === 'main', 9000, 'main kedua'); await hp.sampai(terlihat('#main'))
  // diam di tempat sambil menaruh petasan sampai gugur
  await sampai(() => { if (saya().hidup) void hp.klik('#petasan'); return !saya().hidup }, 25000, 'gugur')
  await hp.sampai(terlihat('#pisang'), 4000); await tunggu(2200)
  await hp.klik('#pisang'); await hp.sampai("document.querySelector('#pisang').disabled", 4000); await foto('gugur')

  await sampai(() => tv.ruang.fase === 'hasil', 40000, 'hasil kedua'); layar({ t: 'lagi' }); await sampai(() => tv.ruang.fase === 'lobi', 5000, 'lobi')
  await hp.sampai(terlihat('#pilih')); await hp.klik('#siap'); await sampai(() => tv.ruang.orang[aku()].siap, 4000, 'siap ketiga')
  layar({ t: 'mulai' }); await sampai(() => tv.ruang.fase === 'main', 9000, 'main ketiga'); await hp.sampai(terlihat('#main'))
  await hp.C('Page.reload'); await hp.sampai(`${terlihat('#main')} && +document.querySelector('#hp').textContent > 0`, 30000)
  console.log('lolos  muat ulang di tengah ronde kembali bermain')
  await hp.klik('#keluar'); await hp.klik('#tanya button[value=ya]'); await hp.sampai(terlihat('#gabung'), 4000)
  await sampai(() => tv.ruang.orang[aku()].ada === false, 4000, 'kursi ditinggal')
  await hp.C('Page.reload'); await hp.sampai(terlihat('#gabung'), 8000); await tunggu(700); assert.ok(await hp.js(terlihat('#gabung')), 'sesudah keluar, muat ulang tidak boleh memaksa masuk')
  await hp.klik('#gabung button'); await hp.sampai(terlihat('#main'), 30000); await sampai(() => tv.ruang.orang[aku()].ada, 4000, 'kembali')
  console.log('lolos  keluar lalu kembali ke kursi yang sama')

  const k = await hp.js(`localStorage.getItem('petasan-hp:${kode}')`)
  const lain = new WebSocket(`${ALAMAT.replace('http', 'ws')}/api/petasan/${kode}/ws?jenis=hp&kunci=${k}`); await new Promise(r => { lain.onopen = r })
  await hp.sampai(terlihat('#putus'), 5000); await foto('pindah')
  await hp.klik('#sambung'); await hp.sampai(`!${terlihat('#putus')} && ${terlihat('#main')}`, 8000); lain.close()
  console.log('lolos  dibuka di tempat lain lalu diambil kembali')

  assert.deepEqual(hp.galat, []); assert.deepEqual(hp.peringatan.filter(p => !/fonts\.g/.test(p)), [])
  console.log('lolos  tanpa galat konsol')
} finally { clearInterval(denyut); ws.close(); await chrome.tutup() }

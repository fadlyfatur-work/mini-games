// Uji tampilan Adu Candi di Chrome. node uji/candi-main.mjs <bagian>   (perlu `npm run dev`; alamat lain lewat ALAMAT, potret lewat FOTO=folder)
import assert from 'node:assert/strict'
import { bukaChrome, tidur } from './peramban.mjs'
import { sampai } from './pemain-tiruan.mjs'
const U = process.env.ALAMAT ?? 'http://localhost:8787', FOTO = process.env.FOTO, BAGIAN = process.argv[2] ?? 'latihan'
const ch = await bukaChrome()
const bersih = o => assert.deepEqual([...o.galat, ...o.peringatan].filter(t => !/favicon|fonts\.g/.test(t)), [])
const potret = async (o, nama) => { if (FOTO) await o.potret(`${FOTO}/${nama}.png`) }
const tengah = (o, sel) => o.js(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2,b.width,b.height,b.x,b.y]})()`)
const tetikus = (o, type, x, y) => o.C('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
const petak = (x, y) => `#petak [data-x="${x}"][data-y="${y}"]`

const BAGIAN_UJI = {
  // menu depan: satu kartu preview dan kartu game; Buat ruang main mengikuti game yang dipilih
  async menu() {
    const kartu = g => '#layar [data-a="pilih"][data-v="' + g + '"]'
    const buka = async (o = { w: 1280, h: 720, hp: false }) => { const t = await ch.perangkat(U + '/', o); await t.sampai("!!document.querySelector('#layar .ubin-kecil')", 8000); return t }
    const preview = t => t.js("(()=>{const u=document.querySelector('#layar .ubin'),i=u.querySelector('img');return [u.querySelector('h2').textContent,i.getAttribute('src'),i.complete&&i.naturalWidth>0]})()")
    const ditekan = t => t.js("[...document.querySelectorAll('#layar [data-a=\"pilih\"]')].map(b=>b.dataset.v+':'+b.getAttribute('aria-pressed')).join()")
    const tv = await buka()
    assert.doesNotMatch(await tv.js("document.querySelector('#layar .rak').textContent"), /Tetris/)
    assert.equal(await ditekan(tv), 'ular:true,candi:false'); assert.equal((await preview(tv))[0], 'Ular Tangga Nusantara')
    const ukuran = await tv.js("[...document.querySelectorAll('#layar .ubin-kecil > *')].map(e=>{const b=e.getBoundingClientRect();return [b.width>=44&&b.height>=44&&b.bottom<=innerHeight, e.scrollWidth<=e.clientWidth, getComputedStyle(e).cursor]})")
    assert.equal(ukuran.length, 3); assert.ok(ukuran.every(u => u[0] && u[1]), 'kartu kekecilan, terpotong, atau isinya meluber: ' + JSON.stringify(ukuran)); assert.deepEqual(ukuran.map(u => u[2]), ['pointer', 'pointer', 'auto'])
    await potret(tv, 'menu-ular')
    // klik kartu: preview berganti, halaman tetap di menu
    await tv.klik(kartu('candi')); await tv.sampai("document.querySelector('#layar .ubin h2').textContent === 'Adu Candi'", 3000); await tv.sampai("document.querySelector('#layar .ubin img').naturalWidth > 0", 5000)
    assert.equal((await preview(tv))[1], '/adu-candi/sampul.webp'); assert.equal(await ditekan(tv), 'ular:false,candi:true'); assert.equal(await tv.js('location.pathname'), '/'); await potret(tv, 'menu-candi')
    // hanya keyboard: Tab ke kartu Ular Tangga, Enter; fokus bertahan dan terlihat
    await tv.klik(kartu('candi'))
    for (let i = 0; i < 10 && !(await tv.js("document.activeElement.dataset.v === 'ular'")); i++) await tv.tombol('Tab')
    await tv.tombol('Enter'); await tv.sampai("document.querySelector('#layar .ubin h2').textContent === 'Ular Tangga Nusantara'", 3000)
    assert.equal(await tv.js('document.activeElement.dataset.v'), 'ular', 'fokus hilang'); assert.notEqual(await tv.js('getComputedStyle(document.activeElement).outlineStyle'), 'none', 'fokus tidak tampak')
    // cara ikut menyebut tombol HP milik game yang dipilih
    await tv.klik(kartu('candi')); await tv.klik('#layar [data-a="cara"]'); assert.match(await tv.js("document.querySelector('#cara').textContent"), /Masuk ruang/); await tv.tombol('Escape')
    // Buat ruang main dengan Adu Candi: langsung ke ruang tunggu sebagai pemilik
    await tv.klik('#layar [data-a="buat"]'); await tv.sampai("/^\\/adu-candi\\/layar\\/[A-Z]{4}$/.test(location.pathname) && !!document.querySelector('#lobi') && !document.querySelector('#lobi').hidden", 8000)
    await tv.sampai("!document.querySelector('#tambah').disabled", 5000); const kode = await tv.js("document.querySelector('#kode').textContent")
    // tombol Kembali peramban: menu lagi, tombol buat tidak macet
    await tv.js('history.back()'); await tv.sampai("location.pathname === '/' && !!document.querySelector('#layar [data-a=\"buat\"]:not([disabled])')", 8000)
    // layar kedua menampilkan ruang itu lewat kodenya
    const dua = await buka(); await dua.klik(kartu('candi')); await dua.klik('#layar [data-a="lain"]'); await dua.js("document.querySelector('#lain-kode').value = '" + kode + "'"); await dua.klik('#lain-isi button.tbl.emas')
    await dua.sampai("location.pathname === '/adu-candi/layar/" + kode + "' && !!document.querySelector('#lobi') && !document.querySelector('#lobi').hidden", 8000)
    // Ular Tangga tetap seperti semula
    const ular = await buka(); await ular.klik(kartu('candi')); await ular.klik(kartu('ular')); await ular.klik('#layar [data-a="buat"]'); await ular.sampai("/^\\/layar\\/[A-Z]{4}$/.test(location.pathname)", 8000)
    await ular.klik('#tutorial .silang').catch(() => {})
    const hp = await buka({ w: 390, h: 844 }); assert.ok(await hp.js('document.documentElement.scrollWidth <= 390'), 'gulir mendatar di HP')
    bersih(tv); bersih(dua); bersih(hp)
  },
  async latihan() {
    const h = await ch.perangkat(U + '/adu-candi/hp.html?latihan', { w: 390, h: 844, skala: 2 })
    await h.sampai('!!window.UJI')
    await h.js('UJI.atur({ ...UJI.meja(), tiga: [0, 0, 0] })')
    // ketuk balok lalu petak
    await h.klik('#baki button:nth-child(1)'); await h.klik(petak(0, 0))
    assert.equal(await h.js('UJI.meja().tiga[0]'), null); assert.equal(await h.js('UJI.meja().papan[0]'), 'a')
    // hanya keyboard: Tab ke balok kedua, Enter, panah, Enter
    for (let i = 0; i < 12 && !(await h.js("document.activeElement.matches('#baki button:nth-child(2)')")); i++) await h.tombol('Tab')
    await h.tombol('Enter'); assert.ok(await h.js("!!document.activeElement.closest('#petak')"), 'fokus tidak pindah ke papan')
    for (let i = 0; i < 5; i++) await h.tombol('ArrowRight')
    await h.tombol('Enter'); assert.equal(await h.js('UJI.meja().tiga[1]'), null); assert.equal(await h.js('UJI.meja().papan[5]'), 'a')
    // seret: bayangan di atas jari, lepas untuk menaruh
    const [bx, by] = await tengah(h, '#baki button:nth-child(3)'), [, , c, , px, py] = await tengah(h, petak(0, 5))
    await tetikus(h, 'mousePressed', bx, by); await tetikus(h, 'mouseMoved', bx, by - 40); await tetikus(h, 'mouseMoved', px + c / 2, py + 2 * c)
    assert.equal(await h.js("!document.querySelector('#bayang').hidden"), true, 'bayangan tidak tampil'); await potret(h, 'latihan-seret')
    await tetikus(h, 'mouseReleased', px + c / 2, py + 2 * c)
    assert.equal(await h.js('UJI.meja().papan[50]'), 'a'); assert.equal(await h.js('UJI.meja().tiga.filter(t => t !== null).length'), 3, 'tiga balok baru')
    assert.ok(await h.js("document.querySelector(" + JSON.stringify(petak(0, 0)) + ").getBoundingClientRect().width >= 30"))
    await potret(h, 'latihan')
    // waktu habis: sistem menaruh sendiri
    await h.js('UJI.habiskan()'); await h.sampai('UJI.meja().tiga.filter(t => t !== null).length === 2', 3000)
    // nyawa dan gugur
    const selang = "Array.from({ length: 80 }, (_, i) => (i % 10 + Math.floor(i / 10)) % 2 ? 'p' : '.').join('')"
    await h.js(`UJI.atur({ ...UJI.meja(), papan: ${selang}, tiga: [1, 1, 1], nyawa: 3 })`); assert.equal(await h.js('UJI.meja().nyawa'), 2); assert.match(await h.js("document.querySelector('#nyawa').getAttribute('aria-label')"), /2 dari 3/)
    await h.js(`UJI.atur({ ...UJI.meja(), papan: ${selang}, tiga: [1, 1, 1], nyawa: 0 })`); await h.sampai("!document.querySelector('#gugur').hidden", 3000); await potret(h, 'latihan-gugur')
    await h.klik('#lagi'); assert.equal(await h.js('UJI.meja().nyawa'), 3); assert.equal(await h.js("document.querySelector('#gugur').hidden"), true)
    assert.ok(await h.js('document.documentElement.scrollWidth <= 390'), 'gulir mendatar')
    bersih(h)
  },
  async ronde() {
    // layar utama tiruan lewat WebSocket (halamannya dibuat di bagian `layar`)
    const { kode, kunci } = await (await fetch(U + '/api/candi', { method: 'POST' })).json()
    const tv = { pesan: [], ronde: null, ruang: null }, ws = new WebSocket(`${U.replace('http', 'ws')}/api/candi/${kode}/ws?jenis=layar&kunci=${kunci}`)
    ws.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); tv.pesan.push(m); if (m.t === 'ronde') tv.ronde = m; if (m.t === 'ruang') tv.ruang = m }
    await new Promise(r => { ws.onopen = r })
    const alamat = U + '/adu-candi/gabung/' + kode
    const masuk = async nama => {
      const h = await ch.perangkat(alamat, { w: 390, h: 844, skala: 2 }); await h.sampai('!!window.UJI')
      assert.equal(await h.js("document.querySelector('#kode').value"), kode)
      await h.js("document.querySelector('#nama').focus()"); await h.ketik(nama); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000); return h
    }
    const tombolBerteks = (h, teks) => h.js(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&b.textContent.includes(${JSON.stringify(teks)}));b?.click();return !!b})()`)
    const lebar = async h => assert.ok(await h.js('document.documentElement.scrollWidth <= 390'), 'gulir mendatar: ' + await h.js('document.body.innerText.slice(0,80)'))
    const a = await masuk('Ayah'), b = await masuk('Ibu')
    assert.ok(await tombolBerteks(a, 'Tambah bot')); await a.sampai("document.querySelector('#tunggu').textContent.includes('(bot)')"); await lebar(a); await potret(a, 'lobi')
    assert.ok(await tombolBerteks(a, 'Mulai')); await a.sampai("!document.querySelector('#pilih').hidden"); await b.sampai("!document.querySelector('#pilih').hidden")
    await a.klik('#pilih [data-tokoh="5"]'); await b.sampai("document.querySelector('#pilih [data-tokoh=\"5\"]').disabled"); await lebar(b); await potret(b, 'pilih')
    await b.klik('#pilih [data-tokoh="1"]')
    for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 9000)
    await lebar(a)
    const meja = h => h.js('UJI.meja()'), IA = 0, IB = 1
    // taruh satu balok: layar menerima papan yang sama
    await a.klik('#baki button:nth-child(1)'); await a.klik(petak(0, 0))
    const papanA = (await meja(a)).papan; assert.notEqual(papanA, '.'.repeat(80))
    await sampai(() => tv.ronde?.pemain[IA].papan === papanA, 3000, 'layar menerima papan')
    // kartu dan nyawa bertahan setelah HP dimuat ulang
    await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 0, kombo: 0, pusaka: true } })"); await a.sampai("!document.querySelector('#kartu').disabled")
    const sebelum = await meja(a), kartu = await a.js("document.querySelector('#kartu').getAttribute('aria-label')")
    await a.C('Page.reload'); await tidur(300); await a.sampai("!!window.UJI?.siap() && !document.querySelector('#kartu').disabled", 9000)
    assert.deepEqual(await meja(a), sebelum); assert.equal(await a.js("document.querySelector('#kartu').getAttribute('aria-label')"), kartu)
    // puing: nama lawan muncul, diketuk, lawan menerima batu puing
    await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 2, kombo: 0, pusaka: false } })"); await a.sampai("document.querySelector('#sasaran').textContent.includes('puing')"); await potret(a, 'sasaran'); await lebar(a)
    assert.ok(await tombolBerteks(a, 'Ibu')); await b.sampai("UJI.meja().papan.includes('p')", 7000); await sampai(() => tv.ronde.pemain[IB].papan.includes('p'), 3000, 'layar melihat puing')
    // Cetak Biru: pilih tiga bentuk
    for (let i = 0; i < 3; i++) await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 4, kombo: 0, pusaka: false } })")
    await a.sampai("!document.querySelector('#skill').disabled"); await a.klik('#skill'); await a.sampai("!document.querySelector('#biru').hidden"); await lebar(a); await potret(a, 'cetak-biru')
    for (let i = 0; i < 3; i++) await a.klik('#biru [data-bentuk="0"]')
    await a.klik('#biru-pakai'); await a.sampai("JSON.stringify(UJI.meja().tiga) === '[0,0,0]'", 4000)
    // chat
    await a.klik('#chat'); assert.ok(await tombolBerteks(a, 'Ampun!')); await sampai(() => tv.pesan.some(m => m.t === 'chat' && m.i === 4), 3000, 'chat sampai'); assert.equal(await a.js("document.querySelector('#chat').disabled"), true); await potret(a, 'main')
    // HP 2 hilang 6 detik lalu kembali: papannya mengikuti server
    await b.C('Page.navigate', { url: 'about:blank' }); await tidur(6500); await b.C('Page.navigate', { url: alamat }); await b.sampai("!!window.UJI?.siap()", 9000)
    await sampai(() => tv.ruang.orang[IB].ada, 3000, 'kembali tersambung'); await tidur(300); assert.equal((await meja(b)).papan, tv.ronde.pemain[IB].papan)
    // gugur: arwah bergerak, lalu hasil dan main lagi
    await b.js("UJI.atur({ ...UJI.meja(), gugur: true, nyawa: 0 })"); await b.sampai("!document.querySelector('#arwah').hidden"); await b.klik('#arwah [data-arah="kiri"]'); await sampai(() => tv.pesan.some(m => m.t === 'arwah' && m.arah === 'kiri'), 3000, 'arwah'); await lebar(b); await potret(b, 'arwah')
    await a.js("UJI.kirim({ t: 'lapor', l: { meja: { ...UJI.meja(), gugur: true, nyawa: 0 }, garis: 0, kombo: 0, pusaka: false } })")
    await a.sampai("!document.querySelector('#hasil').hidden", 5000); await b.sampai("!document.querySelector('#hasil').hidden", 5000)
    assert.match(await a.js("document.querySelector('#hasil').textContent"), /menang.*candi \d+\/30/s); await lebar(a); await potret(a, 'hasil')
    assert.ok(await tombolBerteks(a, 'Main lagi')); for (const h of [a, b]) await h.sampai("!!window.UJI?.siap() && !UJI.meja().gugur", 9000)
    bersih(a); bersih(b); ws.close()
  },
  async layar() {
    const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
    await tv.sampai("!document.querySelector('#mulai').hidden"); await potret(tv, 'tv-mulai')
    // dibuka dari HP: ada jalan masuk seukuran jari ke halaman gabung; di TV tidak tampil
    assert.equal(await tv.js("document.querySelector('#ke-hp').offsetParent === null && getComputedStyle(document.querySelector('#ke-hp')).display"), 'none')
    const hp = await ch.perangkat(U + '/adu-candi/', { w: 390, h: 844 }); await hp.sampai("!document.querySelector('#mulai').hidden")
    const k = await hp.js("(()=>{const e=document.querySelector('#ke-hp'),b=e.getBoundingClientRect();return [b.height,b.width,b.bottom<=innerHeight,e.getAttribute('href'),getComputedStyle(e).display]})()")
    assert.ok(k[0] >= 44 && k[1] >= 44 && k[2] && k[4] !== 'none', 'tautan ikut dari HP tidak tampil'); assert.equal(k[3], '/adu-candi/gabung'); await potret(hp, 'tv-di-hp'); await hp.tutup()
    await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000)
    const kode = await tv.js("document.querySelector('#kode').textContent")
    assert.match(kode, /^[A-Z]{4}$/); assert.equal(await tv.js('location.pathname'), '/adu-candi/layar/' + kode)
    assert.ok(await tv.js("!!document.querySelector('#qr svg')"), 'tidak ada QR')
    // empat HP tiruan lewat WebSocket, satu bot lewat tombol TV
    const HP = [], tiruan = async nama => {
      const h = { meja: null, ws: new WebSocket(`${U.replace('http', 'ws')}/api/candi/${kode}/ws?jenis=hp&kunci=${crypto.randomUUID()}`) }
      h.ws.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.t === 'aku' && m.meja) h.meja = m.meja }
      await new Promise(r => { h.ws.onopen = r }); h.kirim = m => h.ws.send(JSON.stringify(m)); h.kirim({ t: 'gabung', nama })
      h.lapor = (x = {}, meja = {}) => h.kirim({ t: 'lapor', l: { meja: { ...h.meja, ...meja }, garis: 0, kombo: 0, pusaka: false, ...x } })
      HP.push(h); await tidur(150); return h
    }
    for (const nama of ['Satu', 'Dua', 'Tiga', 'Empat']) await tiruan(nama)
    await tv.sampai("document.querySelectorAll('#daftar li').length === 4")
    await tv.klik('#tambah'); await tv.sampai("document.querySelectorAll('#daftar li').length === 5")
    await tv.klik('#daftar li button'); await tv.sampai("document.querySelectorAll('#daftar li').length === 4"); await tv.klik('#tambah'); await tv.sampai("document.querySelectorAll('#daftar li').length === 5")
    await potret(tv, 'tv-lobi')
    await tv.klik('#mulai-main'); await tv.sampai("!document.querySelector('#karakter').hidden")
    for (const [i, h] of HP.entries()) h.kirim({ t: 'karakter', n: i })
    await potret(tv, 'tv-karakter')
    await tv.sampai("!document.querySelector('#arena').hidden", 8000); await tv.sampai("document.querySelector('#hitung').hidden", 6000)
    assert.equal(await tv.js("document.querySelectorAll('#arena .pemain').length"), 5)
    assert.equal(await tv.js("[...document.querySelectorAll('#arena .tingkat')].filter(e => /^candi \\d+\\/30$/.test(e.textContent)).length"), 5)
    assert.match(await tv.js("document.querySelector('#waktu').textContent"), /^(10:00|9:5\d)$/)
    // semua papan tampak, tidak bertumpuk, tanpa gulir
    const muatPas = async (w, h) => {
      await tv.C('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await tidur(300)
      assert.ok(await tv.js('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), `bergulir di ${w}x${h}`)
      const K = await tv.js("[...document.querySelectorAll('#arena .pemain')].map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom, e.scrollWidth <= e.clientWidth] })")
      for (const [i, a] of K.entries()) {
        assert.ok(a[0] >= 0 && a[1] >= 0 && a[2] <= w && a[3] <= h && a[4], `papan ${i} keluar layar atau isinya meluber di ${w}x${h}: ${a}`)
        for (const b of K.slice(i + 1)) assert.ok(a[2] <= b[0] + 1 || b[2] <= a[0] + 1 || a[3] <= b[1] + 1 || b[3] <= a[1] + 1, `papan bertumpuk di ${w}x${h}`)
      }
      await potret(tv, `tv-arena-${h}`)
    }
    // serangan, kartu, chat
    HP[0].lapor({ garis: 2 }); await tidur(300); HP[0].kirim({ t: 'kirim', ke: 1 })
    await tv.sampai("document.querySelectorAll('#arena .pemain')[1].querySelector('.keadaan').textContent.includes('Puing 2')", 3000)
    HP[2].kirim({ t: 'chat', i: 4 }); await tv.sampai("document.querySelector('#hias').textContent.includes('Ampun!')", 3000)
    HP[2].lapor({ pusaka: true }); await tidur(300); HP[2].kirim({ t: 'kartu', ke: 1 })
    await tv.sampai("/(KE DUA|BATARA KALA)/.test(document.querySelector('#spanduk').textContent)", 3000)
    await muatPas(1280, 720); await muatPas(1920, 1080)
    // arwah berkeliaran di luar papan
    HP[3].lapor({}, { gugur: true, nyawa: 0 }); await tv.sampai("!!document.querySelector('#hias .arwah')", 9000)
    const posisi = () => tv.js("(()=>{const r=document.querySelector('#hias .arwah').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()")
    const awal = await posisi()
    for (const arah of ['bawah', 'bawah', 'kanan', 'kanan', 'atas', 'atas', 'atas', 'kiri', 'bawah']) {
      HP[3].kirim({ t: 'arwah', arah }); await tidur(250); const a = await posisi()
      assert.ok(await tv.js(`[...document.querySelectorAll('#arena .pemain')].every(e => { const b = e.getBoundingClientRect(); return ${a[2]} <= b.left + 1 || ${a[0]} >= b.right - 1 || ${a[3]} <= b.top + 1 || ${a[1]} >= b.bottom - 1 })`), 'arwah masuk ke papan sesudah ' + arah)
    }
    assert.notDeepEqual(await posisi(), awal, 'arwah tidak bergerak'); await potret(tv, 'tv-arwah')
    // tiga orang lagi gugur: bot menang, hasil tampil, main lagi
    for (const h of HP.slice(0, 3)) { h.lapor({}, { gugur: true, nyawa: 0 }); await tidur(100) }
    await tv.sampai("!document.querySelector('#hasil').hidden", 15000)
    assert.equal(await tv.js("document.querySelectorAll('#peringkat li').length"), 5)
    assert.match(await tv.js("document.querySelector('#judul-hasil').textContent"), /Bot menang/)
    assert.ok(await tv.js('document.documentElement.scrollHeight <= innerHeight')); await potret(tv, 'tv-hasil')
    await tv.klik('#lagi'); await tv.sampai("!document.querySelector('#arena').hidden", 8000)
    bersih(tv); for (const h of HP) h.ws.close()
  },
  async animasi() {
    const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
    await tv.sampai("!document.querySelector('#mulai').hidden"); await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000)
    const kode = await tv.js("document.querySelector('#kode').textContent")
    const masuk = async nama => {
      const h = await ch.perangkat(U + '/adu-candi/gabung/' + kode, { w: 390, h: 844, skala: 2 }); await h.sampai('!!window.UJI')
      await h.js("document.querySelector('#nama').focus()"); await h.ketik(nama); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000); return h
    }
    const a = await masuk('Ayah'), b = await masuk('Ibu')
    await tv.sampai("!document.querySelector('#mulai-main').disabled"); await tv.klik('#mulai-main')
    for (const [h, k] of [[a, 0], [b, 2]]) { await h.sampai("!document.querySelector('#pilih').hidden"); await h.klik(`#pilih [data-tokoh="${k}"]`) }
    for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 9000)
    const lapor = (h, x) => h.js(`UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 0, kombo: 0, pusaka: false, ...${JSON.stringify(x)} } })`)
    const adegan = (o, sel = '#adegan') => o.js(`(()=>{const c=document.querySelector('${sel}');return c&&c.offsetParent?c.dataset.nama:null})()`)
    const gambar = (o, sel) => o.js(`document.querySelector('${sel}').toDataURL()`)
    // power up: adegannya tampil di TV lalu hilang
    for (let i = 0; i < 3; i++) await lapor(a, { garis: 4 })
    await a.sampai("!document.querySelector('#skill').disabled"); await a.klik('#skill')
    await tv.sampai("document.querySelector('#adegan').dataset.nama === 'skill-pasukan-jin' && !document.querySelector('#adegan').hidden", 3000)
    const awal = await gambar(tv, '#adegan'); await tidur(600); assert.notEqual(await gambar(tv, '#adegan'), awal, 'adegan tidak bergerak'); await potret(tv, 'adegan-skill')
    await tv.sampai("document.querySelector('#adegan').hidden", 9000)
    // isi kartu dengan batu pusaka sampai dapat Amuk Batara Kala
    const amuk = async (h, korban) => {
      const label = () => h.js("document.querySelector('#kartu').getAttribute('aria-label')")
      for (let i = 0; i < 80 && !/Batara Kala/.test(await label()); i++) {
        if (/^Kartu /.test(await label())) await h.js(`UJI.kirim({ t: 'kartu', ke: ${korban} })`)
        await tidur(120); await lapor(h, { pusaka: true }); await tidur(150)
      }
      assert.match(await label(), /Batara Kala/, 'tidak mendapat kartu kala'); await tidur(7000)   // tunggu akibat kartu sebelumnya selesai
      await h.js("UJI.kirim({ t: 'kartu' })")
    }
    for (let i = 0; i < 3; i++) await lapor(b, { garis: 4 })
    await amuk(a, 1); const t0 = Date.now()
    for (const [o, sel, nama] of [[tv, '#adegan', 'kartu-amuk-batara-kala'], [a, '#adegan-kala', 'hp-kala-pemilik'], [b, '#adegan-kala', 'hp-kala-korban']]) await o.sampai(`document.querySelector('${sel}').dataset.nama === '${nama}' && !!document.querySelector('${sel}').offsetParent`, 2500)
    await tidur(2600); await potret(tv, 'kala-tv'); await potret(a, 'kala-pemilik'); await potret(b, 'kala-korban')
    await tv.sampai("document.querySelector('#adegan').hidden", 6000); for (const h of [a, b]) await h.sampai("document.querySelector('#kala').hidden", 3000)
    assert.ok(Date.now() - t0 > 5500, 'animasi terlalu pendek')
    // gerakan dikurangi: satu bingkai diam dengan keterangan
    for (const o of [tv, a, b]) await o.C('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await amuk(b, 0)
    await a.sampai("!document.querySelector('#kala').hidden", 2500); await tv.sampai("!document.querySelector('#adegan').hidden", 2500)
    const diam = [await gambar(tv, '#adegan'), await gambar(a, '#adegan-kala')]; await tidur(900)
    assert.deepEqual([await gambar(tv, '#adegan'), await gambar(a, '#adegan-kala')], diam, 'masih bergerak')
    assert.match(await a.js("document.querySelector('#ket-kala').textContent"), /Batara Kala/); assert.match(await tv.js("document.querySelector('#adegan').getAttribute('aria-label')"), /Batara Kala/)
    // lembar periksa: semua adegan bisa digambar di tengah dan di akhir
    const N = await tv.js(`(async () => {
      const m = await import('/adu-candi/adegan.js'), data = { pelaku: 0, korban: 1, n: 4, sisa: 372000, target: 30, pemain: [['Ayah', 'bondowoso', 14, 0], ['Ibu', 'gajahmada', 18, 5], ['Kakak Sulung', 'shima', 9, 7], ['Adik', 'arok', 22, 9], ['Nenek', 'jonggrang', 3, 3]].map(([nama, tokoh, candi, rontok]) => ({ nama, tokoh, candi, rontok })) }
      const lembar = document.createElement('div'); lembar.id = 'lembar'; lembar.style.cssText = 'position:fixed;inset:0;z-index:99;background:#fff;display:flex;flex-wrap:wrap;gap:4px;align-content:start'
      for (const nama of m.NAMA_ADEGAN) for (const t of [.45, .9]) { const c = document.createElement('canvas'); m.gambarAdegan(c, nama, data, t); c.style.cssText = nama.startsWith('hp-') ? 'height:170px' : 'width:205px;height:137px'; lembar.append(c) }
      document.body.append(lembar); return m.NAMA_ADEGAN.length })()`)
    assert.equal(N, 15); await potret(tv, 'adegan-lembar')
    bersih(tv); bersih(a); bersih(b)
  },
}

try { await BAGIAN_UJI[BAGIAN](); console.log(`lolos  ${BAGIAN}`) } catch (e) { console.log(`GAGAL  ${BAGIAN}\n`, e.message); process.exitCode = 1 } finally { await ch.tutup() }

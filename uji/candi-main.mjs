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

// lewati panduan tombol: tiap HP menekan Paham
const paham = async (...H) => { for (const h of H) { await h.sampai("!document.querySelector('#panduan').hidden", 5000); await h.klik('#paham') } }
// TV baru dengan ruang baru, dan cara memasukkan HP ke ruang itu
const ruang = async () => {
  const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
  await tv.sampai("!document.querySelector('#mulai').hidden"); await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000)
  const kode = await tv.js("document.querySelector('#kode').textContent")
  const masuk = async nama => {
    const h = await ch.perangkat(U + '/adu-candi/gabung/' + kode, { w: 390, h: 844 }); await h.sampai('!!window.UJI')
    await h.js("document.querySelector('#nama').focus()"); await h.ketik(nama); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000); return h
  }
  return { tv, kode, masuk }
}
const mulaiRonde = async (tv, a, b) => {
  await tv.sampai("!document.querySelector('#mulai-main').disabled"); await tv.klik('#mulai-main')
  for (const [h, k] of [[a, 0], [b, 2]]) { await h.sampai("!document.querySelector('#pilih').hidden"); await h.klik(`#pilih [data-tokoh="${k}"]`) }
  await paham(a, b)
  for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 12000)
}
const BAGIAN_UJI = {
  // timer ronde di dasar HP, masa aman sesudah diserang, dan bunyi saat gugur
  async jam() {
    const { tv, masuk } = await ruang(), a = await masuk('Ayah'), b = await masuk('Ibu')
    await tv.klik('h1')   // TV perlu satu klik supaya boleh bersuara
    await mulaiRonde(tv, a, b)
    await a.sampai("document.querySelector('#main .jam b').textContent !== '' && !document.querySelector('#main .jam').hidden", 5000)
    assert.match(await a.js("document.querySelector('#main .jam b').textContent"), /^(10:00|9:5\d)$/)
    const [, , , t, , y] = await tengah(a, '#main .jam'), tinggi = await a.js('innerHeight')
    assert.ok(y + t <= tinggi && y > tinggi * .8, `timer tidak di dasar layar: ${y} + ${t} dari ${tinggi}`); assert.ok(await a.js('document.documentElement.scrollHeight <= innerHeight'), 'halaman jadi bisa digulir')
    await potret(a, 'jam-biasa')
    for (const [tingkat, gerak] of [['genting', 'kedip'], ['akhir', 'getar-jam']]) assert.match(await a.js(`(()=>{const e=document.querySelector('#main .jam');e.dataset.tingkat='${tingkat}';return getComputedStyle(e).animationName})()`), new RegExp(gerak))
    await potret(a, 'jam-akhir')
    // serangan pertama memberi korban masa aman: tombol Serang penyerang tidak bisa dipakai
    await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 2, kombo: 0, pusaka: false } })")
    await a.sampai("!!document.querySelector('#sasaran button:not(:disabled)')", 4000); await a.klik('#sasaran button')
    await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 2, kombo: 0, pusaka: false } })")
    await a.sampai("document.querySelector('#sasaran button')?.disabled", 4000)
    assert.match(await a.js("document.querySelector('#sasaran button').textContent"), /Lawan aman (30|2\d) detik/); await potret(a, 'jam-aman')
    // gugur: berbunyi di HP pemiliknya dan di TV
    await b.js("UJI.atur({ ...UJI.meja(), papan: 'a'.repeat(40) + '.'.repeat(40), gugur: true, nyawa: 0 })")
    const punya = o => o.sampai("(async () => (await import('/adu-candi/suara.js')).suara.uji.riwayat.includes('gugur'))()", 4000)
    await punya(b); await punya(tv); await b.sampai("!document.querySelector('#hasil').hidden || !document.querySelector('#arwah').hidden", 5000)
    bersih(tv); bersih(a); bersih(b)
  },
  // Tukar Sukmo: tawaran 5 detik, bawaannya Tidak, sekali per ronde
  async sukma() {
    const { tv, masuk } = await ruang(), a = await masuk('Ayah'), b = await masuk('Ibu')
    await mulaiRonde(tv, a, b)
    const lapor = (h, garis) => h.js(`UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: ${garis}, kombo: 0, pusaka: false } })`)
    const gugur = h => h.js("UJI.atur({ ...UJI.meja(), papan: 'a'.repeat(40) + '.'.repeat(40), gugur: true, nyawa: 0 })")
    const buka = "!document.querySelector('#sukma').hidden"
    await lapor(a, 12); await tidur(300); await gugur(a); await a.sampai(buka, 3000)
    assert.match(await a.js("document.querySelector('#ket-sukma').textContent"), /2 candi.*1 nyawa/); assert.equal(await a.js('document.activeElement.id'), 'sukma-tidak')
    assert.match(await a.js("document.querySelector('#sisa-sukma').textContent"), /[345] detik/); await potret(a, 'sukma')
    const [, , lebarYa, tinggiYa] = await tengah(a, '#sukma-ya'); assert.ok(lebarYa >= 44 && tinggiYa >= 44); assert.ok(await a.js('document.documentElement.scrollWidth <= 390'))
    await a.klik('#sukma-ya'); await a.sampai("!document.querySelector('#main').hidden && document.querySelector('#sukma').hidden", 3000)
    assert.equal(await a.js('UJI.meja().nyawa'), 1); assert.equal(await a.js("[...UJI.meja().papan].filter(c => c !== '.').length"), 20); assert.equal(await a.js("document.querySelectorAll('#deret canvas').length"), 1)
    assert.match(await a.js("document.querySelector('#adegan-hp').innerText"), /Tukar Sukmo/); await potret(a, 'sukma-hidup')
    // kedua kalinya tidak ditawarkan: langsung jadi arwah, ronde usai karena tinggal satu
    await lapor(a, 18); await tidur(300); await gugur(a); await tv.sampai("!document.querySelector('#hasil').hidden", 6000); assert.equal(await a.js("document.querySelector('#sukma').hidden"), true)
    // diam 5 detik berarti Tidak
    await tv.klik('#lagi'); for (const h of [a, b]) await h.sampai("!!window.UJI?.siap() && !UJI.meja().gugur", 12000)
    await lapor(b, 12); await tidur(300); const t0 = Date.now(); await gugur(b); await b.sampai(buka, 3000)
    await b.sampai("document.querySelector('#sukma').hidden", 9000); assert.ok(Date.now() - t0 > 4500 && Date.now() - t0 < 7500, 'lama tawaran ' + (Date.now() - t0))
    await tv.sampai("!document.querySelector('#hasil').hidden", 4000); bersih(tv); bersih(a); bersih(b)
  },
  // beranda: panduan, kartu kotak di kiri, cuplikan video, hitung mundur OK, papan ketik, HP, dan gerakan dikurangi
  async menu() {
    const kartu = n => '#beranda [data-a="game"][data-v="' + n + '"]', ok = '#beranda [data-a="ok"]'
    const buka = async (o = {}) => { const t = await ch.perangkat(U + '/', { w: 1280, h: 720, hp: false, ...o }); await t.sampai("!!document.querySelector('#beranda .rak-game') && !document.querySelector('#beranda').hidden", 8000); return t }
    const nama = t => t.js("document.querySelector('#beranda h2').textContent"), ditekan = t => t.js("[...document.querySelectorAll('#beranda [data-a=game]')].map(b=>b.getAttribute('aria-pressed')).join()")
    const adegan = t => t.js("document.querySelector('#beranda .adegan').textContent"), video = t => t.js("(()=>{const v=document.querySelector('#beranda video');return {src:v.getAttribute('src')??'',jeda:v.paused,t:v.currentTime,lebar:v.videoWidth,lama:v.duration}})()")
    const putar = t => t.sampai("(()=>{const v=document.querySelector('#beranda video');return !v.paused&&v.currentTime>0.3&&v.videoWidth===1280})()", 10000)
    const terbuka = t => t.js("document.querySelector('#panduan').open")

    // panduan muncul setiap dibuka, sampai saklar "Jangan tampilkan lagi" dinyalakan
    const p = await buka({ panduan: true })
    await p.sampai("document.querySelector('#panduan').open", 3000); assert.match(await p.js("document.querySelector('#panduan').textContent"), /Cara memakai/); await potret(p, 'home-panduan')
    assert.equal((await video(p)).jeda, true, 'cuplikan menunggu panduan ditutup'); await p.klik('#panduan form button'); await putar(p)
    await p.js('location.reload()'); await tidur(500); await p.sampai("document.querySelector('#panduan')?.open", 8000)
    await p.klik('#panduan-jangan'); await p.tombol('Escape'); await p.js('location.reload()'); await tidur(500); await p.sampai("!!document.querySelector('#beranda .rak-game')", 8000); await tidur(300)
    assert.equal(await terbuka(p), false, 'panduan tidak diingat'); await p.klik('#beranda [data-a="panduan"]'); assert.equal(await terbuka(p), true); assert.equal(await p.js("document.querySelector('#panduan-jangan').checked"), true); await p.tombol('Escape'); bersih(p)

    // kartu kotak berurutan di kiri, dari atas ke bawah
    const tv = await buka(); await putar(tv)
    const k = await tv.js("[...document.querySelectorAll('#beranda [data-a=game]')].map(b=>{const r=b.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height,b:r.bottom}})")
    assert.equal(k.length, 3); for (const [i, c] of k.entries()) { assert.ok(Math.abs(c.w - c.h) < 1 && c.w >= 90, 'bukan kotak: ' + JSON.stringify(c)); assert.ok(c.x < 1280 * .1 && c.b <= 720, 'tidak di kiri atau terpotong'); if (i) assert.ok(c.y > k[i - 1].b, 'tidak berurutan ke bawah') }
    assert.ok(k[0].y >= await tv.js("document.querySelector('#beranda header').getBoundingClientRect().bottom"), 'kartu menimpa judul')
    assert.equal(await nama(tv), 'Ular Tangga Nusantara'); assert.equal(await ditekan(tv), 'true,false,false'); assert.ok(Math.abs((await video(tv)).lama - 10) < .2, 'cuplikan bukan 10 detik'); await potret(tv, 'home-ular')
    // adegan bisa diloncati, teksnya mengikuti; jeda menghentikan video
    await tv.klik('#beranda [data-a="putar"]'); assert.equal((await video(tv)).jeda, true); const s = (await video(tv)).t; await tidur(400); assert.equal((await video(tv)).t, s)
    await tv.klik('#beranda [data-a="adegan"][data-v="3"]'); await tv.sampai("document.querySelector('#beranda .adegan').textContent === 'Kartu serang membuat lawan mundur'", 3000); assert.ok(Math.abs((await video(tv)).t - 7.5) < .2)
    await tv.klik('#beranda [data-a="putar"]'); await putar(tv)
    // pindah saluran: nama, teks, dan videonya berganti
    const lama = (await video(tv)).src; await tv.klik(kartu(1)); assert.equal(await nama(tv), 'Adu Candi'); assert.equal(await adegan(tv), 'Seret balok di HP, hapus garisnya'); await putar(tv); assert.notEqual((await video(tv)).src, lama); assert.equal(await ditekan(tv), 'false,true,false'); await potret(tv, 'home-candi')
    await tv.klik(kartu(2)); assert.equal(await nama(tv), 'Perang Petasan'); assert.equal(await tv.js("document.querySelector('" + ok + "').disabled"), false); await putar(tv); await potret(tv, 'home-petasan')
    // papan ketik: angka dan panah, fokus ikut kartu dan terlihat
    await tv.tombol('1', 'Digit1'); assert.equal(await nama(tv), 'Ular Tangga Nusantara'); await tv.tombol('ArrowDown'); assert.equal(await nama(tv), 'Adu Candi')
    await tv.js("document.querySelector('" + kartu(1) + "').focus()"); await tv.tombol('ArrowUp'); assert.equal(await tv.js('document.activeElement.dataset.v'), '0'); assert.notEqual(await tv.js('getComputedStyle(document.activeElement).outlineStyle'), 'none', 'fokus tidak tampak')
    assert.match(await tv.js("document.querySelector('#beranda [data-a=musik]').textContent"), /musik/)
    // OK: hitung mundur, bisa dibatalkan
    await tv.klik(kartu(1)); await tv.klik(ok); await tv.sampai("!document.querySelector('#beranda .hitung').hidden", 2000); assert.match(await tv.js("document.querySelector('#beranda .hitung').textContent"), /Membuat ruang Adu Candi/); assert.equal((await video(tv)).jeda, true); await potret(tv, 'home-hitung')
    await tv.tombol('Escape'); assert.equal(await tv.js("document.querySelector('#beranda .hitung').hidden"), true); await tidur(3600); assert.equal(await tv.js('location.pathname'), '/', 'batal tetapi ruang dibuat')
    await tv.klik(ok); await tv.sampai("/^\\/adu-candi\\/layar\\/[A-Z]{4}$/.test(location.pathname) && !!document.querySelector('#lobi') && !document.querySelector('#lobi').hidden", 10000)
    await tv.sampai("!document.querySelector('#tambah').disabled", 5000); const kode = await tv.js("document.querySelector('#kode').textContent")
    await tv.js('history.back()'); await tv.sampai("location.pathname === '/' && !!document.querySelector('" + ok + ":not([disabled])') && document.querySelector('#beranda .hitung').hidden", 8000)
    // layar kedua menampilkan ruang itu lewat kodenya
    const dua = await buka(); await dua.klik(kartu(1)); await dua.klik('#beranda [data-a="lain"]'); await potret(dua, 'home-lain'); await dua.js("document.querySelector('#lain-kode').value = '" + kode + "'"); await dua.klik('#lain-isi button.tbl.emas')
    await dua.sampai("location.pathname === '/adu-candi/layar/" + kode + "' && !!document.querySelector('#lobi') && !document.querySelector('#lobi').hidden", 8000)
    // Ular Tangga: ruang tunggunya tetap seperti semula, beranda hilang
    const ular = await buka(); await ular.klik(ok); await ular.sampai("/^\\/layar\\/[A-Z]{4}$/.test(location.pathname) && !!document.querySelector('.kode')", 10000); assert.equal(await ular.js("document.querySelector('#beranda').hidden"), true); assert.equal(await ular.js("document.querySelector('#beranda video').paused"), true); await potret(ular, 'home-lobi-ular')
    // HP tegak dan miring: tanpa gulir mendatar, kartu kotak, tidak saling menimpa
    for (const [w, h] of [[390, 844], [360, 640], [844, 390], [1024, 768]]) {
      const hp = await buka({ w, h, hp: w < 900 }); await tidur(900)
      const u = await hp.js("(()=>{const q=s=>[...document.querySelectorAll('#beranda '+s)].map(e=>e.getBoundingClientRect()),K=q('[data-a=game]'),kena=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1,[hd]=q('header'),[info]=q('.info'),[o]=q('.ok');return {lebar:document.querySelector('#beranda').scrollWidth,kotak:K.every(k=>Math.abs(k.width-k.height)<1&&k.width>=44),kiri:K[0].left,timpa:K.some(k=>kena(k,hd)||kena(k,info)||kena(k,o))||kena(info,o)||kena(info,hd)}})()")
      assert.ok(u.lebar <= w, w + ' gulir mendatar ' + u.lebar); if (w !== 360) assert.ok(await hp.js("document.querySelector('#beranda').scrollHeight") <= h, w + 'x' + h + ' harus digulir'); assert.ok(u.kotak && u.kiri < w * .12, w + ' kartu: ' + JSON.stringify(u)); assert.equal(u.timpa, false, w + 'x' + h + ' saling menimpa'); await potret(hp, 'home-' + w + 'x' + h); bersih(hp)
    }
    // gerakan dikurangi: cuplikan diam sampai diminta
    const tenang = await buka({ siap: o => o.C('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }) }); await tidur(1500)
    assert.equal((await video(tenang)).jeda, true); await tenang.klik('#beranda [data-a="putar"]'); await putar(tenang)
    bersih(tv); bersih(dua); bersih(ular); bersih(tenang)
  },
  // balok yang diseret mengikuti jari, menempel di tempat yang muat, dan tidak lepas saat ada serangan
  async geser() {
    const hp = await ch.perangkat(U + '/adu-candi/gabung?latihan', { w: 390, h: 844 })
    await hp.sampai("document.querySelectorAll('#baki button').length === 3 && !!window.UJI", 8000)
    await hp.js("UJI.atur({ ...UJI.meja(), papan: '.'.repeat(80), tiga: [0, 0, 0] })")   // balok satu petak, ukurannya pasti
    const [bx, by] = await tengah(hp, '#baki [data-slot="0"]'), [, , lebar, , px, py] = await tengah(hp, '#papan'), sisi = lebar / 10
    const bayang = () => hp.js("(()=>{const e=document.querySelector('#bayang');if(e.hidden)return null;const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]})()")
    const dekat = (a, b, pesan) => assert.ok(a && Math.abs(a[0] - b[0]) < 2 && Math.abs(a[1] - b[1]) < 2, pesan + ': bayang di ' + a + ', harusnya ' + b)
    const ke = async (x, y) => { await tetikus(hp, 'mouseMoved', x, y); await tidur(30) }
    const jariUntuk = (x, y) => [px + (x + .5) * sisi, py + (y + 2) * sisi]   // bayang satu petak berada satu petak di atas jari
    const terisi = () => hp.js("[...UJI.meja().papan].flatMap((c, i) => c === '.' ? [] : [i]).join()")
    await tetikus(hp, 'mousePressed', bx, by)
    await ke(200, 90); dekat(await bayang(), [200 - sisi / 2, 90 - 2 * sisi], 'di luar papan harus ikut jari')
    await ke(...jariUntuk(3, 2)); await ke(jariUntuk(3, 2)[0] + sisi * .3, jariUntuk(3, 2)[1] - sisi * .2); dekat(await bayang(), [px + 3 * sisi, py + 2 * sisi], 'harus menempel di petak')
    await potret(hp, 'geser-tempel')
    await ke(px - .3 * sisi, jariUntuk(0, 4)[1]); dekat(await bayang(), [px, py + 4 * sisi], 'sedikit di luar tepi harus menempel ke tepi')
    await hp.js("UJI.atur({ ...UJI.meja() })"); await ke(...jariUntuk(5, 1)); dekat(await bayang(), [px + 5 * sisi, py + sisi], 'papan berubah tidak boleh melepas seretan')
    await ke(bx, by); await tetikus(hp, 'mouseReleased', bx, by); assert.equal(await terisi(), '', 'dilepas di atas baki tidak boleh menaruh')
    await tetikus(hp, 'mousePressed', bx, by); await ke(...jariUntuk(3, 2)); await tetikus(hp, 'mouseReleased', ...jariUntuk(3, 2))
    assert.equal(await terisi(), '23'); assert.equal(await bayang(), null)
    // jari sudah turun ke area baki tetapi baloknya masih di papan: tetap menempel
    await tetikus(hp, 'mousePressed', ...(await tengah(hp, '#baki [data-slot="1"]')).slice(0, 2)); await ke(...jariUntuk(6, 7))
    assert.ok(await hp.js(`${jariUntuk(6, 7)[1]} > document.querySelector('#baki').getBoundingClientRect().top`), 'uji ini perlu jari di area baki')
    dekat(await bayang(), [px + 6 * sisi, py + 7 * sisi], 'baris terbawah harus menempel'); await tetikus(hp, 'mouseReleased', ...jariUntuk(6, 7))
    assert.equal(await terisi(), '23,76'); bersih(hp)
  },
  // di HP: adegan tanpa menghalangi permainan, getar dan guncang saat kena, notif saat waktu habis dan candi naik
  async kejadian() {
    const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
    await tv.sampai("!document.querySelector('#mulai').hidden"); await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000)
    const kode = await tv.js("document.querySelector('#kode').textContent")
    const masuk = async nama => {
      const h = await ch.perangkat(U + '/adu-candi/gabung/' + kode, { w: 390, h: 844, awal: 'window.getaran=[]; navigator.vibrate=p=>{getaran.push(p);return true}' }); await h.sampai('!!window.UJI')
      await h.js("document.querySelector('#nama').focus()"); await h.ketik(nama); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000); return h
    }
    const a = await masuk('Ayah'), b = await masuk('Ibu')
    await tv.sampai("!document.querySelector('#mulai-main').disabled"); await tv.klik('#mulai-main')
    for (const [h, k] of [[a, 0], [b, 2]]) { await h.sampai("!document.querySelector('#pilih').hidden"); await h.klik(`#pilih [data-tokoh="${k}"]`) }
    await paham(a, b)
    for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 9000)
    const lapor = (h, x) => h.js(`UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 0, kombo: 0, pusaka: false, ...${JSON.stringify(x)} } })`)
    const spanduk = h => h.js("(()=>{const k=document.querySelector('#adegan-hp');return k&&k.offsetParent?k.innerText.replace(/\\n/g,' | '):''})()")
    const getaran = h => h.js('getaran.length'), kosongkan = async () => { for (const h of [a, b]) await h.js('getaran.length=0') }
    // candi naik: notif dan getar hanya untuk pemiliknya
    await kosongkan(); await lapor(a, { garis: 1 }); await a.sampai("document.querySelector('#adegan-hp')?.offsetParent && /Candi \\+1/.test(document.querySelector('#adegan-hp').innerText)", 3000)
    assert.equal(await getaran(a), 1); assert.equal(await spanduk(b), ''); assert.equal(await getaran(b), 0); await potret(a, 'hp-notif-candi')
    // spanduk tidak menerima sentuhan dan tidak menutup waktu, papan, atau tombol
    const letak = await a.js("(()=>{const k=document.querySelector('#adegan-hp');return [getComputedStyle(k).pointerEvents, k.getBoundingClientRect().bottom, document.querySelector('.waktu').getBoundingClientRect().top, document.documentElement.scrollWidth]})()")
    assert.equal(letak[0], 'none'); assert.ok(letak[1] <= letak[2], 'menutup bilah waktu: ' + letak); assert.ok(letak[3] <= 390)
    await a.sampai("document.querySelector('#adegan-hp').hidden", 5000)
    // waktu habis: notif dan getar, balok tetap ditaruh
    await kosongkan(); await b.js('UJI.habiskan()'); await b.sampai("/Waktu habis/.test(document.querySelector('#adegan-hp').innerText)", 2000); assert.equal(await getaran(b), 1); await potret(b, 'hp-waktu-habis')
    await b.sampai("document.querySelector('#adegan-hp').hidden", 5000)
    // serangan puing: korban melihat adegan, layar berguncang dan bergetar
    await lapor(a, { garis: 2 }); await a.sampai("document.querySelector('#sasaran').textContent.includes('puing')"); await kosongkan()
    await a.js("[...document.querySelectorAll('#sasaran button')].find(x=>x.textContent === 'Serang').click()")
    await b.sampai("/puing/.test(document.querySelector('#info').textContent) && /masuk|mengirim/.test(document.querySelector('#info').textContent)", 6000); assert.deepEqual(await b.js("[document.querySelector('#sorot').hidden, document.querySelector('#adegan-hp').hidden, document.querySelector('#info').getBoundingClientRect().top >= document.querySelector('#papan').getBoundingClientRect().bottom]"), [true, true, true], 'puing cukup teks di bawah papan')
    assert.ok(await b.js("document.querySelector('#main').classList.contains('guncang')")); assert.ok(await getaran(b) >= 1); assert.equal(await a.js("document.querySelector('#main').classList.contains('guncang')"), false); await tidur(500); await potret(b, 'hp-kena-puing')
    // power up lawan: tampil di kedua HP, yang tidak terkena tidak berguncang
    for (let i = 0; i < 3; i++) await lapor(a, { garis: 4 })
    await a.sampai("!document.querySelector('#skill').disabled"); await tidur(2500); await b.js("document.querySelector('#main').classList.remove('guncang'); getaran.length=0")
    await a.klik('#skill')
    for (const h of [a, b]) await h.sampai("document.querySelector('#adegan-mini').dataset.nama === 'skill-pasukan-jin' && !!document.querySelector('#adegan-hp').offsetParent", 3000)
    assert.equal(await b.js("document.querySelector('#main').classList.contains('guncang')"), false); await potret(b, 'hp-adegan-skill')
    // gerakan dikurangi: tidak berguncang
    await b.C('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    assert.equal(await b.js("(()=>{const m=document.querySelector('#main');m.classList.add('guncang');return getComputedStyle(m).animationName})()"), 'none')
    // ronde selesai: getar, dan pemenang diberi tahu
    await kosongkan(); await b.js("UJI.atur({ ...UJI.meja(), gugur: true, nyawa: 0 })")
    await a.sampai("!document.querySelector('#hasil').hidden", 6000); assert.match(await a.js("document.querySelector('#judul-hasil').textContent"), /Kamu menang/); assert.ok(await getaran(a) >= 1)
    bersih(tv); bersih(a); bersih(b)
  },
  // arwah: tombol panah bergambar, menembus papan, dan tampil di HP pemilik papan tanpa menghalangi
  async hantu() {
    const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
    await tv.sampai("!document.querySelector('#mulai').hidden"); await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000)
    const kode = await tv.js("document.querySelector('#kode').textContent")
    const masuk = async nama => {
      const h = await ch.perangkat(U + '/adu-candi/gabung/' + kode, { w: 390, h: 844 }); await h.sampai('!!window.UJI')
      await h.js("document.querySelector('#nama').focus()"); await h.ketik(nama); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000); return h
    }
    const a = await masuk('Ayah'), b = await masuk('Ibu'); await tv.sampai("!document.querySelector('#tambah').disabled"); await tv.klik('#tambah')
    await tv.sampai("!document.querySelector('#mulai-main').disabled"); await tv.klik('#mulai-main')
    for (const [h, k] of [[a, 0], [b, 2]]) { await h.sampai("!document.querySelector('#pilih').hidden"); await h.klik(`#pilih [data-tokoh="${k}"]`) }
    await paham(a, b)
    for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 12000)
    await b.js("UJI.atur({ ...UJI.meja(), gugur: true, nyawa: 0 })"); await b.sampai("!document.querySelector('#arwah').hidden")
    const tombol = await b.js("[...document.querySelectorAll('#arwah [data-arah]')].map(x=>{const r=x.getBoundingClientRect();return [x.getAttribute('aria-label'),!!x.querySelector('canvas'),x.textContent.trim(),r.width>=44&&r.height>=44]})")
    assert.deepEqual(tombol, ['Atas', 'Kiri', 'Bawah', 'Kanan'].map(n => [n, true, '', true])); await potret(b, 'hantu-tombol')
    // arahkan arwah ke papan Ayah (panel pertama); di layar ia melintas di atas papan
    await tv.sampai("!!document.querySelector('.arwah')", 4000)
    const letakX = () => tv.js("parseFloat(document.querySelector('.arwah').style.left)"), [kx, ky] = await tengah(b, '#arwah [data-arah=kiri]')
    const jari = (type, touchPoints) => b.C('Input.dispatchTouchEvent', { type, touchPoints })
    const x0 = await letakX(); await jari('touchStart', [{ x: kx, y: ky }]); await jari('touchEnd', []); await tidur(500); const x1 = await letakX(); assert.equal(x0 - x1, 36, 'ketuk sekali harus satu langkah')
    await jari('touchStart', [{ x: kx, y: ky }]); await tidur(900); const x2 = await letakX(); assert.ok(x1 - x2 >= 36 * 4, 'ditahan harus bergerak terus, baru ' + (x1 - x2))
    await jari('touchEnd', []); await tidur(400); const x3 = await letakX(); await tidur(500); assert.equal(await letakX(), x3, 'dilepas harus berhenti')
    const selisih = () => tv.js("(()=>{const g=document.querySelector('.arwah'),p=document.querySelector('.pemain canvas[aria-label=\"Papan Ayah\"]'),h=document.querySelector('#hias').getBoundingClientRect(),s=h.width/document.querySelector('#hias').offsetWidth,b=p.getBoundingClientRect();return [(b.x+b.width/2-h.x)/s-(parseFloat(g.style.left)+18),(b.y+b.height/2-h.y)/s-(parseFloat(g.style.top)+19)]})()")
    for (let i = 0; i < 40; i++) {
      const [dx, dy] = await selisih(); if (Math.abs(dx) <= 19 && Math.abs(dy) <= 19) break
      await b.klik(`#arwah [data-arah="${Math.abs(dx) > 19 ? (dx < 0 ? 'kiri' : 'kanan') : (dy < 0 ? 'atas' : 'bawah')}"]`); await tidur(60)
    }
    assert.ok((await selisih()).every(v => Math.abs(v) <= 19), 'arwah tidak bisa menembus papan: ' + await selisih())
    await a.sampai("!!document.querySelector('#hantu') && !!document.querySelector('#hantu').offsetParent", 2000); await potret(a, 'hantu-lewat'); await potret(tv, 'hantu-tv')
    const h = await a.js("(()=>{const g=document.querySelector('#hantu'),b=g.getBoundingClientRect(),p=document.querySelector('#papan').getBoundingClientRect();return [getComputedStyle(g).pointerEvents, Number(getComputedStyle(g).opacity), b.x+b.width/2>p.x&&b.x+b.width/2<p.right&&b.y+b.height/2>p.y&&b.y+b.height/2<p.bottom, g.textContent]})()")
    assert.equal(h[0], 'none'); assert.ok(h[1] < 1); assert.ok(h[2], 'arwah di luar papan HP'); assert.match(h[3], /Ibu/)
    // permainan jalan terus: ketuk petak tepat di bawah arwah tetap menaruh balok
    const sebelum = await a.js('UJI.meja().papan'); await a.klik('#baki button:not(:disabled)'); await a.klik(petak(3, 2)); assert.notEqual(await a.js('UJI.meja().papan'), sebelum, 'arwah menghalangi')
    await a.sampai("document.querySelector('#hantu').hidden", 6000)   // diam di papan pun hilang sendiri
    bersih(tv); bersih(a); bersih(b)
  },
  // balok panjang tetap di dalam kotak bakinya, di HP tinggi maupun pendek
  async baki() {
    for (const h of [844, 700]) {
      const o = await ch.perangkat(U + '/adu-candi/hp.html?latihan', { w: 390, h }); await o.sampai('!!window.UJI')
      for (const tiga of [[8, 7, 6], [5, 24, 14]]) {
        await o.js(`UJI.atur({ ...UJI.meja(), tiga: ${JSON.stringify(tiga)} })`)
        const luar = await o.js("[...document.querySelectorAll('#baki button')].map(b=>{const k=b.getBoundingClientRect(),c=b.querySelector('canvas').getBoundingClientRect();return [Math.round(k.width),Math.round(k.height),Math.round(c.width),Math.round(c.height),c.left>=k.left&&c.right<=k.right&&c.top>=k.top&&c.bottom<=k.bottom]})")
        assert.ok(luar.every(x => x[4]), `tinggi ${h}, balok ${tiga} keluar kotak: ${JSON.stringify(luar)}`); if (tiga[0] === 8) await potret(o, 'baki-' + h)
      }
      bersih(o)
    }
  },
  // dua mode: tombol berukuran sama, bot bergambar robot, Mulai berwarna sendiri, waktu dan nyawa mengikuti mode
  async mode() {
    const { tv, masuk } = await ruang()
    const a = await masuk('Ayah'), b = await masuk('Ibu')
    const tombol = () => tv.js("[...document.querySelectorAll('#lobi .kontrol button')].map(x=>{const r=x.getBoundingClientRect(),s=getComputedStyle(x);return {teks:x.textContent.trim(),w:Math.round(r.width),h:Math.round(r.height),warna:s.backgroundColor,gambar:!!x.querySelector('canvas'),muat:x.scrollWidth<=x.clientWidth}})")
    await tv.sampai("!document.querySelector('#mulai-main').disabled")
    const T = await tombol()
    assert.deepEqual(T.map(t => t.teks), ['Mode Santai', 'Mode Gelut', 'Tambah bot', 'Mulai'])
    assert.ok(T.every(t => t.w === T[0].w && t.h === T[0].h), 'ukuran tombol tidak sama: ' + JSON.stringify(T))
    assert.ok(T[0].w >= 250 && T[0].h >= 64 && T.every(t => t.muat), 'tombol kurang besar: ' + JSON.stringify(T))
    assert.equal(T[2].gambar, true, 'Tambah bot tanpa gambar robot'); assert.ok(T.filter(t => t.warna === T[3].warna).length === 1, 'warna Mulai tidak berbeda: ' + T.map(t => t.warna))
    assert.equal(await tv.js("document.querySelector('#cepat')"), null)
    assert.match(await tv.js("document.querySelector('#ket-mode').textContent"), /30 detik.*5 nyawa.*langsung/)
    await potret(tv, 'mode-tv')
    await a.sampai("!!document.querySelector('#atur [data-id=gelut]')")
    assert.deepEqual(await a.js("[...document.querySelectorAll('#atur button')].map(x=>x.textContent.trim())"), ['Mode Santai', 'Mode Gelut', 'Tambah bot', 'Mulai'])
    assert.equal(await a.js("!!document.querySelector('#atur [data-id=bot] canvas')"), true)
    await a.klik('#atur [data-id=gelut]'); await tv.sampai("document.querySelector('[data-mode=gelut]').getAttribute('aria-pressed') === 'true'", 3000)
    assert.match(await tv.js("document.querySelector('#ket-mode').textContent"), /20 detik.*3 nyawa/); assert.match(await b.js("document.querySelector('#ket-tunggu').textContent"), /Mode Gelut/)
    await potret(a, 'mode-hp')
    await mulaiRonde(tv, a, b); await tidur(600)
    const jam = () => a.js("[parseInt(document.querySelector('#sisa').textContent.match(/\\d+/)[0]), parseFloat(document.querySelector('.waktu i').style.width)]")
    const [detik, lebar] = await jam(); assert.ok(detik > 10 && detik <= 20, 'gelut: ' + detik + ' detik'); assert.ok(lebar <= 100, 'bilah melewati batas: ' + lebar)
    assert.equal(await a.js("document.querySelectorAll('#nyawa canvas').length"), 3)
    assert.equal(await a.js("document.querySelectorAll('#deret canvas').length"), 1)
    await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 18, kombo: 0, pusaka: false } })")
    await a.sampai("document.querySelectorAll('#deret canvas').length === 2", 4000)
    assert.equal(await tv.js("document.querySelectorAll('#arena .pemain .menara')[0].children.length"), 2)
    const samar = sel => a.js(`(()=>{const e=document.querySelector('${sel}'),s=getComputedStyle(e);return [e.querySelectorAll('canvas').length, Number(s.opacity)>.15&&Number(s.opacity)<.6, !!e.offsetParent]})()`)
    assert.deepEqual(await samar('#deret'), [2, true, true]); await a.sampai("!!document.querySelector('#deret-kabar').offsetParent", 2000); assert.deepEqual(await samar('#deret-kabar'), [2, true, true])
    await potret(a, 'deret-hp'); await a.sampai("document.querySelector('#adegan-hp').hidden", 5000); await potret(a, 'deret-header')
    bersih(tv); bersih(a); bersih(b)
  },
  // power up dan kartu bergoyang saat bisa dipakai; setelah dipakai power up menunggu 20 detik
  async tombol() {
    const { tv, masuk } = await ruang()
    const a = await masuk('Ayah'), b = await masuk('Ibu'); await mulaiRonde(tv, a, b)
    const gerak = () => a.js("['#skill','#kartu'].map(s=>getComputedStyle(document.querySelector(s)).animationName)")
    const skill = () => a.js("[document.querySelector('#skill').disabled, document.querySelector('#skill small').textContent]")
    const lapor = x => a.js(`UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 0, kombo: 0, pusaka: false, ...${JSON.stringify(x)} } })`)
    assert.deepEqual(await gerak(), ['none', 'none'], 'belum bisa dipakai: diam')
    for (let i = 0; i < 3; i++) await lapor({ garis: 4 }); await lapor({ pusaka: true })
    await a.sampai("!document.querySelector('#skill').disabled && !document.querySelector('#kartu').disabled", 4000)
    assert.ok((await gerak()).every(n => n !== 'none'), 'tombol siap harus bergoyang: ' + await gerak())
    const y = () => a.js("document.querySelector('#skill').getBoundingClientRect().y"), P = []
    for (let i = 0; i < 16; i++) { P.push(await y()); await tidur(90) }
    assert.ok(Math.max(...P) - Math.min(...P) >= 3, 'tidak naik turun: ' + P); await potret(a, 'tombol-siap')
    await a.C('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    assert.deepEqual(await gerak(), ['none', 'none'], 'gerakan dikurangi: diam'); await a.C('Emulation.setEmulatedMedia', { features: [] })
    await a.klik('#skill'); await a.sampai("document.querySelector('#skill').disabled", 4000)
    for (let i = 0; i < 4; i++) await lapor({ garis: 4 })   // sudah sekali dipakai: terisi lebih lambat
    await a.sampai("!!document.querySelector('.cakra i') && document.querySelector('.cakra i').style.width === '100%'", 4000); await tidur(300)
    let [mati, teks] = await skill(); assert.equal(mati, true, 'jeda 20 detik diabaikan'); assert.match(teks, /Tunggu (1[0-9]|20) detik/)
    assert.equal((await gerak())[0], 'none'); await potret(a, 'tombol-jeda')
    await a.sampai("!document.querySelector('#skill').disabled", 24000); [mati, teks] = await skill(); assert.equal(teks, 'Pasukan Jin')
    bersih(tv); bersih(a); bersih(b)
  },
  // layar TV: papan mengisi lebar panelnya untuk 2 sampai 5 pemain
  async papan() {
    for (const [n, minimal] of [[2, 400], [3, 280], [4, 270], [5, 215]]) {
      const { tv, kode } = await ruang(), WS = []
      for (let i = 0; i < n; i++) {
        const w = new WebSocket(`${U.replace('http', 'ws')}/api/candi/${kode}/ws?jenis=hp&kunci=${crypto.randomUUID()}`); w.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'aku' && m.meja) w.meja = m.meja }; await new Promise(r => { w.onopen = r })
        w.send(JSON.stringify({ t: 'gabung', nama: ['Kakek Sugeng', 'Nenek Fatmah', 'Ayah', 'Ibu', 'Kakak Sulung'][i] })); WS.push(w); await tidur(150)
      }
      await tv.sampai(`document.querySelectorAll('#daftar li').length === ${n}`); await tv.klik('#mulai-main'); await tv.sampai("!document.querySelector('#karakter').hidden")
      for (const [i, w] of WS.entries()) w.send(JSON.stringify({ t: 'karakter', n: i }))
      await tv.sampai("/Siap/.test(document.querySelector('#judul-karakter').textContent)", 5000)
      for (const w of WS) w.send(JSON.stringify({ t: 'paham' }))
      await tv.sampai("!document.querySelector('#arena').hidden", 8000); await tv.sampai("document.querySelector('#hitung').hidden", 6000); await tidur(1300)
      const K = await tv.js("(()=>{const P=document.querySelector('#panggung').getBoundingClientRect(),s=P.width/960,kotak=e=>{const r=e.getBoundingClientRect();return [(r.x-P.x)/s,(r.y-P.y)/s,(r.right-P.x)/s,(r.bottom-P.y)/s]};return [...document.querySelectorAll('#arena .pemain')].map(p=>{const i=[...p.querySelectorAll('.nama,.lapis,.menara,.keadaan,.cakra')].map(kotak);return {p:kotak(p),isi:[Math.min(...i.map(b=>b[0])),Math.min(...i.map(b=>b[1])),Math.max(...i.map(b=>b[2])),Math.max(...i.map(b=>b[3]))],papan:kotak(p.querySelector('.lapis canvas')),nyawa:p.querySelectorAll('.nyawa canvas').length,penuh:p.querySelector('.tingkat').scrollWidth<=p.querySelector('.tingkat').clientWidth&&p.querySelector('.nama b').getBoundingClientRect().width>=30}})})()")
      await potret(tv, 'papan-' + n)
      assert.equal(K.length, n)
      for (const [i, k] of K.entries()) {
        assert.ok(Math.round(k.papan[2] - k.papan[0]) >= minimal, `${n} pemain: papan ${i} sempit, ${Math.round(k.papan[2] - k.papan[0])} < ${minimal}`)
        assert.ok(k.isi[2] - k.isi[0] >= (k.p[2] - k.p[0]) * .9, `${n} pemain: panel ${i} banyak kosong: ${JSON.stringify(k)}`)
        assert.ok(k.isi[0] >= -1 && k.isi[1] >= 56 && k.isi[2] <= 961 && k.isi[3] <= 540, `${n} pemain: panel ${i} keluar panggung atau menimpa waktu: ${k.isi}`)
        assert.equal(k.nyawa, 5); assert.ok(k.penuh, `${n} pemain: nama atau tingkat terpotong di panel ${i}`)
        for (const j of K.slice(i + 1)) assert.ok(k.isi[2] <= j.isi[0] + 1 || j.isi[2] <= k.isi[0] + 1 || k.isi[3] <= j.isi[1] + 1 || j.isi[3] <= k.isi[1] + 1, `${n} pemain: panel bertumpuk`)
      }
      // candi berjejer ke kanan: satu tiap 5 tingkat di Santai, muat di panelnya
      const lapor = (i, garis) => WS[i].send(JSON.stringify({ t: 'lapor', l: { meja: { ...WS[i].meja, nyawa: 10 }, garis, kombo: 0, pusaka: false } }))
      lapor(0, 18); await tidur(200); lapor(0, 11); lapor(1, 6); await tv.sampai("document.querySelectorAll('#arena .pemain .menara')[0].children.length === 6", 4000); await tidur(1300)
      const D = await tv.js("(()=>{const P=document.querySelector('#panggung').getBoundingClientRect(),s=P.width/960,k=e=>{const r=e.getBoundingClientRect();return [(r.x-P.x)/s,(r.y-P.y)/s,(r.right-P.x)/s,(r.bottom-P.y)/s]};return [...document.querySelectorAll('#arena .pemain')].map(p=>({p:k(p),c:[...p.querySelectorAll('.menara canvas')].map(k),h:[...p.querySelectorAll('.nyawa canvas')].map(k),luar:[...p.querySelectorAll('.nama,.lapis,.cakra,.menara canvas')].map(k),lain:[...p.querySelectorAll('.nama,.lapis,.keadaan,.cakra')].map(k),label:p.querySelector('.menara').getAttribute('aria-label')}))})()")
      await potret(tv, 'candi-' + n)
      assert.equal(D[0].c.length, 6); assert.equal(D[1].c.length, 2); assert.match(D[0].label, /29 dari 30/)
      const tumpuk = (p, q) => p[0] < q[2] - 1 && q[0] < p[2] - 1 && p[1] < q[3] - 1 && q[1] < p[3] - 1
      for (const [i, d] of D.entries()) for (const [j, c] of d.c.entries()) {
        assert.ok(c[0] >= d.p[0] - 1 && c[2] <= d.p[2] + 1 && c[3] <= 540 && c[2] - c[0] >= 24, `${n} pemain: candi ${j} panel ${i} keluar atau terlalu kecil: ${c.map(Math.round)}`)
        assert.ok(![...d.lain, ...d.c.slice(j + 1)].some(q => tumpuk(c, q)), `${n} pemain: candi ${j} panel ${i} menimpa isi lain`)
      }
      assert.equal(D[0].h.length, 10, `${n} pemain: hati ${D[0].h.length}`)
      for (const h of D[0].h) assert.ok(h[0] >= D[0].p[0] - 1 && h[2] <= D[0].p[2] + 1 && h[3] <= 540 && !D[0].luar.some(q => tumpuk(h, q)), `${n} pemain: hati keluar atau menimpa isi lain: ${h.map(Math.round)}`)
      const lebarDeret = Math.max(...D[0].c.map(c => c[2])) - Math.min(...D[0].c.map(c => c[0]))
      assert.ok(lebarDeret >= { 2: 270, 3: 280, 4: 165, 5: 75 }[n], `${n} pemain: deretan hanya ${Math.round(lebarDeret)} px`)
      bersih(tv); for (const w of WS) w.close(); await tv.tutup()
    }
  },
  // panduan tombol sebelum mulai: semua menekan Paham, baru hitung mundur dari 3
  async panduan() {
    const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
    await tv.sampai("!document.querySelector('#mulai').hidden"); await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000)
    const kode = await tv.js("document.querySelector('#kode').textContent")
    const masuk = async (nama, tinggi) => {
      const h = await ch.perangkat(U + '/adu-candi/gabung/' + kode, { w: 390, h: tinggi }); await h.sampai('!!window.UJI')
      await h.js("document.querySelector('#nama').focus()"); await h.ketik(nama); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000); return h
    }
    const a = await masuk('Ayah', 844), b = await masuk('Ibu', 667)
    await tv.sampai("!document.querySelector('#mulai-main').disabled"); await tv.klik('#mulai-main')
    for (const [h, k] of [[a, 0], [b, 2]]) { await h.sampai("!document.querySelector('#pilih').hidden"); await h.klik(`#pilih [data-tokoh="${k}"]`) }
    for (const h of [a, b]) await h.sampai("!!document.querySelector('#panduan') && !document.querySelector('#panduan').hidden", 4000)
    const isi = await a.js("document.querySelector('#panduan').innerText")
    for (const kata of [/Balok/, /30 detik/, /Serang/, /Tukar Sukmo/, /5 nyawa/, /sampai 10/, /5 garis/, /langsung muncul/, /Pasukan Jin/, /20 detik/, /lebih lambat/, /Kartu/, /Chat/i, /puing/, /Siap/]) assert.match(isi, kata)
    assert.equal(await a.js("document.querySelector('#paham').textContent"), 'Siap')
    assert.match(await b.js("document.querySelector('#panduan').innerText"), /Sumpah Palapa/)
    for (const [h, tinggi] of [[a, 844], [b, 667]]) {
      const r = await h.js("(()=>{const x=document.querySelector('#paham').getBoundingClientRect();return [x.top,x.bottom,x.height,document.documentElement.scrollWidth]})()")
      assert.ok(r[0] >= 0 && r[1] <= tinggi && r[2] >= 44 && r[3] <= 390, 'tombol Siap harus terlihat tanpa menggulir: ' + r)
    }
    await potret(a, 'panduan-844'); await potret(b, 'panduan-667')
    const tanda = () => tv.js("[...document.querySelectorAll('#siapa li')].map(l=>[l.querySelector('span').textContent, l.dataset.siap, l.querySelector('.tanda').getAttribute('aria-label'), !!l.querySelector('.tanda canvas')])")
    await tv.sampai("document.querySelectorAll('#siapa li').length === 2")
    assert.deepEqual(await tanda(), [['Ayah', 'false', 'Belum siap', true], ['Ibu', 'false', 'Belum siap', true]])
    const ikon = () => tv.js("document.querySelector('#siapa li .tanda canvas').toDataURL()"), sebelum = await ikon()
    await a.klik('#paham'); await a.sampai("document.querySelector('#paham').disabled")
    await a.sampai("/Menunggu Ibu/.test(document.querySelector('#ket-paham').textContent)", 2000)
    await tv.sampai("/Menunggu Ibu/.test(document.querySelector('#paham-tv').textContent)", 2000); await potret(tv, 'panduan-tv')
    assert.deepEqual(await tanda(), [['Ayah', 'true', 'Siap', true], ['Ibu', 'false', 'Belum siap', true]]); assert.notEqual(await ikon(), sebelum, 'ikon tidak berubah jadi centang')
    assert.equal(await tv.js("(()=>{const e=[...document.querySelectorAll('#tokoh li, #siapa li, #paham-tv, #ke-lobi')].map(x=>x.getBoundingClientRect());return e.filter((r,i)=>e.some((q,j)=>j>i&&r.x<q.right-1&&q.x<r.right-1&&r.y<q.bottom-1&&q.y<r.bottom-1)).length})()"), 0, 'isi layar pilih bertumpuk')
    await tidur(1500); assert.equal(await a.js("document.querySelector('#main').hidden"), true, 'belum boleh mulai')
    await b.klik('#paham')
    for (const h of [a, b]) { await h.sampai("!document.querySelector('#hitung').hidden", 2000); assert.equal(await h.js("document.querySelector('#hitung b').textContent"), '3') }
    for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 5000)
    bersih(tv); bersih(a); bersih(b)
  },
  // cakra penuh: bar berkilau dan memercik supaya pemain sadar power up siap
  async kilau() {
    const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
    await tv.sampai("!document.querySelector('#mulai').hidden"); await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000)
    const kode = await tv.js("document.querySelector('#kode').textContent")
    const masuk = async nama => {
      const h = await ch.perangkat(U + '/adu-candi/gabung/' + kode, { w: 390, h: 844 }); await h.sampai('!!window.UJI')
      await h.js("document.querySelector('#nama').focus()"); await h.ketik(nama); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000); return h
    }
    const a = await masuk('Ayah'), b = await masuk('Ibu')
    await tv.sampai("!document.querySelector('#mulai-main').disabled"); await tv.klik('#mulai-main')
    for (const [h, k] of [[a, 0], [b, 2]]) { await h.sampai("!document.querySelector('#pilih').hidden"); await h.klik(`#pilih [data-tokoh="${k}"]`) }
    await paham(a, b)
    for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 12000)
    const kilau = () => a.js("(()=>{const s=[...document.querySelectorAll('.cakra .kilau s')];return [s.length, s.filter(x=>x.offsetParent&&getComputedStyle(x).animationName!=='none').length, getComputedStyle(document.querySelector('.cakra i'),'::after').animationName]})()")
    assert.deepEqual(await kilau(), [8, 0, 'none'], 'belum penuh: tidak boleh berkilau')
    for (let i = 0; i < 3; i++) await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 4, kombo: 0, pusaka: false } })")
    await a.sampai("!!document.querySelector('.cakra.penuh')", 3000)
    const penuh = await kilau(); assert.equal(penuh[0], 8); assert.equal(penuh[1], 8, 'percikan harus bergerak'); assert.notEqual(penuh[2], 'none', 'bar harus berkilau')
    const letak = await a.js("(()=>{const k=document.querySelector('.cakra').getBoundingClientRect(),s=[...document.querySelectorAll('.cakra .kilau s')].map(x=>x.getBoundingClientRect());return [getComputedStyle(document.querySelector('.kilau')).pointerEvents, s.filter(x=>x.top<k.top||x.bottom>k.bottom).length, document.documentElement.scrollWidth]})()")
    assert.equal(letak[0], 'none'); assert.ok(letak[1] >= 4, 'percikan harus di sekitar bar: ' + letak); assert.ok(letak[2] <= 390)
    await tidur(500); await potret(a, 'kilau')
    await a.C('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    const diam = await kilau(); assert.equal(diam[1], 0, 'gerakan dikurangi: percikan diam'); assert.equal(diam[2], 'none')
    assert.equal(await a.js("[...document.querySelectorAll('.cakra .kilau s')].filter(x=>x.offsetParent).length"), 8, 'tanda penuh tetap terlihat walau diam')
    bersih(tv); bersih(a); bersih(b)
  },
  // baris status selalu satu baris dan utuh, juga di HP sempit dengan nama terpanjang
  async baris() {
    const satu = async (h, sebab) => {
      const r = await h.js("(()=>{const e=document.querySelector('#info');return [e.textContent,Math.round(e.getBoundingClientRect().height),e.scrollWidth,e.clientWidth]})()")
      assert.ok(r[1] <= 30 && r[2] <= r[3], sebab + ' tidak muat satu baris: ' + JSON.stringify(r))
    }
    const l = await ch.perangkat(U + '/adu-candi/hp.html?latihan', { w: 360, h: 800 }); await l.sampai('!!window.UJI')
    await satu(l, 'awal'); await l.js('UJI.habiskan()'); await satu(l, 'waktu habis')
    await l.js("UJI.atur({ ...UJI.meja(), papan: ('a'.repeat(9) + '.').repeat(8), tiga: [3, 0, 0], nyawa: 3 })")
    await l.js("UJI.atur({ ...UJI.meja(), papan: ('.' + 'a'.repeat(9)).repeat(7) + 'a.'.repeat(5), tiga: [1, 1, 1] })"); await l.js('UJI.habiskan()'); await satu(l, 'balok diganti')
    const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
    await tv.sampai("!document.querySelector('#mulai').hidden"); await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000)
    const kode = await tv.js("document.querySelector('#kode').textContent")
    const masuk = async nama => {
      const h = await ch.perangkat(U + '/adu-candi/gabung/' + kode, { w: 360, h: 800 }); await h.sampai('!!window.UJI')
      await h.js("document.querySelector('#nama').focus()"); await h.ketik(nama); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000); return h
    }
    const a = await masuk('Kakek Sugeng'), b = await masuk('Nenek Fatmah')
    await tv.sampai("!document.querySelector('#mulai-main').disabled"); await tv.klik('#mulai-main')
    for (const [h, k] of [[a, 3], [b, 2]]) { await h.sampai("!document.querySelector('#pilih').hidden"); await h.klik(`#pilih [data-tokoh="${k}"]`) }
    await paham(a, b)
    for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 12000)
    await satu(a, 'awal ronde')
    await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 2, kombo: 0, pusaka: false } })"); await a.sampai("document.querySelector('#sasaran').textContent.includes('puing')")
    await a.js("[...document.querySelectorAll('#sasaran button')].find(x=>x.textContent === 'Serang').click()")
    await b.sampai("/puing dari Kakek Sugeng/i.test(document.querySelector('#info').textContent)", 4000); await satu(b, 'puing datang'); await potret(b, 'baris-puing')
    await satu(a, 'puing dikirim')
    await b.sampai("/puing masuk/.test(document.querySelector('#info').textContent)", 6000); await satu(b, 'kena puing')
    bersih(l); bersih(tv); bersih(a); bersih(b)
  },
  // suara: disintesis, TV memutar musik dan efek besar, HP hanya bunyi pendek miliknya, keduanya bisa dibisukan
  async suara() {
    const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
    await tv.sampai("!document.querySelector('#mulai').hidden")
    // tiap efek dan lagu benar-benar berbunyi dan tidak pecah
    const ukur = await tv.js(`(async () => {
      const m = await import('/adu-candi/suara.js'), puncak = async (detik, isi) => { const x = new OfflineAudioContext(1, 44100 * detik, 44100); isi(x); const d = (await x.startRendering()).getChannelData(0); let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); return +p.toFixed(3) }
      const hasil = {}
      for (const n of Object.keys(m.EFEK)) hasil[n] = await puncak(3, x => m.EFEK[n](x, x.destination, .01))
      for (const [n, genting] of [['lobi', false], ['arena', false], ['arena', true]]) hasil[n + (genting ? '-genting' : '')] = await puncak(4, x => { for (let i = 0; i < 16; i++) m.langkah(x, x.destination, i * .22, n, i, genting) })
      return hasil })()`)
    assert.deepEqual(Object.keys(ukur).filter(k => !k.startsWith('lobi') && !k.startsWith('arena')).sort(), ['banjir', 'buto', 'garis', 'gempa', 'genderang', 'gugur', 'gunung', 'hitung', 'kala', 'kena', 'menang', 'mulai', 'nyawa', 'pulih', 'santet', 'skill-cetak-biru', 'skill-hukum-kalingga', 'skill-keris-gandring', 'skill-kokok-palsu', 'skill-pasukan-jin', 'skill-sumpah-palapa', 'taruh', 'waktu'])
    for (const [n, p] of Object.entries(ukur)) assert.ok(p > .03 && p <= 1, `${n}: puncak ${p}`)
    // enam power up harus terdengar berbeda, dan Batara Kala tertawa terputus-putus dengan suara berat
    const ciri = await tv.js(`(async () => {
      const m = await import('/adu-candi/suara.js'), { SKILL_ADEGAN } = await import('/adu-candi/adegan.js'), SR = 44100
      const buat = async n => { const x = new OfflineAudioContext(1, SR * 5, SR); m.EFEK[n](x, x.destination, .01); return (await x.startRendering()).getChannelData(0) }
      const rms = s => Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length), lintas = s => s.reduce((a, v, i) => a + (i && v < 0 !== s[i - 1] < 0 ? 1 : 0), 0) / s.length
      // sidik tiap 100 ms: keras relatif dan warna (seberapa sering melintasi nol)
      const sidik = d => { const v = Array.from({ length: 30 }, (_, i) => d.subarray(i * SR / 10, (i + 1) * SR / 10)).map(s => [rms(s), lintas(s)]), p = Math.max(...v.map(a => a[0])); return v.map(([r, z]) => [r / p, r / p > .05 ? Math.min(1, z * 8) : 0]) }
      const s = []; for (const n of Object.values(SKILL_ADEGAN)) s.push(sidik(await buat(n)))
      let terdekat = 9; for (let a = 0; a < s.length; a++) for (let b = a + 1; b < s.length; b++) terdekat = Math.min(terdekat, s[a].reduce((j, [r, z], i) => j + Math.abs(r - s[b][i][0]) + Math.abs(z - s[b][i][1]), 0) / 60)
      const d = await buat('kala'), L = SR / 50, keras = Array.from({ length: 250 }, (_, i) => rms(d.subarray(i * L, (i + 1) * L))), ekor = keras.slice(40), p = Math.max(...ekor)
      let letupan = 0, di = false; for (const r of ekor) { if (!di && r > .4 * p) { letupan++; di = true } else if (di && r < .2 * p) di = false }
      const awal = (40 + ekor.indexOf(p)) * L, w = d.subarray(awal, awal + 4096); let jeda = 0, cocok = 0
      for (let l = Math.floor(SR / 400); l < SR / 35; l++) { let a = 0, e = 0; for (let i = 0; i + l < w.length; i++) { a += w[i] * w[i + l]; e += w[i + l] * w[i + l] } const c = a / Math.sqrt(e || 1); if (c > cocok) { cocok = c; jeda = l } }
      return { terdekat: +terdekat.toFixed(3), letupan, nada: Math.round(SR / jeda) } })()`)
    assert.ok(ciri.terdekat > .08, 'ada dua power up yang mirip: ' + ciri.terdekat)
    assert.ok(ciri.letupan >= 6 && ciri.nada < 150, 'Batara Kala belum tertawa berat: ' + JSON.stringify(ciri))
    const uji = o => o.js("(async () => (await import('/adu-candi/suara.js')).suara.uji)()"), punya = (o, n, ms = 4000) => o.sampai(`(async () => (await import('/adu-candi/suara.js')).suara.uji.riwayat.includes('${n}'))()`, ms)
    await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000); await tidur(400)
    assert.equal((await uji(tv)).musik, 'lobi'); await tv.klik('[data-mode=gelut]'); await tv.sampai("document.querySelector('[data-mode=gelut]').getAttribute('aria-pressed') === 'true'", 3000)
    const kode = await tv.js("document.querySelector('#kode').textContent")
    const masuk = async nama => {
      const h = await ch.perangkat(U + '/adu-candi/gabung/' + kode, { w: 360, h: 800 }); await h.sampai('!!window.UJI')
      await h.js("document.querySelector('#nama').focus()"); await h.ketik(nama); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000); return h
    }
    const a = await masuk('Kakek Sugeng'), b = await masuk('Nenek Fatmah')
    await tv.sampai("!document.querySelector('#mulai-main').disabled"); await tv.klik('#mulai-main')
    for (const [h, k] of [[a, 0], [b, 2]]) { await h.sampai("!document.querySelector('#pilih').hidden"); await h.klik(`#pilih [data-tokoh="${k}"]`) }
    await paham(a, b); await punya(tv, 'hitung'); await punya(tv, 'mulai', 6000)
    for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 12000)
    assert.equal((await uji(tv)).musik, 'arena'); assert.equal((await uji(a)).musik, null, 'HP tidak memutar musik')
    await a.klik('#baki button:not(:disabled)'); await a.klik(petak(0, 0)); await punya(a, 'taruh')
    await a.js("UJI.atur({ ...UJI.meja(), papan: 'a'.repeat(9) + '.'.repeat(71), tiga: [0, 0, 0] })"); await a.klik('#baki button:not(:disabled)'); await a.klik(petak(9, 0)); await punya(a, 'garis')
    await a.sampai("document.querySelector('#sasaran').textContent.includes('puing')"); await a.js("[...document.querySelectorAll('#sasaran button')].find(x=>x.textContent === 'Serang').click()")
    await punya(b, 'kena', 6000); assert.ok(!(await uji(a)).riwayat.includes('kena'), 'penyerang tidak ikut berbunyi kena')
    await punya(b, 'waktu', 24000)
    for (let i = 0; i < 3; i++) await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 4, kombo: 0, pusaka: false } })")
    await a.sampai("!document.querySelector('#skill').disabled"); await a.klik('#skill'); await punya(tv, 'skill-pasukan-jin')
    assert.ok(!(await uji(a)).riwayat.some(n => n.startsWith('skill')), 'efek besar hanya di TV')
    // tombol bisu: besar, bernama, tersimpan, dan membungkam
    const tombol = h => h.js("(()=>{const t=[...document.querySelectorAll('[data-suara]')].find(x=>x.offsetParent),r=t.getBoundingClientRect();return [t.getAttribute('aria-label'),t.getAttribute('aria-pressed'),Math.round(r.width),Math.round(r.height),r.right,document.documentElement.scrollWidth]})()")
    let t = await tombol(a); assert.deepEqual(t.slice(0, 2), ['Suara', 'true']); assert.ok(t[2] >= 44 && t[3] >= 44 && t[4] <= 360 && t[5] <= 360, 'tombol suara HP: ' + t); await potret(a, 'suara-hp')
    await a.klik('#main [data-suara]'); assert.equal((await tombol(a))[1], 'false'); const n = (await uji(a)).riwayat.length
    await a.klik('#baki button:not(:disabled)'); await a.klik(petak(0, 4)); await tidur(300); assert.equal((await uji(a)).riwayat.length, n, 'bisu tetapi masih berbunyi')
    assert.equal(await a.js("localStorage.getItem('candi-suara')"), 'mati')
    t = await tombol(tv); assert.deepEqual(t.slice(0, 2), ['Suara', 'true']); assert.ok(t[2] >= 44 && t[3] >= 44, 'tombol suara TV: ' + t); await potret(tv, 'suara-tv')
    await tv.klik('[data-suara]'); assert.equal((await uji(tv)).musik, null); await tv.klik('[data-suara]'); await tidur(200); assert.equal((await uji(tv)).musik, 'arena')
    bersih(tv); bersih(a); bersih(b)
  },
  // lobi TV dengan 5 pemain: daftar, keterangan, dan tombol tidak bertumpuk
  async tumpuk() {
    const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
    await tv.sampai("!document.querySelector('#mulai').hidden"); await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000)
    const kode = await tv.js("document.querySelector('#kode').textContent")
    const h = await ch.perangkat(U + '/adu-candi/gabung/' + kode, { w: 390, h: 844 }); await h.sampai('!!window.UJI')
    await h.js("document.querySelector('#nama').focus()"); await h.ketik('Kakek Sugeng'); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000)
    for (let n = 2; n <= 5; n++) { await tv.sampai("!document.querySelector('#tambah').disabled"); await tv.klik('#tambah'); await tv.sampai(`document.querySelectorAll('#daftar li').length === ${n}`, 4000) }
    await potret(tv, 'tumpuk-tv')
    const tabrakan = await tv.js("(()=>{const e=[...document.querySelectorAll('#daftar li, #ket-lobi, .gabung, .kontrol button, #suara')].map(x=>[x.id||x.textContent.trim().slice(0,24),x.getBoundingClientRect()]),P=document.querySelector('#panggung').getBoundingClientRect(),T=[];for(const[a,r]of e)if(r.right>P.right+1||r.bottom>P.bottom+1||r.x<P.x-1)T.push(a+' keluar layar');for(let i=0;i<e.length;i++)for(let j=i+1;j<e.length;j++){const[a,r]=e[i],[b,s]=e[j];if(r.x<s.right-1&&s.x<r.right-1&&r.y<s.bottom-1&&s.y<r.bottom-1)T.push(a+' x '+b)}return T})()")
    assert.deepEqual(tabrakan, []); bersih(tv); bersih(h)
  },
  // iPhone: hanya kejadian sentuh yang bisa diandalkan, dan gulir halaman harus ditahan selama menyeret
  async sentuh() {
    const hp = await ch.perangkat(U + '/adu-candi/gabung?latihan', { w: 390, h: 664 })
    await hp.sampai("document.querySelectorAll('#baki button').length === 3 && !!window.UJI", 8000)
    const terisi = () => hp.js("[...UJI.meja().papan].flatMap((c, i) => c === '.' ? [] : [i]).join()")
    const seret = (x, y, ganti) => hp.js(`(()=>{const s=document.querySelector('#baki [data-slot="0"]'),a=s.getBoundingClientRect(),p=document.querySelector('#papan').getBoundingClientRect(),sisi=p.width/10,X=p.x+(${x}+.5)*sisi,Y=p.y+(${y}+2)*sisi
      const kirim=(n,cx,cy)=>{const t=new Touch({identifier:7,target:s,clientX:cx,clientY:cy});return s.dispatchEvent(new TouchEvent(n,{bubbles:true,cancelable:true,touches:n==='touchend'?[]:[t],changedTouches:[t]}))}
      kirim('touchstart',a.x+a.width/2,a.y+a.height/2);const tertahan=!kirim('touchmove',X,Y);${ganti ? 'UJI.atur(UJI.meja());' : ''}kirim('touchmove',X,Y);kirim('touchend',X,Y);return tertahan})()`)
    await hp.js("UJI.atur({ ...UJI.meja(), papan: '.'.repeat(80), tiga: [0, 0, 0] })")
    assert.equal(await seret(3, 2), true, 'halaman masih bisa bergulir saat menyeret'); assert.equal(await terisi(), '23')
    // baki digambar ulang di tengah seretan (misalnya karena diserang): seretan tidak boleh mati
    await hp.js("UJI.atur({ ...UJI.meja(), papan: '.'.repeat(80), tiga: [0, 0, 0] })"); await seret(5, 4, true); assert.equal(await terisi(), '45')
    // sentuhan sungguhan dari peramban: diseret menaruh sekali, diketuk hanya memilih
    await hp.js("UJI.atur({ ...UJI.meja(), papan: '.'.repeat(80), tiga: [0, 0, 0] })")
    const [bx, by] = await tengah(hp, '#baki [data-slot="1"]'), [, , lebar, , px, py] = await tengah(hp, '#papan'), sisi = lebar / 10
    const sentuh = (type, x, y) => hp.C('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
    await sentuh('touchStart', bx, by); await sentuh('touchEnd'); await tidur(200)
    assert.equal(await hp.js("document.querySelector('#baki [data-slot=\"1\"]').getAttribute('aria-pressed')"), 'true', 'ketuk harus memilih')
    await sentuh('touchStart', bx, by); for (let i = 1; i <= 8; i++) await sentuh('touchMove', bx + (px + 2.5 * sisi - bx) * i / 8, by + (py + 5 * sisi - by) * i / 8); await sentuh('touchEnd'); await tidur(300)
    assert.equal(await terisi(), '32'); bersih(hp)
  },
  // kejadian yang mengenaiku disorot besar dan menjeda waktu; nyawa berkurang dan bertambah diberi tahu
  async sorot() {
    const tv = await ch.perangkat(U + '/adu-candi/', { w: 1280, h: 720, hp: false })
    await tv.sampai("!document.querySelector('#mulai').hidden"); await tv.klik('#ya'); await tv.sampai("!document.querySelector('#lobi').hidden", 8000)
    const kode = await tv.js("document.querySelector('#kode').textContent")
    const masuk = async nama => {
      const h = await ch.perangkat(U + '/adu-candi/gabung/' + kode, { w: 390, h: 844, awal: 'window.getaran=[]; navigator.vibrate=p=>{getaran.push(p);return true}' }); await h.sampai('!!window.UJI')
      await h.js("document.querySelector('#nama').focus()"); await h.ketik(nama); await h.tombol('Enter'); await h.sampai("!document.querySelector('#tunggu').hidden", 5000); return h
    }
    const a = await masuk('Ayah'), b = await masuk('Ibu')
    await tv.sampai("!document.querySelector('#mulai-main').disabled"); await tv.klik('#mulai-main')
    for (const [h, k] of [[a, 0], [b, 2]]) { await h.sampai("!document.querySelector('#pilih').hidden"); await h.klik(`#pilih [data-tokoh="${k}"]`) }
    await paham(a, b)
    for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 12000)
    const sorot = () => b.js("(()=>{const s=document.querySelector('#sorot');if(!s||s.hidden)return null;const c=document.querySelector('#sorot-adegan'),h=[...document.querySelectorAll('#sorot-hati canvas')];return {judul:document.querySelector('#sorot-judul').textContent,ket:document.querySelector('#sorot-ket').textContent,adegan:c.hidden?null:c.dataset.nama,lebar:Math.round(c.getBoundingClientRect().width),hati:h.length?[h.length,h.filter(x=>x.classList.contains('habis')).length]:null}})()")
    const sisa = () => b.js("document.querySelector('#sisa').textContent"), riwayat = () => b.js("(async () => (await import('/adu-candi/suara.js')).suara.uji.riwayat)()")
    // puing: cukup teks di bawah papan berisi pengirim dan jumlahnya, permainan jalan terus
    const spanduk = () => b.js("(()=>{const k=document.querySelector('#adegan-hp');return k.offsetParent?k.innerText:''})()")
    await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 2, kombo: 0, pusaka: false } })"); await a.sampai("document.querySelector('#sasaran').textContent.includes('puing')")
    await a.js("[...document.querySelectorAll('#sasaran button')].find(x=>x.textContent === 'Serang').click()")
    const info = () => b.js("document.querySelector('#info').textContent")
    await b.sampai("/puing/.test(document.querySelector('#info').textContent) && /masuk|mengirim/.test(document.querySelector('#info').textContent) && !!document.querySelector('#petak .baru')", 8000)
    assert.equal(await sorot(), null, 'puing tidak boleh menghalangi'); assert.equal(await spanduk(), '', 'puing tidak memakai spanduk'); assert.match(await info(), /Ayah/); assert.match(await info(), /\d+ puing/)
    const t = await sisa(); await tidur(1400); assert.notEqual(await sisa(), t, 'waktu ikut berhenti'); await potret(b, 'teks-serangan')
    const baru = await b.js("[document.querySelectorAll('#petak .baru').length, [...UJI.meja().papan].filter(c => c === 'p').length]"); assert.ok(baru[0] > 0 && baru[0] === baru[1], 'puing baru tidak ditandai: ' + baru); await potret(b, 'sorot-puing-baru')
    await b.sampai("!document.querySelector('#petak .baru')", 5000)
    // nyawa berkurang: spanduk, getar, dan bunyi, tanpa menghalangi
    await b.js("getaran.length=0; UJI.atur({ ...UJI.meja(), papan: ('a.'.repeat(5) + '.a'.repeat(5)).repeat(4), tiga: [9, 9, 9], nyawa: 5 })")
    assert.equal(await sorot(), null, 'nyawa berkurang tidak boleh menghalangi'); assert.match(await spanduk(), /Nyawa berkurang[\s\S]*tinggal 4/i)
    assert.ok(await b.js('getaran.length') > 0, 'tidak bergetar'); assert.ok((await riwayat()).includes('nyawa')); await potret(b, 'spanduk-nyawa')
    // nyawa bertambah: tiap 5 garis
    await b.js("UJI.atur({ ...UJI.meja(), papan: 'a'.repeat(9) + '.'.repeat(71), tiga: [0, 0, 0], garis: 9 })"); await b.klik('#baki button:not(:disabled)'); await b.klik(petak(9, 0))
    await b.sampai("/Nyawa \\+1/.test(document.querySelector('#adegan-hp').innerText)", 3000); assert.equal(await b.js('UJI.meja().nyawa'), 5); assert.ok((await riwayat()).includes('pulih')); await potret(b, 'nyawa-pulih')
    // santet: pop-up 5 detik dulu, baru papan beku 3 detik, jadi bekunya tetap terasa
    // korban aman 30 detik sesudah puing tadi, jadi santetnya disuntikkan sebagai pesan server
    await b.js("UJI.terima({ t: 'kena', ke: 1, dari: 0, jenis: 'santet', n: 0, roboh: 0, lama: 3000 })")
    await b.sampai("!document.querySelector('#sorot').hidden && document.querySelector('#sorot-judul').textContent === 'Santet'", 6000)
    const dibuka = Date.now(), tombolLanjut = () => b.js("getComputedStyle(document.querySelector('#sorot-tutup')).visibility")
    assert.equal(await tombolLanjut(), 'hidden', 'tombol Lanjut muncul terlalu cepat'); await tidur(1000); assert.equal(await tombolLanjut(), 'hidden')
    await tidur(1500); assert.equal(await tombolLanjut(), 'visible', 'tombol Lanjut harus muncul di detik kedua'); await potret(b, 'sorot-kartu')
    await b.sampai("document.querySelector('#sorot').hidden", 5000); const lama = Date.now() - dibuka; assert.ok(lama >= 4500 && lama <= 5900, 'pop-up harus tertutup sekitar 5 detik: ' + lama)
    await b.sampai("!document.querySelector('#kunci').hidden", 1000); const beku = Date.now()
    await b.sampai("document.querySelector('#kunci').hidden", 5000); assert.ok(Date.now() - beku > 2000, 'beku santet tertelan pop-up')
    assert.equal(await a.js("document.querySelector('#sorot').hidden"), true)
    bersih(tv); bersih(a); bersih(b)
  },
  // TV: jeda, akhiri, lihat pemenang. HP: power up dan kartu sekali tekan
  async kontrol() {
    const { tv, masuk } = await ruang()
    const a = await masuk('Ayah'), b = await masuk('Ibu')
    const main = async () => {
      await tv.sampai("!document.querySelector('#mulai-main').disabled"); await tv.klik('#mulai-main')
      for (const [h, k] of [[a, 4], [b, 2]]) { await h.sampai("!document.querySelector('#pilih').hidden"); await h.klik(`#pilih [data-tokoh="${k}"]`) }
      await paham(a, b); for (const h of [a, b]) await h.sampai("!!window.UJI?.siap()", 12000)
    }
    const tampak = (o, sel) => o.js(`!!document.querySelector('${sel}')?.offsetParent`)
    await main()
    // power up (Keris Gandring) dan kartu langsung dipakai sekali tekan
    for (let i = 0; i < 3; i++) await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 4, kombo: 0, pusaka: false } })")
    await a.sampai("!document.querySelector('#skill').disabled"); await a.klik('#skill'); await a.sampai("document.querySelector('#skill').disabled", 3000)
    await b.sampai("!document.querySelector('#sorot').hidden", 5000)
    await a.js("UJI.kirim({ t: 'lapor', l: { meja: UJI.meja(), garis: 0, kombo: 0, pusaka: true } })")
    // lawan satu-satunya baru kena keris: kartu menunggu sampai masa amannya habis
    await a.sampai("/lawan aman/.test(document.querySelector('#kartu').getAttribute('aria-label'))", 3000); assert.equal(await a.js("document.querySelector('#kartu').disabled"), true)
    await a.sampai("!document.querySelector('#kartu').disabled", 35000)
    await a.klik('#kartu'); await a.sampai("/^Belum punya/.test(document.querySelector('#kartu').getAttribute('aria-label'))", 3000)
    await tidur(9000)
    // jeda: tirai di TV dan HP, waktu berhenti, ketua bisa melanjutkan
    await tv.klik('#jeda'); for (const o of [tv, a, b]) await o.sampai("!!document.querySelector('#dijeda').offsetParent || !document.querySelector('#dijeda').hidden", 3000)
    const jam = () => Promise.all([tv.js("document.querySelector('#waktu').textContent"), b.js("document.querySelector('#sisa').textContent")])
    const t = await jam(); await tidur(1500); assert.deepEqual(await jam(), t, 'waktu tidak berhenti'); assert.equal(await tampak(tv, '#jeda'), false)
    assert.equal(await a.js("document.querySelector('#lanjutkan').hidden"), false); assert.equal(await b.js("document.querySelector('#lanjutkan').hidden"), true); await potret(tv, 'tv-jeda'); await potret(a, 'hp-jeda')
    await a.klik('#lanjutkan'); await tv.sampai("!document.querySelector('#hitung').hidden && document.querySelector('#dijeda').hidden", 3000); await tidur(4500); assert.notDeepEqual(await jam(), t, 'waktu tidak jalan lagi')
    // akhiri: bisa dibatalkan, lalu benar-benar kembali ke ruang tunggu
    assert.equal(await tampak(tv, '#pemenang'), false)
    await tv.klik('#akhiri'); await tv.sampai("document.querySelector('#tanya-akhiri').open", 2000); await potret(tv, 'tv-tanya-akhiri'); await tv.klik('#batal-akhiri'); await tidur(300); assert.equal(await tampak(tv, '#akhiri'), true)
    await tv.klik('#akhiri'); await tv.klik('#ya-akhiri'); await tv.sampai("!document.querySelector('#lobi').hidden", 3000); for (const h of [a, b]) await h.sampai("!document.querySelector('#tunggu').hidden", 3000)
    // lihat pemenang: muncul setelah semua orang gugur dan hanya bot yang masih bermain
    await tv.klik('#tambah'); await tv.klik('#tambah'); await main(); assert.equal(await tampak(tv, '#pemenang'), false)
    for (const h of [a, b]) await h.js("UJI.atur({ ...UJI.meja(), gugur: true, nyawa: 0 })")
    await tv.sampai("!!document.querySelector('#pemenang').offsetParent", 5000); await potret(tv, 'tv-pemenang'); await tv.klik('#pemenang')
    await tv.sampai("!document.querySelector('#hasil').hidden", 4000); assert.match(await tv.js("document.querySelector('#judul-hasil').textContent"), /Bot menang|Seri/)
    bersih(tv); bersih(a); bersih(b)
  },
  async latihan() {
    const h = await ch.perangkat(U + '/adu-candi/hp.html?latihan&mode=gelut', { w: 390, h: 844, skala: 2 })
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
    await h.js(`UJI.atur({ ...UJI.meja(), papan: ${selang}, tiga: [1, 1, 1], nyawa: 3 })`); assert.equal(await h.js('UJI.meja().nyawa'), 2); assert.match(await h.js("document.querySelector('#nyawa').getAttribute('aria-label')"), /2 dari 10/)
    await h.js(`UJI.atur({ ...UJI.meja(), papan: ${selang}, tiga: [1, 1, 1], nyawa: 0 })`); await h.sampai("!document.querySelector('#gugur').hidden", 3000); await potret(h, 'latihan-gugur')
    await h.klik('#lagi'); assert.equal(await h.js('UJI.meja().nyawa'), 3); assert.equal(await h.js("document.querySelector('#gugur').hidden"), true)
    assert.ok(await h.js('document.documentElement.scrollWidth <= 390'), 'gulir mendatar')
    const s = await ch.perangkat(U + '/adu-candi/hp.html?latihan', { w: 360, h: 640 }); await s.sampai('!!window.UJI')
    await s.js('UJI.atur({ ...UJI.meja(), nyawa: 10 })'); await s.sampai("document.querySelectorAll('#nyawa canvas').length === 10", 3000)
    const H = await s.js("(()=>{const c=[...document.querySelectorAll('#nyawa canvas')],k=document.querySelector('header');return [c.filter(x=>x.className==='habis').length, new Set(c.map(x=>Math.round(x.getBoundingClientRect().y))).size, k.scrollWidth<=k.clientWidth, Math.round(document.querySelector('#namaku').parentElement.getBoundingClientRect().width), document.querySelector('#nyawa').getAttribute('aria-label')]})()")
    assert.deepEqual(H.slice(0, 3), [0, 2, true], 'header 10 hati: ' + H); assert.ok(H[3] >= 110, 'nama terjepit: ' + H[3]); assert.equal(H[4], 'Nyawa 10 dari 10'); await s.sampai("document.querySelector('#adegan-hp').hidden", 5000); await potret(s, 'nyawa-10')
    await s.js(`UJI.atur({ ...UJI.meja(), papan: ${selang}, tiga: [1, 1, 1] })`); await s.sampai("/Nyawa berkurang/.test(document.querySelector('#adegan-hp').innerText) && !!document.querySelector('#adegan-hp').offsetParent", 3000)
    assert.equal(await s.js("document.querySelector('#sorot').hidden"), true); await potret(s, 'nyawa-10-berkurang'); bersih(s)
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
    await paham(a, b)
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
    // sasaran dipilih sistem: bisa HP lain atau bot
    const sejak = tv.pesan.length; assert.ok(await tombolBerteks(a, 'Serang')); const awas = await sampai(() => tv.pesan.slice(sejak).find(m => m.t === 'awas' && m.dari === IA), 3000, 'serangan terkirim')
    assert.notEqual(awas.ke, IA); await sampai(() => tv.ronde.pemain[awas.ke].papan.includes('p'), 7000, 'layar melihat puing')
    if (awas.ke === IB) await b.sampai("UJI.meja().papan.includes('p')", 7000)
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
    // candinya masih 2 candi utuh: ditawari Tukar Sukmo, dijawab Tidak
    await a.sampai("!document.querySelector('#sukma').hidden", 3000); await a.klik('#sukma-tidak')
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
    await tv.sampai("document.querySelector('#judul-karakter').textContent.includes('Siap')", 5000)   // Paham yang datang sebelum panduan diabaikan
    for (const h of HP) h.kirim({ t: 'paham' })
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
    HP[2].lapor({ pusaka: true }); await tidur(300); HP[2].kirim({ t: 'kartu' })
    await tv.sampai("/(KE SATU|KE EMPAT|KE JAKA BOT|BATARA KALA)/.test(document.querySelector('#spanduk').textContent)", 3000)
    await muatPas(1280, 720); await muatPas(1920, 1080)
    // arwah melayang bebas, juga menembus papan
    HP[3].lapor({}, { gugur: true, nyawa: 0 }); await tv.sampai("!!document.querySelector('#hias .arwah')", 9000)
    const posisi = () => tv.js("(()=>{const r=document.querySelector('#hias .arwah').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()")
    const awal = await posisi(); let menembus = false
    for (const arah of ['bawah', 'bawah', 'kanan', 'kanan', 'atas', 'atas', 'atas', 'kiri', 'bawah']) {
      HP[3].kirim({ t: 'arwah', arah }); await tidur(250); const a = await posisi()
      menembus ||= await tv.js(`[...document.querySelectorAll('#arena .pemain')].some(e => { const b = e.getBoundingClientRect(); return ${a[2]} > b.left + 1 && ${a[0]} < b.right - 1 && ${a[3]} > b.top + 1 && ${a[1]} < b.bottom - 1 })`)
    }
    assert.ok(menembus, 'arwah tidak pernah menembus papan'); assert.notDeepEqual(await posisi(), awal, 'arwah tidak bergerak'); await potret(tv, 'tv-arwah')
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
    await paham(a, b)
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
    assert.equal(N, 16); await potret(tv, 'adegan-lembar')
    bersih(tv); bersih(a); bersih(b)
  },
}

try { await BAGIAN_UJI[BAGIAN](); console.log(`lolos  ${BAGIAN}`) } catch (e) { console.log(`GAGAL  ${BAGIAN}\n`, e.message, (e.stack.match(/candi-main\.mjs:\d+/) ?? [""])[0]); process.exitCode = 1 } finally { await ch.tutup() }

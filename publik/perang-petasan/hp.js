// Halaman HP: bergabung, memilih robot, mengendalikan robot sendiri (dengan prediksi), dan menonton hasil.
import { kunciUntuk, sambung, simpanan, tetapMenyala, pindahHp, namaPindahan } from '/sambungan.js'
import { IKON_GAME, bukaPilihGame } from '/ganti-game.js'
import { pasangLayarPenuh } from './alat.js'
import { arahLempar, keHalaman, pasangAnalog } from './analog.js'
import { buatSimak } from './simak.js'
import { buatJam, buatPrediksi } from './sinkron.js'
import { suara } from './suara.js'
import { syaratMulai } from './syarat.js'

const JEDA_KIRIM = 50, JEDA_ULANG = 500, DT_MAKS = 0.25   // ms, ms, detik (sama dengan server)
const $ = s => document.querySelector(s)
const UKUR = new URLSearchParams(location.search).has('ukur')
const sekarang = () => performance.now() / 1000
// HP tegak di layar permainan: halaman diputar lewat hp.css, jadi geseran jari ikut diputar
const tegak = matchMedia('(orientation: portrait)'), diputar = () => tegak.matches && document.body.classList.contains('dunia')
const jam = buatJam()

let koneksi = null, kodeRuang = '', namaKu = '', aku = -1, orang = [], fase = null, ketua = -1, arena = ''
let pergi = false        // sudah menekan keluar: tetap di halaman gabung walau server masih menyimpan kursinya
let baru = true          // pesan ruang pertama sesudah tersambung
let mauPilih = false     // di layar hasil sudah menekan "Main lagi"
let S = null, hitung = 0, jeda = false, beku = null, terakhir = null, awasMotor = 0, layar = 'gabung'
let D = null, memuat = false, adegan = null, P = null, lalu = 0, berputar = false
let mau = { x: 0, z: 0 }, terkirim = { x: 0, z: 0 }, no = 0, kirimTerakhir = 0
let ping = null, koreksi = [], gambarKe = 0, awalFps = 0, fps = 0

const status = teks => { $('#status').textContent = teks }
const tulis = (el, teks) => { if (el.textContent !== teks) el.textContent = teks }
/** Tirai spinner: tampil selagi menyambung atau memuat arena; tanpa teks berarti selesai. */
const tirai = teks => { $('#muat').hidden = !teks; if (teks) tulis($('#muat span'), teks) }

// ---------- suara ----------
const JEDA_LANGKAH = 0.26   // detik antar bunyi langkah selama analog didorong
let simak = null, simakAku = -1, langkahTerakhir = 0
function bunyikan(kejadian) {
  if (aku < 0) return
  if (simakAku !== aku) { simak = buatSimak({ aku }); simakAku = aku }
  for (const b of simak({ fase, S, kejadian }).bunyi) suara.bunyi(b.id)
  if (kejadian.some(k => k.jenis === 'kena' && k.i === aku)) navigator.vibrate?.(200)
}
document.addEventListener('click', e => { if (e.target.closest('.tbl, .alat button:not([data-suara])')) suara.bunyi('tombol') })

// ---------- masukan ----------
/** Kirim bila arah berubah (paling sering 20 kali sedetik), dan ulangi selama masih ditekan. */
function kirim(paksa = false) {
  if (!koneksi || aku < 0 || !P) return
  const kini = performance.now(), umur = kini - kirimTerakhir, berubah = mau.x !== terkirim.x || mau.z !== terkirim.z, jalan = !!(mau.x || mau.z)
  if (!(paksa ? berubah : (berubah && umur >= JEDA_KIRIM) || (jalan && umur >= JEDA_ULANG))) return
  terkirim = { ...mau }; kirimTerakhir = kini; no++
  P.ubah(no, terkirim); koneksi.kirim({ t: 'gerak', no, ...terkirim })
}
const aksi = m => { if (layar === 'main' && fase === 'main') koneksi.kirim(m) }

const lepasGerak = pasangAnalog($('#gerak'), (x, z) => { mau = { x, z }; kirim(!x && !z) }, { diputar })
const lepasBom = pasangAnalog($('#petasan'), () => {}, { dariSentuh: true, diputar, selesai: (x, z) => aksi({ t: 'petasan', arah: arahLempar(x, z) }) })
$('#petasan').addEventListener('click', e => { if (!e.detail) aksi({ t: 'petasan', arah: null }) })   // hanya dari keyboard
/** Tombol aksi bereaksi saat jari mendarat: ketukan jari kedua (sambil menggeser analog) tidak selalu menjadi `click`. */
function tombolAksi(el, pesan) {
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (!el.disabled) aksi(pesan) })
  el.addEventListener('click', e => { if (!e.detail) aksi(pesan) })
}
tombolAksi($('#jurus'), { t: 'skill' }); tombolAksi($('#pisang'), { t: 'pisang' })

const PANAH = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, ditekan = new Set()
function dariPanah() { let x = 0, z = 0; for (const k of ditekan) { x += PANAH[k][0]; z += PANAH[k][1] } const p = Math.max(1, Math.hypot(x, z)); mau = { x: x / p, z: z / p }; kirim(!x && !z) }
for (const jenis of ['keydown', 'keyup']) document.addEventListener(jenis, e => {
  if (layar !== 'main' || $('#tanya').open) return
  if (jeda) { if (jenis === 'keydown' && e.key === 'Escape') $('#lanjut').click(); return }
  if (PANAH[e.key]) { e.preventDefault(); if (jenis === 'keydown') ditekan.add(e.key); else ditekan.delete(e.key); dariPanah() }
  else if (jenis === 'keydown' && !e.repeat && e.key === 'f') aksi({ t: 'petasan', arah: null })
  else if (jenis === 'keydown' && !e.repeat && e.key === 'e') aksi({ t: 'skill' })
})
// geser di luar kontroler: kamera mengintip arena, dilepas kembali ke robot
let jariIntip = null
const lepasIntip = () => { jariIntip = null; adegan?.geser(0, 0) }
document.addEventListener('pointerdown', e => { if (layar === 'main' && !jariIntip && !e.target.closest('button, .analog, dialog, .tirai')) jariIntip = { id: e.pointerId, x: e.clientX, y: e.clientY } })
document.addEventListener('pointermove', e => { if (jariIntip?.id === e.pointerId) adegan.geser(...keHalaman(e.clientX - jariIntip.x, e.clientY - jariIntip.y, diputar())) })
for (const akhir of ['pointerup', 'pointercancel']) document.addEventListener(akhir, e => { if (jariIntip?.id === e.pointerId) lepasIntip() })

/** HP dikunci, pindah aplikasi, diputar tegak, atau dialog keluar terbuka: robot berhenti saat itu juga. */
function berhenti() { lepasIntip(); lepasGerak(); lepasBom(); ditekan.clear(); mau = { x: 0, z: 0 }; kirim(true) }
document.addEventListener('visibilitychange', () => { if (document.hidden) berhenti() })
tegak.addEventListener('change', berhenti)
document.addEventListener('contextmenu', e => { if (document.body.classList.contains('dunia')) e.preventDefault() })

// ---------- gambar 3D ----------
/** Modul 3D baru diunduh sesudah masuk ruang, supaya halaman gabung tetap ringan. */
async function muat() {
  if (memuat || D) return
  memuat = true; tirai('Memuat arena...')
  try {
    const [g, p, r, a, l, { ROBOT }, { ARENA }] = await Promise.all(['./gambar.js', './potret.js', './ronde.js', './aturan.js', './akhir.js', './robot.js', './arena.js'].map(m => import(m)))
    const pemotret = p.buatPemotret()
    D = { ...a, ...l, ROBOT, ARENA, majuRobot: r.majuRobot, JURUS: p.JURUS, ikonJurus: p.ikonJurus, wajah: p.potretWajah(pemotret), bekal: p.potretBekal(pemotret), warna: {} }
    $('#bom').src = p.potretPetasan(pemotret); pemotret.tutup()
    adegan = g.buatAdegan($('#c'), { ringan: true }); new ResizeObserver(() => adegan.ukur()).observe($('#c'))
    if (terakhir) adegan.terima(terakhir.S, [], terakhir.w)
    tulis($('#pilih-pesan'), '')
  } catch { tulis($('#pilih-pesan'), 'Arena gagal dimuat. Muat ulang halaman.'); tirai(); return }
  buatDaftar()
  $('#ketua-arena').replaceChildren(...D.ARENA.map(({ id, nama }) => {
    return new Option(nama, id)
  }))
  tampil(); tirai()
}
// jam bingkai layar (ts), bukan jam saat kode sempat jalan: langkah tiap bingkai jadi sama walau halaman sibuk
function putar(ts) {
  const kini = ts / 1000, dt = Math.min(DT_MAKS, Math.max(0, kini - lalu)); lalu = Math.max(lalu, kini)
  if (layar === 'main' || layar === 'hasil') {
    kirim()
    if (layar === 'main' && fase === 'main' && !jeda && (mau.x || mau.z) && S?.R[aku]?.hidup && kini - langkahTerakhir >= JEDA_LANGKAH) { langkahTerakhir = kini; suara.bunyi('langkah') }
    if (P) {
      const dulu = P.robot(), k = fase === 'main' && !jeda ? P.maju(dt) : dulu
      adegan.robot(aku, { ...k, jalan: Math.hypot(k.x - dulu.x, k.z - dulu.z) > 0.001 })
    }
    adegan.kameraIkut(seluruh ? null : aku); adegan.gambar(beku ?? jam.kini(kini), jam.tunda(kini))
    const { x, z } = adegan.terintip(), geser = `${Math.round(x * 100) / 100},${Math.round(z * 100) / 100}`
    if ($('#c').dataset.geser !== geser) $('#c').dataset.geser = geser   // dibaca uji peramban
  }
  gambarKe++
  if (kini - awalFps >= 1) { fps = Math.round(gambarKe / (kini - awalFps)); gambarKe = 0; awalFps = kini; if (UKUR) tulisUkur() }
  requestAnimationFrame(putar)
}
function tulisUkur() {
  const rata = koreksi.length ? koreksi.reduce((a, b) => a + b, 0) / koreksi.length : 0
  $('#ukur').textContent = `ping ${ping ?? '-'} ms · koreksi ${rata.toFixed(3)} · ${fps} FPS`
}

// ---------- layar ----------
function tampil() {
  const punya = S?.R[aku]
  layar = aku < 0 || pergi ? 'gabung' : fase === 'lobi' || (fase === 'hasil' && (mauPilih || !punya)) || !D ? 'pilih' : fase === 'hasil' ? 'hasil' : 'main'
  $('#dijeda').hidden = !(jeda && layar === 'main')
  $('#gabung').hidden = layar !== 'gabung'; $('#pilih').hidden = layar !== 'pilih'; $('#main').hidden = layar !== 'main'; $('#hasil').hidden = layar !== 'hasil'; $('#ukur').hidden = !UKUR
  const dunia = layar === 'main' || layar === 'hasil', tadi = document.body.classList.contains('dunia')
  document.body.classList.toggle('dunia', dunia); document.body.classList.toggle('bermain', layar === 'main')
  if (layar !== 'main') { if ($('#tanya').open) $('#tanya').close(); if (mau.x || mau.z) berhenti() }
  if (layar === 'pilih') { perbaruiDaftar(); perbaruiKetua() }
  // ketua yang sudah menekan "Main lagi" membawa ruang kembali ke lobi
  if (layar === 'pilih' && fase === 'hasil' && mauPilih && aku === ketua) koneksi.kirim({ t: 'lagi' })
  if (layar === 'hasil') perbaruiHasil()
  if (dunia) {
    if (!tadi) { window.scrollTo(0, 0); adegan.ukur() }
    perbaruiHud()
    if (!berputar) { berputar = true; lalu = awalFps = sekarang(); requestAnimationFrame(putar) }
  }
}

function buatDaftar() {
  $('#daftar').replaceChildren(...Object.keys(D.JURUS).map(id => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'plat'; b.dataset.robot = id
    b.style.setProperty('--w', adegan.warna(id))
    const img = document.createElement('img'); img.className = 'wajah'; img.src = D.wajah[id]; img.alt = ''; img.width = 220; img.height = 250
    const teks = document.createElement('span'), nama = document.createElement('span'), ket = document.createElement('small')
    nama.textContent = D.ROBOT.find(r => r.id === id).nama; teks.append(nama, ket); b.append(img, teks)
    b.onclick = () => { suara.bunyi('pilih'); koneksi.kirim({ t: 'pilih', robot: id }) }
    return b
  }))
}
function perbaruiDaftar() {
  const saya = orang[aku]
  for (const b of $('#daftar').children) {
    const id = b.dataset.robot, pemakai = orang.find((o, i) => i !== aku && o.robot === id), j = D.JURUS[id]
    b.disabled = !!pemakai; b.setAttribute('aria-pressed', saya?.robot === id)
    tulis(b.querySelector('small'), pemakai ? `Dipakai ${pemakai.nama}` : `${j.ket}. Jeda ${j.jeda} detik.`)
  }
  const siap = $('#siap')
  siap.disabled = !!saya?.siap
  tulis(siap, !saya?.siap ? 'Siap' : aku === ketua ? 'Sudah siap' : 'Menunggu ketua memulai')
}
function perbaruiKetua() {
  const saya = aku === ketua && fase === 'lobi', { boleh, teks } = syaratMulai(orang)
  $('#ketua').hidden = !saya; $('#ketua-game').hidden = !saya; $('#ketua-mulai').hidden = !(saya && boleh)
  if (!saya) return
  $('#ketua-arena').value = arena
  const bot = orang.filter(o => o.bot).length
  $('#ketua-bot').disabled = orang.length >= 5; $('#ketua-hapus').disabled = !bot
  tulis($('#ketua-syarat'), `${orang.length} peserta, ${bot} bot. ${teks}.`)
}
function perbaruiHasil() {
  const U = S.selesai?.urutan ?? [], saya = U.find(u => u.i === aku)?.peringkat, juara = U.filter(u => u.peringkat === 1).map(u => orang[u.i]?.nama ?? '')
  const id = S.R[aku].robot
  $('#hasil-wajah').src = D.wajah[id]; $('#hasil-wajah').style.setProperty('--w', adegan.warna(id))
  tulis($('#hasil-judul'), saya !== 1 ? `Kamu peringkat ${saya}` : juara.length > 1 ? 'Seri di puncak!' : 'Kamu menang!')
  tulis($('#hasil-ket'), juara.length > 1 ? `Juara bersama: ${juara.join(', ')}.` : saya === 1 ? 'Kamu juara ronde ini.' : `${juara[0]} menang.`)
}

function perbaruiHud() {
  const R = S?.R[aku]
  const hitungan = fase === 'hitung' && hitung > 0; $('#hitung').hidden = !hitungan; if (hitungan) tulis($('#hitung'), String(Math.ceil(hitung)))
  if (!R) return
  const hidup = R.hidup
  $('#main .hidup-saja').hidden = !hidup; $('#gugur').hidden = hidup; $('#pisang').hidden = hidup
  const sisa = Math.max(0, Math.ceil(S.durasi - S.t))
  tulis($('#waktu'), `${Math.floor(sisa / 60)}:${String(sisa % 60).padStart(2, '0')}`); $('#waktu').classList.toggle('genting', S.t >= S.durasi * 2 / 3)
  const awas = awasMotor > sekarang() ? 'Awas, motor kurir!' : D.bahayaSempit(S).length ? 'Arena menyempit!' : ''
  $('#awas').hidden = !awas; tulis($('#awas'), awas)
  gambarPeta()
  if (!hidup) {
    const p = $('#pisang'), sisa = Math.ceil(R.pisangJeda)
    p.disabled = sisa > 0; tulis(p.querySelector('.angka'), sisa > 0 ? String(sisa) : ''); p.setAttribute('aria-label', `Lempar kulit pisang${sisa > 0 ? `, siap ${sisa} detik lagi` : ''}`)
    return
  }

  const warna = adegan.warna(R.robot), wajah = $('#wajah')
  if (wajah.dataset.robot !== R.robot) {
    wajah.dataset.robot = R.robot; wajah.src = D.wajah[R.robot]; wajah.style.setProperty('--w', warna)
    $('#jurus .gbr').innerHTML = D.ikonJurus(R.robot)
  }
  tulis($('#hp'), String(Math.round(R.hp)))
  $('#darah').style.width = `${R.hp}%`; $('#darah').parentElement.classList.toggle('tipis', R.hp <= 35)
  const bekal = [['petasan', R.bawa, 'Petasan'], ['ledakan', R.jangkauan, 'Jangkauan'], ['sepatu', R.sepatu, 'Sepatu'], ['tendang', R.tendang ? '' : null, 'Tendang'], ['armor', R.armor ? '' : null, 'Armor']].filter(x => x[1] !== null), kunci = bekal.join()
  if ($('#bekal').dataset.isi !== kunci) {
    $('#bekal').dataset.isi = kunci
    $('#bekal').replaceChildren(...bekal.map(([id, n, nama]) => { const li = document.createElement('li'), img = document.createElement('img'); img.src = D.bekal[id]; img.alt = nama; img.width = img.height = 72; li.append(img, String(n)); return li }))
  }

  const klon = S.klon.some(k => k.pemilik === aku), j = $('#jurus'), nama = klon ? 'tukar' : D.JURUS[R.robot].nama
  j.disabled = R.kunci > 0 || R.lari > 0 || (!klon && R.jeda > 0)
  j.classList.toggle('tukar', klon); tulis($('#jurus .angka'), !klon && R.jeda > 0 ? String(Math.ceil(R.jeda)) : '')
  j.setAttribute('aria-label', `Skill: ${nama}${!klon && R.jeda > 0 ? `, siap ${Math.ceil(R.jeda)} detik lagi` : ''}`)
  $('#petasan').classList.toggle('habis', R.kunci > 0 || R.lari > 0 || S.bom.filter(b => b.pemilik === aku).length >= R.bawa)
}

function gambarPeta() {
  const c = $('#peta'), g = c.getContext('2d'), { LEBAR, TINGGI } = D, u = c.width / LEBAR, v = c.height / TINGGI
  const tutup = (x, z) => D.tertutup(S, x, z), isi = (x, z) => (S.tumpuk[z * LEBAR + x] ? 'tumpuk' : S.tameng.some(t => t.kx === x && t.kz === z) ? 'tameng' : null)
  const kotak = (x, z, warna) => { g.fillStyle = warna; g.fillRect(x * u, z * v, u + 1, v + 1) }
  for (let z = 0; z < TINGGI; z++) for (let x = 0; x < LEBAR; x++) kotak(x, z, D.pagar(x, z, S.arena) ? '#2E1F16' : tutup(x, z) ? '#3B3440' : isi(x, z) ? '#C99356' : '#F4EEE3')
  for (const b of S.bom) for (const p of D.ledakan(Math.floor(b.x), Math.floor(b.z), b.jangkauan, isi, S.arena, tutup).petak) kotak(p.kx, p.kz, 'rgba(217,60,45,.75)')
  for (const [x, z] of D.bahayaSempit(S)) kotak(x, z, 'rgba(242,182,50,.85)')
  for (const t of S.tunas) kotak(t.kx, t.kz, '#6FD36A')
  S.R.forEach((R, i) => {
    if (!R.hidup && i !== aku) return
    const k = i === aku && P ? P.robot() : R, jepit = (n, maks) => Math.min(maks - 0.45, Math.max(0.45, n))
    g.beginPath(); g.arc(jepit(k.x, LEBAR) * u, jepit(k.z, TINGGI) * v, u * (i === aku ? 0.55 : 0.42), 0, 7)
    g.fillStyle = adegan.warna(R.robot); g.fill(); g.lineWidth = i === aku ? 3 : 1.5; g.strokeStyle = i === aku ? '#FFF' : '#2E1F16'; g.stroke()
  })
}

// ---------- ruang ----------
function pesan(m) {
  if (m.t === 'ruang') {
    const dulu = fase
    fase = m.fase; orang = m.orang; aku = m.aku; ketua = m.ketua; arena = m.arena
    // halaman dimuat ulang sesudah keluar: server masih menyimpan kursinya sebagai tidak ada
    if (baru && aku >= 0 && !orang[aku].ada) pergi = true
    baru = false
    if (fase !== dulu && fase !== 'hasil') mauPilih = false
    if (fase !== dulu && fase === 'hitung') { P = null; koreksi = [] }
    if (fase === 'lobi') { S = null; P = null; terakhir = null }
    if (fase !== 'hitung' && fase !== 'main') { jeda = false; beku = null; suara.jeda(false) }
    status(''); if (aku >= 0) muat()
    if (aku < 0 || D) tirai()
    tampil()
  } else if (m.t === 'keadaan') {
    jam.terima(m.w, sekarang()); terakhir = m; S = m.S; hitung = m.hitung
    if (!!m.jeda !== jeda) { jeda = !!m.jeda; if (jeda) { berhenti(); requestAnimationFrame(() => $('#lanjut').focus()) } }
    beku = jeda ? beku ?? m.w : null
    for (const k of m.kejadian) if (k.jenis === 'abaLewat') awasMotor = sekarang() + 2.5
    adegan?.terima(S, m.kejadian, m.w)
    suara.jeda(jeda); bunyikan(m.kejadian)
    const R = S.R[aku]
    if (R && D) {
      const [n, lama] = m.no[aku]
      if (!P) { P = buatPrediksi(R, (r, mm, dt) => (fase === 'main' && !jeda && S?.R[aku] ? D.majuRobot(S, aku, r, mm, dt) : r)); no = n }
      else { P.terima(R, n, lama); koreksi.push(P.koreksi()); if (koreksi.length > 40) koreksi.shift() }
    }
    $('#dijeda').hidden = !(jeda && layar === 'main')
    if (layar === 'main') perbaruiHud(); else tampil()
  } else if (m.t === 'pindah') { const n = aku >= 0 ? orang[aku].nama : ''; koneksi.tutup(); pindahHp(m.ke, kodeRuang, n) }
  else if (m.t === 'tolak') { if (layar === 'gabung') status(m.sebab); else tulis($('#pilih-pesan'), m.sebab) }
  else if (m.t === 'tutup') {
    tirai()
    if (m.sebab === 'pindah') putus('Permainan ini dibuka di tab lain.', 'Pakai di sini')
    else { pergi = true; tampil(); status('Ruang tidak ditemukan. Pindai ulang kode QR di TV.'); $('#gabung button').disabled = true }
  }
}
function putus(teks, tombol = 'Coba sekarang') { $('#putus').hidden = !teks; if (teks) { tulis($('#putus-teks'), teks); tulis($('#sambung'), tombol) } }

function masuk() {
  const kunci = kunciUntuk(`petasan-hp:${kodeRuang}`)
  koneksi?.tutup()
  koneksi = sambung({
    kode: kodeRuang, jenis: 'hp', kunci, api: 'petasan',
    // sambungan baru: server menghitung nomor urut dari nol, jadi prediksi dimulai ulang dari posisinya
    terhubung: () => { P = null; no = 0; terkirim = { x: 0, z: 0 }; koreksi = []; baru = true; putus(''); if (namaKu && aku < 0) koneksi.kirim({ t: 'gabung', nama: namaKu }) },
    sinyal: (tingkat, ms) => { ping = ms; if (!tingkat && aku < 0) { tirai(); status('Belum tersambung, mencoba lagi...') } if (tingkat) putus(''); else if (aku >= 0 && !pergi) { berhenti(); putus('Menyambung lagi. Bila lebih dari 5 detik, bot memainkan robotmu.') } },
    pesan: m => { pesan(m); if (m.t === 'tolak' && aku < 0) namaKu = '' },
  })
}

function tinggalkan() {
  berhenti(); koneksi.kirim({ t: 'keluar' }); pergi = true; namaKu = ''; tampil()
}
// pilihan kamera disimpan di HP ini: mengikuti robot, atau seluruh arena seperti di TV
let seluruh = localStorage.getItem('petasan-kamera') === 'seluruh'
const tandaiKamera = () => $('#kamera').setAttribute('aria-pressed', seluruh)
$('#kamera').onclick = () => { seluruh = !seluruh; localStorage.setItem('petasan-kamera', seluruh ? 'seluruh' : 'ikut'); lepasIntip(); tandaiKamera() }
tandaiKamera()
$('#jeda').onclick = () => koneksi.kirim({ t: 'jeda', nyala: !jeda })
$('#lanjut').onclick = () => koneksi.kirim({ t: 'jeda', nyala: false })
// layar penuh sejak ketukan pertama, sekalian mengunci arah mendatar bila perangkat mengizinkan
pasangLayarPenuh($('#penuh'), () => screen.orientation?.lock?.('landscape').catch(() => {}), { bawaan: true })
$('#siap').onclick = () => koneksi.kirim({ t: 'siap' })
$('#ketua-game').innerHTML = IKON_GAME
$('#ketua-game').onclick = () => bukaPilihGame('petasan', id => koneksi.kirim({ t: 'game', id }), 'tbl polos')
$('#ketua-arena').onchange = e => koneksi.kirim({ t: 'arena', id: e.target.value })
$('#ketua-mulai').onclick = () => koneksi.kirim({ t: 'mulai' })
$('#ketua-bot').onclick = () => koneksi.kirim({ t: 'bot', tambah: true })
$('#ketua-hapus').onclick = () => koneksi.kirim({ t: 'bot', hapus: orang.map(o => o.bot).lastIndexOf(true) })
$('#keluar').onclick = () => { berhenti(); $('#tanya').returnValue = ''; $('#tanya').showModal() }
$('#tanya').addEventListener('close', () => { if ($('#tanya').returnValue === 'ya') tinggalkan() })
$('#lagi').onclick = () => { mauPilih = true; tampil() }
// keluar dari lobi: kursi dikosongkan, lalu halaman isi kode untuk memindai atau mengetik ruang lain
$('#keluar-lobi').onclick = () => { koneksi.kirim({ t: 'keluar' }); koneksi.tutup(); location.assign(`/perang-petasan/gabung/${location.search}`) }
$('#pergi').onclick = tinggalkan
$('#sambung').onclick = () => { putus(''); masuk() }

const dariAlamat = location.pathname.match(/\/gabung\/([A-Za-z]{4})\/?$/)?.[1]?.toUpperCase()
$('#nama').value = simpanan.ambil('petasan-nama') ?? ''
if (dariAlamat) { kodeRuang = dariAlamat; namaKu = namaPindahan(dariAlamat); status('Menyambung...'); masuk() }   // namaKu terisi bila datang dari game lain
else { $('#kode').hidden = $('#label-kode').hidden = $('#petunjuk').hidden = false; status(''); tirai() }

$('#gabung').onsubmit = e => {
  e.preventDefault()
  const nama = $('#nama').value.trim(), kode = dariAlamat ?? $('#kode').value.trim().toUpperCase()
  if (!nama) return status('Isi namamu dulu.')
  if (!/^[A-Z]{4}$/.test(kode)) return status('Kode terdiri dari 4 huruf.')
  simpanan.taruh('petasan-nama', nama); status('Menyambung...')
  if (!dariAlamat) return location.assign(`/perang-petasan/gabung/${kode}${location.search}`)
  pergi = false; namaKu = nama; koneksi.kirim({ t: 'gabung', nama })
}
tetapMenyala()

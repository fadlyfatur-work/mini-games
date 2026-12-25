// Halaman HP: bergabung, mengirim arah analog, memprediksi robot sendiri, dan menampilkan yang lain.
import { kunciUntuk, sambung, simpanan, tetapMenyala } from '/sambungan.js'
import { pasangAnalog } from './analog.js'
import { buatJam, buatJejak, buatPrediksi } from './sinkron.js'

const JEDA_KIRIM = 50, JEDA_ULANG = 500, DT_MAKS = 0.25   // ms, ms, detik (sama dengan server)
const $ = s => document.querySelector(s)
const UKUR = new URLSearchParams(location.search).has('ukur')
const sekarang = () => performance.now() / 1000
const jam = buatJam()
let adegan = null, memuat = false, koneksi = null, aku = -1, orang = [], J = [], P = null, lalu = 0
let mau = { x: 0, z: 0 }, terkirim = { x: 0, z: 0 }, no = 0, kirimTerakhir = 0
let ping = null, koreksi = [], gambarKe = 0, awalFps = 0, fps = 0

const status = teks => { $('#status').textContent = teks }

/** Kirim bila arah berubah (paling sering 20 kali sedetik), dan ulangi selama masih ditekan. */
function kirim(paksa = false) {
  if (!koneksi || aku < 0) return
  const kini = performance.now(), umur = kini - kirimTerakhir, berubah = mau.x !== terkirim.x || mau.z !== terkirim.z, jalan = !!(mau.x || mau.z)
  if (!(paksa ? berubah : (berubah && umur >= JEDA_KIRIM) || (jalan && umur >= JEDA_ULANG))) return
  terkirim = { ...mau }; kirimTerakhir = kini; no++
  P?.ubah(no, terkirim); koneksi.kirim({ t: 'gerak', no, ...terkirim })
}

const lepasGerak = pasangAnalog($('#gerak'), (x, z) => { mau = { x, z }; kirim(!x && !z) })
const lepasBidik = pasangAnalog($('#bidik'), (x, z) => { if (x || z) $('#bidik').style.setProperty('--sudut', `${Math.atan2(x, -z)}rad`) })
/** Panah keyboard, untuk mencoba dari laptop. */
const PANAH = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, ditekan = new Set()
function dariPanah() { let x = 0, z = 0; for (const k of ditekan) { x += PANAH[k][0]; z += PANAH[k][1] } const p = Math.max(1, Math.hypot(x, z)); mau = { x: x / p, z: z / p }; kirim(!x && !z) }
for (const jenis of ['keydown', 'keyup']) document.addEventListener(jenis, e => { if (aku < 0 || !PANAH[e.key]) return; e.preventDefault(); if (jenis === 'keydown') ditekan.add(e.key); else ditekan.delete(e.key); dariPanah() })
/** HP dikunci, pindah aplikasi, atau diputar tegak: robot berhenti saat itu juga. */
function berhenti() { lepasGerak(); lepasBidik(); ditekan.clear(); mau = { x: 0, z: 0 }; kirim(true) }
document.addEventListener('visibilitychange', () => { if (document.hidden) berhenti() })
matchMedia('(orientation: portrait)').addEventListener('change', e => { if (e.matches) berhenti() })
document.addEventListener('contextmenu', e => { if (aku >= 0) e.preventDefault() })

async function mulaiMain() {
  document.body.classList.add('bermain'); $('#gabung').hidden = true; $('#main').hidden = false; $('#ukur').hidden = !UKUR
  if (memuat) return
  memuat = true
  $('#putus').textContent = 'Memuat arena...'
  try {
    const { buatAdegan } = await import('./gambar.js')
    adegan = buatAdegan($('#c'), { ringan: true })
  } catch { memuat = false; $('#putus').textContent = 'Arena gagal dimuat. Muat ulang halaman.'; return }
  $('#putus').textContent = ''
  adegan.kameraIkut(aku); adegan.ukur(); new ResizeObserver(() => adegan.ukur()).observe($('#c'))
  siapa(); lalu = awalFps = sekarang(); requestAnimationFrame(putar)
}
function siapa() { const s = $('#siapa'); s.textContent = orang[aku]?.nama ?? ''; if (adegan) s.style.setProperty('--warna', adegan.warna(aku)) }

function pesan(m) {
  if (m.t === 'ruang') {
    orang = m.orang; aku = m.aku
    if (aku >= 0) { siapa(); mulaiMain() } else status('')
  } else if (m.t === 'keadaan') {
    jam.terima(m.w, sekarang())
    m.R.forEach(([x, z, hadap, n, lama], i) => {
      if (i !== aku) return (J[i] ??= buatJejak()).tambah(m.w, { x, z, hadap })
      if (!P) { P = buatPrediksi({ x, z, hadap }); no = n }
      else { P.terima({ x, z, hadap }, n, lama); koreksi.push(P.koreksi()); if (koreksi.length > 40) koreksi.shift() }
    })
  } else if (m.t === 'tolak') status(m.sebab)
  else if (m.t === 'tutup') {
    const teks = m.sebab === 'pindah' ? 'Permainan ini dibuka di tab lain.' : 'Ruang tidak ditemukan. Pindai ulang kode QR di TV.'
    if (aku >= 0) $('#putus').textContent = teks
    status(teks); $('#gabung button').disabled = true
  }
}

function putar() {
  const kini = sekarang(), dt = Math.min(DT_MAKS, kini - lalu); lalu = kini
  kirim()
  const t = jam.kini(kini)
  orang.forEach((_, i) => { if (i !== aku) adegan.robot(i, J[i]?.di(t) ?? null) })
  if (P) adegan.robot(aku, P.maju(dt))
  adegan.kameraIkut(aku); adegan.gambar()
  gambarKe++
  if (kini - awalFps >= 1) { fps = Math.round(gambarKe / (kini - awalFps)); gambarKe = 0; awalFps = kini; if (UKUR) tulisUkur() }
  requestAnimationFrame(putar)
}
function tulisUkur() {
  const rata = koreksi.length ? koreksi.reduce((a, b) => a + b, 0) / koreksi.length : 0
  $('#ukur').textContent = `ping ${ping ?? '-'} ms · koreksi ${rata.toFixed(3)} · ${fps} FPS`
}

function masuk(kode, nama) {
  const kunci = kunciUntuk(`petasan-hp:${kode}`)
  koneksi?.tutup()
  koneksi = sambung({
    kode, jenis: 'hp', kunci, api: 'petasan',
    // sambungan baru: server menghitung nomor urut dari nol, jadi prediksi dimulai ulang dari posisinya
    terhubung: () => { P = null; no = 0; terkirim = { x: 0, z: 0 }; koreksi = []; if (nama && aku < 0) koneksi.kirim({ t: 'gabung', nama }) },
    sinyal: (tingkat, ms) => { ping = ms; const s = $('#putus'); if (!tingkat) s.textContent = 'Sambungan terputus, menyambung lagi...'; else if (s.textContent.startsWith('Sambungan')) s.textContent = '' },
    pesan: m => { pesan(m); if (m.t === 'tolak') nama = '' },
  })
  return { gabung(baru) { nama = baru; koneksi.kirim({ t: 'gabung', nama }) } }
}

const dariAlamat = location.pathname.match(/\/gabung\/([A-Za-z]{4})\/?$/)?.[1]?.toUpperCase()
let pintu = null
$('#nama').value = simpanan.ambil('petasan-nama') ?? ''
if (dariAlamat) { status('Menyambung...'); pintu = masuk(dariAlamat, '') }
else { $('#kode').hidden = $('#label-kode').hidden = false; status('') }

$('#gabung').onsubmit = async e => {
  e.preventDefault()
  const nama = $('#nama').value.trim(), kode = dariAlamat ?? $('#kode').value.trim().toUpperCase()
  if (!nama) return status('Isi namamu dulu.')
  if (!/^[A-Z]{4}$/.test(kode)) return status('Kode terdiri dari 4 huruf.')
  simpanan.taruh('petasan-nama', nama); status('Menyambung...')
  if (!dariAlamat) return location.assign(`/perang-petasan/gabung/${kode}${location.search}`)
  pintu.gabung(nama)
}
tetapMenyala()

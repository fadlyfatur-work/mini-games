// Layar TV: membuat ruang, lobi (pemain dan bot), papan nama selama ronde, dan hasil.
import qrcode from '/vendor/qrcode.js'
import { MENONTON, sambung, simpanan, tetapMenyala, pindahLayar } from '/sambungan.js'
import { bahayaSempit } from './akhir.js'
import { ARENA } from './arena.js'
import { LEBAR, pagar, TINGGI } from './aturan.js'
import { buatAdegan } from './gambar.js'
import { buatPemotret, potretWajah } from './potret.js'
import { ROBOT } from './robot.js'
import { syaratMulai } from './syarat.js'
import { buatJam } from './sinkron.js'
import { pasangLayarPenuh } from './alat.js'
import { buatSimak, robotBaru } from './simak.js'
import { suara } from './suara.js'

const MAKS = 5
const $ = s => document.querySelector(s)
const UKUR = new URLSearchParams(location.search).has('ukur')   // diteruskan ke HP lewat QR, untuk uji jeda
const sekarang = () => performance.now() / 1000
const pemotret = buatPemotret(), WAJAH = potretWajah(pemotret); pemotret.tutup()
const adegan = buatAdegan($('#c')), jam = buatJam()

let koneksi = null, orang = [], fase = null, ketua = -1, arena = ARENA[0].id, S = null, hitung = 0, awasMotor = 0
let beku = null          // saat dijeda: waktu gambar ditahan, sehingga robot dan penonton ikut diam

const status = teks => { $('#status').textContent = teks }
const tulis = (el, teks) => { if (el.textContent !== teks) el.textContent = teks }
/** Tirai spinner: tampil sampai ruang siap; tanpa teks berarti selesai. */
const tirai = teks => { $('#muat').hidden = !teks; if (teks) tulis($('#muat span'), teks) }
const robot = id => ROBOT.find(r => r.id === id)
function wajah(img, id) { img.src = WAJAH[id] ?? 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; img.style.setProperty('--w', adegan.warna(id)) }
const elemen = (tag, isi = {}) => Object.assign(document.createElement(tag), isi)
const gambarWajah = () => elemen('img', { className: 'wajah', alt: '', width: 220, height: 250 })

// ---------- lobi ----------
const KURSI = Array.from({ length: MAKS }, (_, i) => {
  const li = elemen('li'), img = gambarWajah(), nama = elemen('b'), ket = elemen('span'), tanda = elemen('small'), hapus = elemen('button', { type: 'button', className: 'tbl polos', textContent: 'Hapus bot' })
  hapus.onclick = () => { koneksi.kirim({ t: 'bot', hapus: i }); $('#bot').focus() }
  li.append(img, nama, ket, tanda, hapus); $('#kursi').append(li)
  return { li, img, nama, ket, tanda, hapus }
})
/** Tombol arena: nama beserta denah pagarnya. */
const PILIHAN = ARENA.map(({ id, nama }) => {
  const b = elemen('button', { type: 'button' }), c = elemen('canvas', { width: LEBAR * 10, height: TINGGI * 10 }), g = c.getContext('2d')
  for (let z = 0; z < TINGGI; z++) for (let x = 0; x < LEBAR; x++) { g.fillStyle = pagar(x, z, id) ? '#2E1F16' : '#E4DCCB'; g.fillRect(x * 10, z * 10, 10, 10) }
  c.setAttribute('aria-hidden', 'true'); b.dataset.arena = id; b.append(c, nama)
  b.onclick = () => koneksi?.kirim({ t: 'arena', id }); $('#arena').append(b)
  return b
})
function lobi() {
  for (const b of PILIHAN) b.setAttribute('aria-pressed', b.dataset.arena === arena)
  KURSI.forEach((k, i) => {
    const o = orang[i]
    k.li.className = o ? '' : 'kosong'; k.img.hidden = !o; k.hapus.hidden = !o?.bot
    if (o) wajah(k.img, o.robot)
    tulis(k.nama, o?.nama ?? 'Kosong')
    tulis(k.ket, o ? (o.robot ? robot(o.robot).nama : 'Memilih robot') : i ? 'Menunggu pemain' : 'Belum ada pemain')
    tulis(k.tanda, !o ? '' : !o.ada ? 'terputus' : [i === ketua && 'ketua', o.siap && !o.bot && 'siap'].filter(Boolean).join(', '))
    k.hapus.setAttribute('aria-label', o?.bot ? `Hapus ${o.nama}` : 'Hapus bot')
  })
  const { boleh, teks } = syaratMulai(orang)
  $('#mulai').hidden = !boleh; $('#bot').disabled = !koneksi || orang.length >= MAKS
  tulis($('#syarat'), teks)
}

// ---------- ronde ----------
let KARTU = [], kunciPapan = ''
function susunPapan() {
  const kunci = JSON.stringify(S.R.map((R, i) => [R.robot, orang[i]?.nama]))
  if (kunci === kunciPapan) return
  kunciPapan = kunci
  for (const k of KARTU) k.el.remove()
  KARTU = S.R.map((R, i) => {
    const el = elemen('div', { className: 'pemain plat' }), img = gambarWajah(), isi = elemen('div'), baris = elemen('div', { className: 'baris' }), nama = elemen('span', { textContent: orang[i]?.nama ?? '' }), hp = elemen('span'), darah = elemen('div', { className: 'darah' }), batang = elemen('i')
    wajah(img, R.robot); darah.setAttribute('aria-hidden', 'true'); baris.append(nama, hp); darah.append(batang); isi.append(baris, darah); el.append(img, isi)
    return { el, hp, darah, batang }
  })
  const tengah = Math.ceil(KARTU.length / 2)
  $('#waktu').before(...KARTU.slice(0, tengah).map(k => k.el)); $('#waktu').after(...KARTU.slice(tengah).map(k => k.el))
}
function papan() {
  susunPapan()
  S.R.forEach((R, i) => {
    const k = KARTU[i]
    tulis(k.hp, R.hidup ? String(Math.round(R.hp)) : 'Gugur'); k.batang.style.width = `${R.hidup ? R.hp : 0}%`; k.darah.classList.toggle('tipis', R.hp <= 35); k.el.classList.toggle('gugur', !R.hidup)
  })
  const sisa = Math.max(0, Math.ceil(S.durasi - S.t))
  tulis($('#waktu'), `${Math.floor(sisa / 60)}:${String(sisa % 60).padStart(2, '0')}`); $('#waktu').classList.toggle('genting', S.t >= S.durasi * 2 / 3)
}
function hasil() {
  const U = [...S.selesai.urutan].sort((a, b) => a.peringkat - b.peringkat), juara = U.filter(u => u.peringkat === 1), nama = u => orang[u.i]?.nama ?? ''
  tulis($('#juara'), juara.length > 1 ? `Seri: ${juara.map(nama).join(' dan ')}` : `${nama(juara[0])} menang!`)
  wajah($('#juara-wajah'), S.R[juara[0].i].robot)
  $('#peringkat').replaceChildren(...U.map(u => {
    const R = S.R[u.i], li = elemen('li'), img = gambarWajah(); wajah(img, R.robot)
    li.append(img, elemen('span', { textContent: `${u.peringkat}. ${nama(u)}` }), elemen('span', { textContent: R.hidup ? `${Math.round(R.hp)} HP` : 'Gugur' }))
    return li
  }))
}

function tampil() {
  const selesai = fase === 'hasil' && !!S?.selesai, main = fase === 'hitung' || fase === 'main' || fase === 'hasil'
  const tadiSelesai = !$('#hasil').hidden
  $('#lobi').hidden = main; $('#papan').hidden = !main || selesai || !S; $('#hasil').hidden = !selesai
  const angka = fase === 'hitung' && hitung > 0; $('#hitung').hidden = !angka; if (angka) tulis($('#hitung'), String(Math.ceil(hitung)))
  const awas = !S || selesai || !main ? '' : awasMotor > sekarang() ? 'Awas, motor kurir!' : bahayaSempit(S).length ? 'Arena menyempit. Menjauh dari tepi!' : ''
  $('#awas').hidden = !awas; tulis($('#awas'), awas)
  const bisaJeda = fase === 'hitung' || fase === 'main', tadiJeda = !$('#dijeda').hidden
  $('#jeda').hidden = !bisaJeda; $('#dijeda').hidden = !(bisaJeda && beku !== null)
  if (tadiJeda !== !$('#dijeda').hidden) (tadiJeda ? $('#jeda') : $('#lanjut')).focus()
  if (!main) lobi()
  else if (selesai) { if (!tadiSelesai) { hasil(); $('#lagi').focus() } }
  else if (S) papan()
}

const simak = buatSimak()
function bunyikan(kejadian) {
  const { bunyi, henti, musik } = simak({ fase, S, kejadian })
  henti.forEach(suara.henti); suara.musik(musik)
  for (const b of bunyi) suara.bunyi(b.id, b.kunci)
}

function pesan(m) {
  if (m.t === 'ruang') { requestAnimationFrame(() => requestAnimationFrame(() => tirai()));   // dua bingkai: arena sudah tergambar
    const tema = m.fase === 'lobi' && robotBaru(orang, m.orang); if (tema) suara.bunyi(`${tema}-tema`); orang = m.orang; fase = m.fase; arena = m.arena; ketua = m.ketua; if (fase === 'lobi') adegan.arena(arena); if (fase === 'lobi') { S = null; kunciPapan = ''; bunyikan([]) } if (fase !== 'hitung' && fase !== 'main') { beku = null; suara.jeda(false) } tampil() }
  else if (m.t === 'keadaan') {
    jam.terima(m.w, sekarang()); S = m.S; hitung = m.hitung; beku = m.jeda ? beku ?? m.w : null
    for (const k of m.kejadian) if (k.jenis === 'abaLewat') awasMotor = sekarang() + 2.5
    adegan.terima(S, m.kejadian, m.w); tampil(); suara.jeda(!!m.jeda); bunyikan(m.kejadian)
    // untuk uji: yang digambar harus sama dengan potretnya
    if (UKUR) document.body.dataset.gambar = JSON.stringify({ gambar: adegan.jumlah(), potret: { tumpuk: S.tumpuk.filter(Boolean).length, item: S.item.length, bom: S.bom.length, robot: S.R.length }, beban: adegan.beban(), memori: adegan.memori() })
  } else if (m.t === 'tolak') tulis($('#syarat'), m.sebab)
  else if (m.t === 'pindah') { koneksi.tutup(); pindahLayar('petasan', m.ke, new URLSearchParams(location.search).get('kode')) }
  else if (m.t === 'tutup' && m.sebab === 'tidakAda') location.replace(location.pathname)
}
function sambungan(teks) { $('#sambungan').hidden = !teks; tulis($('#sambungan'), teks) }

/** Ruang dari ?kode= dipakai lagi bila masih ada, supaya memuat ulang tidak mengusir pemain. */
async function ruang() {
  let kode = new URLSearchParams(location.search).get('kode')?.toUpperCase()
  if (kode && /^[A-Z]{4}$/.test(kode) && (await (await fetch(`/api/petasan/${kode}`)).json()).ada) return { kode, kunci: simpanan.ambil(`petasan:${kode}`) ?? '' }
  if (MENONTON) { location.replace('/admin/'); return new Promise(() => {}) }   // ruang yang ditonton sudah tidak ada
  const res = await fetch('/api/petasan', { method: 'POST' }); if (!res.ok) throw new Error('gagal')
  const baru = await res.json(); simpanan.taruh(`petasan:${baru.kode}`, baru.kunci); history.replaceState(null, '', `?kode=${baru.kode}${UKUR ? '&ukur' : ''}`)
  return baru
}

async function mulai() {
  $('#ulang').hidden = true; $('#qr').hidden = $('#ajakan').hidden = $('#kode').hidden = true; status('Menyiapkan ruang...'); tirai('Menyiapkan ruang...')
  let kode, kunci
  try { ({ kode, kunci } = await ruang()) } catch { status('Ruang belum bisa dibuat. Periksa sambungan, lalu coba lagi.'); $('#ulang').hidden = false; tirai(); return }
  const tautan = `${location.origin}/perang-petasan/gabung/${kode}${UKUR ? '?ukur' : ''}`, q = qrcode(0, 'M'); q.addData(tautan); q.make()
  $('#qr').hidden = $('#ajakan').hidden = $('#kode').hidden = false
  $('#qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $('#kode').textContent = kode; $('#qr').title = tautan
  status(['localhost', '127.0.0.1'].includes(location.hostname) ? 'Supaya HP bisa masuk, buka halaman ini lewat alamat IP laptop.' : '')
  koneksi = sambung({ kode, jenis: 'layar', kunci, api: 'petasan', pesan, sinyal: tingkat => sambungan(tingkat ? '' : 'Sambungan terputus, menyambung lagi...') })
  lobi()
}

$('#ulang').onclick = mulai
document.addEventListener('click', e => { if (e.target.closest('.tbl, .arena-daftar button, .alat button:not([data-suara])')) suara.bunyi('tombol') })
// tanpa satu klik di layar ini, peramban tidak membunyikan apa pun (misalnya ronde dimulai dari HP)
suara.saatBerubah(() => { $('#ketuk-suara').hidden = !suara.nyala || suara.aktif })
$('#bot').onclick = () => koneksi.kirim({ t: 'bot', tambah: true })
$('#mulai').onclick = () => koneksi.kirim({ t: 'mulai' })
$('#lagi').onclick = () => koneksi.kirim({ t: 'lagi' })
$('#jeda').onclick = () => koneksi.kirim({ t: 'jeda', nyala: beku === null })
$('#lanjut').onclick = () => koneksi.kirim({ t: 'jeda', nyala: false })
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#dijeda').hidden && !$('#tanya-pilih').open) $('#lanjut').click() })
pasangLayarPenuh($('#penuh'))
const keBeranda = () => location.assign('/')
$('#pilih-game').onclick = () => { if (fase !== 'hitung' && fase !== 'main') return keBeranda(); $('#tanya-pilih').returnValue = ''; $('#tanya-pilih').showModal() }
$('#tanya-pilih').addEventListener('close', () => { if ($('#tanya-pilih').returnValue === 'ya') keBeranda() })

function putar(ts) { adegan.gambar(beku ?? jam.kini(ts / 1000), jam.tunda(ts / 1000)); requestAnimationFrame(putar) }
addEventListener('resize', adegan.ukur)
tetapMenyala(); adegan.ukur(); lobi(); requestAnimationFrame(putar); mulai()

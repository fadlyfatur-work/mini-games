// Layar TV: membuat ruang, menampilkan kode dan daftar pemain, lalu menggambar posisi yang dikirim server.
import qrcode from '/vendor/qrcode.js'
import { sambung, simpanan, tetapMenyala } from '/sambungan.js'
import { buatJam } from './sinkron.js'
import { buatAdegan } from './gambar.js'

const $ = s => document.querySelector(s)
const adegan = buatAdegan($('#c')), jam = buatJam()
let orang = []
const UKUR = new URLSearchParams(location.search).has('ukur')   // diteruskan ke HP lewat QR, untuk uji jeda

const status = teks => { $('#status').textContent = teks }
const sekarang = () => performance.now() / 1000

function daftar() {
  $('#nama').replaceChildren(...orang.map((o, i) => {
    const li = document.createElement('li'); li.style.setProperty('--warna', adegan.warna(o.robot)); li.textContent = o.nama
    if (!o.ada) { const s = document.createElement('small'); s.textContent = 'terputus'; li.append(s) }
    return li
  }))
  status(orang.length ? '' : 'Belum ada pemain.')
}

function pesan(m) {
  if (m.t === 'ruang') { orang = m.orang; daftar() }
  else if (m.t === 'keadaan') {
    jam.terima(m.w, sekarang()); adegan.terima(m.S, m.kejadian, m.w)
    // untuk uji: yang digambar harus sama dengan potretnya
    if (UKUR) document.body.dataset.gambar = JSON.stringify({ gambar: adegan.jumlah(), potret: { tumpuk: m.S.tumpuk.filter(Boolean).length, item: m.S.item.length, bom: m.S.bom.length, robot: m.S.R.length }, beban: adegan.beban(), memori: adegan.memori() })
  }
  else if (m.t === 'tutup' && m.sebab === 'tidakAda') location.replace(location.pathname)
}

/** Ruang dari ?kode= dipakai lagi bila masih ada, supaya memuat ulang tidak mengusir pemain. */
async function ruang() {
  let kode = new URLSearchParams(location.search).get('kode')?.toUpperCase()
  if (kode && /^[A-Z]{4}$/.test(kode) && (await (await fetch(`/api/petasan/${kode}`)).json()).ada) return { kode, kunci: simpanan.ambil(`petasan:${kode}`) ?? '' }
  const res = await fetch('/api/petasan', { method: 'POST' }); if (!res.ok) throw new Error('gagal')
  const baru = await res.json(); simpanan.taruh(`petasan:${baru.kode}`, baru.kunci); history.replaceState(null, '', `?kode=${baru.kode}${UKUR ? '&ukur' : ''}`)
  return baru
}

async function mulai() {
  $('#ulang').hidden = true; status('Menyiapkan ruang...')
  let kode, kunci
  try { ({ kode, kunci } = await ruang()) } catch { status('Ruang belum bisa dibuat. Periksa sambungan, lalu coba lagi.'); $('#ulang').hidden = false; return }
  const tautan = `${location.origin}/perang-petasan/gabung/${kode}${UKUR ? '?ukur' : ''}`, q = qrcode(0, 'M'); q.addData(tautan); q.make()
  $('#qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $('#kode').textContent = kode; $('#qr').title = tautan
  if (['localhost', '127.0.0.1'].includes(location.hostname)) $('#ajakan').textContent = 'Supaya HP bisa masuk, buka halaman ini lewat alamat IP laptop.'
  daftar()
  sambung({ kode, jenis: 'layar', kunci, api: 'petasan', pesan, sinyal: tingkat => { if (!tingkat) status('Sambungan terputus, menyambung lagi...'); else if ($('#status').textContent.startsWith('Sambungan')) daftar() } })
}

function putar() {
  adegan.gambar(jam.kini(sekarang())); requestAnimationFrame(putar)
}

$('#ulang').onclick = mulai
new ResizeObserver(() => adegan.ukur()).observe($('#c'))
tetapMenyala(); adegan.ukur(); requestAnimationFrame(putar); mulai()

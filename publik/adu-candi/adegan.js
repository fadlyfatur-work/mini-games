// Adegan animasi power up, kartu serangan, dan Genderang Perang, dipindahkan dari docs/animasi/adegan.js
// dengan nama dan angka pemain yang sebenarnya. Kanvas logis 192 x 128 (HP: 120 x 216), diperbesar 4x.
// Teks digambar setelah diperbesar agar tetap tajam.
import { gambarBalok, gambarBentuk, gambarCandi, gambarIkon, gambarTokoh } from './gambar.js'
import { warnaBalok } from './meja.js'

const K = 4, FPS = 12, BIASA = 40
const LAMA = { 'skill-hukum-kalingga': 76, 'skill-cetak-biru': 76, 'kartu-gempa': 56, 'kartu-amuk-batara-kala': 76, 'hp-kala-korban': 76, 'hp-kala-pemilik': 76 }
const UKURAN = { 'hp-kala-korban': [120, 216], 'hp-kala-pemilik': [120, 216] }

// diisi sebelum tiap bingkai digambar
let x, D, tulisan, tempelan

const kanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
const R = (w, a, b, c, d) => { x.fillStyle = w; x.fillRect(Math.round(a), Math.round(b), c, d) }
const jepit = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const maju = (t, a, b) => jepit((t - a) / (b - a))
const antara = (a, b, p) => a + (b - a) * p
const teks = (isi, cx, cy, warna = '#ffe6ae', px = 40, huruf = 'VT323') => tulisan.push({ isi, cx, cy, warna, px, huruf })
const judul = isi => teks(isi, 96, 9, '#ffa31a', 32, "'Press Start 2P'")
const ket = isi => teks(isi, 96, 121)

// ---------- data pemain ----------
const pendek = (nama, n = 8) => nama.length > n ? nama.slice(0, n - 1) + '.' : nama
const namaDari = (i, n) => pendek(D.pemain[i]?.nama ?? 'Lawan', n)
const pelaku = n => namaDari(D.pelaku, n)
const korban = n => D.korban == null ? 'Lawan' : namaDari(D.korban, n)
const tokohDari = (i, cadangan) => D.pemain[i]?.tokoh ?? cadangan
const lawan = () => D.pemain.map((p, i) => ({ ...p, i })).filter(p => p.i !== D.pelaku)
const jamRonde = () => { const s = Math.ceil((D.sisa ?? 0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

const simpan = new Map()
const sekali = (kunci, buat) => { if (!simpan.has(kunci)) simpan.set(kunci, buat()); return simpan.get(kunci) }
const tokohKecil = id => sekali(id, () => { const c = kanvas(27, 29); gambarTokoh(c, id); return c })
const orang = (id, a, b, skala = 2) => x.drawImage(tokohKecil(id), Math.round(a), Math.round(b), 27 * skala, 29 * skala)
const lambang = (nama, a, b, skala = 1) => x.drawImage(sekali('ikon:' + nama, () => gambarIkon(nama)), Math.round(a), Math.round(b), 18 * skala, 18 * skala)
const candi = tinggi => { const c = kanvas(34, 62); gambarCandi(c, tinggi, D.target); return c }

function latar(langit = '#271a44') {
  R(langit, 0, 0, 192, 128)
  for (let i = 0; i < 192; i += 16) R('rgba(110,90,170,.28)', i, 0, 1, 128)
  for (let j = 0; j < 128; j += 16) R('rgba(110,90,170,.28)', 0, j, 192, 1)
  R('#1a1026', 0, 0, 192, 18); R('#1a1026', 0, 113, 192, 15)
}
const salin = g => g.map(b => [...b])
const batuDi = (a, b, k) => gambarBalok(x, Math.round(a), Math.round(b), 8, k)
/** Susunan contoh yang selalu sama untuk biji yang sama: ini gambar ilustrasi, bukan papan pemain. */
function susunan(biji, padat) {
  let n = biji; const acak = () => (n = (n * 16807) % 2147483647) / 2147483647
  const g = Array.from({ length: 8 }, () => Array.from({ length: 10 }, () => acak() < padat ? 'abcdefg'[acak() * 7 | 0] : ''))
  g.forEach((baris, j) => { baris[(j * 3 + biji) % 10] = '' })
  for (let i = 0; i < 10; i++) g[(i * 3 + biji) % 8][i] = ''
  return g
}
const PADAT = () => susunan(61, .5)
function papan(ox, oy, g, tepi = '#1a1026') {
  R(tepi, ox - 3, oy - 3, 86, 70); R('#140d25', ox - 1, oy - 1, 82, 66)
  for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) R((i + j) % 2 ? '#1b1230' : '#221839', ox + i * 8, oy + j * 8, 8, 8)
  g.forEach((baris, j) => baris.forEach((k, i) => k && batuDi(ox + i * 8, oy + j * 8, k)))
}
// percikan debu: kotak kecil menyebar dari satu titik, p dari 0 sampai 1
function percik(a, b, p, warna = '#ffe6ae', jauh = 10) {
  if (p <= 0 || p >= 1) return
  for (let i = 0; i < 8; i++) { const s = i * Math.PI / 4, r = 2 + p * jauh, u = p < .5 ? 2 : 1; R(warna, a + Math.cos(s) * r, b + Math.sin(s) * r, u, u) }
}
const getar = (t, a, b, kuat = 2) => t >= a && t < b ? [(t % 2 ? kuat : -kuat), (t % 3) - 1] : [0, 0]
function bar(a, b, w, isi, warna = '#4fc3d9') { R('#1a1026', a - 2, b - 2, w + 4, 10); R('#140d25', a, b, w, 6); R(warna, a, b, Math.round(w * isi), 6) }
// puing terbang dari satu titik ke titik lain dengan lintasan melengkung
function terbang(p, a1, b1, a2, b2, tinggi, k = 'p') { if (p > 0 && p < 1) batuDi(antara(a1, a2, p), antara(b1, b2, p) - Math.sin(p * Math.PI) * tinggi, k) }

/** HP tegak saat Batara Kala: hanya candi milik HP itu yang tampil besar. */
const kalaHp = kena => t => {
  const saya = D.pemain[kena ? D.korban : D.pelaku], beku = t >= 12 && t < 64, awal = saya?.candi ?? 0, turun = kena ? saya?.rontok ?? 0 : 0
  const rontok = Math.round(turun * maju(t, 26, 40)), [gx, gy] = turun ? getar(t, 26, 42, 3) : [0, 0]
  R(beku ? '#20243a' : '#271a44', 0, 0, 120, 216)
  for (let i = 0; i < 120; i += 16) R('rgba(110,90,170,.22)', i, 0, 1, 216)
  for (let j = 0; j < 216; j += 16) R('rgba(110,90,170,.22)', 0, j, 120, 1)
  R('#1a1026', 0, 0, 120, 34); R('#1a1026', 0, 196, 120, 20)
  teks('AMUK', 60, 10, '#ffa31a', 32, "'Press Start 2P'"); teks('BATARA KALA', 60, 24, '#ffa31a', 32, "'Press Start 2P'")
  R(beku ? '#8fd0f0' : '#4d3a7c', 40, 38, 40, 14); R('#1a1026', 42, 40, 36, 10)
  teks(jamRonde(), 60, 45.5, beku ? '#8fd0f0' : '#ffa31a', 32, "'Press Start 2P'")
  if (t >= 8 && t < 66) { x.globalAlpha = .45 * maju(t, 8, 18); lambang('kala', 15, 62, 5); x.globalAlpha = 1 }
  tempelan.push([candi(awal - rontok), 26 + gx, 54 + gy, 2])
  if (kena && turun) {
    if (t >= 18 && t < 40) for (let n = 0; n < 3; n++) { const p = ((t - 18) % 8) / 8, a = 20 + n * 40, b = 56 + p * 40; R('#ff7a2b', a, b, 7, 9); R('#ffd86b', a + 2, b + 2, 3, 5); percik(a + 3, 100 + n * 14, p, '#ffd86b', 16) }
    if (t >= 26 && t < 54) for (let n = 0; n < 16; n++) { const p = ((t - 26) * .05 + n / 16) % 1; R(n % 2 ? '#a2948f' : '#6f6478', 60 + (n % 2 ? 1 : -1) * (6 + (n * 7) % 42) * p, 80 + p * p * 96, 4, 4) }
    if (t >= 32) teks('-' + turun, 60, 112, '#ff8b7a', 112, "'Press Start 2P'")
  } else if (!kena) {
    if (t >= 20) { const kilau = t % 12 < 6 ? '#f6c445' : '#ffd86b'; for (const [a, b, w, tg] of [[18, 51, 84, 2], [18, 179, 84, 2], [18, 51, 2, 130], [100, 51, 2, 130]]) R(kilau, a, b, w, tg) }
    lawan().filter(p => p.rontok > 0).forEach((p, n) => { if (t >= 26 + n * 6) teks(`${pendek(p.nama, 5)} -${p.rontok}`, n % 2 ? 84 : 36, 64 + Math.floor(n / 2) * 12, '#ff8b7a', 40) })
  }
  teks(`candi ${awal - rontok}/${D.target}`, 60, 186, rontok ? '#ff8b7a' : '#ffe6ae', 52)
  teks(t < 26 ? (kena ? 'Waktu berhenti' : 'Kartumu dilepas') : t < 64 ? (kena && turun ? 'Candimu dihantam' : 'Candimu aman') : 'Waktu jalan lagi', 60, 206)
}

const ADEGAN = {
  'serangan-puing'(t) {
    const g = PADAT(), tempat = [[1, 6], [6, 5], [3, 7], [8, 6], [5, 4], [0, 5]].slice(0, Math.max(1, Math.min(6, D.n || 4))), [dx, dy] = getar(t, 18, 30)
    for (const [i, j] of tempat) g[j][i] = ''
    latar(); judul('PUING!'); ket(`Puing jatuh di papan ${korban()}`)
    papan(56 + dx, 34 + dy, g, t >= 16 && t < 30 ? '#c4553d' : '#1a1026')
    tempat.forEach(([i, j], n) => { const jatuh = maju(t, 3 + n * 2, 15 + n * 2); batuDi(56 + dx + i * 8, antara(18, 34 + dy + j * 8, jatuh * jatuh), 'p'); percik(60 + i * 8, 38 + j * 8, maju(t, 15 + n * 2, 26 + n * 2), '#d5c5f0') })
  },

  'skill-pasukan-jin'(t) {
    const g = PADAT()
    g[6] = ['b', 'c', 'b', 'd', 'e', 'a', '', 'f', 'g', 'c']; g[7] = ['d', 'e', 'a', '', 'b', 'c', 'f', 'g', 'd', 'e']
    const angkat = maju(t, 20, 30), isi = salin(g); if (t >= 20) { isi[6].fill(''); isi[7].fill('') }
    latar(); judul('PASUKAN JIN'); ket(`2 baris terbawah ${pelaku()} kosong`)
    orang('bondowoso', 16, 40 + (t % 8 < 4 ? 0 : 2))
    for (let i = 0; i < 10; i++) R('#b58cff', 18 + (i * 17 + t * 3) % 52, 98 - (i * 11 + t * 4) % 62, 2, 2)
    papan(100, 34, isi, '#ffa31a')
    if (t >= 20 && angkat < 1) for (const j of [6, 7]) g[j].forEach((k, i) => k && batuDi(100 + i * 8, 34 + j * 8 - angkat * 74, k))
    const datang = maju(t, 6, 20)
    if (t >= 6 && t < 32) for (let n = 0; n < 3; n++) {
      const a = antara(48, 104 + n * 28, datang), b = antara(60, 84, datang) - angkat * 74 + ((t + n * 3) % 6 < 3 ? 0 : 2)
      R('#1a1026', a - 1, b - 1, 13, 11); R('#b58cff', a, b, 11, 9); R('#b58cff', a + 2, b + 9, 3, 3); R('#b58cff', a + 7, b + 9, 2, 2); R('#1a1026', a + 2, b + 3, 2, 2); R('#1a1026', a + 7, b + 3, 2, 2); R('#fff', a - 2, b + 5, 3, 2); R('#fff', a + 10, b + 5, 3, 2)
    }
    for (let i = 0; i < 4; i++) percik(108 + i * 22, 90, maju(t, 20, 32), '#d9b8ff')
  },

  'skill-kokok-palsu'(t) {
    const fajar = maju(t, 6, 12) - maju(t, 30, 38)
    latar(); R(`rgba(255,157,72,${fajar * .55})`, 0, 18, 192, 95)
    judul('KOKOK PALSU'); ket('Cakra semua lawan jadi 0')
    orang('jonggrang', 8, 46)
    const a = 66, b = 58 - (t >= 8 && t < 26 ? 3 : 0)   // ayam jago
    R('#1a1026', a - 1, b + 5, 22, 18); R('#e9e3d2', a, b + 8, 16, 12); R('#c4553d', a - 4, b + 4, 6, 8); R('#3f63c9', a - 6, b + 8, 5, 6)
    R('#e9e3d2', a + 11, b, 9, 10); R('#d23b2f', a + 13, b - 4, 6, 4); R('#d23b2f', a + 18, b + 6, 3, 5); R('#1a1026', a + 16, b + 2, 2, 2)
    R('#f6c445', a + 20, b + (t >= 8 && t < 26 && t % 4 < 2 ? 1 : 3), 5, 2); if (t >= 8 && t < 26 && t % 4 < 2) R('#f6c445', a + 20, b + 6, 4, 2)
    R('#f6c445', a + 4, b + 20, 2, 6); R('#f6c445', a + 11, b + 20, 2, 6)
    if (t >= 8 && t < 26) { teks('KUKURUYUK!', 74, 30, '#fff', 44); for (let i = 1; i <= 3; i++) { const r = ((t * 2 + i * 6) % 18); R('#ffe6ae', 96 + r, 56 - r / 2, 2, 2); R('#ffe6ae', 98 + r, 62, 2, 2); R('#ffe6ae', 96 + r, 68 + r / 2, 2, 2) } }
    const turun = maju(t, 14, 30)
    lawan().slice(0, 4).forEach((p, n) => {
      const y = 30 + n * 21, awal = [1, .7, .45, .85][n], isi = awal * (1 - turun)
      teks(pendek(p.nama), 150, y - 1, '#ffe6ae', 36); bar(122, y + 5, 56, isi, awal === 1 && turun === 0 ? '#ffa31a' : '#4fc3d9')
      percik(122 + 56 * isi, y + 8, t % 6 / 6 * (turun > 0 && turun < 1 ? 1 : 0), '#4fc3d9', 6)
    })
  },

  'skill-sumpah-palapa'(t) {
    latar(); judul('SUMPAH PALAPA'); ket(`${pelaku()} kebal 10 detik`)
    orang('gajahmada', 16, 40 - (t >= 4 && t < 10 ? 4 : 0))
    const ada = t >= 8
    papan(100, 38, PADAT(), ada ? '#f6c445' : '#1a1026')
    if (ada) {
      const r = maju(t, 8, 14), tebal = t % 8 < 4 ? 2 : 1, w = Math.round(98 * r), tg = Math.round(82 * r), a = 140 - w / 2, b = 70 - tg / 2
      R('rgba(246,196,69,.16)', a, b, w, tg)
      for (const [p, q, u, v] of [[a + 6, b, w - 12, tebal], [a + 6, b + tg - tebal, w - 12, tebal], [a, b + 6, tebal, tg - 12], [a + w - tebal, b + 6, tebal, tg - 12]]) R('#f6c445', p, q, u, v)
      for (const [p, q] of [[a + 2, b + 2], [a + w - 6, b + 2], [a + 2, b + tg - 6], [a + w - 6, b + tg - 6]]) R('#f6c445', p, q, 4, 4)
      lambang('tameng', 74, 66)
    }
    for (const [mulai, a2, b2] of [[14, 116, 22], [19, 164, 22], [24, 184, 58]]) {
      terbang(maju(t, mulai, mulai + 7), 186, 20 + (mulai - 14) * 2, a2, b2 + 6, 6)
      percik(a2 + 4, b2 + 10, maju(t, mulai + 7, mulai + 14), '#f6c445', 12)
      terbang(maju(t, mulai + 7, mulai + 13), a2, b2 + 6, a2 + 30, b2 - 24, 8)
    }
  },

  'skill-hukum-kalingga'(t) {
    const kiri = susunan(11, .34), kanan = susunan(29, .34), sasar = [[1, 1], [4, 2], [7, 1], [3, 4]]
    for (const [i, j] of sasar) kanan[j][i] = t >= 62 ? 'p' : ''
    const kena = t >= 40
    latar(); judul('HUKUM KALINGGA')
    ket(t < 22 ? `1. ${pelaku()} pasang perisai cermin` : t < 44 ? `2. Lawan kirim puing ke ${pelaku()}` : '3. Puing balik ke pengirimnya')
    orang('shima', 8, 18, 1); teks(pelaku(), 52, 33); teks('Lawan', 144, 33)
    papan(8, 46, kiri, '#ffa31a'); papan(104, 46, kanan)
    if (t >= 8 && t < 52) {
      const c = kena && t < 46 ? '#fff' : '#8fd0f0', r = maju(t, 8, 16)
      R(`rgba(143,208,240,${kena && t < 46 ? .45 : .2})`, 4, 42, Math.round(88 * r), 72)
      for (const [a, b, w, tg] of [[4, 42, 88, 2], [4, 111, 88, 2], [4, 42, 2, 70], [90, 42, 2, 70]]) R(c, a, b, Math.round(w * r), tg)
      for (let i = 0; i < 5; i++) R('#fff', 12 + i * 16 + (t % 8), 46 + i * 5, 2, 8)
    }
    sasar.forEach(([i, j], n) => {
      const d = n * 2, a = 16 + n * 20
      terbang(maju(t, 24 + d, 38 + d), 150, 66, a, 38, 20)
      if (t >= 38 + d && t < 46 + d) batuDi(a, 38, 'p')
      percik(a + 4, 42, maju(t, 38 + d, 46 + d), '#8fd0f0', 12)
      terbang(maju(t, 46 + d, 60 + d), a, 38, 104 + i * 8, 46 + j * 8, 26)
      if (t >= 60 + d && t < 62) batuDi(104 + i * 8, 46 + j * 8, 'p')
      percik(108 + i * 8, 50 + j * 8, maju(t, 60 + d, 68 + d), '#ff7a2b', 12)
    })
    if (t >= 56) teks('Aman!', 48, 78, '#8fd0f0', 56)
  },

  'skill-keris-gandring'(t) {
    const kiri = susunan(47, .34), kanan = susunan(29, .34)
    const keLawan = [[1, 1], [3, 3], [5, 1], [6, 4], [8, 2], [2, 5]], keDiri = [[4, 2], [7, 4]]
    for (const [i, j] of keLawan) kanan[j][i] = t >= 26 ? 'p' : ''
    for (const [i, j] of keDiri) kiri[j][i] = t >= 34 ? 'p' : ''
    const [gx, gy] = getar(t, 18, 24)
    latar(); judul('KERIS GANDRING'); ket(`6 puing ke ${korban()}, 2 ke ${pelaku()}`)
    orang('arok', 34, 19, 1); teks(korban(), 144, 36)
    papan(8, 46, kiri, '#ffa31a'); papan(104 + gx, 46 + gy, kanan, t >= 18 && t < 24 ? '#d23b2f' : '#1a1026')
    const p = maju(t, 6, 18)
    if (t >= 2 && t < 18) {
      const a = antara(62, 138, p), b = antara(30, 72, p) - Math.sin(p * Math.PI) * 26
      for (let i = 0; i < 14; i++) R('#1a1026', a + i - 1, b + i - 1, 5, 5)
      for (let i = 0; i < 11; i++) R(i % 2 ? '#dfe8f5' : '#aab7cc', a + i + (i % 4 < 2 ? 0 : 1), b + i, 3, 3)
      R('#f6c445', a - 4, b - 1, 9, 3); R('#f6c445', a - 1, b - 4, 3, 9); R('#8a5a33', a - 6, b - 6, 4, 4)
      for (let i = 1; i < 6; i++) R('#ff7a2b', a - i * 5, b - i * 2 + (t % 2) * 2, 2, 2)
    }
    percik(146, 80, maju(t, 18, 28), '#ff7a2b', 26)
    keLawan.forEach(([i, j], n) => { const q = maju(t, 19 + n, 25 + n); if (q > 0 && q < 1) batuDi(104 + i * 8, antara(20, 46 + j * 8, q * q), 'p'); percik(108 + i * 8, 50 + j * 8, maju(t, 25 + n, 31 + n)) })
    keDiri.forEach(([i, j], n) => { const q = maju(t, 28 + n * 2, 34 + n * 2); if (q > 0 && q < 1) batuDi(8 + i * 8, antara(20, 46 + j * 8, q * q), 'p'); percik(12 + i * 8, 50 + j * 8, maju(t, 34 + n * 2, 40 + n * 2)) })
  },

  'skill-cetak-biru'(t) {
    latar(); judul('CETAK BIRU')
    ket(t < 16 ? '1. Tekan Gunakan power up' : t < 48 ? `2. ${pelaku()} memilih 3 bentuk` : '3. Jadi 3 balok berikutnya')
    orang('gunadharma', 4, 36, 1.6)
    const bentuk = [0, 3, 9, 10, 14, 27, 4]
    const gambar = i => sekali('bentuk:' + i, () => gambarBentuk(bentuk[i], warnaBalok(bentuk[i])))
    const taruh = (c, cx, cy) => x.drawImage(c, Math.round(cx - c.width / 2), Math.round(cy - c.height / 2))
    const petak = i => [69 + (i % 4) * 34 + (i > 3 ? 17 : 0), i > 3 ? 63 : 35], laci = n => [78 + n * 40, 97]
    const pilihan = [[6, 22], [0, 30], [4, 38]]
    if (t < 16) {
      const tekan = t >= 9 && t < 14 ? 2 : 0
      R('#1a1026', 66, 48 + tekan, 112, 30); R('#ffa31a', 68, 50 + tekan, 108, 26)
      teks('Gunakan power up', 122, 63 + tekan, '#fff', 40)
      percik(122, 63, maju(t, 10, 18), '#ffe6ae', 40)
    } else {
      R('#1a1026', 51, 20, 138, 58); R('#2f55a8', 52, 21, 136, 56)
      for (let i = bentuk.length - 1; i >= 0; i--) {
        const [cx, cy] = petak(i), dipilih = pilihan.some(([urut, kapan]) => urut === i && t >= kapan)
        R(dipilih ? '#ffa31a' : '#8fd0f0', cx - 17, cy - 13, 33, 27); R('#1b2f66', cx - 16, cy - 12, 31, 25)
        taruh(gambar(i), cx, cy)
      }
      pilihan.forEach(([urut, kapan]) => percik(...petak(urut), maju(t, kapan, kapan + 7), '#fff', 20))
    }
    pilihan.forEach(([urut], n) => {
      const [lx, ly] = laci(n)
      R(t >= 62 ? '#ffa31a' : '#4d3a7c', lx - 19, ly - 15, 38, 29); R('#140d25', lx - 17, ly - 13, 34, 25)
      const p = maju(t, 50 + n * 4, 60 + n * 4)
      if (p > 0) { const [ax, ay] = petak(urut); taruh(gambar(urut), antara(ax, lx, p), antara(ay, ly, p) - .5) }
    })
  },

  'kartu-amuk-batara-kala'(t) {
    const beku = t >= 12 && t < 64, L = lawan().slice(0, 4), jarak = L.length > 3 ? 41 : 48, mulaiX = L.length > 3 ? 50 : 56
    latar(); judul('AMUK BATARA KALA')
    if (t >= 8 && t < 66) { x.globalAlpha = .4 * maju(t, 8, 18); lambang('kala', 60, 34, 4); x.globalAlpha = 1 }   // wajah Kala membayang
    for (let i = 0; i < 4; i++) R('#1a1026', 4 + i * 48, 108, 40, 3)
    L.forEach((p, n) => {
      const cx = mulaiX + n * jarak, kapan = 26 + n * 6, q = maju(t, kapan, kapan + 8), [gx] = p.rontok ? getar(t, kapan, kapan + 8, 2) : [0]
      const sisa = p.candi - Math.round(p.rontok * q)
      x.drawImage(candi(sisa), Math.round(cx - 17 + gx), 46)
      teks(pendek(p.nama, 6), cx, 41, q && p.rontok ? '#ff8b7a' : '#ffe6ae', 36); teks(String(sisa), cx, 104, '#ffe6ae', 40)
      if (!p.rontok) return
      if (t >= kapan - 4 && t < kapan) { const r = (t - kapan + 4) / 4; R('#ff7a2b', cx - 3, 20 + r * 34, 7, 9); R('#ffd86b', cx - 1, 22 + r * 34, 3, 5) }
      percik(cx, 60, maju(t, kapan, kapan + 10), '#ffd86b', 18)
      if (t >= kapan && t < kapan + 16) for (let i = 0; i < 8; i++) { const r = (t - kapan) / 16; R(i % 2 ? '#a2948f' : '#6f6478', cx + (i % 2 ? 1 : -1) * (4 + i * 2) * r, 62 + r * r * 44 - i, 3, 3) }
      if (t >= kapan + 4) teks('-' + p.rontok, cx, 76, '#ff8b7a', 48, "'Press Start 2P'")
    })
    // waktu berhenti: warna di sekitar memudar, lalu pemilik kartu digambar di atasnya
    if (beku) {
      x.globalCompositeOperation = 'saturation'; x.globalAlpha = .9 * maju(t, 12, 16); x.fillStyle = '#808080'; x.fillRect(0, 18, 192, 95)
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; R('rgba(40,60,120,.22)', 0, 18, 192, 95)
    }
    const aman = D.pemain[D.pelaku]?.candi ?? 0
    x.drawImage(candi(aman), 0, 46); teks(pelaku(6), 17, 41, '#ffd86b', 36); teks(String(aman), 17, 104, '#ffd86b', 40)
    if (beku) for (const [p, q, u, v] of [[0, 46, 33, 1], [0, 107, 33, 1], [0, 46, 1, 62], [32, 46, 1, 62]]) R('#f6c445', p, q, u, v)
    for (const mulai of [12, 64]) { const r = maju(t, mulai, mulai + 8); if (r > 0 && r < 1) { const w = r * 220, tg = r * 130; for (const [p, q, u, v] of [[96 - w / 2, 28 - tg / 6, w, 3], [96 - w / 2, 28 + tg * .8, w, 3], [96 - w / 2, 28 - tg / 6, 3, tg], [96 + w / 2, 28 - tg / 6, 3, tg]]) R('#fff', p, q, u, v) } }
    R(beku ? '#8fd0f0' : '#1a1026', 76, 20, 40, 14); R('#1a1026', 78, 22, 36, 10)
    teks(jamRonde(), 96, 27.5, beku ? '#8fd0f0' : '#ffa31a', 32, "'Press Start 2P'")
    ket(t < 12 ? `${pelaku()} melepas kartu ultimate` : t < 26 ? 'Waktu berhenti' : t < 52 ? 'Candi semua lawan roboh' : t < 64 ? `Candi ${pelaku()} tetap utuh` : 'Waktu berjalan lagi')
  },

  'sistem-genderang-perang'(t) {
    const pukul = t >= 4 && t % 6 < 3, [gx, gy] = t >= 10 && t % 6 < 2 ? [2, -1] : [0, 0]
    latar(t >= 10 && t % 6 < 3 ? '#4a1c36' : '#271a44'); judul('GENDERANG PERANG!'); ket(`Taruh tiap balok dalam ${D.detik ?? 5} detik`)
    lambang('genderang', 18, pukul ? 46 : 42, 3)
    const stik = pukul ? 8 : -4
    R('#c9a06a', 20, 36 + stik, 14, 3); R('#c9a06a', 56, 36 + (pukul ? -4 : 8), 14, 3)
    if (pukul) for (let i = 0; i < 3; i++) { const r = (t % 6) * 4 + i * 7; R('#ffa31a', 44 - r - 8, 66, 3, 3); R('#ffa31a', 44 + r + 8, 66, 3, 3); R('#ffa31a', 44, 66 - r - 14, 3, 3) }
    papan(100 + gx, 28 + gy, PADAT(), t >= 10 ? '#d23b2f' : '#1a1026')
    const genting = D.detik ?? 5, sisa = t < 12 ? genting * 2 : genting, isi = t < 12 ? 1 - t * .02 : 1 - ((t - 12) % 14) / 14
    bar(100, 99, 80, isi, sisa === genting ? '#d23b2f' : '#ffe6ae')
    teks(sisa + ' detik', 46, 96, sisa === genting ? '#ff8b7a' : '#ffe6ae', 56)
  },

  'kartu-gunung-meletus'(t) {
    const [gx, gy] = getar(t, 6, 14, 1)
    latar(); judul('GUNUNG MELETUS!'); ket(`Separuh papan ${korban()} tertutup abu`)
    for (let j = 0; j < 46; j++) { const w = 18 + j * 1.3; R(j % 9 === 8 ? '#5d5368' : '#6f6478', 44 - w / 2 + gx, 62 + j + gy, Math.round(w), 1) }
    R('#ff7a2b', 36 + gx, 62 + gy, 17, 4); R('#ffd86b', 40 + gx, 62 + gy, 9, 2); R('#ff7a2b', 40 + gx, 66 + gy, 3, 14); R('#ff7a2b', 49 + gx, 66 + gy, 2, 8)
    if (t >= 6) for (let i = 0; i < 16; i++) { const p = ((t - 6) * .07 + i / 16) % 1; R(i % 3 ? '#ff7a2b' : '#ffd86b', 44 + (i % 2 ? 1 : -1) * (4 + (i * 7) % 30) * p, 60 - Math.sin(p * Math.PI) * (22 + i % 4 * 6), 3, 3) }
    if (t >= 8) for (let i = 0; i < 5; i++) { const p = maju(t, 8 + i * 2, 24 + i * 2), r = 6 + p * 8; R('rgba(154,148,164,.85)', 40 + i * 9 * p - r / 2, 56 - p * (20 + i * 3) - r / 2, Math.round(r), Math.round(r)) }
    papan(100, 34, PADAT())
    const tinggi = Math.round(32 * maju(t, 16, 30))
    for (let j = 0; j < tinggi; j++) for (let i = j % 2; i < 80; i += 2) R((i * 7 + j * 3) % 11 ? '#59545f' : '#8d8896', 100 + i, 98 - j - 1, 1, 1)
    if (tinggi) R('rgba(89,84,95,.6)', 100, 98 - tinggi, 80, tinggi)
    if (t >= 12) for (let i = 0; i < 34; i++) R('#b6b0bf', 100 + (i * 23 + t) % 80, 24 + (i * 17 + t * 3) % 74, 2, 2)
  },

  'kartu-gempa'(t) {
    const baris = [
      ['a', 'b', 'c', '', '', '', '', '', '', 'd'],
      ['', '', 'e', '', 'f', 'f', '', '', 'g', ''],
      ['', '', '', '', 'f', 'f', '', '', '', 'g'],
      ['b', '', '', '', '', 'c', '', 'd', '', ''],
      ['', 'e', 'e', 'e', '', '', '', '', '', 'a'],
    ], bergerak = [0, 2, 4]
    const geser = maju(t, 18, 36), [gx, gy] = getar(t, 2, 16, 3)
    latar(); judul('GEMPA!')
    ket(t < 17 ? `3 baris papan ${korban()} diguncang` : t < 38 ? 'Bergeser 1 petak ke kanan' : 'Balok ujung muncul lagi di kiri')
    const ox = 16 + gx, oy = 26 + gy
    R(t < 16 && t % 6 < 3 ? '#ffa31a' : '#1a1026', ox - 3, oy - 3, 166, 86); R('#140d25', ox - 1, oy - 1, 162, 82)
    x.save(); x.translate(ox, oy); x.scale(2, 2); x.beginPath(); x.rect(0, 0, 80, 40); x.clip()
    baris.forEach((b, j) => {
      const kena = bergerak.includes(j)
      for (let i = 0; i < 10; i++) R(kena ? ((i + j) % 2 ? '#4a3418' : '#584020') : ((i + j) % 2 ? '#1b1230' : '#221839'), i * 8, j * 8, 8, 8)
      if (kena && t >= 18) b.forEach((k, i) => { if (k) for (const [a, c, w, tg] of [[0, 0, 7, 1], [0, 6, 7, 1], [0, 0, 1, 7], [6, 0, 1, 7]]) R('rgba(255,230,174,.4)', i * 8 + a, j * 8 + c, w, tg) })   // bayangan posisi lama
      b.forEach((k, i) => {
        if (!k) return
        const a = i * 8 + (kena ? geser * 8 : 0)
        batuDi(a, j * 8, k); if (a + 8 > 80) batuDi(a - 80, j * 8, k)
      })
      if (!kena) R('rgba(20,13,37,.55)', 0, j * 8, 80, 8)
    })
    x.restore()
    if (t >= 12) for (const j of bergerak) {
      const y = oy + j * 16 + 8, goyang = t >= 18 && t < 38 ? t % 4 : 0
      for (const a of [2 + goyang, 180 + goyang]) for (let n = 0; n < 4; n++) R('#ffa31a', a + n * 2, y - 6 + n * 2, 2, 13 - n * 4)
    }
  },

  'kartu-banjir'(t) {
    const g = PADAT(), tempat = [[1, 6], [6, 6], [3, 7], [8, 7]]
    for (const [i, j] of tempat) g[j][i] = t >= 24 ? 'p' : ''
    latar(); judul('BANJIR!'); ket(`4 puing di dasar papan ${korban()}`)
    lambang('banjir', 18, 38, 3)
    papan(100, 34, g, t >= 8 && t < 32 ? '#4fc3d9' : '#1a1026')
    const naik = maju(t, 6, 20) - maju(t, 28, 38), muka = 112 - Math.round(36 * naik)
    if (naik > 0) for (let a = 0; a < 192; a += 2) {
      const b = muka + Math.round(Math.sin((a + t * 6) / 9) * 2)
      R('rgba(63,143,208,.6)', a, b, 2, 113 - b); R('#8fd0f0', a, b, 2, 2)
    }
    for (const [i, j] of tempat) percik(104 + i * 8, 38 + j * 8, maju(t, 24, 34), '#fff')
  },

  'kartu-buto-ijo'(t) {
    const g = PADAT(), awal = D.pemain[D.korban]?.candi ?? 0, turun = D.n ?? 3
    for (const [i, j] of [[4, 3], [5, 3], [4, 4], [5, 4]]) g[j][i] = t >= 28 ? 'p' : ''
    const [gx, gy] = getar(t, 28, 34, 2), kaki = t < 16 && t % 4 < 2
    latar(); judul('BUTO IJO LEWAT!'); ket(`Candi ${korban()} roboh, bongkah jatuh`)
    // saat adegan diputar candinya sudah dikurangi server, jadi awalnya ditambahkan lagi
    x.drawImage(candi(t >= 28 ? awal : Math.min(D.target, awal + turun)), 6 + gx, 49 + gy)
    papan(100 + gx, 34 + gy, g)
    const a = antara(-44, 46, maju(t, 0, 16)), naik = kaki ? -2 : 0
    R('#1a1026', a + 11, 87, 12, 24); R('#4f9a46', a + 12, 88, 10, 22 + naik); R('#1a1026', a + 30, 87, 12, 24); R('#4f9a46', a + 31, 88, 10, 22 - (t < 16 && !kaki ? 2 : 0))
    R('#1a1026', a + 7, 67 + naik, 40, 24); R('#4f9a46', a + 8, 68 + naik, 38, 22); R('#f6c445', a + 8, 84 + naik, 38, 6)
    lambang('buto', a, 22 + naik, 3)
    const lempar = maju(t, 20, 28), bx = antara(a + 44, 132, lempar), by = antara(t < 18 ? 70 : 52, 58, lempar) - Math.sin(lempar * Math.PI) * 30
    R('#4f9a46', a + 42, t < 18 ? 72 + naik : 66, 14, 8)
    if (t < 28) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) batuDi(bx + i * 8, by + j * 8, 'p')
    percik(140, 66, maju(t, 28, 38), '#ffe6ae', 24); percik(23, 66, maju(t, 28, 38), '#a2948f', 14)
    if (t >= 28) teks('-' + turun, 8, 44, '#ff8b7a', 48)
  },

  'kartu-santet'(t) {
    const kena = t >= 14, sasaran = tokohDari(D.korban, 'gajahmada')
    latar(kena ? '#2a1140' : '#271a44'); judul('SANTET!'); ket(`${korban()} membeku 3 detik`)
    const layang = (t % 10 < 5 ? 0 : 2)
    lambang('santet', antara(16, 62, maju(t, 6, 14)), 34 + layang, 2)
    papan(100, 34, PADAT(), kena ? '#a25a9e' : '#1a1026')
    if (t >= 8) for (let i = 0; i < 22; i++) {
      const p = ((t - 8) * .04 + i / 22) % 1, r = 4 + (i % 4) * 3
      R(`rgba(${i % 2 ? '162,90,158' : '95,40,130'},${.75 - p * .6})`, 100 + (i * 31) % 80 + Math.sin(p * 7 + i) * 6 - r / 2, 100 - p * 66 - r / 2, r, r)
    }
    if (kena) {
      R('rgba(120,40,160,.42)', 100, 34, 80, 64)
      const sisa = t < 22 ? 3 : t < 30 ? 2 : t < 38 ? 1 : 0
      if (sisa) teks(String(sisa), 140, 66, '#fff', 120, "'Press Start 2P'")
      percik(140, 66, maju(t, 14, 22), '#d9b8ff', 40)
    }
    orang(sasaran, 20, 62, 1.6)
    if (kena && t < 38) { R('#d9b8ff', 26, 58 + layang, 3, 3); R('#d9b8ff', 56, 56 - layang, 3, 3); R('#d9b8ff', 42, 54 + layang, 2, 2) }
  },

  'hp-kala-korban': kalaHp(true),
  'hp-kala-pemilik': kalaHp(false),
}
export const NAMA_ADEGAN = Object.keys(ADEGAN)
export const SKILL_ADEGAN = { bondowoso: 'skill-pasukan-jin', jonggrang: 'skill-kokok-palsu', gajahmada: 'skill-sumpah-palapa', shima: 'skill-hukum-kalingga', arok: 'skill-keris-gandring', gunadharma: 'skill-cetak-biru' }
export const KARTU_ADEGAN = { gunung: 'kartu-gunung-meletus', gempa: 'kartu-gempa', banjir: 'kartu-banjir', buto: 'kartu-buto-ijo', santet: 'kartu-santet' }

/** Keterangan untuk pembaca layar, juga menggantikan gerak bila gerakan dikurangi. */
const KETERANGAN = {
  'serangan-puing': () => `Serangan puing menimpa papan ${korban(12)}.`,
  'skill-pasukan-jin': () => `Pasukan Jin: dua baris terbawah ${pelaku(12)} dikosongkan, candi +1.`,
  'skill-kokok-palsu': () => `Kokok Palsu: Cakra semua lawan ${pelaku(12)} tinggal seperempat.`,
  'skill-sumpah-palapa': () => `Sumpah Palapa: ${pelaku(12)} kebal 10 detik, candi +1.`,
  'skill-hukum-kalingga': () => `Hukum Kalingga: puing berikutnya untuk ${pelaku(12)} dipantulkan, candi +1.`,
  'skill-keris-gandring': () => `Keris Gandring: ${pelaku(12)} menusuk ${korban(12)}.`,
  'skill-cetak-biru': () => `Cetak Biru: ${pelaku(12)} memilih tiga balok.`,
  'sistem-genderang-perang': () => `Genderang Perang: batas waktu tiap balok jadi ${D.detik ?? 5} detik.`,
  'kartu-gunung-meletus': () => `Gunung Meletus menimpa ${korban(12)}.`,
  'kartu-gempa': () => `Gempa mengguncang papan ${korban(12)}.`,
  'kartu-banjir': () => `Banjir melanda papan ${korban(12)}.`,
  'kartu-buto-ijo': () => `Buto Ijo merobohkan candi ${korban(12)}.`,
  'kartu-santet': () => `Santet: ${korban(12)} membeku 3 detik.`,
  'kartu-amuk-batara-kala': () => `Amuk Batara Kala dilepas ${pelaku(12)}: candi semua lawan dihantam.`,
  'hp-kala-korban': () => 'Amuk Batara Kala: waktu berhenti.',
  'hp-kala-pemilik': () => 'Amuk Batara Kala: kartumu dilepas.',
}

/** Gambar satu bingkai; bagian 0 sampai 1 adalah posisi di dalam adegan. */
export function gambarAdegan(canvas, nama, data, bagian) {
  const [w, t] = UKURAN[nama] ?? [192, 128], dasar = kanvas(w, t)
  x = dasar.getContext('2d'); x.imageSmoothingEnabled = false; D = data; tulisan = []; tempelan = []
  ADEGAN[nama](Math.round(bagian * ((LAMA[nama] ?? BIASA) - 1)))
  canvas.width = w * K; canvas.height = t * K
  const h = canvas.getContext('2d'); h.imageSmoothingEnabled = false; h.drawImage(dasar, 0, 0, w * K, t * K)
  for (const [c, a, b, s] of tempelan) h.drawImage(c, a * K, b * K, c.width * s * K, c.height * s * K)
  h.textAlign = 'center'; h.textBaseline = 'middle'
  for (const s of tulisan) {
    h.font = `${s.px}px ${s.huruf}`
    h.fillStyle = '#1a1026'; for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) h.fillText(s.isi, s.cx * K + a, s.cy * K + b)
    h.fillStyle = s.warna; h.fillText(s.isi, s.cx * K, s.cy * K)
  }
}

const jalan = new WeakMap()
export const hentikan = canvas => jalan.get(canvas)?.()
/** Putar satu adegan sekali di kanvas. Janji bernilai true bila selesai sendiri, false bila diganti atau dihentikan. */
export function putar(canvas, nama, data) {
  hentikan(canvas)
  canvas.dataset.nama = nama; D = data
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', KETERANGAN[nama]())
  const jumlah = LAMA[nama] ?? BIASA, diam = matchMedia('(prefers-reduced-motion: reduce)').matches
  return new Promise(selesai => {
    const mulai = performance.now(); let tadi = -1
    const akhiri = habis => { clearInterval(jam); jalan.delete(canvas); selesai(habis) }
    const bingkai = () => {
      const lewat = (performance.now() - mulai) * FPS / 1000
      if (lewat >= jumlah) return akhiri(true)
      const t = diam ? Math.round(jumlah * .6) : Math.floor(lewat)
      if (t !== tadi) { tadi = t; gambarAdegan(canvas, nama, data, t / (jumlah - 1)) }
    }
    const jam = setInterval(bingkai, 40)
    jalan.set(canvas, () => akhiri(false)); bingkai()
  })
}

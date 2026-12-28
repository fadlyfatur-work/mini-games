// Pixel art Adu Candi: tokoh, ikon, candi, dan balok. Semua digambar dari kode. Dipakai HP dan layar utama.
import { LEBAR, TINGGI, BENTUK } from './papan.js'
import { TIAP_CANDI } from './meja.js'
export const TINTA = '#1a1026'
const kanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })

export const TOKOH = [
  { id: 'bondowoso', nama: 'Bandung Bondowoso', ciri: 'Ikat kepala merah, dikelilingi aura jin', skill: 'Pasukan Jin', efek: 'Dua baris terbawah hilang, candi naik 1 tingkat.', baju: '#8a4b2a', kain: '#5b3a8e' },
  { id: 'jonggrang', nama: 'Roro Jonggrang', ciri: 'Selendang kuning dan alu penumbuk', skill: 'Kokok Palsu', efek: 'Cakra semua lawan tinggal seperempat.', baju: '#2f8f6a', kain: '#f2c230' },
  { id: 'gajahmada', nama: 'Gajah Mada', ciri: 'Badan besar, zirah perunggu, gada', skill: 'Sumpah Palapa', efek: 'Candi naik 1 tingkat dan kebal semua serangan selama 10 detik.', baju: '#b5782f', kain: '#7a2e22' },
  { id: 'shima', nama: 'Ratu Shima', ciri: 'Mahkota tinggi dan tongkat hukum', skill: 'Hukum Kalingga', efek: 'Candi naik 1 tingkat, puing berikutnya dipantulkan ke pengirimnya.', baju: '#3f63c9', kain: '#e9e3d2' },
  { id: 'arok', nama: 'Ken Arok', ciri: 'Kumis tebal dan keris menyala', skill: 'Keris Gandring', efek: 'Enam batu puing ke lawan pilihanmu, dua ke diri sendiri.', baju: '#a82d3c', kain: '#33294a' },
  { id: 'gunadharma', nama: 'Gunadharma', ciri: 'Perancang candi berjanggut putih', skill: 'Cetak Biru', efek: 'Tiga balok berikutnya kamu pilih sendiri.', baju: '#e08a1e', kain: '#c9561b' },
]
export const cariTokoh = id => TOKOH.find(t => t.id === id)

function garisTepi(x, w, h) {
  const d = x.getImageData(0, 0, w, h).data, ada = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 100
  x.fillStyle = TINTA
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!ada(i, j) && (ada(i - 1, j) || ada(i + 1, j) || ada(i, j - 1) || ada(i, j + 1))) x.fillRect(i, j, 1, 1)
}
export function gambarTokoh(c, id) {
  c.width = 27; c.height = 29
  const x = c.getContext('2d', { willReadFrequently: true }), t = cariTokoh(id), r = (warna, i, j, w = 1, h = 1) => { x.fillStyle = warna; x.fillRect(i, j, w, h) }
  const kulit = id === 'gunadharma' ? '#c98d63' : '#e3a878', hitam = '#2b1c17', emas = '#f6c445', besar = id === 'gajahmada' ? 1 : 0
  x.clearRect(0, 0, c.width, c.height)
  r(kulit, 9, 25, 3, 3); r(kulit, 15, 25, 3, 3)                                   // kaki
  r(t.kain, 8 - besar, 21, 11 + 2 * besar, 5); r(emas, 13, 21, 1, 5)              // kain
  r(t.baju, 9 - besar, 16, 9 + 2 * besar, 6); r(emas, 9 - besar, 20, 9 + 2 * besar, 1)
  r(t.baju, 6 - besar, 17, 3, 4); r(t.baju, 18 + besar, 17, 3, 4)
  r(kulit, 5 - besar, 20, 3, 3); r(kulit, 19 + besar, 20, 3, 3)                   // tangan bulat
  r(kulit, 7, 6, 13, 9); r(kulit, 8, 15, 11, 1)                                   // kepala besar
  r(hitam, 10, 10, 2, 3); r(hitam, 16, 10, 2, 3); r('#fff', 10, 10); r('#fff', 16, 10)
  r('#8c4a35', 12, 14, 3, 1)
  const rambut = id === 'gunadharma' ? '#e8e4ee' : hitam
  r(rambut, 7, 5, 13, 3); r(rambut, 6, 6, 2, 6); r(rambut, 19, 6, 2, 6)
  if (id === 'bondowoso') { r('#d23b2f', 6, 7, 15, 2); r(emas, 12, 6, 3, 3); r(hitam, 9, 3, 9, 2); r('#b58cff', 2, 8, 2, 2); r('#b58cff', 23, 12, 2, 3); r('#b58cff', 3, 15); r('#b58cff', 22, 6) ; r(emas, 10, 16, 7, 2) }
  if (id === 'jonggrang') { r(hitam, 5, 8, 2, 11); r(hitam, 20, 8, 2, 11); r(hitam, 10, 1, 7, 4); r(emas, 9, 5, 9, 1); r(emas, 13, 3, 1, 2); r('#f2c230', 8, 16, 2, 9); r('#f2c230', 17, 16, 2, 5); r('#8a5a33', 23, 8, 2, 16); r('#b98050', 22, 6, 4, 3) }
  if (id === 'gajahmada') { r(hitam, 11, 1, 5, 4); r(emas, 10, 4, 7, 1); r('#d9a55a', 6, 16, 4, 2); r('#d9a55a', 17, 16, 4, 2); r(hitam, 11, 13, 5, 1); r('#6b6b7c', 22, 6, 5, 6); r('#9a9aab', 23, 7, 2, 2); r('#8a5a33', 23, 12, 2, 10) }
  if (id === 'shima') { r(emas, 9, 2, 9, 4); r(emas, 11, 0, 5, 2); r('#d23b2f', 13, 2, 1, 3); r(emas, 7, 4, 2, 2); r(emas, 18, 4, 2, 2); r(emas, 10, 16, 7, 1); r('#8a5a33', 23, 7, 1, 19); r(emas, 22, 4, 3, 3) }
  if (id === 'arok') { r('#a82d3c', 6, 6, 15, 2); r(hitam, 10, 3, 8, 2); r(hitam, 9, 13, 3, 1); r(hitam, 15, 13, 3, 1); r('#ffd86b', 23, 9, 1, 3); r('#dfe8f5', 24, 12, 1, 3); r('#dfe8f5', 23, 15, 1, 3); r('#dfe8f5', 24, 18, 1, 2); r(emas, 22, 20, 4, 1); r('#8a5a33', 23, 21, 1, 3); r('#ff7a2b', 25, 10); r('#ff7a2b', 22, 13); r('#ff7a2b', 25, 16) }
  if (id === 'gunadharma') { r(kulit, 9, 4, 9, 3); r('#e8e4ee', 10, 13, 7, 4); r('#e8e4ee', 12, 17, 3, 2); r('#8c4a35', 12, 14, 3, 1); r('#f1e3b5', 0, 18, 7, 5); r('#8a5a33', 0, 17, 1, 7); r('#8a5a33', 7, 17, 1, 7); r('#7a6a50', 2, 20, 3, 1) }
  garisTepi(x, c.width, c.height)
}
export function gambarArwah(c, id) {
  c.width = 27; c.height = 29; gambarTokoh(c, id)
  const x = c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(190,225,255,.72)'; x.fillRect(0, 0, 27, 29)
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 27; i += 4) x.fillRect(i, 25 + (i % 8 ? 0 : 1), 2, 5); x.globalCompositeOperation = 'source-over'
}

// ikon 16x16: tiap baris = [warna, x, y, lebar, tinggi]
const WAJAH = w => [[w,4,1,8,14],[w,2,3,12,10],[w,1,5,14,6]]
const IKON = {
  robot: [['#ffa31a',7,0,2,2],['#8fa3b8',7,2,2,2],['#8fa3b8',2,4,12,10],['#d5c5f0',2,4,12,1],['#1a1026',4,6,3,3],['#1a1026',9,6,3,3],['#4fc3d9',5,7,1,1],['#4fc3d9',10,7,1,1],['#1a1026',5,11,6,1],['#6b6478',0,7,2,4],['#6b6478',14,7,2,4]],
  centang: [['#7bd06a',1,7,3,3],['#7bd06a',3,9,3,3],['#7bd06a',5,11,3,3],['#7bd06a',7,9,3,3],['#7bd06a',9,7,3,3],['#7bd06a',11,4,3,4],['#7bd06a',13,2,2,3]],
  tunggu: [['#b9abd6',2,2,12,2],['#b9abd6',2,12,12,2],['#b9abd6',2,4,2,8],['#b9abd6',12,4,2,8]],
  suara: [['#ffe6ae',2,6,3,4],['#ffe6ae',5,5,2,6],['#ffe6ae',7,3,2,10],['#ffa31a',11,6,1,4],['#ffa31a',13,4,1,8]],
  bisu: [['#b9abd6',2,6,3,4],['#b9abd6',5,5,2,6],['#b9abd6',7,3,2,10],['#d23b2f',10,5,2,2],['#d23b2f',12,7,2,2],['#d23b2f',14,9,2,2],['#d23b2f',14,5,2,2],['#d23b2f',10,9,2,2]],
  panah: [['#ffe6ae',7,1,2,2],['#ffe6ae',5,3,6,2],['#ffe6ae',3,5,10,2],['#ffe6ae',1,7,14,2],['#ffe6ae',5,9,6,6]],
  nyawa: [['#d23b2f',2,3,5,4],['#d23b2f',9,3,5,4],['#d23b2f',1,5,14,3],['#d23b2f',3,8,10,2],['#d23b2f',5,10,6,2],['#d23b2f',7,12,2,2],['#ff8b7a',3,4,2,2]],
  kala: [['#f6c445',1,1,2,4],['#f6c445',13,1,2,4],['#a82d3c',3,3,10,10],['#a82d3c',2,5,12,6],['#2b1c17',3,2,10,2],['#ffd86b',4,6,3,2],['#ffd86b',9,6,3,2],['#1a1026',5,6,1,2],['#1a1026',10,6,1,2],['#1a1026',4,10,8,3],['#fff',4,10,2,3],['#fff',10,10,2,3],['#ff7a2b',7,0,2,3],['#ff7a2b',5,13,6,2]],
  chat: [['#ffe6ae',2,2,12,9],['#ffe6ae',1,3,14,7],['#ffe6ae',4,11,3,2],['#ffe6ae',4,13,2,1],['#1a1026',4,6,2,2],['#1a1026',7,6,2,2],['#1a1026',10,6,2,2]],
  genderang: [['#8a4b2a',3,5,10,8],['#f1e3b5',3,3,10,3],['#f6c445',3,8,10,1],['#d5c5f0',1,1,2,2],['#d5c5f0',13,1,2,2],['#8a5a33',3,2,2,1],['#8a5a33',11,2,2,1]],
  gunung: [['#6f6478',2,11,12,4],['#6f6478',4,8,8,3],['#6f6478',5,6,6,2],['#ff7a2b',6,6,4,2],['#ff7a2b',7,8,1,3],['#9a94a4',4,1,4,3],['#9a94a4',8,2,4,3]],
  gempa: [['#8a5a33',1,9,6,6],['#8a5a33',9,9,6,6],['#59a83f',1,8,6,2],['#59a83f',9,8,6,2],['#f6c445',7,9,1,2],['#f6c445',8,11,1,2],['#f6c445',7,13,1,2],['#8fa3b8',3,3,4,4],['#c4553d',10,2,4,4]],
  banjir: [['#3f8fd0',1,7,14,8],['#8fd0f0',1,7,3,2],['#8fd0f0',7,7,3,2],['#8fd0f0',12,7,3,2],['#8fd0f0',4,11,4,1],['#cfc2a0',6,3,4,4]],
  buto: [['#4f9a46',3,4,10,10],['#2b1c17',3,2,10,3],['#2b1c17',2,4,2,5],['#2b1c17',12,4,2,5],['#fff',5,7,2,2],['#fff',9,7,2,2],['#d23b2f',5,11,6,2],['#fff',5,11,1,2],['#fff',10,11,1,2],['#f6c445',3,14,10,1]],
  santet: [['#a25a9e',4,3,8,7],['#a25a9e',2,6,2,6],['#a25a9e',12,5,2,7],['#d9b8ff',6,5,2,2],['#d9b8ff',9,5,2,2],['#1a1026',7,9,3,1],['#a25a9e',5,10,2,4],['#a25a9e',9,10,2,3]],
  cakra: [['#ffa31a',5,1,6,2],['#ffa31a',5,13,6,2],['#ffa31a',1,5,2,6],['#ffa31a',13,5,2,6],['#ffa31a',3,3,2,2],['#ffa31a',11,3,2,2],['#ffa31a',3,11,2,2],['#ffa31a',11,11,2,2],['#4fc3d9',7,3,2,10],['#4fc3d9',3,7,10,2],['#fff',7,7,2,2]],
  tameng: [['#8fa3b8',3,2,10,7],['#8fa3b8',4,9,8,3],['#8fa3b8',6,12,4,2],['#f6c445',7,3,2,9],['#f6c445',4,6,8,2]],
  puing: [['#6b6478',1,9,6,5],['#6b6478',9,9,6,5],['#8d869a',1,9,6,1],['#8d869a',9,9,6,1],['#ff7a2b',7,1,2,5],['#ff7a2b',5,4,6,1],['#ff7a2b',6,5,4,1]],
  mahkota: [['#f6c445',2,7,12,6],['#f6c445',2,3,2,4],['#f6c445',7,2,2,5],['#f6c445',12,3,2,4],['#d23b2f',7,9,2,2],['#4fc3d9',4,9,1,2],['#4fc3d9',11,9,1,2]],
  ketawa: [...WAJAH('#f6c445'),['#1a1026',4,5,3,1],['#1a1026',9,5,3,1],['#1a1026',4,9,8,3],['#d23b2f',6,11,4,1]],
  nangis: [...WAJAH('#f6c445'),['#1a1026',4,5,2,2],['#1a1026',10,5,2,2],['#4fc3d9',4,7,2,6],['#4fc3d9',10,7,2,6],['#1a1026',6,11,4,1],['#1a1026',5,12,1,1],['#1a1026',10,12,1,1]],
  marah: [...WAJAH('#e2621b'),['#1a1026',3,4,2,1],['#1a1026',5,5,2,1],['#1a1026',11,4,2,1],['#1a1026',9,5,2,1],['#1a1026',5,6,1,2],['#1a1026',10,6,1,2],['#1a1026',5,11,6,1]],
  santai: [...WAJAH('#f6c445'),['#1a1026',2,5,5,3],['#1a1026',9,5,5,3],['#1a1026',7,5,2,1],['#fff',3,6,1,1],['#fff',10,6,1,1],['#1a1026',5,11,6,1],['#1a1026',4,10,1,1],['#1a1026',11,10,1,1]],
}
export function gambarIkon(nama) {
  const c = kanvas(18, 18), x = c.getContext('2d', { willReadFrequently: true })
  for (const [w, i, j, a, b] of IKON[nama]) { x.fillStyle = w; x.fillRect(i + 1, j + 1, a, b) }
  garisTepi(x, 18, 18); c.setAttribute('aria-hidden', 'true'); return c
}

// ---------- candi: satu garis selesai = satu tingkat ----------
export function gambarCandi(c, tingkat, target = 60) {
  c.width = 34; c.height = 62
  const tinggi = Math.round(tingkat * 60 / target)
  const x = c.getContext('2d'), penuh = kanvas(34, 62), p = penuh.getContext('2d', { willReadFrequently: true })
  const r = (warna, lebar, y, h = 1, i = 17 - lebar / 2) => { p.fillStyle = warna; p.fillRect(Math.round(i), 61 - y - h, lebar, h) }
  for (let y = 0; y < 15; y++) r(y % 4 === 3 ? '#8b7f8f' : '#6f6478', y < 5 ? 32 : y < 10 ? 28 : 24, y)
  for (let y = 15; y < 30; y++) r(y % 5 === 4 ? '#8b7f8f' : '#7b7084', 20, y)
  r('#2b2038', 6, 15, 10); r('#f6c445', 8, 25)
  for (const [lebar, y] of [[24, 30], [18, 35], [12, 40]]) { r('#a2948f', lebar, y, 2); r('#7b7084', lebar - 6, y + 2, 3); for (const i of [17 - lebar / 2, 14 + lebar / 2]) r('#a2948f', 3, y + 2, 3, i) }
  r('#a2948f', 10, 45, 2); r('#8b7f8f', 8, 47, 6); r('#a2948f', 6, 53, 2); r('#f6c445', 4, 55, 2); r('#f6c445', 2, 57, 3)
  garisTepi(p, 34, 62)
  x.clearRect(0, 0, 34, 62)
  x.globalAlpha = .2; x.drawImage(penuh, 0, 0); x.globalAlpha = 1
  const batas = 61 - Math.min(tinggi, 60); if (tinggi > 0) x.drawImage(penuh, 0, batas, 34, 62 - batas, 0, batas, 34, 62 - batas)
}

// deretan candi yang tumbuh ke kanan: satu candi tiap 5 tingkat (Santai) atau 10 tingkat (Gelut), jadi penuhnya sama-sama 6 candi
export function deretCandi(wadah, tingkat, mode) {
  const tiap = TIAP_CANDI[mode], n = Math.max(1, Math.ceil(tingkat / tiap))
  while (wadah.children.length > n) wadah.lastChild.remove()
  while (wadah.children.length < n) wadah.append(document.createElement('canvas'))
  ;[...wadah.children].forEach((c, i) => gambarCandi(c, Math.min(tiap, tingkat - i * tiap), tiap))
}

// ---------- balok dan papan: satu petak = 8 piksel ----------
export const WARNA = { a: '#8fa3b8', b: '#c4553d', c: '#6a9c4e', d: '#d9a227', e: '#5a6fc0', f: '#a25a9e', g: '#cfc2a0', p: '#6b6478', s: '#ffe27a' }
/** Satu batu di posisi piksel (X, Y). Huruf besar = batu pusaka. */
export function gambarBalok(x, X, Y, ukuran, warna) {
  const u = ukuran / 8, r = (w, a, b, c, d) => { x.fillStyle = w; x.fillRect(X + a * u, Y + b * u, c * u, d * u) }
  const pusaka = warna !== warna.toLowerCase()
  r(TINTA, 0, 0, 8, 8); r(WARNA[warna.toLowerCase()], 0, 0, 7, 7); r('rgba(255,255,255,.45)', 0, 0, 7, 1); r('rgba(255,255,255,.3)', 0, 0, 1, 7); r('rgba(0,0,0,.3)', 1, 6, 6, 1); r('rgba(0,0,0,.3)', 6, 1, 1, 6)
  if (pusaka) { r('#ffe27a', 1, 1, 5, 5); r('#fff', 3, 1, 1, 5); r('#fff', 1, 3, 5, 1) } else if (warna !== 'p') { r('rgba(0,0,0,.28)', 2, 2, 3, 1); r('rgba(0,0,0,.28)', 2, 4, 1, 1); r('rgba(0,0,0,.28)', 4, 4, 1, 1) }
}
export const petakBentuk = id => BENTUK[id].split('/').flatMap((baris, y) => [...baris].flatMap((c, x) => c === 'x' ? [[x, y]] : []))
/** Kanvas satu bentuk balok, 8 piksel per petak. */
export function gambarBentuk(id, warna) {
  const P = petakBentuk(id), c = kanvas((Math.max(...P.map(p => p[0])) + 1) * 8, (Math.max(...P.map(p => p[1])) + 1) * 8), x = c.getContext('2d')
  for (const [i, j] of P) gambarBalok(x, i * 8, j * 8, 8, warna)
  c.setAttribute('aria-hidden', 'true'); return c
}
/** Papan 80 x 64 piksel. bayang = { id, x, y, warna } untuk pratinjau balok. */
export function gambarPapan(c, papan, bayang) {
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height)
  for (let i = 0; i < LEBAR; i++) for (let j = 0; j < TINGGI; j++) {
    x.fillStyle = (i + j) % 2 ? '#1b1230' : '#221839'; x.fillRect(i * 8, j * 8, 8, 8)
    const k = papan[j * LEBAR + i]; if (k !== '.') gambarBalok(x, i * 8, j * 8, 8, k)
  }
  if (!bayang) return
  x.globalAlpha = .55; for (const [i, j] of petakBentuk(bayang.id)) gambarBalok(x, (bayang.x + i) * 8, (bayang.y + j) * 8, 8, bayang.warna); x.globalAlpha = 1
}

// ---------- chat: emot lalu teks cepat; nomor pesan = urutan di daftar gabungan ini ----------
export const EMOT = [['ketawa', 'Ketawa'], ['nangis', 'Nangis'], ['marah', 'Marah'], ['santai', 'Santai']]
export const CHAT = ['Ampun!', 'Mantap!', 'Awas candimu!', 'Cepat dikit!', 'Sabar ya', 'Main lagi yuk!']
export const NAMA_KARTU = { gunung: 'Gunung Meletus', gempa: 'Gempa', banjir: 'Banjir', buto: 'Buto Ijo', santet: 'Santet', kala: 'Amuk Batara Kala' }

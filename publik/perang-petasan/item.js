// Item dari tumpukan yang hancur. Tiap item punya bentuk dan warna alas sendiri supaya terbaca dari atas.
import { bayang, bercak, bola, cincin, kelompok, kotak, pendar, silinder, tulisan } from './bentuk.js'

export const ITEM = [
  { id: 'petasan', nama: 'Petasan tambahan', efek: 'Bisa menaruh satu petasan lagi', warna: '#E02F34' },
  { id: 'ledakan', nama: 'Ledakan panjang', efek: 'Jangkauan bertambah 1 kotak', warna: '#FF8A1F' },
  { id: 'sepatu', nama: 'Sepatu', efek: 'Gerak 10% lebih cepat', warna: '#2F9BE0' },
  { id: 'tendang', nama: 'Tendang', efek: 'Petasan yang ditabrak meluncur', warna: '#8A5AC2' },
  { id: 'armor', nama: 'Armor', efek: 'Menahan satu ledakan', warna: '#6B7A90' },
  { id: 'hp5', nama: 'HP kecil', efek: '+5 HP', warna: '#35B56A' },
  { id: 'hp10', nama: 'HP sedang', efek: '+10 HP', warna: '#35B56A' },
  { id: 'hp15', nama: 'HP besar', efek: '+15 HP', warna: '#35B56A' },
]
const PUTIH = '#FFF8EC', GELAP = '#2B2E37', EMAS = '#FFC93D'
const petasanKecil = (g, x, y, z, rz = 0) => { const p = kelompok(g, x, y, z); p.rotation.z = rz; silinder(p, 0.075, 0.075, 0.28, '#E02F34', { sisi: 10 }); for (const h of [-0.1, 0.1]) silinder(p, 0.08, 0.08, 0.035, EMAS, { y: h, sisi: 10 }); silinder(p, 0.01, 0.01, 0.09, GELAP, { y: 0.18, rz: -0.4 }); bola(p, 0.028, '#FFF3B0', { x: 0.025, y: 0.23, nyala: 2 }) }
function hati(g, ukuran) {
  const s = 0.075 * ukuran; [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '].forEach((baris, j) => [...baris].forEach((c, i) => { if (c === '#') kotak(g, s, s, s * 2, '#E01E48', { x: (i - 3) * s, y: (5 - j) * s + 0.05, kilap: true, kasar: 0.3 }) }))
  kotak(g, s, s, 0.01, PUTIH, { x: -2 * s, y: 4 * s + 0.05, z: s + 0.006 })
}
const BUAT = {
  petasan(g) { petasanKecil(g, -0.09, 0.19, 0, 0.14); petasanKecil(g, 0.09, 0.19, 0.02, -0.14); tulisan(g, '+1', 0.24, 0.15, { latar: PUTIH, warna: '#B81F2B', y: 0.14, z: 0.13 }) },
  ledakan(g) { const y = 0.26; kotak(g, 0.2, 0.2, 0.14, '#FFF0A0', { y, nyala: 0.7 }); for (const [dx, dy, rz] of [[0, 1, 0], [1, 0, -Math.PI / 2], [0, -1, Math.PI], [-1, 0, Math.PI / 2]]) { kotak(g, 0.1, 0.1, 0.1, '#FF9A1F', { x: dx * 0.14, y: y + dy * 0.14, nyala: 0.4 }); silinder(g, 0, 0.1, 0.13, '#FF5A26', { x: dx * 0.25, y: y + dy * 0.25, rz, sisi: 4, nyala: 0.4 }) } },
  sepatu(g) { kotak(g, 0.19, 0.2, 0.22, '#2F9BE0', { x: -0.08, y: 0.24 }); kotak(g, 0.34, 0.11, 0.22, '#2F9BE0', { y: 0.14 }); kotak(g, 0.37, 0.05, 0.24, PUTIH, { y: 0.065 }); kotak(g, 0.2, 0.025, 0.23, PUTIH, { x: -0.08, y: 0.35 }); for (const [w, y, rz] of [[0.2, 0.34, 0.45], [0.16, 0.28, 0.25], [0.12, 0.22, 0.08]]) kotak(g, w, 0.045, 0.03, PUTIH, { x: -0.25, y, z: 0.12, rz: -rz }) },
  tendang(g) { const b = kelompok(g, -0.06, 0.2, 0); b.rotation.z = 0.35; kotak(b, 0.13, 0.26, 0.17, '#8A5AC2', { x: -0.05, y: 0.06 }); kotak(b, 0.25, 0.11, 0.17, '#8A5AC2', { x: 0.01, y: -0.11 }); kotak(b, 0.27, 0.035, 0.19, GELAP, { x: 0.01, y: -0.18 }); kotak(b, 0.145, 0.04, 0.185, EMAS, { x: -0.05, y: 0.18 }); petasanKecil(g, 0.23, 0.2, 0, -0.5); for (const y of [0.12, 0.2, 0.28]) kotak(g, 0.11, 0.022, 0.022, PUTIH, { x: -0.31, y, nyala: 0.6 }) },
  armor(g) { kotak(g, 0.34, 0.3, 0.16, '#B7C2D4', { y: 0.24, logam: 0.7, kasar: 0.3 }); kotak(g, 0.26, 0.09, 0.15, '#8E9BB0', { y: 0.06, logam: 0.7, kasar: 0.3 }); for (const s of [-1, 1]) kotak(g, 0.14, 0.11, 0.2, '#8E9BB0', { x: s * 0.21, y: 0.37, rz: -s * 0.2, logam: 0.7, kasar: 0.3 }); kotak(g, 0.12, 0.05, 0.17, GELAP, { y: 0.39 }); kotak(g, 0.12, 0.12, 0.02, EMAS, { y: 0.23, z: 0.085, rz: Math.PI / 4, nyala: 0.3 }) },
  hp5: g => hati(g, 0.7), hp10: g => hati(g, 0.9), hp15: g => hati(g, 1.12),
}
/** Alas bercincin warna item; bendanya sedikit melayang. */
export function buatItem(id, { alas = true } = {}) {
  const d = ITEM.find(i => i.id === id), g = kelompok(null)
  if (alas) { kotak(g, 0.66, 0.04, 0.66, d.warna, { y: 0.02 }); kotak(g, 0.54, 0.045, 0.54, PUTIH, { y: 0.025 }); cincin(g, 0.23, 0.014, d.warna, { y: 0.052, rx: Math.PI / 2, nyala: 0.6 }); bayang(g, 1, 1, { y: 0.004 }); bercak(g, d.warna, 1.5, 1.5, { y: 0.006, kuat: 0.2, tambah: true }); pendar(g, d.warna, 0.9, { y: 0.3, kuat: 0.1 }) }
  const benda = kelompok(g, 0, alas ? 0.12 : 0, 0); BUAT[id](benda); return g
}

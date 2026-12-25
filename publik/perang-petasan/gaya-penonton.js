// Reaksi penonton kardus sebagai fungsi waktu. Lima bentuk, masing-masing punya gaya sendiri di empat suasana.
import { naik, pulsa } from './animasi.js'

const { sin, min, max, abs, PI } = Math, T = PI * 2
export const SENDI_PENONTON = ['semua', 'kepala', 'ki', 'ka', 'papan', 'tutupKi', 'tutupKa']
export const SUASANA = {
  santai: { nama: 'Penonton santai', lama: 2.4, ulang: true },
  ledakan: { nama: 'Penonton kaget ada ledakan', lama: 1.6 },
  gugur: { nama: 'Penonton menyayangkan yang gugur', lama: 2.4 },
  menang: { nama: 'Penonton menyoraki pemenang', lama: 2.4, ulang: true },
}
/** Untuk halaman gerak dan rekaman. */
export const ADEGAN_PENONTON = {
  ...Object.fromEntries(Object.entries(SUASANA).map(([s, g]) => [`penonton-${s}`, { nama: g.nama, lama: g.ulang ? g.lama : g.lama + 0.6, suasana: s }])),
  'penonton-tribun': { nama: 'Penonton di arena', lama: 9.6 },
}
export const MUKA_SUASANA = { santai: 'biasa', ledakan: 'kaget', gugur: 'sedih', menang: 'senang' }

function tambah(S, n, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1 }) {
  const o = S[n]; if (!o) return
  o.position.x += x; o.position.y += y; o.position.z += z; o.rotation.x += rx; o.rotation.y += ry; o.rotation.z += rz; o.scale.x *= sx; o.scale.y *= sy
}
/** Bawa lengan dari posisi duduk menuju sudut buka tertentu (0 menggantung, 3 lurus ke atas). rx negatif: ke depan. */
function lengan(S, ki, ka, e = 1, rx = 0) {
  for (const [o, sisi, buka] of [[S.ki, -1, ki], [S.ka, 1, ka]]) { o.rotation.z += (sisi * buka - o.rotation.z) * e; o.rotation.x += rx * e }
}
const lompat = (t, a, b) => (t > a && t < b ? sin(PI * (t - a) / (b - a)) : 0)

// urutan: Si Sorak, Si Papan, Si Jangkung, Si Lebar, Si Bocah. w = sudut satu putaran, e = seberapa penuh reaksinya.
const POSE = {
  santai: [
    (S, t, w) => { tambah(S, 'ki', { rz: -0.35 * sin(2 * w) }); tambah(S, 'ka', { rz: -0.35 * sin(2 * w) }); tambah(S, 'semua', { y: 0.035 * abs(sin(2 * w)) }) },
    (S, t, w) => { tambah(S, 'papan', { rz: 0.14 * sin(w), x: 0.04 * sin(w) }); tambah(S, 'ki', { rz: -0.07 * sin(w) }); tambah(S, 'ka', { rz: -0.07 * sin(w) }) },
    (S, t, w) => { tambah(S, 'kepala', { ry: 0.7 * sin(w) }); tambah(S, 'semua', { sy: 1 + 0.03 * sin(2 * w) }) },
    (S, t, w) => { const angguk = pulsa(t, 0.3, 1.7, 1.85, 2.1); tambah(S, 'kepala', { rx: 0.45 * angguk, rz: 0.08 * angguk }); tambah(S, 'semua', { sy: 1 + 0.03 * sin(2 * w) }) },
    (S, t, w) => { const a = abs(sin(2 * w)); tambah(S, 'semua', { y: 0.09 * a }); tambah(S, 'tutupKi', { rz: 0.35 * a }); tambah(S, 'tutupKa', { rz: -0.35 * a }) },
  ],
  ledakan: [
    (S, t, w, e) => { lengan(S, 3.05, 3.05, e); tambah(S, 'semua', { y: 0.24 * lompat(t, 0, 0.45), rx: -0.22 * e }) },
    (S, t, w, e) => { const h = lompat(t, 0, 0.7); lengan(S, 3.1, 2.2, e); tambah(S, 'papan', { y: 0.45 * h, rz: T * naik(t, 0, 0.7) }); tambah(S, 'semua', { y: 0.12 * h }) },
    (S, t, w, e) => { lengan(S, 1.3, 1.3, e); tambah(S, 'semua', { sy: 1 + 0.2 * e }); tambah(S, 'kepala', { y: 0.07 * e, rz: 0.09 * sin(t * 34) * e }) },
    (S, t, w, e) => { lengan(S, 2.3, 2.3, e); tambah(S, 'semua', { y: 0.34 * lompat(t, 0, 0.55) }); tambah(S, 'kepala', { rz: 0.28 * sin(t * 13) * e }) },
    (S, t, w, e) => { lengan(S, 2.8, 2.8, e, -0.5); tambah(S, 'semua', { sy: 1 - 0.3 * e, sx: 1 + 0.12 * e }); tambah(S, 'tutupKi', { rz: 0.9 * e }); tambah(S, 'tutupKa', { rz: -0.9 * e }) },
  ],
  gugur: [
    (S, t, w, e) => { lengan(S, 0.12, 0.12, e); tambah(S, 'kepala', { rx: 0.5 * e }); tambah(S, 'semua', { rx: 0.12 * e }) },
    (S, t, w, e) => { lengan(S, 0.9, 0.9, e, -1.1); tambah(S, 'papan', { y: -0.5 * e, z: 0.24 * e, rz: 0.2 * e, rx: 0.25 * e }); tambah(S, 'kepala', { rx: 0.3 * e }) },
    (S, t, w, e) => { lengan(S, 2.95, 2.95, e, -0.25); tambah(S, 'kepala', { ry: 0.5 * sin(t * 9) * e }) },
    (S, t, w, e) => { lengan(S, 0.05, 0.05, e); tambah(S, 'semua', { sy: 1 - 0.14 * e }); tambah(S, 'kepala', { rz: 0.35 * e, rx: 0.2 * e }) },
    (S, t, w, e) => { lengan(S, 0.25, 0.25, e, -2.3); tambah(S, 'semua', { y: 0.04 * abs(sin(t * 12)) * e }); tambah(S, 'kepala', { rx: 0.28 * e }); tambah(S, 'tutupKi', { rz: -0.5 * e }); tambah(S, 'tutupKa', { rz: 0.5 * e }) },
  ],
  menang: [
    (S, t, w) => { lengan(S, 2.8 + 0.32 * sin(4 * w), 2.8 - 0.32 * sin(4 * w)); tambah(S, 'semua', { y: 0.3 * abs(sin(2 * w)) }) },
    (S, t, w) => { lengan(S, 3, 3); tambah(S, 'papan', { y: 0.24 * abs(sin(3 * w)), rz: 0.3 * sin(3 * w) }); tambah(S, 'semua', { y: 0.1 * abs(sin(3 * w)) }) },
    (S, t, w) => { const a = 0.3 * sin(2 * w); lengan(S, 2.95 + a, 2.95 - a); tambah(S, 'semua', { rz: 0.22 * sin(2 * w) }); tambah(S, 'kepala', { rz: -0.15 * sin(2 * w) }) },
    (S, t, w) => { const a = sin(4 * w); lengan(S, 1.6 + 1.3 * max(0, a), 1.6 + 1.3 * max(0, -a)); tambah(S, 'semua', { ry: 0.5 * sin(2 * w), y: 0.08 * abs(a) }) },
    (S, t, w) => { const a = abs(sin(3 * w)); lengan(S, 2.6, 2.6); tambah(S, 'semua', { y: 0.24 * a, ry: T * naik(t, 0, 2.4) }); tambah(S, 'tutupKi', { rz: 0.6 * a }); tambah(S, 'tutupKa', { rz: -0.6 * a }) },
  ],
}

function sikapAsal(orang) {
  const { sendi: S } = orang.userData
  orang.userData.asal ??= SENDI_PENONTON.map(n => S[n] && { p: S[n].position.toArray(), r: [S[n].rotation.x, S[n].rotation.y, S[n].rotation.z], s: S[n].scale.toArray() })
  SENDI_PENONTON.forEach((n, i) => { const o = S[n], a = orang.userData.asal[i]; if (!o) return; o.position.set(...a.p); o.rotation.set(...a.r); o.scale.set(...a.s) })
}

/** Atur sikap dan muka satu penonton bentuk ke-i. Reaksi sekali jalan kembali ke sikap duduk sesudah selesai. */
export function posePenonton(orang, i, suasana, t) {
  const g = SUASANA[suasana]; sikapAsal(orang)
  const jalan = g.ulang || (t > 0 && t < g.lama), muka = jalan ? MUKA_SUASANA[suasana] : 'biasa'
  for (const [n, m] of Object.entries(orang.userData.muka)) m.visible = n === muka
  if (!jalan) return
  if (g.ulang) t = ((t % g.lama) + g.lama) % g.lama
  POSE[suasana][i](orang.userData.sendi, t, T * t / g.lama, pulsa(t, 0, min(0.35, g.lama * 0.1), g.lama * 0.65, g.lama))
}

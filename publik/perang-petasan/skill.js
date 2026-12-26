// Enam skill robot. Tiap fungsi PAKAI mengembalikan false bila skill tidak bisa dijalankan, supaya jedanya tidak terpakai.
import { SKILL } from './animasi.js'
import { LEBAR, pagar } from './aturan.js'

export const JEDA = { tameng: 12, gelombang: 14, kebal: 24, klon: 14, pulih: 20, pancing: 15 }   // detik
const LAMA_TAMENG = 4, LAMA_LARI = 2.5, LAMA_PULIH = 2, TAMBAH_PULIH = 25

export const jedaAwal = robot => JEDA[SKILL[robot]]
/** Arah hadap dibulatkan ke arah lorong: [dx, dz]. */
export function arah4(hadap) {
  const x = Math.sin(hadap), z = Math.cos(hadap)
  return Math.abs(x) >= Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)]
}
const adaRobot = (S, kx, kz) => S.R.some(R => R.hidup && Math.floor(R.x) === kx && Math.floor(R.z) === kz)

const PAKAI = {
  tameng(S, i) {
    const R = S.R[i], [dx, dz] = arah4(R.hadap), kx = Math.floor(R.x) + dx, kz = Math.floor(R.z) + dz
    if (pagar(kx, kz, S.arena) || S.tumpuk[kz * LEBAR + kx] || adaRobot(S, kx, kz) || S.bom.some(b => Math.floor(b.x) === kx && Math.floor(b.z) === kz)) return false
    S.tameng = S.tameng.filter(t => t.pemilik !== i)
    S.tameng.push({ kx, kz, pemilik: i, sisa: LAMA_TAMENG })
    return true
  },
  kebal(S, i) { S.R[i].lari = LAMA_LARI; return true },
  pulih(S, i) { S.R[i].pulih = LAMA_PULIH; return true },
}

export function pakaiSkill(S, i, K) {
  const R = S.R[i], nama = SKILL[R.robot]
  if (!R.hidup || R.kunci > 0 || R.lari > 0 || R.jeda > 0 || !PAKAI[nama]?.(S, i, K)) return
  R.jeda = JEDA[nama]; K.push({ jenis: 'skill', i, nama })
}

/** Healing gagal karena bergerak atau kena. */
export function batalPulih(S, i, K) {
  if (S.R[i].pulih > 0) { S.R[i].pulih = 0; K.push({ jenis: 'batal', i }) }
}

export function langkahSkill(S, dt, K) {
  for (const t of S.tameng) t.sisa -= dt
  S.tameng = S.tameng.filter(t => t.sisa > 1e-9)
  S.R.forEach((R, i) => {
    if (R.pulih <= 0) return
    R.pulih -= dt
    if (R.pulih <= 1e-9) { R.pulih = 0; R.hp = Math.min(100, R.hp + TAMBAH_PULIH); K.push({ jenis: 'pulih', i }) }
  })
}

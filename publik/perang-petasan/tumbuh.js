// Tumpukan tumbuh lagi, pelan-pelan, supaya persediaan item tidak habis di tengah ronde.
import { bahayaSempit, tertutup } from './akhir.js'
import { LEBAR, RADIUS, TINGGI } from './aturan.js'
import { pilihItem } from './bekal.js'

export const TUMBUH = { mulai: 20, jeda: 8, aba: 2, isi: 0.7 }   // detik, detik, detik tanda sebelum muncul, peluang berisi item

const diKotak = (x, z) => o => Math.floor(o.x) === x && Math.floor(o.z) === z
const lowong = (S, x, z) => !S.tumpuk[z * LEBAR + x] && !tertutup(S, x, z) && !S.bom.some(diKotak(x, z)) && !S.klon.some(diKotak(x, z))
  && !S.tameng.some(t => t.kx === x && t.kz === z) && ![...S.item, ...S.pisang].some(([a, b]) => a === x && b === z)

export function langkahTumbuh(S, dt, K) {
  for (const t of S.tunas) t.sisa -= dt
  for (const t of S.tunas.filter(t => t.sisa <= 1e-9)) {
    const { kx, kz } = t, ditempati = S.R.some(R => R.hidup && Math.hypot(R.x - Math.min(kx + 1, Math.max(kx, R.x)), R.z - Math.min(kz + 1, Math.max(kz, R.z))) < RADIUS)
    if (ditempati || !lowong(S, kx, kz)) continue
    S.tumpuk[kz * LEBAR + kx] = 1
    if (S.acak() < TUMBUH.isi) S.isi[`${kx},${kz}`] = pilihItem(S.acak)
    K.push({ jenis: 'tumbuh', kx, kz })
  }
  S.tunas = S.tunas.filter(t => t.sisa > 1e-9 && !tertutup(S, t.kx, t.kz))

  const skala = S.durasi / 180
  if (S.t < S.berikut - 1e-9) return
  S.berikut += TUMBUH.jeda * skala
  const segera = new Set(bahayaSempit(S).map(([x, z]) => z * LEBAR + x))
  const calon = S.asal.flatMap((dulu, n) => {
    const x = n % LEBAR, z = Math.floor(n / LEBAR)
    const jauh = S.R.every(R => !R.hidup || Math.abs(x - Math.floor(R.x)) + Math.abs(z - Math.floor(R.z)) > 1)
    return dulu && z < TINGGI && jauh && !segera.has(n) && lowong(S, x, z) && !S.tunas.some(t => t.kx === x && t.kz === z) ? [[x, z]] : []
  })
  if (!calon.length) return
  const [kx, kz] = calon[Math.floor(S.acak() * calon.length)]
  S.tunas.push({ kx, kz, sisa: TUMBUH.aba })
}

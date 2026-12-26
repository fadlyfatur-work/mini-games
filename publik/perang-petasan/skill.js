// Enam skill robot. Tiap fungsi PAKAI mengembalikan false bila skill tidak bisa dijalankan, supaya jedanya tidak terpakai.
import { SKILL } from './animasi.js'
import { LAJU, LEBAR, pagar, RADIUS } from './aturan.js'

export const JEDA = { tameng: 12, gelombang: 14, kebal: 24, klon: 14, pulih: 20, pancing: 15 }   // detik
const LAMA_TAMENG = 4, LAMA_LARI = 2.5, LAMA_PULIH = 2, TAMBAH_PULIH = 25
const ABA = { gelombang: 0.5, pancing: 0.4 }, LAMA_LAMBAT = 1.5, JANGKAUAN = 3, LAMA_TARIK = 0.8, LAMA_KLON = 4

export const jedaAwal = robot => JEDA[SKILL[robot]]
/** Arah hadap dibulatkan ke arah lorong: [dx, dz]. */
export function arah4(hadap) {
  const x = Math.sin(hadap), z = Math.cos(hadap)
  return Math.abs(x) >= Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)]
}
const adaRobot = (S, kx, kz) => S.R.some(R => R.hidup && Math.floor(R.x) === kx && Math.floor(R.z) === kz)

const padatKlon = (S, kx, kz) => pagar(kx, kz, S.arena) || !!S.tumpuk[kz * LEBAR + kx] || S.tameng.some(t => t.kx === kx && t.kz === kz)
  || S.bom.some(b => Math.floor(b.x) === kx && Math.floor(b.z) === kz)

/** Kotak yang dikenai gelombang suara robot i: 1 kotak di depan, lalu selebar 3 sampai kotak ke-3; tiap jalur berhenti di pagar. */
export function petakGelombang(S, i) {
  const R = S.R[i], [dx, dz] = R.aba?.arah ?? arah4(R.hadap), kx = Math.floor(R.x), kz = Math.floor(R.z), hasil = []
  if (pagar(kx + dx, kz + dz, S.arena)) return hasil
  hasil.push([kx + dx, kz + dz])
  for (const sisi of [-1, 0, 1]) for (let j = 2; j <= JANGKAUAN; j++) {
    const x = kx + dx * j + dz * sisi, z = kz + dz * j + dx * sisi
    if (pagar(x, z, S.arena)) break
    hasil.push([x, z])
  }
  return hasil
}

/** Akibat skill yang memakai aba-aba, dijalankan saat aba-abanya habis. */
const DAMPAK = {
  gelombang(S, i, K) {
    const P = petakGelombang(S, i)
    S.R.forEach((L, j) => {
      if (j === i || !L.hidup || !P.some(([x, z]) => Math.floor(L.x) === x && Math.floor(L.z) === z)) return
      L.lambat = LAMA_LAMBAT; K.push({ jenis: 'lambat', i: j })
    })
  },
  pancing(S, i, K) {
    const R = S.R[i], [dx, dz] = R.aba.arah, kx = Math.floor(R.x), kz = Math.floor(R.z)
    for (let n = 1; n <= JANGKAUAN; n++) {
      const x = kx + dx * n, z = kz + dz * n
      if (pagar(x, z, S.arena) || S.tumpuk[z * LEBAR + x] || S.tameng.some(t => t.kx === x && t.kz === z)) return
      const j = S.R.findIndex((L, j) => j !== i && L.hidup && Math.floor(L.x) === x && Math.floor(L.z) === z)
      if (j < 0) continue
      Object.assign(S.R[j], { x: kx + dx + 0.5, z: kz + dz + 0.5, kunci: LAMA_TARIK }); K.push({ jenis: 'tarik', i: j }); batalPulih(S, j, K)
      return
    }
  },
}
const beriAba = (S, i, nama) => { S.R[i].aba = { nama, sisa: ABA[nama], arah: arah4(S.R[i].hadap) }; return true }

const PAKAI = {
  gelombang: (S, i) => beriAba(S, i, 'gelombang'),
  pancing: (S, i) => beriAba(S, i, 'pancing'),
  klon(S, i) {
    const R = S.R[i], [dx, dz] = arah4(R.hadap)
    // klon berlari di tengah lorongnya
    S.klon.push({ pemilik: i, x: dx ? R.x : Math.floor(R.x) + 0.5, z: dz ? R.z : Math.floor(R.z) + 0.5, hadap: Math.atan2(dx, dz), sisa: LAMA_KLON })
    return true
  },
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
  if (!R.hidup || R.kunci > 0 || R.lari > 0) return
  const klon = S.klon.find(k => k.pemilik === i)
  if (klon) {   // tekan kedua: bertukar tempat, tidak menunggu jeda
    R.x = klon.x; R.z = klon.z; S.klon = S.klon.filter(k => k !== klon); K.push({ jenis: 'tukar', i })
    return
  }
  if (R.jeda > 0 || !PAKAI[nama]?.(S, i, K)) return
  R.jeda = JEDA[nama]; K.push({ jenis: 'skill', i, nama })
}

/** Healing gagal karena bergerak atau kena. */
export function batalPulih(S, i, K) {
  if (S.R[i].pulih > 0) { S.R[i].pulih = 0; K.push({ jenis: 'batal', i }) }
}

export function langkahSkill(S, dt, K) {
  for (const t of S.tameng) t.sisa -= dt
  S.tameng = S.tameng.filter(t => t.sisa > 1e-9)
  S.klon = S.klon.filter(k => S.R[k.pemilik].hidup)
  for (const k of S.klon) {
    if (k.sisa <= 0) continue
    k.sisa = Math.max(0, k.sisa - dt)
    const dx = Math.round(Math.sin(k.hadap)), dz = Math.round(Math.cos(k.hadap)), x = k.x + dx * LAJU * dt, z = k.z + dz * LAJU * dt
    if (padatKlon(S, Math.floor(x + dx * RADIUS), Math.floor(z + dz * RADIUS))) k.sisa = 0
    else { k.x = x; k.z = z }
  }
  S.R.forEach((R, i) => {
    if (R.aba) {
      if (!R.hidup) R.aba = null
      else if ((R.aba.sisa -= dt) <= 1e-9) { DAMPAK[R.aba.nama](S, i, K); R.aba = null }
    }
    if (R.pulih <= 0) return
    R.pulih -= dt
    if (R.pulih <= 1e-9) { R.pulih = 0; R.hp = Math.min(100, R.hp + TAMBAH_PULIH); K.push({ jenis: 'pulih', i }) }
  })
}

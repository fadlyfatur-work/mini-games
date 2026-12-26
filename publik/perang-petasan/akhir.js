// Menuju akhir ronde: arena menyempit, luka dan gugur, yang gugur melempar kulit pisang, motor lewat, dan urutan pemenang.
import { pengacak } from './acak.js'
import { KEBAL_SESUDAH, KERUSAKAN, LAJU, LEBAR, pagar, TINGGI } from './aturan.js'
import { batalPulih } from './skill.js'

export const SEMPIT = { mulai: 120, jeda: 12, abaAba: 3, lingkar: 4 }   // detik pada ronde 180 detik; ronde lain diskalakan
const LAMA_PISANG = 1, JEDA_PISANG = 8, SELANG_LEWAT = 30, ABA_LEWAT = 2, GESER = 2, TEPI = 0.5
const jepit = (v, a, b) => Math.min(b, Math.max(a, v))

/** Lingkar ke berapa (1 sampai 4) yang menutup kotak ini; 0 bila tidak pernah tertutup. */
export function lingkarTutup(kx, kz) {
  const n = Math.min(kx, LEBAR - 1 - kx, kz, TINGGI - 1 - kz)
  return n >= 0 && n < SEMPIT.lingkar ? n + 1 : 0
}
export const tertutup = (S, kx, kz) => { const n = lingkarTutup(kx, kz); return n > 0 && n <= S.sempit }
const nyalaPada = (S, lingkar) => S.durasi / 1.5 + (lingkar - 1) * (S.durasi / 15)
/** Kotak yang lantainya menyala karena segera tertutup. */
export function bahayaSempit(S) {
  const lingkar = S.sempit + 1, hasil = []
  if (lingkar > SEMPIT.lingkar || S.t < nyalaPada(S, lingkar)) return hasil
  for (let z = 0; z < TINGGI; z++) for (let x = 0; x < LEBAR; x++) if (lingkarTutup(x, z) === lingkar) hasil.push([x, z])
  return hasil
}

/** Titik terdekat di pinggir arena, tempat yang gugur berada. */
function keTepi(x, z) {
  x = jepit(x, -TEPI, LEBAR + TEPI); z = jepit(z, -TEPI, TINGGI + TEPI)
  const jarak = [x + TEPI, LEBAR + TEPI - x, z + TEPI, TINGGI + TEPI - z], n = jarak.indexOf(Math.min(...jarak))
  return n === 0 ? { x: -TEPI, z } : n === 1 ? { x: LEBAR + TEPI, z } : n === 2 ? { x, z: -TEPI } : { x, z: TINGGI + TEPI }
}
/** Gerak robot yang sudah gugur: menyusuri pinggir arena. */
export function jalanTepi(r, m, dt) {
  const mx = m?.x || 0, mz = m?.z || 0
  if (!mx && !mz) return { x: r.x, z: r.z, hadap: r.hadap }
  return { ...keTepi(r.x + mx * LAJU * dt, r.z + mz * LAJU * dt), hadap: Math.atan2(mx, mz) }
}

/** Kurangi HP tanpa memandang pelindung apa pun; yang habis HP-nya gugur dan pindah ke pinggir. */
export function kurangi(S, i, pemilik, K) {
  const R = S.R[i]
  R.hpAkhir = R.hp; R.hp = Math.max(0, R.hp - KERUSAKAN); R.kebal = KEBAL_SESUDAH
  if (pemilik >= 0 && pemilik !== i) S.R[pemilik].kena++
  K.push({ jenis: 'kena', i, hp: R.hp }); batalPulih(S, i, K)
  if (R.hp) return
  K.push({ jenis: 'gugur', i, x: R.x, z: R.z })
  Object.assign(R, keTepi(R.x, R.z), { hidup: false, gugurPada: S.t, aba: null, lari: 0, kunci: 0, lambat: 0 })
}

function sempit(S, K, terisi) {
  while (S.sempit < SEMPIT.lingkar && S.t >= nyalaPada(S, S.sempit + 1) + SEMPIT.abaAba * (S.durasi / 180) - 1e-9) {
    S.sempit++
    const di = (x, z) => tertutup(S, Math.floor(x), Math.floor(z))
    S.bom = S.bom.filter(b => !di(b.x, b.z)); S.klon = S.klon.filter(k => !di(k.x, k.z))
    S.item = S.item.filter(([x, z]) => !tertutup(S, x, z)); S.pisang = S.pisang.filter(([x, z]) => !tertutup(S, x, z))
    S.tameng = S.tameng.filter(t => !tertutup(S, t.kx, t.kz))
    S.tumpuk.forEach((ada, n) => { if (ada && tertutup(S, n % LEBAR, Math.floor(n / LEBAR))) { S.tumpuk[n] = 0; delete S.isi[`${n % LEBAR},${Math.floor(n / LEBAR)}`] } })
    K.push({ jenis: 'sempit', lingkar: S.sempit })
    S.R.forEach((R, i) => {
      if (!R.hidup || !di(R.x, R.z)) return
      const kx = Math.floor(R.x), kz = Math.floor(R.z)
      kurangi(S, i, -1, K)
      if (!R.hidup) return
      // terdorong ke kotak bebas terdekat
      let tuju = null, jarak = Infinity
      for (let z = 0; z < TINGGI; z++) for (let x = 0; x < LEBAR; x++) { const d = Math.abs(x - kx) + Math.abs(z - kz); if (d < jarak && !terisi(S, x, z)) { jarak = d; tuju = [x, z] } }
      if (tuju) { R.x = tuju[0] + 0.5; R.z = tuju[1] + 0.5 }
    })
  }
}

export function lemparPisang(S, i, K, terisi) {
  const R = S.R[i]
  if (R.hidup || R.pisangJeda > 0) return
  const kx = jepit(Math.floor(R.x), 0, LEBAR - 1), kz = jepit(Math.floor(R.z), 0, TINGGI - 1)
  const [ex, ez, dx, dz] = R.x < 0 ? [-1, kz, 1, 0] : R.x > LEBAR ? [LEBAR, kz, -1, 0] : R.z < 0 ? [kx, -1, 0, 1] : [kx, TINGGI, 0, -1]
  for (const j of [2, 1]) {
    const x = ex + dx * j, z = ez + dz * j
    if (terisi(S, x, z) || S.pisang.some(p => p[0] === x && p[1] === z)) continue
    S.pisang.push([x, z]); R.pisangJeda = JEDA_PISANG; K.push({ jenis: 'pisang', i })
    return
  }
}
function injakPisang(S, K) {
  S.R.forEach((R, i) => {
    const n = S.pisang.findIndex(([x, z]) => Math.floor(R.x) === x && Math.floor(R.z) === z)
    if (!R.hidup || n < 0) return
    S.pisang.splice(n, 1); R.lambat = Math.max(R.lambat, LAMA_PISANG); K.push({ jenis: 'terpeleset', i })
  })
}

/** Baris (sumbu 'x') dan kolom (sumbu 'z') yang bebas pagar dari ujung ke ujung. */
export function lintasan(arena) {
  const L = []
  for (let z = 0; z < TINGGI; z++) if (Array.from({ length: LEBAR }, (_, x) => x).every(x => !pagar(x, z, arena))) L.push({ sumbu: 'x', lajur: z })
  for (let x = 0; x < LEBAR; x++) if (Array.from({ length: TINGGI }, (_, z) => z).every(z => !pagar(x, z, arena))) L.push({ sumbu: 'z', lajur: x })
  return L
}
/** Jadwal motor lewat satu ronde. */
export function susunLewat(arena, biji, durasi) {
  const a = pengacak(biji ^ 0x1A7A), L = lintasan(arena), hasil = []
  for (let t = SELANG_LEWAT; t < durasi; t += SELANG_LEWAT) hasil.push({ t: t + a() * 6 - 3, ...L[Math.floor(a() * L.length)], arah: a() < 0.5 ? 1 : -1 })
  return hasil
}
function lewat(S, K, buntu) {
  for (const w of S.lewat) if (!w.aba && S.t >= w.t - ABA_LEWAT) { w.aba = true; K.push({ jenis: 'abaLewat', sumbu: w.sumbu, lajur: w.lajur, arah: w.arah }) }
  for (const w of S.lewat.filter(w => S.t >= w.t)) {
    const maju = w.sumbu, lintang = w.sumbu === 'x' ? 'z' : 'x'
    // yang paling depan digeser dulu, supaya yang di belakang punya tempat
    const benda = [...S.bom, ...S.R.filter(R => R.hidup)].filter(o => Math.floor(o[lintang]) === w.lajur).sort((a, b) => (b[maju] - a[maju]) * w.arah)
    for (const o of benda) for (let n = 0; n < GESER; n++) {
      const x = Math.floor(o.x) + (maju === 'x' ? w.arah : 0), z = Math.floor(o.z) + (maju === 'z' ? w.arah : 0)
      if (buntu(S, x, z, o)) break
      o[maju] += w.arah
    }
    K.push({ jenis: 'lewat', sumbu: w.sumbu, lajur: w.lajur, arah: w.arah })
  }
  S.lewat = S.lewat.filter(w => S.t < w.t)
}

/** Yang bertahan di atas yang gugur; lalu HP terbanyak, lalu paling sering mengenai lawan, lalu seri. */
export function urutan(S) {
  const nilai = R => (R.hidup ? [1, 0, R.hp, R.kena] : [0, R.gugurPada ?? 0, R.hpAkhir ?? 0, R.kena])
  const banding = (a, b) => { for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return b[k] - a[k]; return 0 }
  const L = S.R.map((R, i) => ({ i, n: nilai(R) })).sort((a, b) => banding(a.n, b.n))
  let peringkat = 0
  return L.map((x, k) => { if (!k || banding(L[k - 1].n, x.n)) peringkat = k + 1; return { i: x.i, peringkat } })
}

export function langkahAkhir(S, K, { terisi, buntu }) {
  lewat(S, K, buntu)
  injakPisang(S, K)
  sempit(S, K, terisi)
}
export function periksaSelesai(S, K) {
  const habis = S.t >= S.durasi - 1e-9, tersisa = S.R.filter(R => R.hidup).length
  if (!habis && !(S.R.length > 1 && tersisa <= 1)) return
  S.selesai = { urutan: urutan(S) }; K.push({ jenis: 'selesai', urutan: S.selesai.urutan })
}

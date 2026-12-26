// Keadaan satu ronde dan urutan satu detaknya. Tanpa jaringan, jam nyata, dan angka acak saat main:
// semua yang acak ditentukan dari `biji` saat ronde dibuat, supaya server, bot, dan uji mendapat hasil yang sama.
import { jalanTepi, kurangi, langkahAkhir, lemparPisang, periksaSelesai, susunLewat, tertutup } from './akhir.js'
import { gerak, KEBAL_SESUDAH, kosongAwal, LAJU, LEBAR, muncul, pagar, RADIUS, rantai, SUMBU, TINGGI } from './aturan.js'
import { pengacak } from './acak.js'
import { ambil, bagiIsi } from './bekal.js'
import { batalPulih, jedaAwal, langkahSkill, pakaiSkill } from './skill.js'
import { langkahTumbuh, TUMBUH } from './tumbuh.js'

const PADAT_TUMPUKAN = 0.62   // bagian kotak bebas yang diberi tumpukan
export const RONDE = { durasi: 180, hitung: 3, hp: 100, lempar: 3 }   // detik, detik, HP, kotak
const LUNCUR = 6   // kotak per detik untuk petasan yang ditendang
const EMPAT = [[1, 0], [-1, 0], [0, 1], [0, -1]], sisaWaktu = (v, dt) => (v - dt > 1e-9 ? v - dt : 0)

/** 165 angka (indeks kz * LEBAR + kx): 1 berarti ada tumpukan. */
export function susunTumpukan(arena, biji) {
  const a = pengacak(biji), aman = kosongAwal(arena)
  return Array.from({ length: LEBAR * TINGGI }, (_, i) => {
    const kx = i % LEBAR, kz = Math.floor(i / LEBAR)
    return !pagar(kx, kz, arena) && !aman.has(`${kx},${kz}`) && a() < PADAT_TUMPUKAN ? 1 : 0
  })
}

export function buatRonde({ arena = 'gudang', biji = 7, robot, durasi = RONDE.durasi }) {
  const tumpuk = susunTumpukan(arena, biji)
  return {
    arena, t: 0, durasi, selesai: null, sempit: 0, nomor: 0,
    tumpuk, isi: bagiIsi(tumpuk, biji), asal: [...tumpuk], tunas: [], berikut: TUMBUH.mulai * (durasi / 180), acak: pengacak(biji ^ 0x7B0B), item: [], bom: [], tameng: [], klon: [], pisang: [], lewat: susunLewat(arena, biji, durasi),
    R: robot.map((nama, i) => ({ robot: nama, ...muncul(i), hp: RONDE.hp, hidup: true, bawa: 1, jangkauan: 2, sepatu: 0, tendang: false, armor: false,
      kebal: 0, lambat: 0, kunci: 0, lari: 0, pulih: 0, aba: null, jeda: jedaAwal(nama), kena: 0, pisangJeda: 0 })),
  }
}

/** Yang dikirim ke HP, TV, dan bot: semuanya kecuali isi tumpukan, jadwal motor lewat, dan bahan acaknya. */
export function potretRonde(S) { const { isi, lewat, asal, acak, berikut, ...P } = S; return P }

const diKotak = (b, kx, kz) => Math.floor(b.x) === kx && Math.floor(b.z) === kz
const menindih = (r, kx, kz) => Math.hypot(r.x - Math.min(kx + 1, Math.max(kx, r.x)), r.z - Math.min(kz + 1, Math.max(kz, r.z))) < RADIUS
const adaBom = (S, kx, kz) => S.bom.some(b => diKotak(b, kx, kz))
const adaTameng = (S, kx, kz) => S.tameng.some(t => t.kx === kx && t.kz === kz)
/** Kotak yang tidak bisa ditempati petasan atau kotak tameng. */
export const terisi = (S, kx, kz) => pagar(kx, kz, S.arena) || tertutup(S, kx, kz) || !!S.tumpuk[kz * LEBAR + kx] || adaTameng(S, kx, kz) || adaBom(S, kx, kz)

/** Kotak yang menahan robot i di posisi r. Petasan yang sedang ditindih tidak menahan, supaya selalu bisa keluar. */
export function padat(S, i, r = S.R[i]) {
  const R = S.R[i]
  return (kx, kz) => pagar(kx, kz, S.arena) || tertutup(S, kx, kz) || !!S.tumpuk[kz * LEBAR + kx] || adaTameng(S, kx, kz) || (R.lari <= 0 && adaBom(S, kx, kz) && !menindih(r, kx, kz))
}
/** Kotak per detik; 0 berarti tidak bisa digerakkan. */
export function laju(S, i) {
  const R = S.R[i]
  if (!R.hidup || R.kunci > 0) return 0
  return LAJU * (1 + 0.1 * R.sepatu) * (R.lambat > 0 ? 0.6 : 1) * (R.lari > 0 ? 1.6 : 1)
}
/** Posisi r milik robot i sesudah dt detik. Tidak mengubah apa pun, jadi juga dipakai HP untuk memprediksi. */
export function majuRobot(S, i, r, m, dt) {
  if (!S.R[i].hidup) return jalanTepi(r, m, dt)
  const v = laju(S, i)
  return v ? gerak(r, m, dt, S.arena, { padat: padat(S, i, r), laju: v }) : { x: r.x, z: r.z, hadap: r.hadap }
}
export function jalankanRobot(S, i, m, dt, K = []) {
  if (laju(S, i)) {
    if (m?.x || m?.z) batalPulih(S, i, K)
    tendang(S, i, m, K)
  }
  Object.assign(S.R[i], majuRobot(S, i, S.R[i], m, dt))
}

/** Robot ber-item tendang yang mendorong petasan di depannya membuatnya meluncur, bila masih ada ruang. */
function tendang(S, i, m, K) {
  const R = S.R[i], mx = m?.x || 0, mz = m?.z || 0
  if (!R.tendang || !(mx || mz)) return
  const [dx, dz] = Math.abs(mx) >= Math.abs(mz) ? [Math.sign(mx), 0] : [0, Math.sign(mz)]
  const kx = Math.floor(R.x) + dx, kz = Math.floor(R.z) + dz, b = S.bom.find(x => !x.luncur && diKotak(x, kx, kz))
  if (!b || menindih(R, kx, kz) || Math.abs(dx ? R.x - (dx > 0 ? kx : kx + 1) : R.z - (dz > 0 ? kz : kz + 1)) > 0.55) return   // hanya dari tengah kotak sebelahnya
  if (buntu(S, kx + dx, kz + dz, b)) return
  b.luncur = [dx, dz]; K.push({ jenis: 'tendang', i })
}
/** Kotak yang menghentikan petasan meluncur: benda padat, petasan lain, atau robot. */
const buntu = (S, kx, kz, bom) => pagar(kx, kz, S.arena) || tertutup(S, kx, kz) || !!S.tumpuk[kz * LEBAR + kx] || adaTameng(S, kx, kz)
  || S.bom.some(b => b !== bom && diKotak(b, kx, kz)) || S.R.some(R => R.hidup && Math.floor(R.x) === kx && Math.floor(R.z) === kz)

function luncur(S, dt) {
  for (const b of S.bom) for (let sisa = LUNCUR * dt; b.luncur && sisa > 1e-9; sisa -= 0.4) {
    const [dx, dz] = b.luncur, sumbu = dx ? 'x' : 'z', arah = dx || dz, kx = Math.floor(b.x), kz = Math.floor(b.z)
    const tengah = (dx ? kx : kz) + 0.5, baru = b[sumbu] + arah * Math.min(0.4, sisa)
    if (buntu(S, kx + dx, kz + dz, b) && (baru - tengah) * arah >= 0) { b[sumbu] = tengah; b.luncur = null }
    else b[sumbu] = baru
  }
}

/** arah kosong: taruh di kotak sendiri. Selain itu lempar sejauh 3 kotak, mundur sampai ketemu kotak kosong. */
function pasangPetasan(S, i, arah, K) {
  const R = S.R[i]
  if (S.bom.filter(b => b.pemilik === i).length >= R.bawa) return
  if (arah && !EMPAT.some(([x, z]) => x === arah[0] && z === arah[1])) return
  const kx = Math.floor(R.x), kz = Math.floor(R.z)
  let tuju = null
  for (let j = arah ? RONDE.lempar : 0; j >= 0 && !tuju; j--) {
    const x = kx + (arah ? arah[0] * j : 0), z = kz + (arah ? arah[1] * j : 0)
    if (!terisi(S, x, z)) tuju = [x, z]
  }
  if (!tuju) return
  S.bom.push({ id: ++S.nomor, x: tuju[0] + 0.5, z: tuju[1] + 0.5, pemilik: i, jangkauan: R.jangkauan, sisa: SUMBU, luncur: null })
  K.push({ jenis: arah ? 'lempar' : 'taruh', i })
}

export function lukai(S, i, pemilik, K) {
  const R = S.R[i]
  if (!R.hidup || R.kebal > 0 || R.lari > 0) return
  if (R.armor) { R.armor = false; R.kebal = KEBAL_SESUDAH; K.push({ jenis: 'armor', i }); return }
  kurangi(S, i, pemilik, K)
}

/** Semua petasan yang habis pada detak ini beserta yang tersulut, dihitung terhadap arena sebelum ledakan pertama. */
function ledakkan(S, K) {
  const habis = S.bom.flatMap((b, j) => (b.sisa <= 0 ? [j] : []))
  if (!habis.length) return
  const petak = S.bom.map(b => ({ kx: Math.floor(b.x), kz: Math.floor(b.z), jangkauan: b.jangkauan }))
  const isi = (x, z) => (S.tumpuk[z * LEBAR + x] ? 'tumpuk' : adaTameng(S, x, z) ? 'tameng' : null)
  const kena = new Set(), api = new Map(), hancur = []
  for (const awal of habis) for (const h of rantai(petak, awal, isi, S.arena, (x, z) => tertutup(S, x, z))) {
    if (kena.has(h.i)) continue
    kena.add(h.i)
    const pemilik = S.bom[h.i].pemilik
    K.push({ jenis: 'ledakan', pemilik, tunda: h.t, petak: h.petak })
    for (const p of h.petak) if (!api.has(`${p.kx},${p.kz}`)) api.set(`${p.kx},${p.kz}`, pemilik)
    hancur.push(...h.hancur)
  }
  S.bom = S.bom.filter((_, j) => !kena.has(j))
  for (const h of hancur) {
    if (h.jenis === 'tumpuk') {
      const k = `${h.kx},${h.kz}`
      S.tumpuk[h.kz * LEBAR + h.kx] = 0
      if (S.isi[k]) { S.item.push([h.kx, h.kz, S.isi[k]]); delete S.isi[k] }
    }
    else S.tameng = S.tameng.filter(t => t.kx !== h.kx || t.kz !== h.kz)
  }
  S.R.forEach((R, i) => { const k = `${Math.floor(R.x)},${Math.floor(R.z)}`; if (api.has(k)) lukai(S, i, api.get(k), K) })
  S.klon = S.klon.filter(k => !api.has(`${Math.floor(k.x)},${Math.floor(k.z)}`) || (K.push({ jenis: 'klonpecah', i: k.pemilik }), false))
}

/** Satu detak dunia: pewaktu, aksi pemain, lalu petasan. Gerak robot dijalankan terpisah lewat jalankanRobot.
 * aksi[i] (sekali pakai): { petasan?: { arah }, skill?: true, pisang?: true }. Mengubah S, mengembalikan daftar kejadian. */
export function langkahDunia(S, aksi, dt) {
  const K = []
  if (S.selesai) return K
  S.t += dt
  for (const R of S.R) for (const k of ['kebal', 'lambat', 'kunci', 'lari', 'jeda', 'pisangJeda']) R[k] = sisaWaktu(R[k], dt)
  for (const b of S.bom) b.sisa = sisaWaktu(b.sisa, dt)
  S.R.forEach((R, i) => {
    const a = aksi?.[i]
    if (R.hidup && a?.petasan && R.kunci <= 0 && R.lari <= 0) pasangPetasan(S, i, a.petasan.arah ?? null, K)
    if (a?.skill) pakaiSkill(S, i, K)
    if (a?.pisang) lemparPisang(S, i, K, terisi)
  })
  langkahSkill(S, dt, K)
  luncur(S, dt)
  ledakkan(S, K)
  langkahAkhir(S, K, { terisi, buntu })
  langkahTumbuh(S, dt, K)
  S.R.forEach((_, i) => ambil(S, i, K))
  periksaSelesai(S, K)
  return K
}

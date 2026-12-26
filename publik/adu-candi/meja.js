// Keadaan satu pemain di papannya: tiga balok, nyawa, kombo, dan Balok Pusaka. Dipakai HP, bot, dan uji.
import { BENTUK, LEBAR, TINGGI, bisaDi, bongkah, gempa, kosong, muat, pasukanJin, puing, taruh } from './papan.js'

export const NYAWA = { santai: 5, gelut: 3 }, TIAP_PUSAKA = 8, PULIH = 5, NYAWA_MAKS = 10   // NYAWA = nyawa awal; tiap PULIH garis selesai dapat satu, sampai NYAWA_MAKS
export const TIAP_CANDI = { santai: 5, gelut: 10 }, TUKAR = 2   // garis per candi utuh di deretan; Tukar Sukmo: TUKAR candi jadi 1 nyawa
export const warnaBalok = id => 'abcdefg'[id % 7]
const bentukAcak = acak => Math.floor(acak() * BENTUK.length)

// kartu makin jarang bagi yang sudah sering mendapatkannya: tiap 8 balok, lalu 16, lalu 24
const jarak = meja => TIAP_PUSAKA * (1 + Math.min(meja.dapat ?? 0, 2))

/** Tiga balok baru. Balok yang genap jaraknya membawa batu pusaka. */
function bagi(meja, acak) {
  let sejak = meja.sejak ?? 0, pusaka = -1
  for (let s = 0; s < 3; s++) if (++sejak >= jarak(meja) && pusaka < 0) { pusaka = s; sejak = 0 }
  return { ...meja, tiga: [0, 1, 2].map(() => bentukAcak(acak)), ke: meja.ke + 3, pusaka, sejak }
}
export const mejaBaru = (acak, mode = 'santai') => bagi({ mode, papan: kosong(), tiga: [], nyawa: NYAWA[mode], kombo: 0, ke: 0, pusaka: -1, gugur: false, garis: 0, dapat: 0, sejak: 0 }, acak)

/** Mode Santai: hanya slot yang baru dipakai yang diisi lagi. */
function bagiSatu(meja, slot, acak) {
  const tiga = meja.tiga.map((b, s) => s === slot ? bentukAcak(acak) : b), sejak = (meja.sejak ?? 0) + 1, jadi = meja.pusaka < 0 && sejak >= jarak(meja)
  return { ...meja, tiga, ke: meja.ke + 1, pusaka: jadi ? slot : meja.pusaka, sejak: jadi ? 0 : sejak }
}

/** Sistem memeriksa apakah masih ada balok yang muat; bila tidak, balok diganti dan satu nyawa terpakai. */
export function periksa(meja, acak) {
  if (meja.gugur || meja.tiga.some(id => id !== null && muat(meja.papan, id))) return { meja, diganti: false }
  const bisa = [...BENTUK.keys()].filter(id => muat(meja.papan, id))
  if (!meja.nyawa || !bisa.length) return { meja: { ...meja, gugur: true }, diganti: false }
  const tiga = meja.tiga.map(id => id === null ? null : bentukAcak(acak))
  tiga[tiga.findIndex(id => id !== null)] = bisa[Math.floor(acak() * bisa.length)]
  return { meja: { ...meja, tiga, nyawa: meja.nyawa - 1 }, diganti: true }
}

export function main(meja, slot, x, y, acak) {
  const id = meja.tiga[slot]; if (meja.gugur || id === null || id === undefined) return null
  const pusakaKe = slot === meja.pusaka ? Math.floor(acak() * (BENTUK[id].split('x').length - 1)) : -1
  const h = taruh(meja.papan, id, x, y, warnaBalok(id), pusakaKe); if (!h) return null
  const tiga = meja.tiga.map((b, s) => s === slot ? null : b), kombo = h.garis ? meja.kombo + 1 : 0
  const lama = meja.garis ?? 0, garis = lama + h.garis, pulih = Math.floor(garis / PULIH) - Math.floor(lama / PULIH)
  let baru = { ...meja, papan: h.papan, tiga, kombo, garis, nyawa: Math.min(NYAWA_MAKS, meja.nyawa + pulih), pusaka: slot === meja.pusaka ? -1 : meja.pusaka, dapat: (meja.dapat ?? 0) + (h.pusaka ? 1 : 0) }
  if (meja.mode === 'santai') baru = bagiSatu(baru, slot, acak)
  else if (tiga.every(b => b === null)) baru = bagi(baru, acak)
  const p = periksa(baru, acak)
  return { meja: p.meja, garis: h.garis, kombo, pusaka: h.pusaka, diganti: p.diganti }
}

/** Batas waktu habis: sistem menaruh salah satu balok di tempat acak yang muat. */
export function taruhAcak(meja, acak) {
  const bisa = []
  meja.tiga.forEach((id, slot) => { if (id !== null) for (let y = 0; y < TINGGI; y++) for (let x = 0; x < LEBAR; x++) if (bisaDi(meja.papan, id, x, y)) bisa.push([slot, x, y]) })
  if (!bisa.length) return null
  return main(meja, ...bisa[Math.floor(acak() * bisa.length)], acak)
}

export function kenai(meja, efek, acak) {
  const p = meja.papan
  const papan = efek.jenis === 'puing' ? puing(p, efek.n, acak)
    : efek.jenis === 'banjir' ? puing(p, efek.n, acak, [TINGGI - 2, TINGGI - 1])
    : efek.jenis === 'gempa' ? gempa(p, acak)
    : efek.jenis === 'buto' ? bongkah(p, acak)
    : efek.jenis === 'jin' ? pasukanJin(p)
    : p
  return periksa({ ...meja, papan }, acak)
}

/** Tukar Sukmo: setengah batu (acak) hancur, lalu tiga balok baru yang salah satunya pasti muat. */
export function hidupLagi(meja, nyawa, acak) {
  const papan = [...meja.papan], batu = [...papan.keys()].filter(i => papan[i] !== '.')
  for (let n = Math.ceil(batu.length / 2); n > 0; n--) papan[batu.splice(Math.floor(acak() * batu.length), 1)[0]] = '.'
  const sisa = papan.join(''), bisa = [...BENTUK.keys()].filter(id => muat(sisa, id))
  const tiga = [0, 1, 2].map(() => bentukAcak(acak)); tiga[0] = bisa[Math.floor(acak() * bisa.length)]
  return { ...meja, papan: sisa, tiga, ke: meja.ke + 3, pusaka: -1, kombo: 0, nyawa, gugur: false }
}

/** Cetak Biru: tiga balok pilihan sendiri. */
export const pilihBalok = (meja, ids) => ids.length === 3 && ids.every(id => Number.isInteger(id) && id >= 0 && id < BENTUK.length) ? { ...meja, tiga: [...ids] } : meja

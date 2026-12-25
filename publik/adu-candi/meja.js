// Keadaan satu pemain di papannya: tiga balok, nyawa, kombo, dan Balok Pusaka. Dipakai HP, bot, dan uji.
import { BENTUK, LEBAR, TINGGI, bisaDi, bongkah, gempa, kosong, muat, pasukanJin, puing, taruh } from './papan.js'

export const NYAWA = 3, TIAP_PUSAKA = 5
export const warnaBalok = id => 'abcdefg'[id % 7]
const bentukAcak = acak => Math.floor(acak() * BENTUK.length)

/** Tiga balok baru. Tiap balok ke-5 yang dibagikan membawa batu pusaka. */
function bagi(meja, acak) {
  const pusaka = [0, 1, 2].find(s => (meja.ke + s + 1) % TIAP_PUSAKA === 0) ?? -1
  return { ...meja, tiga: [0, 1, 2].map(() => bentukAcak(acak)), ke: meja.ke + 3, pusaka }
}
export const mejaBaru = acak => bagi({ papan: kosong(), tiga: [], nyawa: NYAWA, kombo: 0, ke: 0, pusaka: -1, gugur: false }, acak)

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
  let baru = { ...meja, papan: h.papan, tiga, kombo, pusaka: slot === meja.pusaka ? -1 : meja.pusaka }
  if (tiga.every(b => b === null)) baru = bagi(baru, acak)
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

/** Cetak Biru: tiga balok pilihan sendiri. */
export const pilihBalok = (meja, ids) => ids.length === 3 && ids.every(id => Number.isInteger(id) && id >= 0 && id < BENTUK.length) ? { ...meja, tiga: [...ids] } : meja

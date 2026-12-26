// Keadaan satu ronde dan urutan satu detaknya. Tanpa jaringan, jam nyata, dan angka acak saat main:
// semua yang acak ditentukan dari `biji` saat ronde dibuat, supaya server, bot, dan uji mendapat hasil yang sama.
import { kosongAwal, LEBAR, pagar, TINGGI } from './aturan.js'
import { pengacak } from './acak.js'

const PADAT_TUMPUKAN = 0.62   // bagian kotak bebas yang diberi tumpukan

/** 165 angka (indeks kz * LEBAR + kx): 1 berarti ada tumpukan. */
export function susunTumpukan(arena, biji) {
  const a = pengacak(biji), aman = kosongAwal(arena)
  return Array.from({ length: LEBAR * TINGGI }, (_, i) => {
    const kx = i % LEBAR, kz = Math.floor(i / LEBAR)
    return !pagar(kx, kz, arena) && !aman.has(`${kx},${kz}`) && a() < PADAT_TUMPUKAN ? 1 : 0
  })
}

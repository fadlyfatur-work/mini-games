// Aturan arena yang dipakai bersama server, HP, dan TV. Tanpa jaringan dan jam nyata.
export const LEBAR = 15, TINGGI = 11
/** Kotak yang tidak bisa dilewati maupun dihancurkan: di luar arena, atau tiang di baris dan kolom ganjil. Tengah arena dibiarkan kosong untuk titik muncul kelima. */
export function pagar(kx, kz) { return kx < 0 || kz < 0 || kx >= LEBAR || kz >= TINGGI || (kx % 2 === 1 && kz % 2 === 1 && !(kx === 7 && kz === 5)) }
export const TITIK_MUNCUL = [[0, 0], [14, 10], [14, 0], [0, 10], [7, 5]]
export function muncul(i) { const [kx, kz] = TITIK_MUNCUL[i]; return { x: kx + 0.5, z: kz + 0.5, hadap: 0 } }

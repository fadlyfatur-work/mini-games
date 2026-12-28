// Kamera HP: di belakang-atas robot, arahnya tetap. Bisa digeser sebentar untuk mengintip, lalu kembali.
import { LEBAR, TINGGI } from './aturan.js'

// tinggi dan mundur diukur dari lantai dan robot; pandang = titik yang dilihat, relatif terhadap robot
export const IKUT = { fov: 46, tinggi: 9.6, mundur: 3.1, pandang: -0.8 }

/** Seluruh arena seperti di TV, tanpa ruang papan nama. Kendali HP menumpang di sisi kiri dan kanan. */
export function penuh(aspek) {
  const fov = 32, t = Math.tan(fov * Math.PI / 360)
  return { fov, miring: 0.28, x: LEBAR / 2, z: TINGGI / 2 - 0.7, jauh: Math.max((TINGGI + 3.2) / 2 / t, (LEBAR + 2) / 2 / t / aspek) }
}

/** Geseran jari (piksel halaman) menjadi geseran pandangan (kotak): arena ikut jari, seperti menggeser peta. */
export function intip(dx, dy, tinggiPx) {
  const jauh = IKUT.mundur - IKUT.pandang, perPiksel = 2 * Math.hypot(IKUT.tinggi, jauh) * Math.tan(IKUT.fov * Math.PI / 360) / tinggiPx
  return { x: -dx * perPiksel, z: -dy * perPiksel / Math.sin(Math.atan2(IKUT.tinggi, jauh)) }   // ke dalam layar lantai tampak memendek
}

const jepit = (n, a, b) => Math.min(Math.max(b, 0), Math.max(Math.min(a, 0), n))
const bulat = n => Math.round(n * 1000) / 1000
/** Titik pandang tetap di atas arena. robot: posisinya sekarang. */
export const batasGeser = (g, robot) => ({ x: bulat(jepit(g.x, -robot.x, LEBAR - robot.x)), z: bulat(jepit(g.z, -(robot.z + IKUT.pandang), TINGGI - (robot.z + IKUT.pandang))) })

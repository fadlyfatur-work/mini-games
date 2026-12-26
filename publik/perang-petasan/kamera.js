// Kamera HP: di belakang-atas robot, arahnya tetap. Bisa digeser sebentar untuk mengintip, lalu kembali.
import { LEBAR, TINGGI } from './aturan.js'

// tinggi dan mundur diukur dari lantai dan robot; pandang = titik yang dilihat, relatif terhadap robot
export const IKUT = { fov: 46, tinggi: 8, mundur: 3.83, pandang: -0.8 }

/** Geseran jari (piksel halaman) menjadi geseran pandangan (kotak): arena ikut jari, seperti menggeser peta. */
export function intip(dx, dy, tinggiPx) {
  const jauh = IKUT.mundur - IKUT.pandang, perPiksel = 2 * Math.hypot(IKUT.tinggi, jauh) * Math.tan(IKUT.fov * Math.PI / 360) / tinggiPx
  return { x: -dx * perPiksel, z: -dy * perPiksel / Math.sin(Math.atan2(IKUT.tinggi, jauh)) }   // ke dalam layar lantai tampak memendek
}

const jepit = (n, a, b) => Math.min(Math.max(b, 0), Math.max(Math.min(a, 0), n))
const bulat = n => Math.round(n * 1000) / 1000
/** Titik pandang tetap di atas arena. robot: posisinya sekarang. */
export const batasGeser = (g, robot) => ({ x: bulat(jepit(g.x, -robot.x, LEBAR - robot.x)), z: bulat(jepit(g.z, -(robot.z + IKUT.pandang), TINGGI - (robot.z + IKUT.pandang))) })

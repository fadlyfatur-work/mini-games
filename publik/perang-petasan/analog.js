// Analog sentuh. Hanya mengurus jari; artinya (gerak atau bidik) ditentukan pemakainya.
const MATI = 0.15   // bagian jari-jari di tengah yang dianggap diam

/** Geseran dari pusat analog menjadi arah {x, z} dengan panjang paling besar 1. Atas layar = atas arena. */
export function arah(dx, dy, jari) {
  const x = dx / jari, z = dy / jari, p = Math.hypot(x, z)
  if (!(p >= MATI)) return { x: 0, z: 0 }
  const b = Math.max(1, p)
  return { x: x / b, z: z / b }
}

/** Geseran di layar menjadi geseran menurut halaman. diputar: halaman diputar 90 derajat searah jarum jam. */
export const keHalaman = (dx, dy, diputar) => (diputar ? [dy, -dx] : [dx, dy])

const AMBANG_LEMPAR = 0.45   // geseran di bawah ini dianggap ketukan
/** Tombol petasan: null berarti ketuk (taruh), selain itu arah lempar [dx, dz] ke salah satu dari empat arah. */
export function arahLempar(x, z) {
  if (!(Math.hypot(x, z) >= AMBANG_LEMPAR)) return null
  return Math.abs(x) >= Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)]
}

/** Pasang di elemen bulat berisi satu <i> (tombol). Mengembalikan fungsi untuk melepas paksa.
 * dariSentuh: geseran dihitung dari titik jari mendarat, bukan dari pusat. selesai: dipanggil saat jari diangkat (tidak saat dibatalkan). */
export function pasangAnalog(el, ubah, { dariSentuh = false, selesai, diputar = () => false } = {}) {
  let jari = null, titik = null, akhirnya = { x: 0, z: 0 }
  const geser = (x, z) => { const r = el.clientWidth / 2; el.style.setProperty('--x', `${x * r * 0.55}px`); el.style.setProperty('--y', `${z * r * 0.55}px`); el.classList.toggle('aktif', !!(x || z)); ubah(x, z) }
  const lepas = () => { if (jari === null) return; jari = null; geser(0, 0) }
  const ikuti = e => { const b = el.getBoundingClientRect(), [px, py] = dariSentuh ? titik : [b.left + b.width / 2, b.top + b.height / 2]; akhirnya = arah(...keHalaman(e.clientX - px, e.clientY - py, diputar()), b.width / 2); geser(akhirnya.x, akhirnya.z) }
  el.addEventListener('pointerdown', e => { if (jari !== null) return; e.preventDefault(); jari = e.pointerId; titik = [e.clientX, e.clientY]; el.setPointerCapture(jari); ikuti(e) })
  el.addEventListener('pointermove', e => { if (e.pointerId === jari) ikuti(e) })
  el.addEventListener('pointerup', e => { if (e.pointerId !== jari) return; ikuti(e); const m = akhirnya; lepas(); selesai?.(m.x, m.z) })
  for (const akhir of ['pointercancel', 'lostpointercapture']) el.addEventListener(akhir, e => { if (e.pointerId === jari) lepas() })
  return lepas
}

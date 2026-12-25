// Analog sentuh. Hanya mengurus jari; artinya (gerak atau bidik) ditentukan pemakainya.
const MATI = 0.15   // bagian jari-jari di tengah yang dianggap diam

/** Geseran dari pusat analog menjadi arah {x, z} dengan panjang paling besar 1. Atas layar = atas arena. */
export function arah(dx, dy, jari) {
  const x = dx / jari, z = dy / jari, p = Math.hypot(x, z)
  if (!(p >= MATI)) return { x: 0, z: 0 }
  const b = Math.max(1, p)
  return { x: x / b, z: z / b }
}

/** Pasang di elemen bulat berisi satu <i> (tombol). Mengembalikan fungsi untuk melepas paksa. */
export function pasangAnalog(el, ubah) {
  let jari = null
  const geser = (x, z) => { const r = el.clientWidth / 2; el.style.setProperty('--x', `${x * r * 0.55}px`); el.style.setProperty('--y', `${z * r * 0.55}px`); el.classList.toggle('aktif', !!(x || z)); ubah(x, z) }
  const lepas = () => { if (jari === null) return; jari = null; geser(0, 0) }
  const ikuti = e => { const b = el.getBoundingClientRect(), m = arah(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2, b.width / 2); geser(m.x, m.z) }
  el.addEventListener('pointerdown', e => { if (jari !== null) return; e.preventDefault(); jari = e.pointerId; el.setPointerCapture(jari); ikuti(e) })
  el.addEventListener('pointermove', e => { if (e.pointerId === jari) ikuti(e) })
  for (const akhir of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(akhir, e => { if (e.pointerId === jari) lepas() })
  return lepas
}

// Gambar kecil untuk antarmuka: wajah robot dan ikon bekal dipotret dari model yang sama dengan permainannya, plus ikon skill.
import * as THREE from 'three'
import { RoomEnvironment } from '/ular-tangga/vendor/RoomEnvironment.js'
import { buatPetasan } from './efek.js'
import { pasangCahaya, STUDIO } from './cahaya.js'
import { buatItem } from './item.js'
import { buatRobot, ROBOT } from './robot.js'

export const JURUS = {
  paket: { nama: 'tameng', ket: 'Taruh kotak tameng di depan', jeda: 12, ikon: '<path d="M8 16l16-8 16 8v18l-16 8-16-8z M8 16l16 8 16-8 M24 24v18"/>' },
  horeg: { nama: 'gelombang', ket: 'Gelombang suara memperlambat lawan', jeda: 14, ikon: '<path d="M8 19h7l10-9v28l-10-9H8z M31 17c4 4 4 10 0 14 M36 11c8 8 8 18 0 26"/>' },
  pelari: { nama: 'kebal', ket: 'Lari cepat dan kebal ledakan', jeda: 24, ikon: '<path d="M27 6L12 27h11l-2 15 15-21H25z"/>' },
  streamer: { nama: 'klon', ket: 'Klon hologram, lalu tukar tempat', jeda: 14, ikon: '<path d="M8 12h18v24H8z M22 12h18v24H22" stroke-dasharray="4 4"/><path d="M8 12h18v24H8z"/>' },
  pendaki: { nama: 'pulih', ket: 'Diam 2 detik, HP tambah 25', jeda: 20, ikon: '<path d="M18 8h12v10h10v12H30v10H18V30H8V18h10z"/>' },
  mancing: { nama: 'pancing', ket: 'Kail menarik lawan mendekat', jeda: 15, ikon: '<path d="M30 6v24a9 9 0 0 1-18 0v-4l6 6 M30 6h6"/>' },
}
export const ikonJurus = id => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${JURUS[id].ikon}</svg>`

/** potret(lebar, tinggi, isi, dari, ke, fov, cahaya, latar) menghasilkan data URL. Panggil tutup() sesudah selesai: HP tidak kuat menyimpan dua kanvas 3D. */
export function buatPemotret() {
  const c = document.createElement('canvas'), p = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true })
  p.toneMapping = THREE.ACESFilmicToneMapping; p.shadowMap.enabled = true
  const env = new THREE.PMREMGenerator(p).fromScene(new RoomEnvironment(), 0.04).texture
  return {
    potret(w, h, isi, dari, ke, fov, cahaya = STUDIO, latar = false) { p.setSize(w, h, false); const s = new THREE.Scene(); s.environment = env; pasangCahaya(s, cahaya, { luas: latar ? 13 : 2, tengah: new THREE.Vector3(...ke), bayang: 1024 }); if (!latar) s.background = null; s.add(isi); const k = new THREE.PerspectiveCamera(fov, w / h, 0.1, 90); k.position.set(...dari); k.lookAt(...ke); p.render(s, k); return c.toDataURL() },
    tutup() { env.dispose(); p.dispose(); p.forceContextLoss() },
  }
}
export const potretWajah = p => Object.fromEntries(ROBOT.map(d => { const o = buatRobot(d.id); o.rotation.y = 0.45; return [d.id, p.potret(220, 250, o, [0, 1.3, 3.1], [0, 0.66, 0], 30)] }))
export const potretBekal = p => Object.fromEntries(['petasan', 'ledakan', 'sepatu', 'tendang', 'armor'].map(id => [id, p.potret(72, 72, buatItem(id, { alas: false }), [0.2, 0.9, 1.5], [0, 0.3, 0], 30)]))
export const potretPetasan = p => p.potret(160, 160, buatPetasan('#FFC53D', 0), [0, 1.25, 1.9], [0, 0.42, 0], 32)

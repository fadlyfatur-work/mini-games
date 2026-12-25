// Adegan 3D yang dipakai TV dan HP: arena gudang tanpa tumpukan (uji jeda), lima robot, dan dua cara melihat.
import * as THREE from 'three'
import { RoomEnvironment } from '/ular-tangga/vendor/RoomEnvironment.js'
import { LEBAR, muncul, TINGGI } from './aturan.js'
import { ARENA, buatArena } from './arena.js'
import { pasangCahaya } from './cahaya.js'
import { buatRobot, penanda, ROBOT } from './robot.js'

// robot di uji jeda hanya tertahan pagar, jadi tumpukan yang bisa dihancurkan tidak digambar
const KOSONG = Array.from({ length: LEBAR * TINGGI }, (_, i) => [i % LEBAR, Math.floor(i / LEBAR)])

/** ringan: untuk HP, piksel dan bayangan lebih hemat. */
export function buatAdegan(canvas, { ringan = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  r.setPixelRatio(Math.min(ringan ? 1.5 : 2, devicePixelRatio)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08
  // arena tidak bergerak: bayangannya cukup dihitung sekali; robot memakai bayangan bulat di kakinya
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true
  const s = new THREE.Scene(), a = buatArena(ARENA[0].id, 7, KOSONG)
  s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture
  pasangCahaya(s, a.cahaya, { tengah: new THREE.Vector3(LEBAR / 2, 0, TINGGI / 2), luas: 13, kabut: true, bayang: ringan ? 1024 : 2048 }); s.add(a.adegan)
  const kam = new THREE.PerspectiveCamera(32, 1, 0.1, 80), R = []
  let ikut = null
  function arahkan() {
    if (ikut === null) {
      kam.fov = 32; const miring = 0.42, t = Math.tan(kam.fov * Math.PI / 360), jauh = Math.max((TINGGI + 7.6) / 2 / t, (LEBAR + 6.6) / 2 / t / kam.aspect), z = TINGGI / 2 + 0.1
      kam.position.set(LEBAR / 2, jauh * Math.cos(miring), z + jauh * Math.sin(miring)); kam.lookAt(LEBAR / 2, 0, z)
    } else {
      // arah kamera tetap, supaya "atas" di HP sama dengan "atas" di TV
      const p = R[ikut]?.position ?? muncul(ikut); kam.fov = 46; kam.position.set(p.x, 5.4, p.z + 4); kam.lookAt(p.x, 0, p.z - 0.9)
    }
    kam.updateProjectionMatrix()
  }
  return {
    robot(i, k) {
      if (!k) { if (R[i]) R[i].visible = false; return }
      if (!R[i]) { R[i] = buatRobot(ROBOT[i].id); penanda(R[i], ROBOT[i].warna); s.add(R[i]) }
      R[i].visible = true; R[i].position.set(k.x, 0, k.z); R[i].rotation.y = k.hadap
    },
    kameraAtas() { ikut = null },
    kameraIkut(i) { ikut = i },
    gambar() { arahkan(); r.render(s, kam) },
    ukur() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; r.setSize(w, h, false); kam.aspect = w / h },
    /** Warna robot ke-i, untuk daftar nama. */
    warna: i => ROBOT[i].warna,
  }
}

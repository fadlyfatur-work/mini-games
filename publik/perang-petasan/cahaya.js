// Tata cahaya per suasana: langit bergradasi, kabut tipis di kejauhan, matahari berbayang, cahaya isi, dan lampu berwarna.
import * as THREE from 'three'

export const STUDIO = { langit: ['#EEF2F8', '#B9C2D3'], utama: ['#FFF1DC', 2.5, [-5, 9, 6]], isi: ['#A9C4FF', 0.7, [7, 4, -3]], atas: ['#FFFFFF', '#7A6450', 0.55], lingkungan: 0.75 }

/** Latar gelap untuk lembar contoh petasan dan item, supaya pendarnya terlihat. */
export const MALAM = { langit: ['#3A3F58', '#1E2132'], utama: ['#FFEBD0', 2.3, [-5, 9, 6]], isi: ['#8FA8FF', 0.9, [7, 4, -3]], atas: ['#C9D2FF', '#3A2A22', 0.6], lingkungan: 0.55 }

export function pasangCahaya(s, t = STUDIO, { tengah = new THREE.Vector3(), luas = 4, kabut = false, bayang = 2048 } = {}) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), n = g.createLinearGradient(0, 0, 0, 256); n.addColorStop(0, t.langit[0]); n.addColorStop(1, t.langit[1]); g.fillStyle = n; g.fillRect(0, 0, 2, 256)
  s.background = new THREE.CanvasTexture(c); s.background.colorSpace = THREE.SRGBColorSpace
  if (kabut) s.fog = new THREE.Fog(t.langit[1], 27, 52)
  s.environmentIntensity = t.lingkungan
  s.add(new THREE.HemisphereLight(t.atas[0], t.atas[1], t.atas[2]))
  const m = new THREE.DirectionalLight(t.utama[0], t.utama[1]); m.position.set(...t.utama[2]).add(tengah); m.target.position.copy(tengah); m.castShadow = true
  m.shadow.mapSize.set(bayang, bayang); Object.assign(m.shadow.camera, { left: -luas, right: luas, top: luas, bottom: -luas, far: 50 }); m.shadow.bias = -0.0004; m.shadow.normalBias = 0.025; m.shadow.radius = 3; s.add(m, m.target)
  const isi = new THREE.DirectionalLight(t.isi[0], t.isi[1]); isi.position.set(...t.isi[2]).add(tengah); isi.target.position.copy(tengah); s.add(isi, isi.target)
  for (const [warna, x, y, z, kuat, jauh] of t.lampu ?? []) { const l = new THREE.PointLight(warna, kuat, jauh, 1.6); l.position.set(x, y, z); s.add(l) }
}

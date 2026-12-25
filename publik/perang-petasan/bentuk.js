// Potongan bentuk dasar: semua robot dan props dirakit dari balok, silinder, dan bola ini.
import * as THREE from 'three'
import { RoundedBoxGeometry } from '/ular-tangga/vendor/RoundedBoxGeometry.js'
import { lembut, tekstur } from './tekstur.js'

const bahanAda = new Map(), bentukAda = new Map()
const simpan = (peta, kunci, buat) => peta.get(kunci) ?? peta.set(kunci, buat()).get(kunci)
/** nyala: seberapa terang benda memancarkan warnanya sendiri. tekstur: nama di tekstur.js. kilap: lapisan mengilap seperti plastik mainan. */
export function bahan(warna, { kasar = 0.5, logam = 0, nyala = 0, datar = false, tekstur: t = null, kilap = false } = {}) {
  if (nyala) t = null
  return simpan(bahanAda, [warna, kasar, logam, nyala, datar, t, kilap].join(), () => {
    const o = { color: warna, roughness: kasar, metalness: logam, emissive: nyala ? warna : '#000000', emissiveIntensity: nyala, flatShading: datar, vertexColors: true }
    if (t) Object.assign(o, { map: tekstur(t).warna, bumpMap: tekstur(t).timbul, bumpScale: t === 'plastik' || t === 'logam' ? 0.6 : 2.2 })
    return kilap ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 0.7, clearcoatRoughness: 0.22 }) : new THREE.MeshStandardMaterial(o)
  })
}
/** Warna titik: bagian bawah benda digelapkan sedikit, meniru cahaya yang terhalang. */
function teduhkan(geo, teduh) {
  geo.computeBoundingBox(); const { min, max } = geo.boundingBox, p = geo.attributes.position, w = new Float32Array(p.count * 3), h = max.y - min.y
  for (let i = 0; i < p.count; i++) { const t = !teduh || h < 0.15 ? 1 : (p.getY(i) - min.y) / h; w.fill(0.66 + 0.34 * Math.min(1, t * 1.5), i * 3, i * 3 + 3) }
  geo.setAttribute('color', new THREE.BufferAttribute(w, 3)); return geo
}
export function pasang(induk, geo, warna, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ...o } = {}) {
  const m = new THREE.Mesh(geo, typeof warna === 'string' ? bahan(warna, o) : warna)
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; induk?.add(m); return m
}
/** r > 0: sudut tumpul (robot). r = 0: sudut tegas (arena dan props). */
export function kotak(induk, w, h, d, warna, o = {}) {
  const r = Math.min(o.r ?? 0, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)
  const geo = simpan(bentukAda, `k${w},${h},${d},${r}`, () => teduhkan(r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), true))
  return pasang(induk, geo, warna, { tekstur: 'plastik', kilap: r > 0, ...o })
}
export function silinder(induk, atas, bawah, h, warna, o = {}) {
  const sisi = o.sisi ?? 18
  return pasang(induk, simpan(bentukAda, `s${atas},${bawah},${h},${sisi}`, () => teduhkan(new THREE.CylinderGeometry(atas, bawah, h, sisi), false)), warna, o)
}
export const bola = (induk, r, warna, o = {}) => pasang(induk, simpan(bentukAda, `b${r}`, () => teduhkan(new THREE.SphereGeometry(r, 18, 12), false)), warna, o)
export const cincin = (induk, r, tebal, warna, o = {}) => pasang(induk, simpan(bentukAda, `c${r},${tebal}`, () => teduhkan(new THREE.TorusGeometry(r, tebal, 10, 32), false)), warna, o)
export function kelompok(induk, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); induk?.add(g); return g }
/** Gumpalan lembut rebah di lantai: bayangan kontak (hitam), noda, genangan air, atau genangan cahaya (tambah). */
export function bercak(induk, warna, w, d, { x = 0, y = 0.008, z = 0, kuat = 0.5, tambah = false } = {}) {
  const b = simpan(bahanAda, ['bercak', warna, kuat, tambah].join(), () => new THREE.MeshBasicMaterial({ color: warna, map: lembut(), transparent: true, opacity: kuat, depthWrite: false, blending: tambah ? THREE.AdditiveBlending : THREE.NormalBlending }))
  const m = new THREE.Mesh(simpan(bentukAda, 'bidang', () => new THREE.PlaneGeometry(1, 1)), b); m.position.set(x, y, z); m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); induk.add(m); return m
}
export const bayang = (induk, w, d = w, o = {}) => bercak(induk, '#1A1208', w, d, { kuat: 0.55, ...o })
/** Pendar cahaya di sekitar benda menyala. Murah di HP, pengganti efek bloom. */
export function pendar(induk, warna, ukuran, { x = 0, y = 0, z = 0, kuat = 0.7 } = {}) {
  const b = simpan(bahanAda, ['pendar', warna, kuat].join(), () => new THREE.SpriteMaterial({ map: lembut(), color: warna, transparent: true, opacity: kuat, depthWrite: false, blending: THREE.AdditiveBlending }))
  const s = new THREE.Sprite(b); s.position.set(x, y, z); s.scale.setScalar(ukuran); induk.add(s); return s
}
/** Bidang bergambar (tulisan, wajah). gambar(g, w, h) melukis di kanvas. */
export function lukisan(induk, w, h, gambar, { x = 0, y = 0, z = 0, ry = 0, nyala = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); gambar(c.getContext('2d'), c.width, c.height)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, emissive: nyala ? '#ffffff' : '#000000', emissiveMap: nyala ? t : null, emissiveIntensity: nyala }))
  m.position.set(x, y, z); m.rotation.y = ry; induk.add(m); return m
}
export const tulisan = (induk, teks, w, h, { latar = '#FFFFFF', warna = '#22202B', ...o } = {}) => lukisan(induk, w, h, (g, cw, ch) => {
  g.fillStyle = latar; g.fillRect(0, 0, cw, ch); g.fillStyle = warna; g.textAlign = 'center'; g.textBaseline = 'middle'
  let s = ch * 0.68; do g.font = `900 ${s}px Arial Black, Arial`; while (g.measureText(teks).width > cw * 0.9 && (s -= 2) > 8); g.fillText(teks, cw / 2, ch / 2 + 2)
}, o)

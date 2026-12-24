// Benda Kartu Bencana: longsor, gempa bumi, puting beliung, dan pandemi. Dipakai kartu.js untuk gambar kartu dan adegan.js untuk animasinya.
// y ke atas, lantai di y = 0. K: alat bentuk dari alat-bentuk.js.
import * as THREE from 'three'
import { V, K } from './alat-bentuk.js'

const PI = Math.PI, { sin, cos, max } = Math, acak = i => { const s = sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s) }
const TANAH = '#A9713C', TANAH_TUA = '#8A5A2E', TANAH_MUDA = '#C78F55', RUMPUT = '#6DBA55'
const batuRata = { mat: { roughness: 0.85, clearcoat: 0.05, flatShading: true } }

/** Batu bersudut; bentuknya mengikuti angka n. */
export function batu(r, n = 0, warna = '#9A938C') {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, v = V(0, 0, 0)
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = Math.round(v.x / r * 50) * 7 + Math.round(v.y / r * 50) * 13 + Math.round(v.z / r * 50) * 29; v.multiplyScalar(0.8 + 0.34 * acak(k + n * 17)); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals(); const q = new THREE.Group(), m = K(q).put(g, warna, [0, 0, 0], batuRata); m.rotation.set(n, n * 2, n * 3); return q
}
/** Bongkahan tanah berumput. sisi: titik tepi [x, z] berurutan. */
function bongkah(k, sisi, tinggi, tebal = 0.12) {
  const pelat = (h, b) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(sisi.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 4 }); g.rotateX(-PI / 2); g.translate(0, b, 0); return g }
  k.put(pelat(tinggi * 0.45, 0.02), TANAH_TUA); k.put(pelat(tinggi * 0.62, 0.02), TANAH, [0, tinggi * 0.4, 0]); k.put(pelat(tebal, 0.045), RUMPUT, [0, tinggi, 0])
}
/** Corong angin. putar(t): cincin bergoyang dan garis anginnya berputar; tinggi 1,3, alas di y = 0. */
export function corong() {
  const g = new THREE.Group(), L = [], N = 9, warna = ['#7C90A3', '#8DA1B3', '#9DB0C0', '#AFC0CE', '#C0CFDB']
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), r = 0.05 + 0.4 * u ** 1.35, t = 0.055 + 0.035 * u, c = new THREE.Group(), k = K(c); c.position.y = 0.05 + 1.12 * u; g.add(c)
    k.ring(r, t, [0, 0, 0], warna[i % 2 ? Math.min(4, (i >> 1) + 1) : i >> 1])
    for (let j = 0; j < 2; j++) { const R = r + t * 0.62, a = j * PI + i, l = 0.9 + 0.5 * acak(i + j), ujung = x => k.sph(t * 0.42, [R * cos(x), t * 0.35, R * sin(x)], '#FFFFFF'); for (const m of [k.ring(R, t * 0.42, [0, t * 0.35, 0], '#FFFFFF', [PI / 2, 0, a], l), ujung(a), ujung(a + l)]) { m.userData.tanpaGaris = true; m.castShadow = false } }
    if (i === N - 1) k.disc(r, 0.03, [0, -0.02, 0], '#5E7183', 0.01)
    L.push({ c, u })
  }
  g.userData.putar = t => { for (const { c, u } of L) { c.position.x = (0.03 + 0.09 * u) * sin(t * 5 - u * 4.5); c.position.z = (0.03 + 0.07 * u) * cos(t * 5 - u * 4.5); c.rotation.set(0.1 * sin(t * 4 - u * 5), t * (13 - 5 * u), 0.1 * cos(t * 4 - u * 5)) } }
  g.userData.putar(0.55); return g
}
/** Kuman bulat berduri dengan wajah usil. hemat: bola berisi lebih sedikit segi, untuk kuman kecil yang tampil banyak di papan. */
export function kuman(r = 0.5, warna = '#7DBB3C', duri = '#D9553B', hemat = false) {
  const g = new THREE.Group(), k = K(g); if (hemat) { k.sph = (j, pos, w, scl) => k.put(new THREE.SphereGeometry(j, j < r / 2 ? 10 : 28, j < r / 2 ? 7 : 20), w, pos, { scl }); k.cap = (a, b, j, w) => { const A = V(...a), d = V(...b).sub(A), m = k.put(new THREE.CapsuleGeometry(j, d.length(), 2, 7), w, A.addScaledVector(d, 0.5).toArray()); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m } }
  const arah = [], N = 22, muka = V(0, 0.05, 1).normalize(); k.sph(r, [0, 0, 0], warna)
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, s = Math.sqrt(1 - y * y), a = i * 2.39996; arah.push(V(s * cos(a), y, s * sin(a))) }
  for (const d of arah) { if (d.dot(muka) > 0.72) continue; k.cap(d.clone().multiplyScalar(r * 0.95).toArray(), d.clone().multiplyScalar(r * 1.24).toArray(), r * 0.06, warna); k.sph(r * 0.135, d.clone().multiplyScalar(r * 1.3).toArray(), duri) }
  for (const [x, y, s] of [[-0.62, 0.52, 0.12], [0.5, -0.6, 0.1], [0.68, 0.42, 0.08]]) { const d = V(x, y, Math.sqrt(max(0, 1 - x * x - y * y))), m = k.sph(r * s, d.multiplyScalar(r * 0.97).toArray(), '#5E9A2A', [1, 1, 0.5]); m.lookAt(d.multiplyScalar(4)); m.userData.tanpaGaris = true }
  for (const s of [-1, 1]) {
    k.sph(r * 0.2, [s * r * 0.3, r * 0.16, r * 0.86], '#FFFFFF', [1, 1.15, 0.6]); const m = k.sph(r * 0.09, [s * r * 0.26, r * 0.13, r * 0.985], '#2A211B', [1, 1.15, 0.5]); m.userData.tanpaGaris = true
    k.cap([s * r * 0.12, r * 0.32, r * 1.0], [s * r * 0.5, r * 0.5, r * 0.88], r * 0.055, '#3D6418').userData.tanpaGaris = true
  }
  k.put(new THREE.TorusGeometry(r * 0.26, r * 0.05, 12, 32, PI * 0.9), '#2A211B', [0, -r * 0.14, r * 0.93], { rot: [0.2, 0, PI * 1.05] }).userData.tanpaGaris = true
  k.box(r * 0.11, r * 0.13, r * 0.06, [r * 0.12, -r * 0.4, r * 0.92], '#FFFFFF', r * 0.02).userData.tanpaGaris = true
  return g
}
function pohon(g, pos, rot, s = 1) { const p = new THREE.Group(); p.position.set(...pos); p.rotation.set(...rot); p.scale.setScalar(s); g.add(p); const k = K(p); k.cap([0, 0, 0], [0, 0.2, 0], 0.035, '#8A5A2B'); k.cone(0.19, 0.26, [0, 0.3, 0], [0, 1, 0], '#3E8E4A'); k.cone(0.15, 0.24, [0, 0.44, 0], [0, 1, 0], '#4FA558') }
function rumah(g, pos, rot, s = 1) {
  const p = new THREE.Group(); p.position.set(...pos); p.rotation.set(...rot); p.scale.setScalar(s); g.add(p); const k = K(p)
  k.box(0.42, 0.26, 0.34, [0, 0.13, 0], '#FFF0D2', 0.02); k.box(0.1, 0.17, 0.02, [-0.08, 0.09, 0.175], '#8A5A2B', 0.01); k.box(0.1, 0.09, 0.02, [0.1, 0.15, 0.175], '#7FB8D6', 0.01)
  const a = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.29, 0], [0.29, 0], [0.12, 0.2], [-0.12, 0.2]].map(q => new THREE.Vector2(...q))), { depth: 0.36, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 }); k.put(a, '#C8503A', [0, 0.26, -0.18])
}

export const BENCANA = {
  longsor(g) {   // lereng berumput yang separuhnya runtuh, batu dan pohon ikut meluncur
    const k = K(g), garis = [[-0.75, 0], [0.75, 0], [0.62, 0.1], [0.3, 0.3], [0.02, 0.62], [-0.2, 0.98], [-0.38, 1.08], [-0.75, 1.08]]
    const lereng = (pts, d, z, warna) => { const e = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth: d - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 4 }); k.put(e, warna, [0, 0, z + 0.03]) }
    lereng(garis, 1.1, -0.55, TANAH); const kulit = garis.slice(2); lereng([...kulit, [-0.75, 1.19], [-0.33, 1.19], [-0.09, 1.04], [0.12, 0.69], [0.37, 0.39], [0.66, 0.17]], 0.4, -0.56, RUMPUT)
    lereng([[-0.75, 1.0], [-0.52, 1.0], [-0.52, 1.19], [-0.75, 1.19]], 1.12, -0.56, RUMPUT)
    // lidah tanah yang meluncur di belahan depan
    k.taper([[-0.36, 1.03, 0.2], [-0.06, 0.8, 0.2], [0.16, 0.48, 0.21], [0.45, 0.24, 0.23], [0.8, 0.1, 0.25]], 0.1, 0.17, TANAH_MUDA); k.taper([[-0.3, 1.0, 0.4], [0.0, 0.68, 0.4], [0.3, 0.34, 0.42], [0.62, 0.12, 0.45]], 0.09, 0.15, TANAH_TUA); k.taper([[-0.28, 0.98, 0.04], [0.06, 0.62, 0.02], [0.42, 0.26, 0.0], [0.7, 0.1, 0.0]], 0.08, 0.13, TANAH_TUA)
    ;[[0.02, 0.88, 0.33, 0.14], [0.34, 0.52, 0.12, 0.17], [0.55, 0.36, 0.46, 0.15], [0.93, 0.17, 0.05, 0.19], [1.0, 0.13, 0.48, 0.14], [0.78, 0.09, 0.68, 0.1], [1.2, 0.08, 0.26, 0.09]].forEach(([x, y, z, r], i) => { const b = batu(r, i + 1, i % 3 ? '#9A938C' : '#B4ACA2'); b.position.set(x, y, z); g.add(b) })
    pohon(g, [-0.55, 1.18, -0.3], [0, 0, 0], 1); pohon(g, [0.17, 0.66, 0.3], [0.25, 0, -1.0], 0.95)
  },
  gempa(g) {   // tanah terbelah dua, rumah miring di tepi retakan
    const retak = [[0.02, -0.55], [-0.1, -0.32], [0.1, -0.12], [-0.07, 0.1], [0.09, 0.3], [-0.03, 0.55]], A = new THREE.Group(), B = new THREE.Group(); g.add(A, B)
    bongkah(K(A), [[-0.85, -0.55], ...retak, [-0.85, 0.55]], 0.34); bongkah(K(B), [[0.85, 0.55], ...[...retak].reverse(), [0.85, -0.55]], 0.34)
    A.position.set(-0.1, 0.06, 0); A.rotation.set(0, 0, 0.17); B.position.set(0.13, 0.1, 0.02); B.rotation.set(0, 0, -0.24)
    rumah(A, [-0.36, 0.46, -0.02], [0, 0.25, 0.04], 1.25); pohon(B, [0.42, 0.46, -0.22], [0.05, 0, -0.16], 1.15)
    ;[[0.02, 0.72, 0.1, 0.08], [0.16, 0.92, -0.1, 0.06], [-0.02, 1.08, 0.12, 0.045], [0.2, 0.62, 0.3, 0.05], [-0.02, 0.1, 0.72, 0.09], [0.2, 0.06, 0.8, 0.06]].forEach(([x, y, z, r], i) => { const b = batu(r, i + 4, i % 2 ? TANAH : '#9A938C'); b.position.set(x, y, z); g.add(b) })
  },
  beliung(g) {   // corong angin membawa caping, papan, dan daun
    g.add(corong()); const k = K(g)
    const caping = new THREE.Group(); caping.position.set(-0.56, 0.86, 0.2); caping.rotation.set(0.35, 0, 0.55); g.add(caping); const c = K(caping); c.put(new THREE.ConeGeometry(0.2, 0.14, 40), '#E3C48A'); c.ring(0.195, 0.012, [0, -0.07, 0], '#B98549')
    k.box(0.34, 0.035, 0.1, [0.6, 0.62, 0.24], '#B98549', 0.012, { rot: [0.4, 0.3, 0.7] }); k.box(0.24, 0.03, 0.08, [-0.42, 0.36, 0.3], '#9C6B3E', 0.012, { rot: [0.3, -0.4, -0.5] })
    ;[[0.38, 0.3, 0.26, 0.4], [-0.6, 0.58, -0.05, 2], [0.66, 0.98, 0.1, 1.1], [0.32, 0.86, 0.5, 2.6]].forEach(([x, y, z, a]) => k.sph(0.07, [x, y, z], '#5FAE4B', [1, 0.22, 0.5], { rot: [0.5, a, 0.6] }))
    for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; k.sph(0.09 + 0.05 * acak(i), [0.24 * cos(a), 0.05, 0.2 * sin(a)], '#D9C9A6', [1, 0.75, 1]) }
  },
  pandemi(g) {
    const a = kuman(0.46); a.position.set(0, 0.68, 0); a.rotation.set(0, 0.12, -0.08); g.add(a)
    const b = kuman(0.17, '#9ACB55'); b.position.set(-0.78, 1.02, 0.12); b.rotation.set(0, 0.3, 0.2); g.add(b); const c = kuman(0.14, '#9ACB55'); c.position.set(0.8, 0.3, 0.3); c.rotation.set(0, -0.3, -0.2); g.add(c)
  },
}
export const ARAH_BENCANA = { longsor: [0.62, 0.42, 1], gempa: [0.22, 0.5, 1], beliung: [0.1, 0.3, 1], pandemi: [0.05, 0.1, 1] }

// Meringankan papan tanpa mengubah tampilan: bentuk disederhanakan selama bedanya di bawah satu piksel, dan benda yang tidak pernah bergerak digabung.
import * as THREE from 'three'
import { MeshoptSimplifier as M } from './vendor/meshopt_simplifier.js'
import { gabungkan } from './gabung.js'

/** Titik yang sama persis dipakai bersama. Mengembalikan geometri berindeks. */
function rapatkan(g) {
  const nama = Object.keys(g.attributes), A = nama.map(n => g.attributes[n]), n = A[0].count, lebar = A.reduce((s, a) => s + a.itemSize, 0), data = new Float32Array(n * lebar)
  let k = 0; for (const a of A) { for (let i = 0; i < n; i++) for (let c = 0; c < a.itemSize; c++) data[i * lebar + k + c] = Math.round(a.getComponent(i, c) * 1e5); k += a.itemSize }
  const besar = 1 << Math.ceil(Math.log2(n * 2 + 2)), T = new Int32Array(besar).fill(-1), ubah = new Uint32Array(n), pakai = []
  for (let i = 0; i < n; i++) {
    let h = 0; for (let c = 0; c < lebar; c++) h = Math.imul(h ^ (data[i * lebar + c] | 0), 0x9E3779B1) ^ (h >>> 15); h = (h >>> 0) & (besar - 1)
    for (;;) { const q = T[h]; if (q < 0) { T[h] = pakai.length; ubah[i] = pakai.length; pakai.push(i); break } let sama = true; const p = pakai[q]; for (let c = 0; c < lebar && sama; c++) sama = data[p * lebar + c] === data[i * lebar + c]; if (sama) { ubah[i] = q; break } h = (h + 1) & (besar - 1) }
  }
  return susun(g, nama, pakai, g.index ? Uint32Array.from(g.index.array, i => ubah[i]) : ubah)
}
function susun(g, nama, pakai, indeks) {
  const o = new THREE.BufferGeometry()
  for (const n of nama) { const a = g.attributes[n], b = new Float32Array(pakai.length * a.itemSize); for (let i = 0; i < pakai.length; i++) for (let c = 0; c < a.itemSize; c++) b[i * a.itemSize + c] = a.getComponent(pakai[i], c); o.setAttribute(n, new THREE.BufferAttribute(b, a.itemSize)) }
  o.setIndex(new THREE.BufferAttribute(pakai.length > 65535 ? indeks : Uint16Array.from(indeks), 1)); return o
}
/** Bentuk yang lebih sedikit segitiganya, atau null bila tidak ada gunanya. `beda` = simpangan terbesar dalam satuan geometri itu sendiri. */
export function sederhana(g, beda, sisa) {
  const r = rapatkan(g), n = r.attributes.position.count, P = r.attributes.position.array, I = Uint32Array.from(r.index.array), N = r.attributes.normal, C = r.attributes.color, lebar = 3 + (C ? 3 : 0), A = new Float32Array(n * lebar)
  for (let i = 0; i < n; i++) { if (N) { A[i * lebar] = N.getX(i); A[i * lebar + 1] = N.getY(i); A[i * lebar + 2] = N.getZ(i) } if (C) { A[i * lebar + 3] = C.getX(i); A[i * lebar + 4] = C.getY(i); A[i * lebar + 5] = C.getZ(i) } }
  const w = [1, 1, 1, 1, 1, 1].slice(0, lebar).map((_, i) => beda * (i < 3 ? 6 : 20)), [J] = M.simplifyWithAttributes(I, P, 3, A, lebar, w, null, Math.floor(I.length * sisa / 3) * 3, beda, ['ErrorAbsolute'])
  if (J.length > I.length * 0.9) return I.length ? r : null
  const ubah = new Int32Array(n).fill(-1), pakai = [], indeks = new Uint32Array(J.length); for (let i = 0; i < J.length; i++) { const v = J[i]; if (ubah[v] < 0) { ubah[v] = pakai.length; pakai.push(v) } indeks[i] = ubah[v] }
  return susun(r, Object.keys(r.attributes), pakai, indeks)
}

export async function ringankan(scene, { gabung, sendiri, lewati, beda = 0.002, bedaLatar = beda }) {
  await M.ready; scene.updateMatrixWorld(true)
  const pakai = new Map(), s = new THREE.Vector3(), m = new THREE.Matrix4(), skala = x => { s.setFromMatrixScale(x); return Math.max(s.x, s.y, s.z) }
  scene.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.position || o.geometry.morphAttributes.position) return
    let k = skala(o.matrixWorld); if (o.isInstancedMesh) { let b = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); b = Math.max(b, skala(m)) } k *= b }
    const u = pakai.get(o.geometry) ?? { L: [], k: 0, ular: false, latar: true, banyak: false, asli: false }; u.asli ||= lewati(o); u.latar &&= o.userData.tag === 'latar'; u.banyak ||= Array.isArray(o.material); u.L.push(o); u.k = Math.max(u.k, k); u.ular ||= /^ular/.test(o.userData.tag); pakai.set(o.geometry, u)
  })
  for (const [g, u] of pakai) {
    const kecil = (g.index ?? g.attributes.position).count < 240 || !u.k || u.asli
    if (u.banyak || Object.values(g.attributes).some(a => a.isInterleavedBufferAttribute)) continue
    const b = kecil ? rapatkan(g) : sederhana(g, (u.latar ? bedaLatar : beda) / u.k, u.ular ? 0.4 : 0.02); if (b) { b.userData = g.userData; for (const o of u.L) o.geometry = b; g.dispose() }   // badan ular tetap cukup rapat untuk benjolan saat menelan
  }
  gabungkan(scene, { gabung, sendiri })
}

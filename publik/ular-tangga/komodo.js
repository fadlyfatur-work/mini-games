// Rangka komodo. Bentuk landmark di papan utuh tanpa sendi; di sini salinannya diberi tulang supaya kaki, ekor, leher, kepala, dan lidahnya bergerak.
// Letak tulang mengikuti ukuran di landmark.js (fungsi komodo): depan = +X, kanan = +Z.
import * as THREE from 'three'

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, max, min } = Math, halus = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t) }
// tulang punggung dari ujung ekor ke kepala: titik tengah tiap ruas
const PUNGGUNG = [['ekor5', -0.73, 0.027, -0.42], ['ekor4', -0.765, 0.045, -0.27], ['ekor3', -0.71, 0.07, -0.12], ['ekor2', -0.58, 0.11, -0.01], ['ekor1', -0.43, 0.155, 0.03], ['pinggul', -0.24, 0.2, 0.01], ['badan', 0, 0.22, -0.02], ['dada', 0.22, 0.225, 0], ['leher', 0.4, 0.25, 0.03], ['tengkuk', 0.5, 0.275, 0.07], ['kepala', 0.6, 0.285, 0.095]].map(([n, ...p]) => ({ n, p: V(...p) }))
const TEBAL = [[0.66, 0.285, 0.1, 0.05], [0.56, 0.285, 0.085, 0.072], [0.45, 0.265, 0.05, 0.07], [0.34, 0.24, 0.02, 0.09], [0.18, 0.225, -0.01, 0.13], [-0.02, 0.22, -0.02, 0.145], [-0.2, 0.21, 0, 0.12], [-0.34, 0.18, 0.03, 0.088], [-0.5, 0.13, 0.03, 0.066], [-0.66, 0.085, -0.05, 0.05], [-0.76, 0.055, -0.2, 0.036], [-0.76, 0.034, -0.36, 0.024], [-0.68, 0.02, -0.47, 0.012]].map(([x, y, z, r]) => ({ p: V(x, y, z), r }))
const KAKI = [['kananDepan', 0.25, 1, 0.07], ['kiriDepan', 0.22, -1, 0], ['kananBelakang', -0.16, 1, -0.02], ['kiriBelakang', -0.18, -1, 0.06]].map(([n, x, s, maju]) => {
  const depan = x > 0, bahu = V(x, 0.225, s * 0.075), siku = V(x + (depan ? -0.05 : 0.07) + maju * 0.4, 0.16, s * 0.235), tapak = V(x + maju, 0.045, s * 0.265)
  return { n, s, depan, bahu, siku, tapak, ruas: [{ p: bahu, r: depan ? 0.062 : 0.075 }, { p: siku, r: 0.043 }, { p: tapak, r: 0.033 }, { p: tapak.clone().add(V(0.09, -0.025, 0)), r: 0.026 }] }
})
const MONCONG = V(cos(0.16), 0, sin(0.16)), LIDAH = V(0.6, 0.243, 0.095).addScaledVector(MONCONG, 0.262)

/** Titik terdekat di rangkaian ruas: [jarak, ruas ke berapa, letak 0 sampai 1 di ruas itu]. */
const ab = V(), ap = V()
function terdekat(v, L) {
  let hasil = [Infinity, 0, 0]
  for (let i = 0; i < L.length - 1; i++) { ab.subVectors(L[i + 1].p, L[i].p); ap.subVectors(v, L[i].p); const t = min(1, max(0, ap.dot(ab) / ab.lengthSq())), d = ap.addScaledVector(ab, -t).length(); if (d < hasil[0]) hasil = [d, i, t] }
  return hasil
}
const kulit = (v, L) => { const [d, i, t] = terdekat(v, L); return Math.abs(d - L[i].r + (L[i].r - L[i + 1].r) * t) }   // jarak ke permukaan ruas

function buatTulang() {
  const T = {}, letak = {}, buat = (n, induk, p) => { const b = T[n] = new THREE.Bone(); b.name = n; letak[n] = p; if (induk) { T[induk].add(b); b.position.subVectors(p, letak[induk]) } else b.position.copy(p) }
  const di = n => PUNGGUNG.findIndex(x => x.n === n), sendi = (n, induk) => buat(n, induk, PUNGGUNG[di(n)].p.clone().lerp(PUNGGUNG[di(induk)].p, 0.5))
  buat('badan', null, PUNGGUNG[di('badan')].p.clone())
  for (const L of [['badan', 'dada', 'leher', 'tengkuk', 'kepala'], ['badan', 'pinggul', 'ekor1', 'ekor2', 'ekor3', 'ekor4', 'ekor5']]) for (let i = 1; i < L.length; i++) sendi(L[i], L[i - 1])
  buat('lidah', 'kepala', LIDAH)
  for (const k of KAKI) { buat('paha' + k.n, k.depan ? 'dada' : 'pinggul', k.bahu); buat('betis' + k.n, 'paha' + k.n, k.siku); buat('tapak' + k.n, 'betis' + k.n, k.tapak); T['paha' + k.n].rotation.order = 'YXZ' }
  return T
}
const URUT = Object.keys(buatTulang()), nomor = Object.fromEntries(URUT.map((n, i) => [n, i]))

/** Tulang dan bobot untuk satu titik. */
function bobot(v, berkulit) {
  const [, i, t] = terdekat(v, PUNGGUNG), q = halus(t), punggung = [[PUNGGUNG[i].n, 1 - q], [PUNGGUNG[i + 1].n, q]]
  if (berkulit || v.x < -0.3) return punggung
  if (v.x > 0.5) return ap.subVectors(v, LIDAH).dot(MONCONG) > 0 && v.y < 0.262 ? [['lidah', 1]] : punggung
  let kaki = null, d = Infinity; for (const k of KAKI) if (k.s * v.z > 0) { const e = kulit(v, k.ruas); if (e < d) { d = e; kaki = k } }
  if (v.y > 0.06 && kulit(v, TEBAL) < d) return punggung
  const [, r, u] = terdekat(v, kaki.ruas), n = kaki.n
  if (r === 0) { const a = halus((u - 0.1) / 0.45), b = 0.5 * halus((u - 0.7) / 0.3); return [[kaki.depan ? 'dada' : 'pinggul', 1 - a], ['paha' + n, a * (1 - b)], ['betis' + n, a * b]] }
  if (r === 1) { const a = 0.5 + 0.5 * halus(u / 0.3), b = halus((u - 0.6) / 0.4); return [['paha' + n, 1 - a], ['betis' + n, a * (1 - b)], ['tapak' + n, a * b]] }
  return [['tapak' + n, 1]]
}
const BENTUK = new WeakMap(), BATAS = new THREE.Sphere(V(0.05, 0.3, 0), 1.35)
function berbobot(geo, berkulit) {
  if (BENTUK.has(geo)) return BENTUK.get(geo)
  const g = new THREE.BufferGeometry(), p = geo.attributes.position, I = new Uint8Array(p.count * 4), W = new Float32Array(p.count * 4), v = V()
  for (let i = 0; i < p.count; i++) bobot(v.fromBufferAttribute(p, i), berkulit).forEach(([n, w], j) => { I[i * 4 + j] = nomor[n]; W[i * 4 + j] = w })
  g.setIndex(geo.index); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k])
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); BENTUK.set(geo, g); return g
}

/**
 * Mengganti mesh di dalam c (salinan landmark komodo) dengan mesh bertulang.
 * z: fase langkah (radian), jalan 0..1, lihat (kepala menoleh, radian, positif ke kiri), angguk (positif menengadah), terkam 0..1 (kaki depan ke muka). t di pose: detik, untuk napas, lidah, dan ekor.
 */
export function komodoHidup(c) {
  const T = buatTulang(), tulang = URUT.map(n => T[n]); T.lidah.quaternion.setFromUnitVectors(V(1, 0, 0), MONCONG); c.add(T.badan);   // sumbu lidah disamakan dengan moncong supaya bisa memendek
  c.updateWorldMatrix(true, true); const rangka = new THREE.Skeleton(tulang)
  for (const o of c.children.filter(o => o.isMesh)) {
    const m = new THREE.SkinnedMesh(berbobot(o.geometry, !!o.material.map), o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.boundingSphere = BATAS   // batas tetap yang memuat semua pose
    c.remove(o); c.add(m); m.updateMatrixWorld(true); m.bind(rangka, m.matrixWorld)
  }
  const lurus = T.lidah.quaternion.clone(), z = { fase: 0, jalan: 0, lihat: 0, angguk: 0, terkam: 0 }
  const pose = (t = 0) => {
    const { fase: f, jalan: j, lihat, angguk, terkam: s } = z, diam = 1 - j, napas = sin(t * 2.6), ayun = cos(f)
    for (const k of KAKI) {   // kaki bersilangan melangkah bersama; kaki yang maju terangkat, kaki yang menapak mendorong ke belakang
      const h = f + (k.s > 0 === k.depan ? 0 : PI) + (k.depan ? 0 : 0.25), angkat = j * max(0, -sin(h)), maju = j * 0.48 * cos(h) + s * (k.depan ? 0.75 : -0.6), a = T['paha' + k.n], b = T['betis' + k.n], c = T['tapak' + k.n]
      a.rotation.y = k.s * maju; a.rotation.x = -k.s * (0.6 * angkat + 0.45 * s * (k.depan ? 1 : 0)); b.rotation.set(k.s * 0.55 * angkat, k.s * 0.35 * maju, 0); c.rotation.set(-k.s * 0.05 * angkat, -k.s * 1.05 * maju, -0.55 * angkat)
    }
    // badan meliuk: bahu dan pinggul berputar berlawanan, leher membalas supaya kepala tetap menghadap ke depan
    const L = j * 0.24 * ayun; T.dada.rotation.set(0, L + lihat * 0.1, 0.02 * napas * diam + s * 0.22); T.pinggul.rotation.set(0, -L, 0); T.badan.rotation.set(j * 0.05 * sin(f), 0, 0)
    T.leher.rotation.set(0, -0.6 * L + lihat * 0.3, angguk * 0.35 + 0.03 * napas); T.tengkuk.rotation.set(0, -0.3 * L + lihat * 0.3, angguk * 0.3); T.kepala.rotation.set(0.1 * lihat, -0.25 * L + lihat * 0.3 + j * 0.06 * sin(f), angguk * 0.35 - 0.04 * napas + j * 0.05 * sin(2 * f))
    for (let i = 1; i <= 5; i++) T['ekor' + i].rotation.set(0, (0.1 + 0.05 * i) * (j * 1.15 * sin(f - 0.75 * i) + diam * 0.8 * sin(t * 2.1 - 0.7 * i)), 0.05 * s * (3 - i))
    // lidah menjulur dua kali cepat, lalu masuk lagi
    const u = (t % 1.3) / 0.62, keluar = u < 1 ? Math.abs(sin(u * 2 * PI)) : 0; T.lidah.scale.set(max(0.001, keluar * 1.25), max(0.001, min(1, keluar * 4)), max(0.001, min(1, keluar * 4))); T.lidah.quaternion.copy(lurus).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.25 * sin(t * 26) * keluar))
  }
  pose(); return { z, pose }
}

// Gerakan ular di papan: menjulurkan lidah, dan menggeliat sambil melirik ke kiri dan kanan. Bentuknya tetap satu; semua gerakan dihitung di shader.
import * as THREE from 'three'
import { halus } from './bentuk.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z), { PI, sin, min, max, random } = Math, M = 0.7   // M = TEBAL_ULAR saat papan dibuat
const MATA = 1, LIDAH = 3

const KEPALA = `#include <common>
uniform vec4 uBenjol, uGerak; uniform vec3 uLidah, uAkar, uArah, uMata[2], uLeher; attribute vec4 aUlar;
vec3 putarUlar(vec3 p, vec3 c, float a) { p -= c; float s = sin(a), k = cos(a); return vec3(k * p.x + s * p.z, p.y, k * p.z - s * p.x) + c; }`
const ISI = `#include <begin_vertex>
{
  #ifdef BADAN_ULAR
  vec3 q = position - uBenjol.xyz; float w = exp(-dot(q, q) / 0.028) * uBenjol.w; transformed += vec3(q.x * 0.8, max(q.y, 0.0) * 2.4, q.z * 0.8) * w;
  #endif
  if (aUlar.w > 2.5) { float d = dot(transformed - uAkar, uArah); transformed += uArah * d * (uLidah.x - 1.0); transformed.y += uLidah.y * d * 6.0; }
  else if (aUlar.w > 0.5) { vec3 c = aUlar.w > 1.5 ? uMata[1] : uMata[0]; transformed = putarUlar(transformed + normalize(transformed - c) * 0.0025, c, uGerak.w); }   // sedikit dimajukan supaya tepi manik mata tidak tertembus bola matanya
  transformed = putarUlar(transformed, uLeher, uGerak.z * (1.0 - smoothstep(0.1, 0.5, aUlar.z)));
  transformed.xz += aUlar.xy * uGerak.x * sin(aUlar.z * 5.5 - uGerak.y);
}`

/** Memasang gerakan pada bagian-bagian satu ular. s: { S: titik badan dari kepala ke ekor }. */
export function hidupkanUlar(s, bagian) {
  if (s.gerak) return s.gerak
  // di papan gelut bagian muka punya letak sendiri-sendiri; semuanya dipindah ke koordinat papan karena hitungan di bawah dan di shader memakainya
  for (const o of bagian) { o.updateWorldMatrix(true, false); o.geometry = o.geometry.clone().applyMatrix4(o.matrixWorld); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); o.updateMatrix(); o.updateMatrixWorld(true) }
  const S = s.S, J = []; let L = 0; S.forEach((q, i) => { L += i ? q.p.distanceTo(S[i - 1].p) : 0; J.push(L) })
  const titik = d => S[max(1, J.findIndex(x => x >= d))], samping = S.map((_, i) => { const t = S[min(S.length - 1, i + 3)].p.clone().sub(S[max(0, i - 3)].p).setY(0).normalize(); return [-t.z, t.x] })
  // kerangka muka sama dengan saat ular dibuat, jadi letak bola mata dan pangkal lidah diketahui
  const F = S[0].p.clone().sub(titik(0.15 * M).p).normalize(), UP = V(0, 1, 0).addScaledVector(F, -F.y).normalize(), SD = F.clone().cross(UP).normalize(), ce = titik(0.07 * M), ER = 0.085 * M
  const mata = [-1, 1].map(k => { const dir = UP.clone().multiplyScalar(0.74).addScaledVector(SD, 0.52 * k).addScaledVector(F, 0.25).normalize(), c = ce.p.clone().addScaledVector(dir, ce.r * 0.86); return { c, look: dir.clone().multiplyScalar(0.6).addScaledVector(F, 0.55).add(V(0, 0.45, 0.55)).normalize() } })
  const akar = S[0].p.clone().addScaledVector(F.clone().multiplyScalar(0.86).addScaledVector(UP, -0.24).normalize(), S[0].r - 0.012 * M), v = V()
  // manik mata: iris dan pupil adalah bagian tidak putih di dekat bola mata
  const manik = (o, i, p) => { const C = o.geometry.attributes.color, w = o.material.color; if (o.userData.garis || o.material.map || min(w.r * (C?.getX(i) ?? 1), w.g * (C?.getY(i) ?? 1), w.b * (C?.getZ(i) ?? 1)) > 0.9) return -1; return mata.findIndex(({ c, look }) => [[0.036, 0.056], [0.033, 0.056], [0.006, 0.031]].some(([m, r]) => Math.abs(p.distanceTo(V().copy(c).addScaledVector(look, ER - m * M)) - r * M) < 0.003)) }
  const lidah = [], arah = V()
  for (const o of bagian) { const P = o.geometry.attributes.position; let jauh = 0; for (let i = 0; i < P.count; i++) jauh = max(jauh, v.fromBufferAttribute(P, i).sub(akar).dot(F)); if (!o.userData.garis && jauh > 0.05) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); lidah.push(v.clone()); arah.add(v.sub(akar)) } }
  arah.normalize(); if (!lidah.length) arah.copy(F)
  const u = s.gerak = { uBenjol: { value: new THREE.Vector4(0, -9, 0, 0) }, uGerak: { value: new THREE.Vector4() }, uLidah: { value: V(1, 0, 0) }, uAkar: { value: akar }, uArah: { value: arah }, uMata: { value: mata.map(m => m.c) }, uLeher: { value: titik(0.5).p.clone() } }
  s.hitung = { mata: 0, lidah: lidah.length }
  for (const o of bagian) {
    const P = o.geometry.attributes.position, A = new Float32Array(P.count * 4), badan = o.userData.garis || o.material.map
    const diLidah = p => { if (p.clone().sub(akar).dot(arah) < 0.004) return false; for (const l of lidah) if (l.distanceToSquared(p) < 0.0004) return true; return false }
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); let k = 0, d = Infinity; const cari = (a, b, n) => { for (let j = max(0, a); j < min(S.length, b); j += n) { const e = S[j].p.distanceToSquared(v); if (e < d) { d = e; k = j } } }; cari(0, S.length, 4); cari(k - 3, k + 4, 1)
      const q = S[max(0, k - 1)].p, r = S[min(S.length - 1, k + 1)].p, t = V().subVectors(r, q), a0 = J[max(0, k - 1)], a1 = J[min(S.length - 1, k + 1)], a = a0 + (a1 - a0) * min(1, max(0, V().subVectors(v, q).dot(t) / t.lengthSq())), w = halus(0.35, 0.9, a) * halus(0, 0.5, L - a); let jenis = 0
      if (a < 0.3) { const m = manik(o, i, v); if (m >= 0) { jenis = MATA + m; s.hitung.mata++ } else if (!o.material.map && lidah.length && (o.userData.garis ? diLidah(v) && v.distanceTo(S[0].p) > S[0].r + 0.016 : v.clone().sub(akar).dot(F) > -0.02 && diLidah(v))) jenis = LIDAH }
      A.set([samping[k][0] * w, samping[k][1] * w, a, jenis], i * 4)
    }
    o.geometry.setAttribute('aUlar', new THREE.BufferAttribute(A, 4))
    o.material = o.material.clone(); if (badan) o.material.defines = { ...o.material.defines, BADAN_ULAR: '' }
    o.material.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', KEPALA).replace('#include <begin_vertex>', ISI) }
    o.material.customProgramCacheKey = () => badan ? 'ular-badan' : 'ular-muka'
  }
  return u
}

// k berjalan dari 0 ke 1 selama gerakan
const GERAK = {
  lidah: [1.7, (u, k) => { const t = k * 3 % 1, tepi = halus(0, 0.06, k) * (1 - halus(0.94, 1, k)), julur = 0.1 + 1.6 * halus(0.05, 0.3, t) * (1 - halus(0.72, 0.98, t)); u.uLidah.value.set(1 + (julur - 1) * tepi, 0.1 * sin(t * PI * 6) * halus(0.2, 0.4, t) * (1 - halus(0.7, 0.9, t)) * tepi, 0) }],
  // badan menggeliat, mata melirik lebih dulu, lalu kepala menyusul ke arah yang sama
  geliat: [3.4, (u, k) => { const a = halus(0, 0.12, k) - 2 * halus(0.42, 0.56, k) + halus(0.86, 1, k), b = halus(0.05, 0.22, k) - 2 * halus(0.46, 0.64, k) + halus(0.84, 1, k); u.uGerak.value.set(0.055 * halus(0, 0.2, k) * (1 - halus(0.78, 1, k)), k * PI * 5.6, 0.2 * b, 0.6 * a) }],
}
const diam = u => { u.uGerak.value.set(0, 0, 0, 0); u.uLidah.value.set(1, 0, 0) }

/** Satu ular saja yang bergerak pada satu waktu, dengan jeda acak di antaranya. tampak(s): ular ini terlihat di layar. */
export function ularHidup(ular, tampak) {
  let kini = null, tunggu = 2 + random() * 3, terakhir = ''
  const henti = () => { if (kini) diam(kini.s.gerak); kini = null; tunggu = 3 + random() * 5 }
  const mulai = (s, nama) => { henti(); kini = { s, nama, t: 0 }; terakhir = nama }
  return {
    mulai, henti: s => { if (kini?.s === s) henti() }, get kini() { return kini?.nama },
    maju(dt) {
      if (kini) { const [d, f] = GERAK[kini.nama]; kini.t += dt; if (kini.t >= d) henti(); else f(kini.s.gerak, kini.t / d); return }
      if ((tunggu -= dt) > 0) return
      const L = ular.filter(tampak), N = Object.keys(GERAK).filter(n => n !== terakhir); if (!L.length) { tunggu = 1; return }
      mulai(L[Math.floor(random() * L.length)], N[Math.floor(random() * N.length)])
    },
  }
}

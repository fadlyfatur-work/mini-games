// Hiasan papan, taman, dan hutan: bunga, jamur, rumput, batu, dan pohon tumbang.
// Tiap bentuk satu geometri berwarna titik (lihat bentuk.js) sehingga murah dipakai berulang sebagai InstancedMesh.
// geo.userData.tebal = tebal garis tepi untuk salinan, dalam satuan bentuk ini. Tanah di y = 0.
import * as THREE from 'three'
import { Bentuk, V, acak, halus } from './bentuk.js'

const PI = Math.PI, campur = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t)))
const jadi = (B, tebal) => { const g = B.geo(); g.userData.tebal = tebal; return g }

// ---------- rumput: helai lebar melengkung, gelap di pangkal dan kuning muda di ujung ----------
function helai(B, { x = 0, z = 0, yaw, h, rebah, w, tua = 0, n = 6 }) {
  const A = [], C = [], r = V(Math.cos(yaw), 0, Math.sin(yaw)), s = V(-Math.sin(yaw), 0, Math.cos(yaw)), pt = t => V(x, h * (t - 0.32 * rebah * t ** 3), z).addScaledVector(r, h * rebah * t ** 1.9)
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = pt(t), T = pt(Math.min(1, t + 0.02)).sub(pt(Math.max(0, t - 0.02))).normalize(), N = s.clone().cross(T).normalize(), l = w * (0.7 + 0.6 * t) * Math.max(0, 1 - t ** 1.7) ** 0.8, tepi = k => p.clone().addScaledVector(s, k * l).addScaledVector(N, 0.22 * l)
    const e = w * (1 - t) ** 0.7; A.push([tepi(-1), p.clone().addScaledVector(N, 0.1 * e), tepi(1)]); C.push([tepi(-1), p.clone().addScaledVector(N, -0.28 * e), tepi(1)])
  }
  const col = (i, j) => (i / n < 0.45 ? campur('#2C6B22', '#5FA834', i / n / 0.45) : campur('#5FA834', '#CFE27A', (i / n - 0.45) / 0.55)).multiplyScalar((j === 1 ? 0.9 : 1) * (1 - 0.22 * tua))
  B.kisi(A, col); B.kisi(C, (i, j) => col(i, j).multiplyScalar(0.85), { balik: true })
}
// normal rumput dibuat condong ke atas supaya sisi luar helai tidak ikut gelap seperti sisi bawah benda
function terang(B) { for (let i = 0; i < B.nor.length; i += 3) { const n = V(B.nor[i] * 0.45, Math.abs(B.nor[i + 1]) * 0.45 + 0.8, B.nor[i + 2] * 0.45).normalize(); B.nor.splice(i, 3, n.x, n.y, n.z) } return B }
export function rumputSatuan() {   // satu tanaman: tiga helai dari satu pangkal
  const B = new Bentuk()
  helai(B, { yaw: 0.3, h: 1, rebah: 0.3, w: 0.08, n: 9 }); helai(B, { yaw: 2.7, h: 0.8, rebah: 0.6, w: 0.075, n: 9 }); helai(B, { yaw: 1.35, h: 0.56, rebah: 0.75, w: 0.07, n: 9 })
  return jadi(terang(B), 0.01)
}
export function rumputKumpulan() {   // rumpun rapat: tengah tegak dan tinggi, tepi pendek dan rebah keluar
  const B = new Bentuk(), n = 38
  for (let k = 0; k < n; k++) {
    const f = Math.sqrt((k + 0.5) / n), a = k * 2.39996, q = acak(k, 1), u = acak(k, 2)
    helai(B, { x: 0.36 * f * Math.cos(a), z: 0.36 * f * Math.sin(a), yaw: a + (u - 0.5) * 1.3, h: (1 - 0.5 * f * f) * (0.72 + 0.34 * q), rebah: 0.12 + 0.62 * f * (0.6 + 0.6 * u), w: 0.05 + 0.022 * u, tua: q, n: 6 })
  }
  return jadi(terang(B), 0.007)
}

// ---------- bunga ----------
// Kelopak berwarna dasar putih supaya bisa diwarnai per salinan; putik memakai warnanya sendiri. Jari-jari 1, menghadap ke atas.
function kelopak(B, yaw, { r0 = 0.08, r1 = 1, w, y, miring = 0, lekuk = 0, gelombang = 0, warna, n = 6, m = 4, dy = 0 }) {
  const r = V(Math.cos(yaw), 0, Math.sin(yaw)), s = V(-Math.sin(yaw), 0, Math.cos(yaw)), A = [], C = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = [], c = []
    for (let j = 0; j <= m; j++) {
      const k = -1 + 2 * j / m, l = w(t), jr = r0 + (r1 - r0) * t * (1 - lekuk * (1 - Math.abs(k)) * halus(0.7, 1, t)) - 0.1 * k * k * halus(0.6, 1, t)
      const p = r.clone().multiplyScalar(jr).addScaledVector(s, k * l); p.y = dy + y(t) + 0.16 * l * k * k + miring * k * l + gelombang * Math.sin(k * 5 + yaw * 3) * t * t
      a.push(p); c.push(p.clone().add(V(0, -0.05 * (1 - k * k) * (1 - t * t) - (Math.abs(k) < 1 && i < n ? 0.02 : 0), 0)))
    }
    A.push(a); C.push(c)
  }
  const col = (i, j) => warna(i / n, Math.abs(-1 + 2 * j / m)); B.kisi(A, col); B.kisi(C, (i, j) => campur(col(i, j), '#000000', 0.18), { balik: true })
}
const JENIS = {
  sepatu(K, P) {   // kembang sepatu: lima kelopak lebar bergelombang, tiang putik panjang
    for (let k = 0; k < 5; k++) kelopak(K, k / 5 * 2 * PI, { w: t => 0.56 * Math.sin(PI * (0.1 + 0.74 * t)) ** 0.8, y: t => 0.34 * Math.sin(t * 2.3), miring: 0.16, lekuk: 0.12, gelombang: 0.06, warna: (t, e) => campur('#8C2440', '#FFFFFF', halus(0.02, 0.42, t)).multiplyScalar(1 - 0.08 * (1 - e)) })
    P.tabung([[0, 0.05, 0, 0.075], [0.03, 0.45, 0.02, 0.055], [0.1, 0.82, 0.05, 0.045]], '#FFE9A0', { rs: 7, n: 4 })
    for (let k = 0; k < 9; k++) { const a = k * 2.4, t = 0.48 + k * 0.04; P.tambah(new THREE.IcosahedronGeometry(0.06, 0), k > 6 ? '#E2483C' : '#F7B21E', { pos: [0.05 + 0.05 * t + 0.09 * Math.cos(a), t + 0.05, 0.03 + 0.09 * Math.sin(a)] }) }
  },
  kamboja(K, P) {   // kamboja: lima kelopak bertumpuk seperti kincir, kuning di tengah
    for (let k = 0; k < 5; k++) kelopak(K, k / 5 * 2 * PI, { w: t => 0.46 * Math.sin(PI * (0.08 + 0.8 * t)) ** 0.75, y: t => 0.24 * Math.sin(t * 2), miring: 0.34, warna: t => campur('#F5B21C', '#FFFFFF', halus(0.12, 0.55, t)) })
    P.tambah(new THREE.SphereGeometry(0.1, 10, 6), '#F09A12', { pos: [0, 0.05, 0], scl: [1, 0.6, 1] })
  },
  matahari(K, P) {   // bunga matahari kecil: dua lapis kelopak ramping, tengah cokelat berbintik
    for (const [n, r1, dy, o] of [[11, 1, 0, 0], [11, 0.84, 0.07, 0.29]]) for (let k = 0; k < n; k++) kelopak(K, k / n * 2 * PI + o, { r0: 0.26, r1: r1 * (0.94 + 0.1 * acak(k, 4)), w: t => 0.17 * Math.sin(PI * (0.12 + 0.82 * t)) ** 0.8, y: t => 0.1 * Math.sin(t * 2.6), warna: t => campur('#D98A2B', '#FFFFFF', halus(0, 0.4, t)), n: 4, m: 2, dy })
    P.tambah(new THREE.SphereGeometry(0.4, 18, 7, 0, 2 * PI, 0, PI / 2), '#5B3517', { pos: [0, 0.04, 0], scl: [1, 0.5, 1] })
    for (let k = 0; k < 16; k++) { const f = Math.sqrt((k + 0.5) / 16) * 0.34, a = k * 2.39996; P.tambah(new THREE.IcosahedronGeometry(0.035, 0), k % 3 ? '#8A5A2B' : '#D99A3A', { pos: [f * Math.cos(a), 0.04 + 0.2 * Math.sqrt(1 - (f / 0.4) ** 2), f * Math.sin(a)] }) }
  },
}
export const JENIS_BUNGA = Object.keys(JENIS)
export function kepalaBunga(jenis) { const K = new Bentuk(), P = new Bentuk(); JENIS[jenis](K, P); return { kelopak: jadi(K, 0.045), putik: jadi(P, 0.02) } }
// daun rebah atau tegak: pangkal di titik asal, panjang ke arah +x
function daun(B, { pos = [0, 0, 0], yaw = 0, L = 1, w = 0.3, naik = 0.25, n = 6 }) {
  const r = V(Math.cos(yaw), 0, Math.sin(yaw)), s = V(-Math.sin(yaw), 0, Math.cos(yaw)), A = [], C = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, l = L * w * Math.sin(PI * Math.min(1, 0.06 + 0.94 * t)) ** 0.85, p = V(...pos).addScaledVector(r, L * t).add(V(0, L * naik * Math.sin(t * 2.4), 0)), tepi = k => p.clone().addScaledVector(s, k * l).add(V(0, 0.3 * l, 0))
    A.push([tepi(-1), p.clone().add(V(0, 0.012 * L, 0)), tepi(1)]); C.push([tepi(-1), p.clone().add(V(0, -0.035 * L, 0)), tepi(1)])
  }
  const col = (i, j) => campur('#3C8A34', '#7CC454', 0.25 + 0.5 * i / n).multiplyScalar(j === 1 ? 0.82 : 1); B.kisi(A, col); B.kisi(C, (i, j) => col(i, j).multiplyScalar(0.8), { balik: true })
}
// tangkai setinggi 1 dengan dua daun; puncaknya tepat di (0, 1, 0)
export function tangkaiBunga() {
  const B = new Bentuk(); B.tabung([[0, 0, 0, 0.07], [0.07, 0.35, 0.02, 0.055], [0.05, 0.75, 0.02, 0.05], [0, 1, 0, 0.055]], '#4E9A3C', { rs: 7, n: 6, licin: true })
  daun(B, { pos: [0.06, 0.2, 0.02], yaw: 0.5, L: 0.62, w: 0.26, naik: 0.35 }); daun(B, { pos: [0.06, 0.38, 0.02], yaw: 3.5, L: 0.5, w: 0.26, naik: 0.4 }); return jadi(B, 0.03)
}
export function daunRebah() { const B = new Bentuk(); for (const [a, L] of [[0, 1], [2.2, 0.8], [4.1, 0.9]]) daun(B, { yaw: a, L, w: 0.3, naik: 0.22 }); return jadi(B, 0.03) }
// bunga utuh untuk petak papan: satu geometri berwarna jadi
export function bungaPetak(jenis, warna) {
  const B = new Bentuk(), { kelopak: k, putik: p } = kepalaBunga(jenis), c = new THREE.Color(warna), M = new THREE.Matrix4().compose(V(0, 0.098, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.38, 0, 0.12)), V(0.056, 0.056, 0.056)), N = new THREE.Matrix3().getNormalMatrix(M), a = V(0, 0, 0), b = V(0, 0, 0)
  const masuk = (g, m, n, t) => { const P = g.attributes.position, Q = g.attributes.normal, W = g.attributes.color; for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m); b.fromBufferAttribute(Q, i).applyMatrix3(n).normalize(); B.titik(a, b, new THREE.Color(W.getX(i) * t.r, W.getY(i) * t.g, W.getZ(i) * t.b)) } }
  const S = new THREE.Matrix4().makeScale(0.1, 0.1, 0.1), I = new THREE.Matrix3().getNormalMatrix(S), putih = new THREE.Color(1, 1, 1)
  masuk(tangkaiBunga(), S, I, putih); masuk(k, M, N, c); masuk(p, M, N, putih); return jadi(B, 0.0022)
}

// ---------- jamur ----------
function tudung(B, { pos = [0, 0, 0], r, t, rs = 22, warna, bawah = '#E9D9BC', lonceng = 0.5, miring = [0, 0] }) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(miring[0], 0, miring[1])), p0 = V(...pos), A = [], C = [], n = 9
  const cincin = (jr, y, g = 0) => Array.from({ length: rs + 1 }, (_, j) => { const a = (j % rs) / rs * 2 * PI; return V(jr * Math.cos(a), y + g * (j % 2), jr * Math.sin(a)).applyQuaternion(q).add(p0) })
  for (let i = 0; i <= n; i++) { const u = i / n, a = u * PI / 2; A.push(cincin(r * Math.sin(a) ** (1 + 0.35 * lonceng), t * Math.cos(a) ** (1 - 0.3 * lonceng))) }
  A.push(cincin(r * 0.97, -0.1 * t))
  B.kisi(A, (i, j) => campur(warna, '#FFFFFF', 0.14 * (1 - i / n)).multiplyScalar(1 - 0.18 * halus(0.7, 1, i / n)))
  C.push(cincin(r * 0.97, -0.1 * t), cincin(r * 0.6, 0.06 * t, 0.05 * t), cincin(r * 0.12, 0.14 * t)); B.kisi(C, (i, j) => campur(bawah, '#B79B72', j % 2 ? 0.55 : 0))   // bilah di bawah tudung
  return (th, a) => V(r * Math.sin(th) ** (1 + 0.35 * lonceng) * Math.cos(a), t * Math.cos(th) ** (1 - 0.3 * lonceng), r * Math.sin(th) ** (1 + 0.35 * lonceng) * Math.sin(a)).applyQuaternion(q).add(p0)
}
export function jamurPetak() {   // jamur merah berbintik dengan satu anak jamur
  const B = new Bentuk(), satu = (x, z, s, miring) => {
    B.tabung([[x, 0, z, 0.021 * s], [x, 0.012 * s, z, 0.024 * s], [x - 0.004 * s, 0.04 * s, z, 0.016 * s], [x, 0.078 * s, z, 0.014 * s]], '#F7ECD8', { rs: 14, n: 6, licin: true })
    B.kisi([[0.015, 0.064], [0.027, 0.05]].map(([r, y]) => Array.from({ length: 15 }, (_, j) => { const a = (j % 14) / 14 * 2 * PI; return V(x + r * s * Math.cos(a), (y + 0.004 * (j % 2)) * s, z + r * s * Math.sin(a)) })), '#FFF8EA')   // cincin tangkai
    const di = tudung(B, { pos: [x, 0.072 * s, z], r: 0.056 * s, t: 0.047 * s, warna: '#E03A2E', miring })
    for (const [th, a, r] of [[0.18, 0.4, 0.0125], [0.72, 0.2, 0.0105], [0.78, 1.5, 0.0085], [0.66, 2.7, 0.011], [0.8, 3.9, 0.0095], [0.7, 5.1, 0.0115], [1.18, 0.9, 0.007], [1.2, 2.1, 0.008], [1.15, 3.3, 0.0065], [1.2, 4.5, 0.008], [1.16, 5.8, 0.0075]]) { const p = di(th, a); B.tambah(new THREE.IcosahedronGeometry(r * s, 1), '#FFFDF4', { pos: p.toArray(), scl: [1, 0.62, 1] }) }
  }
  satu(-0.012, -0.006, 1, [0.06, 0.1]); satu(0.045, 0.032, 0.5, [0.16, -0.26]); return jadi(B, 0.0022)
}
// jamur hutan setinggi 1: tudung diwarnai per salinan, tangkai memakai warnanya sendiri
export function jamurHutan() {
  const K = new Bentuk(), T = new Bentuk(); T.tabung([[0.05, 0, 0, 0.13], [0, 0.12, 0, 0.12], [-0.05, 0.45, 0.02, 0.085], [0, 0.78, 0, 0.08]], (i, j) => campur('#CFC0A2', '#F3EAD6', i / 7), { rs: 12, n: 7, licin: true })
  const di = tudung(K, { pos: [0, 0.68, 0], r: 0.46, t: 0.4, warna: '#FFFFFF', bawah: '#EFE2C6', lonceng: 1, miring: [0.1, -0.08] })
  for (const [th, a, r] of [[0.3, 0.5, 0.05], [0.8, 1.6, 0.045], [0.75, 3.4, 0.055], [0.85, 5, 0.04], [1.2, 0.6, 0.035], [1.2, 2.6, 0.035], [1.2, 4.2, 0.04]]) T.tambah(new THREE.IcosahedronGeometry(r, 1), '#FFF6E2', { pos: di(th, a).toArray(), scl: [1, 0.5, 1] })
  return { tudung: jadi(K, 0.03), tangkai: jadi(T, 0.03) }
}
// jamur papan yang menempel di sisi kayu: menghadap +z, jari-jari 1
export function jamurPapan() {
  const B = new Bentuk()
  for (const [x, y, r] of [[0, 0, 1], [0.7, 0.62, 0.62], [-0.55, 0.85, 0.5]]) {
    const A = [], C = [], n = 5, m = 12
    for (let i = 0; i <= n; i++) { const u = i / n; A.push([]); C.push([]); for (let j = 0; j <= m; j++) { const a = j / m * PI, q = r * u * (1 + 0.06 * Math.sin(a * 5)); A[i].push(V(x + q * Math.cos(a), y + 0.26 * r * (1 - u * u), q * Math.sin(a) - 0.12)); C[i].push(V(x + q * Math.cos(a), y - 0.08 * r * (1 - u * u), q * Math.sin(a) - 0.12)) } }
    B.kisi(A, i => campur(i % 2 ? '#D98A45' : '#B9652C', '#FFE9C4', i === n - 1 ? 0.75 : 0)); B.kisi(C, '#F0DDBB', { balik: true })
  }
  return jadi(B, 0.06)
}

// ---------- batu: bongkah tak beraturan dari beberapa bidang patahan yang sudutnya aus ----------
const derau = (x, y, z) => (Math.sin(x * 3.1 + 1.7 * Math.sin(y * 2.3)) + Math.sin(y * 3.7 + 1.3 * Math.sin(z * 2.9)) + Math.sin(z * 3.3 + 1.5 * Math.sin(x * 2.7))) / 3
// memenuhi kotak -1..1; dipakai dengan skala setengah lebar, tinggi, dan panjang
export function batu(seed, { lumut = false, p = 13 } = {}) {
  const bidang = [[V(0, -1, 0), 0.62], [V(0.15, 1, -0.1).normalize(), 0.8]], n = 11
  for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + 0.5) / n, a = k * 2.39996 + seed * 1.7, q = Math.sqrt(1 - y * y); bidang.push([V(q * Math.cos(a) + (acak(seed, k) - 0.5) * 0.7, y + (acak(seed, k + 20) - 0.5) * 0.6, q * Math.sin(a) + (acak(seed, k + 40) - 0.5) * 0.7).normalize(), 0.66 + 0.36 * acak(seed + 3, k)]) }
  const nt = 24, na = 36, P = [], b = new THREE.Box3()
  for (let i = 0; i <= nt; i++) {
    const th = i / nt * PI, baris = []
    for (let j = 0; j <= na; j++) {
      const f = (j % na) / na * 2 * PI, d = V(Math.cos(th), Math.sin(th) * Math.cos(f), Math.sin(th) * Math.sin(f)); let s = 0
      for (const [m, h] of bidang) s += Math.max(0, d.dot(m) / h) ** p
      const v = d.multiplyScalar(s ** (-1 / p)); v.multiplyScalar(1 + 0.035 * derau(v.x * 2 + seed, v.y * 2, v.z * 2) + 0.014 * derau(v.x * 6, v.y * 6 + seed, v.z * 6)); b.expandByPoint(v); baris.push(v)
    }
    P.push(baris)
  }
  const c = b.getCenter(V(0, 0, 0)), h = b.getSize(V(0, 0, 0)).multiplyScalar(0.5); for (const r of P) for (const v of r) v.sub(c).divide(h)
  const B = new Bentuk(); B.kisi(P, (i, j) => { const v = P[i][j]; return lumut ? campur('#FFFFFF', campur('#A6DB62', '#7DBB48', acak(i, j % na)), halus(0.12, 0.3, v.y + 0.35 * derau(v.x * 2.4 + 2, 0.4, v.z * 2.4))) : new THREE.Color(1, 1, 1) }, { balik: true })
  // tekstur ditempel dari arah sisi yang paling dihadapi tiap segitiga: tidak mengerut di kutub
  for (let t = 0; t < B.pos.length / 9; t++) {
    const [a, b, c] = [0, 3, 6].map(o => V(...B.pos.slice(t * 9 + o, t * 9 + o + 3))), n = b.clone().sub(a).cross(c.clone().sub(a)).toArray().map(Math.abs), s = n.indexOf(Math.max(...n)), [x, y] = [[2, 1], [0, 2], [0, 1]][s]
    ;[a, b, c].forEach((v, k) => { B.uv[(t * 3 + k) * 2] = 0.5 + 0.46 * v.getComponent(x); B.uv[(t * 3 + k) * 2 + 1] = 0.5 + 0.46 * v.getComponent(y) })
  }
  return B.geo()
}
export const BATU = ['granit', 'kali', 'apung']
export function teksturBatu(jenis) {
  const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')
  let n = 0; const u = () => acak(++n, jenis.length)
  const bintik = (x, y, a, b, r) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 2 * PI); g.fill() }
  const tabur = (k, warna, r0, r1, pipih = 0.6) => { for (let i = 0; i < k; i++) { g.fillStyle = warna[Math.floor(u() * warna.length)]; const r = r0 + (r1 - r0) * u() ** 2; bintik(u() * W, u() * H, r, r * (pipih + (1 - pipih) * u()), u() * PI) } }
  if (jenis === 'granit') { g.fillStyle = '#E0D3B8'; g.fillRect(0, 0, W, H); tabur(80, ['rgba(196,158,92,.28)', 'rgba(255,248,230,.35)', 'rgba(150,120,84,.22)'], 12, 46); tabur(700, ['#B08A52', '#8C7354', '#F6EEDC', '#C9A464', '#6E5B46'], 1.5, 6) }
  if (jenis === 'kali') {
    g.fillStyle = '#8E9A9C'; g.fillRect(0, 0, W, H); tabur(70, ['rgba(108,122,126,.35)', 'rgba(176,188,188,.3)', 'rgba(88,100,106,.28)'], 12, 50); tabur(460, ['#74838A', '#A9B5B5', '#66747A'], 1.2, 4); tabur(14, ['rgba(190,130,60,.6)', 'rgba(170,110,52,.5)'], 3, 11)
    g.strokeStyle = 'rgba(214,222,220,.5)'; for (let i = 0; i < 26; i++) { const x = u() * W, y = u() * H, a = u() * PI, l = 16 + 50 * u(); g.lineWidth = 1 + u(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); g.stroke() }
  }
  if (jenis === 'apung') { g.fillStyle = '#A39CA2'; g.fillRect(0, 0, W, H); tabur(50, ['rgba(130,122,130,.3)', 'rgba(196,190,194,.3)'], 14, 44); for (let i = 0; i < 300; i++) { const x = u() * W, y = u() * H, r = 1.6 + 7 * u() ** 3, a = u() * PI; g.fillStyle = '#C9C3C7'; bintik(x + 1, y + 1.4, r * 1.15, r * 0.95, a); g.fillStyle = '#51494F'; bintik(x, y, r, r * 0.75, a) } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}

// ---------- pohon tumbang: panjang 1,5 di sumbu x, jari-jari 0,17, akar di kiri dan patahan di kanan ----------
export const R_TUMBANG = 0.17
export function pohonTumbang() {
  const B = new Bentuk(), n = 30, m = 26, R = R_TUMBANG, P = [], y0 = x => R + 0.02 * Math.sin(x * 4)
  const jari = (t, j) => R * (1 + 0.42 * (1 - halus(0, 0.2, t)) + 0.07 * (j % 2 ? 1 : -0.6) + 0.07 * derau(t * 9, j % m * 0.5, 1))
  for (let i = 0; i <= n; i++) {
    const t = i / n, b = []
    for (let j = 0; j <= m; j++) { const a = (j % m) / m * 2 * PI, r = jari(t, j % m), x = -0.72 + 1.44 * t + (i === n ? 0.17 * acak(j % m, 7) : i === n - 1 ? 0.05 * acak(j % m, 7) : 0); b.push(V(x, Math.max(0.003, y0(x) + r * Math.cos(a)), r * Math.sin(a))) }
    P.push(b)
  }
  B.kisi(P, (i, j) => {
    const v = P[i][j], a = (j % m) / m * 2 * PI, kulit = campur(j % 2 ? '#8A6A48' : '#4E3825', '#6B5138', 0.35 * acak(i, j % m))
    return campur(kulit, campur('#7DB04A', '#548A35', acak(j % m, i)), halus(0.35, 0.62, Math.cos(a) + 0.55 * derau(v.x * 5, v.z * 5, 0.3) - 0.15) * halus(0.05, 0.2, i / n))
  })
  // penampang patah: serat kayu terang dengan lingkar tahun; pangkal akar gelap
  const lingkar = (i, dx, w) => { const pusat = V(P[i][0].x, y0(P[i][0].x), 0), L = []; for (let k = 0; k <= 5; k++) L.push(P[i].map((p, j) => { const q = pusat.clone().lerp(p, 1 - k / 5); if (k) q.x = pusat.x + dx * (0.35 + 0.65 * acak(j % m, k)) * (k < 5 ? 1 : 0.6); return q })); return [L, w] }
  const [K] = lingkar(n, 0.05); B.kisi(K, (i, j) => campur(i % 2 ? '#C99A5E' : '#EBCB94', '#A9763F', 0.3 * acak(i, j % m)), { licin: false })
  const [A] = lingkar(0, -0.05); B.kisi(A, i => campur('#3B2A1C', '#5A4330', i / 5), { balik: true, licin: false })
  for (const [a, l, r] of [[0.3, 0.34, 0.05], [1.35, 0.3, 0.045], [2.3, 0.26, 0.04], [4.0, 0.27, 0.04], [5.0, 0.34, 0.05]]) {   // akar tercabut
    const c = Math.cos(a), s = Math.sin(a), y = R; B.tabung([[-0.64, y + 0.12 * c, 0.12 * s, r * 1.3], [-0.76, y + 0.24 * c, 0.24 * s, r], [-0.86, Math.max(0.03, y + (0.2 + l * 0.6) * c), (0.2 + l * 0.6) * s, r * 0.65], [-0.84 - 0.1 * acak(l * 9), Math.max(0.02, y + (0.2 + l) * c - 0.03), (0.2 + l) * s, r * 0.2]], '#6B4F36', { rs: 7, n: 7, licin: true })
  }
  // dua dahan patah, satu masih berdaun
  B.tabung([[0.12, 0.27, 0.05, 0.06], [0.17, 0.42, 0.12, 0.048], [0.24, 0.52, 0.16, 0.042]], '#6B4F36', { rs: 8, n: 5 }); B.tambah(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 9), '#E3BE84', { pos: [0.244, 0.524, 0.162], rot: [0.35, 0, -0.55] })
  B.tabung([[-0.2, 0.24, -0.1, 0.045], [-0.24, 0.36, -0.22, 0.03], [-0.22, 0.5, -0.3, 0.014]], '#6B4F36', { rs: 7, n: 5, licin: true })
  for (const [y, a, L] of [[0.38, 2.6, 0.16], [0.43, 5.4, 0.15], [0.49, 3.9, 0.17], [0.5, 0.9, 0.13]]) daun(B, { pos: [-0.23, y, -0.25 - (y - 0.38) * 0.4], yaw: a, L, w: 0.32, naik: 0.3 })
  return jadi(B, 0.013)
}

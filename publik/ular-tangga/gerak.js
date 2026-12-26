// Gerakan karakter: menunggu, senang, sedih, takut, dan gerakan khas (rincian di animasi.md).
// Tiap gerakan = urutan pose kunci dari pose.js yang dicampur halus, ditambah gerak kecil dan benda per bingkai.
import * as THREE from 'three'
import { gabungKarakter } from './gabung.js'
import { CHARS, buildChar } from './karakter.js'
import { charMat } from './kartu.js'
import { kartunkanRangka } from './finishing.js'
import { properti } from './properti.js'
import { POSE, alatPose } from './pose.js'

const PI = Math.PI, S = Math.sin, C = Math.cos, { min, max, abs, floor } = Math
export const halus = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const muncul = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))), c = 1.9; return t <= 0 ? 0 : 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2 }   // membesar sedikit melewati batas lalu pas
export const lambung = (a, b, t, h) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : 4 * h * k * (1 - k) }   // tinggi lompatan dari a sampai b
const jendela = (a, b, x, d = 0.2) => halus(a, a + d, x) * (1 - halus(b - d, b, x))
const campur = (a, b, k) => a + (b - a) * k, campur3 = (a, b, k) => a.map((x, i) => campur(x, b[i], k))
const pantul = x => x >= 1 ? 1 : x < 0.55 ? (x / 0.55) ** 2 : 1 - 0.16 * 4 * ((x - 0.55) / 0.45) * (1 - (x - 0.55) / 0.45)   // jatuh lalu memantul sekali
const E = r => new THREE.Quaternion().setFromEuler(new THREE.Euler(...r))

const INDUK_BENDA = new Map()   // satu model per benda; tiap karakter memakai salinan yang berbagi bentuk dan bahan
export const salinBenda = n => { if (!INDUK_BENDA.has(n)) INDUK_BENDA.set(n, properti(n)); return INDUK_BENDA.get(n).clone() }

export class Aktor {
  constructor(i, { tebal, wajahKali } = {}) {
    this.i = i; this.root = kartunkanRangka(buildChar(CHARS[i], charMat, { rangka: true, wajahKali }), tebal); gabungKarakter(this.root); this.p = alatPose(this.root); this.B = this.p.B
    this.nama = null; this.t = 0; this.benda = new Map(); this.dipakai = new Set(); this.tertutup = new Set(); this.fotoPose = new Map(); this.wajahKini = 'netral'
    this.diam = this.rekam(); this.fade = null; this.selesai = null; this.main('menunggu')
  }
  rekam() { const r = {}; for (const [n, g] of Object.entries(this.B)) r[n] = [g.quaternion.clone(), g.position.clone(), g.scale.clone()]; return r }
  pasang(r) { for (const [n, g] of Object.entries(this.B)) { g.quaternion.copy(r[n][0]); g.position.copy(r[n][1]); g.scale.copy(r[n][2]) } }
  // pose kunci: jalankan fungsi pose dari posisi diam tanpa membuat benda, catat sendi dan wajahnya
  foto(f) {
    if (!f) return { r: this.diam, wajah: 'netral', tutup: [] }
    if (this.fotoPose.has(f)) return this.fotoPose.get(f)
    const kini = this.rekam(), o = { wajah: 'netral', tutup: [] }, kosong = new THREE.Group()
    this.pasang(this.diam); f({ ...this.p, wajah: n => { o.wajah = n }, benda: () => kosong, lepas: () => kosong, sembunyi: n => o.tutup.push(n) }, this.root)
    o.r = this.rekam(); this.pasang(kini); this.fotoPose.set(f, o); return o
  }
  // mulai satu gerakan. Gerakan yang tidak berulang kembali ke `lalu` (bawaan menunggu); janji selesai saat itu.
  main(nama, { lalu = 'menunggu' } = {}) {
    this.selesai?.(); this.selesai = null
    this.fade = this.nama ? { r: this.rekam(), t: 0 } : null
    this.nama = nama; this.t = 0; this.lalu = lalu; this.g = nama ? GERAK[this.i][nama] : { lama: 1, ulang: true, kunci: [[0, null]] }
    this.maju(0)
    return this.g.ulang ? Promise.resolve() : new Promise(r => { this.selesai = r })
  }
  // benda animasi: dibuat sekali, tampil hanya pada bingkai yang memakainya
  taruh(kunci, nama, { pos = [0, 0, 0], rot = [0, 0, 0], skala = 1, di = null, ubah } = {}) {
    let g = this.benda.get(kunci)
    if (!g) { g = nama.startsWith('=') ? this.B[nama.slice(1)].clone() : salinBenda(nama); g.traverse(o => { if (o.isMesh) o.visible = true }); this.benda.set(kunci, g) }
    const induk = di ? this.B[di] : this.root; if (g.parent !== induk) induk.add(g)
    g.position.set(...pos); g.quaternion.copy(E(rot)); Array.isArray(skala) ? g.scale.set(...skala) : g.scale.setScalar(max(1e-4, skala)); g.visible = (Array.isArray(skala) ? min(...skala) : skala) > 0.002; ubah?.(g)
    this.dipakai.add(kunci); return g
  }
  tutup(n) { this.tertutup.add(n); for (const o of this.B[n].children) if (o.isMesh) o.visible = false }
  tambah(n, { rot, pos, skala } = {}) { const g = this.B[n]; if (rot) g.quaternion.multiply(E(rot)); if (pos) g.position.add(new THREE.Vector3(...pos)); if (skala) Array.isArray(skala) ? g.scale.multiply(new THREE.Vector3(...skala)) : g.scale.multiplyScalar(skala) }
  raih(...a) { this.p.raih(...a) }
  wajah(n) { if (n !== this.wajahKini) { this.wajahKini = n; this.p.wajah(n) } }
  maju(dt) {
    let g = this.g; this.t += dt
    if (this.t >= g.lama) {
      if (g.ulang) { const d = g.dari || 0; this.t = d + (this.t - d) % (g.lama - d) }
      else { const beres = this.selesai; this.selesai = null; this.main(this.lalu); beres?.(); return }
    }
    const t = this.t, K = g.kunci
    for (const n of this.tertutup) for (const o of this.B[n].children) if (o.isMesh) o.visible = true
    this.tertutup.clear(); this.dipakai.clear(); if (this.B.visor) this.B.visor.visible = false
    let a = 0; while (a < K.length - 1 && K[a + 1][0] <= t) a++
    const A = this.foto(K[a][1]), Z = K[a + 1], f = Z ? this.foto(Z[1]) : A, k = Z ? (Z[2] || halus)(0, 1, (t - K[a][0]) / (Z[0] - K[a][0])) : 0
    for (const [n, b] of Object.entries(this.B)) { b.quaternion.slerpQuaternions(A.r[n][0], f.r[n][0], k); b.position.lerpVectors(A.r[n][1], f.r[n][1], k); b.scale.lerpVectors(A.r[n][2], f.r[n][2], k) }
    let w = (k > 0.4 ? f : A).wajah; if (g.wajah) for (const [s, n] of g.wajah) if (t >= s) w = n
    this.wajah(w); g.tiap?.(this, t)
    for (const [n, b] of this.benda) if (!this.dipakai.has(n)) b.visible = false
    if (this.fade) { this.fade.t += dt; const q = halus(0, 0.22, this.fade.t); if (q >= 1) this.fade = null; else for (const [n, b] of Object.entries(this.B)) { const r = this.fade.r[n]; b.quaternion.slerpQuaternions(r[0], b.quaternion.clone(), q); b.position.lerpVectors(r[1], b.position.clone(), q); b.scale.lerpVectors(r[2], b.scale.clone(), q) } }
  }
  // buat semua benda dan wajah lebih dulu supaya tidak tersendat saat pertama kali dipakai
  siapkan(R) { for (const [n, g] of Object.entries(GERAK[this.i])) { this.main(n); for (let k = 0; k < 24; k++) { this.t = g.lama * k / 24; this.maju(0); if (R) R.initTexture(this.root.userData.kepala.material.map) } } this.fade = null; this.nama = null; this.main('menunggu') }
}

// ---------- gerak kecil yang dipakai bersama ----------
const napas = (a, t, l) => a.tambah('badan', { skala: [1 - 0.004 * S(t / l * 2 * PI * 2), 1 + 0.01 * S(t / l * 2 * PI * 2), 1 - 0.004 * S(t / l * 2 * PI * 2)] })
const gemetar = (a, t, kuat = 1, x = 0.58, y = 0.75) => {
  a.tambah('badan', { pos: [0.009 * kuat * S(t * 2 * PI * 15), 0, 0], rot: [0, 0, 0.012 * kuat * S(t * 2 * PI * 10 + 1)] }); a.tambah('kepala', { rot: [0, 0.03 * kuat * S(t * 2 * PI * 12.5), 0] })
  const s = muncul(0.2, 0.4, t), g = floor(t * 10) % 2; a.taruh('gk', 'garis-getar', { pos: [-x - 0.02 * g, y + 0.02 * g, 0.12], rot: [0, 0, 0.1 + 0.08 * g], skala: s }); a.taruh('gn', 'garis-getar', { pos: [x + 0.02 * g, y - 0.02 * g, 0.12], rot: [0, PI, -0.1 - 0.08 * g], skala: s })
}
// jongkok sebelum lompat dan gepeng saat mendarat; y = tinggi badan sekarang
const lenting = (a, t, lompatan) => { for (const [t0, t1, h] of lompatan) { a.tambah('badan', { pos: [0, lambung(t0, t1, t, h), 0] }); const j = jendela(t0 - 0.16, t0 + 0.03, t, 0.08) + 0.9 * jendela(t1 - 0.02, t1 + 0.18, t, 0.07), r = t > t0 && t < t1 ? 0.05 * abs(C((t - t0) / (t1 - t0) * PI)) : 0; a.tambah('badan', { skala: [1 + 0.07 * j - r * 0.5, 1 - 0.13 * j + r, 1 + 0.07 * j - r * 0.5] }) } }
// cincin suara Bokem keluar beruntun dari mulut, membesar sambil menjauh lalu memudar. `a0` sampai `a1` = lama berteriak.
const pudarkan = (g, o) => g.traverse(m => { if (!m.isMesh) return; if (!m.userData.sendiri) { m.material = m.material.clone(); m.material.transparent = true; m.castShadow = false; m.userData.sendiri = true } m.material.opacity = o })
const gelombang = (a, t, a0, a1, { umur, jeda, jauh, besar } = {}) => {
  for (let i = 0, n = Math.ceil(umur / jeda); i < n; i++) {
    const k = floor((t - a0 - i * jeda) / (n * jeda)), lahir = a0 + i * jeda + k * n * jeda, u = (t - lahir) / umur; if (k < 0 || lahir > a1 - 0.1 || u >= 1) continue
    const e = 1 - (1 - u) ** 1.7; a.taruh('gt' + i, 'gelombang-teriak-' + (1 + i % 3), { di: 'kepala', pos: [0, 0.215, 0.4 + jauh * e], skala: 0.35 + besar * e, ubah: g => pudarkan(g, 1 - halus(0.55, 1, u)) })
  }
}
// isi 0 sampai 1: es di plastik; plastiknya ikut mengempis
const isiPlastik = (a, isi, goyang = 0) => { a.tambah('isiEs', { skala: [max(0.03, 0.35 + 0.65 * isi) * (1 - 0.5 * goyang), max(0.02, isi) * (1 + goyang), max(0.03, 0.35 + 0.65 * isi) * (1 - 0.5 * goyang)] }); a.tambah('kantongEs', { skala: [0.62 + 0.38 * isi, 1, 0.5 + 0.5 * isi] }) }
const LUWES = (_, __, k) => { const c = 1.5; return k <= 0 ? 0 : k >= 1 ? 1 : 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2 }   // campuran yang sedikit terlewat lalu kembali
const JATUH = (_, __, k) => pantul(min(1, max(0, k)))
const P = i => POSE[i], dg = (f, ...lagi) => (p, r) => { f(p, r); for (const l of lagi) l(p) }   // pose + ubahan

// pose kunci tambahan
const K = {
  rtKetuk: dg(P(0).menunggu, p => p.raih('Kiri', [0.13, 0.9, 0.55])), rtAncang: p => { p.gerak('badan', { skala: [1.06, 0.88, 1.06] }); p.raih('Kanan', [-0.42, 0.55, 0.4]); p.raih('Kiri', [0.42, 0.55, 0.4]) },
  rtTangan: p => { p.wajah('senang'); p.gerak('kepala', { rot: [-0.25, 0, 0] }); p.raih('Kanan', [-0.42, 1.36, 0.12]); p.raih('Kiri', [0.42, 1.36, 0.12]) },
  rtIntip: dg(P(0).takut, p => p.raih('Kanan', [-0.07, 0.9, 0.47], { barang: [0.15, 0.2, -0.25] })),
  cKiri: p => { p.wajah('lirik-kiri'); p.gerak('kepala', { rot: [0, 0.32, 0] }) }, cKanan: p => { p.wajah('lirik-kanan'); p.gerak('kepala', { rot: [0, -0.32, 0] }) },
  cPegang: p => { p.wajah('lirik-kanan'); p.raih('Kiri', [0.46, 0.72, 0.28]) },
  cAncang: p => { p.wajah('senang'); p.gerak('badan', { skala: [1.06, 0.87, 1.06] }); p.raih('Kiri', [0.42, 0.55, 0.32]) }, cSiap: p => { p.wajah('senang'); p.gerak('kepala', { rot: [-0.3, 0, 0] }); p.raih('Kiri', [0.42, 1.3, 0.18]) },
  cBangga: p => { p.wajah('senang'); p.gerak('badan', { rot: [0, 0, -0.05] }); p.gerak('kepala', { rot: [0, 0.1, 0.08] }); p.raih('Kiri', [0.5, 1.2, 0.18]); p.raih('Kanan', [-0.52, 0.9, 0.2]) },
  pElus: dg(P(2).sedih, p => p.raih('Kiri', [0.08, 0.9, 0.4])), pTifa: p => { p.wajah('senang') },
  mAngkat: p => { p.wajah('senang'); p.raih('Kanan', [-0.56, 1.1, 0.12]); p.gerak('kepala', { rot: [-0.08, 0, 0] }) },
  uTengah: p => { p.wajah('nikmat') }, uUsap: dg(P(4).sedih, p => p.raih('Kiri', [0.06, 1.14, 0.38])),
  oNaik: p => { p.wajah('senang'); p.raih('Kanan', [-0.33, 0.68, 0.4]); p.raih('Kiri', [0.33, 0.68, 0.4]) },
  gPutar: p => { p.wajah('nikmat'); p.gerak('kepala', { rot: [0, -0.15, -0.08] }); p.raih('Kanan', [-0.62, 1.05, 0.14]); p.raih('Kiri', [0.56, 1.18, 0.05]) },
  kDayung: p => { p.wajah('senang'); p.raih('Kanan', [-0.5, 0.72, 0.36]); p.raih('Kiri', [0, 0.95, 0.46]) },
  bIsap: P(9).menunggu, bEjek: P(9).ejek, bPenuh: dg(P(9).menunggu, p => { p.wajah('kembung'); p.gerak('kepala', { rot: [0.06, 0, 0], skala: 1.1 }) }),
  bAncang: p => { p.wajah('kembung'); p.gerak('badan', { rot: [-0.12, 0, 0], skala: [1.07, 0.88, 1.07] }); p.gerak('kepala', { rot: [-0.12, 0, 0], skala: 1.16 }); p.raih('Kanan', [-0.44, 0.6, 0.24]); p.raih('Kiri', [0.44, 0.6, 0.24]) },
  bBangga: dg(P(9).senang, p => { p.wajah('senang'); p.raih('Kiri', [0.54, 1.2, 0.14]) }),
  mmLepas: p => { p.wajah('senang'); p.gerak('kepala', { rot: [-0.22, 0, 0] }); p.raih('Kanan', [-0.42, 1.62, 0.14]); p.raih('Kiri', [0.45, 1.3, 0.14]) },
}

// { lama, ulang, dari (awal pengulangan), kunci: [[detik, pose, kelengkungan]], wajah: [[detik, nama]], tiap(aktor, detik) }
const tetap = (f, masuk, lama, tiap, lagi = {}) => ({ lama, kunci: [[0, null], [masuk, f, LUWES], [lama - 0.3, f], [lama, null]], tiap, ...lagi })
const takut = (f, lama, tiap, lagi = {}) => ({ lama: 0.4 + lama, dari: 0.4, ulang: true, kunci: [[0, null], [0.3, f, LUWES]], tiap, ...lagi })

export const GERAK = [
  { // Pak RT
    menunggu: { lama: 6, ulang: true, kunci: [[0, null], [0.8, null], [1.3, P(0).menunggu], ...[0, 1, 2, 3].flatMap(i => [[1.42 + i * 0.32, K.rtKetuk], [1.58 + i * 0.32, P(0).menunggu]]), [4.2, P(0).menunggu], [4.9, null], [6, null]], wajah: [[0, 'netral'], [1.2, 'lirik-kiri'], [2.8, 'lirik-kanan'], [4.2, 'netral']], tiap: (a, t) => { napas(a, t, 6); a.tambah('kepala', { rot: [0, 0.22 * jendela(1.2, 2.8, t, 0.3) - 0.34 * jendela(2.8, 4.3, t, 0.3), 0] }) } },
    senang: tetap(P(0).senang, 0.3, 1.8, (a, t) => { lenting(a, t, [[0.2, 0.62, 0.2], [0.8, 1.22, 0.2]]); const k = jendela(0.25, 1.6, t); a.tambah('kumis', { pos: [0, 0.014 * k * S(t * 2 * PI * 5), 0], rot: [0, 0, 0.1 * k * S(t * 2 * PI * 5 + 1)] }); a.tambah('barangKanan', { rot: [0, 0, 0.2 * k * S(t * 2 * PI * 2.5)] }) }),
    sedih: { lama: 2.4, kunci: [[0, null], [0.35, p => { p.wajah('sedih'); p.gerak('kepala', { rot: [0.05, 0, 0] }) }], [0.95, P(0).sedih, JATUH], [2.1, P(0).sedih], [2.4, null]], tiap: (a, t) => a.tambah('badan', { skala: [1, 1 - 0.03 * jendela(0.9, 2.2, t, 0.3), 1] }) },
    takut: takut(P(0).takut, 2, (a, t) => { gemetar(a, t, 1, 0.62) }, { kunci: [[0, null], [0.3, P(0).takut, LUWES], [1.2, P(0).takut], [1.35, K.rtIntip], [1.85, K.rtIntip], [2, P(0).takut], [2.4, P(0).takut]] }),
    khas: { lama: 3, kunci: [[0, null], [0.3, K.rtAncang], [0.5, K.rtTangan, LUWES], [2.7, K.rtTangan], [3, null]], tiap(a, t) {
      lenting(a, t, [[0.42, 0.8, 0.14], [1.15, 1.5, 0.12], [1.65, 2, 0.12]])
      const lepas = 0.5, tangkap = 2.45
      if (t > lepas && t < tangkap) { a.tutup('barangKanan'); const k = (t - lepas) / (tangkap - lepas); a.taruh('map', '=barangKanan', { pos: [campur(-0.42, -0.42, k) + 0.25 * S(k * PI), 1.36 + 4 * 0.95 * k * (1 - k), 0.14], rot: [k * 2 * PI, 0, k * 4 * PI] }) }
      for (let i = 0; i < 12; i++) { const s = 0.85 + i * 0.035, u = t - s; if (u <= 0) continue; const x0 = 1.9 * (((i * 0.618) % 1) - 0.5), z0 = 0.9 * (((i * 0.377) % 1) - 0.5), k = min(1, u / 0.35), y = 2.15 + 0.3 * (1 - (1 - k) ** 2) * (0.6 + (i % 3) * 0.3) - max(0, u - 0.25) * (0.75 + 0.1 * (i % 4)); a.taruh('kt' + i, 'kertas-' + (1 + i % 2), { pos: [x0 * (1 - (1 - k) ** 2) + 0.09 * S(u * 5 + i), max(0.05, y), z0 + 0.06 * C(u * 4 + i)], rot: [0.7 * S(u * 6 + i), u * 2 + i, 0.8 * S(u * 5 + i * 2)], skala: muncul(0, 0.15, u) * (1 - halus(2.7, 3, t)) }) }
    } },
  },
  { // Mang Cilok
    menunggu: { lama: 7, ulang: true, kunci: [[0, null], [0.6, null], [0.9, K.cKiri], [1.7, K.cKiri], [2, K.cKanan], [2.8, K.cKanan], [3.2, K.cPegang], [3.7, P(1).menunggu], [5.6, P(1).menunggu], [6.2, K.cPegang], [6.6, null], [7, null]], wajah: [[0, 'netral'], [0.7, 'lirik-kiri'], [1.85, 'lirik-kanan'], [3.2, 'netral'], [3.55, 'senang'], [3.85, 'kunyah'], [5.9, 'netral']],
      tiap(a, t) { napas(a, t, 7); const s = muncul(2.9, 3.15, t) * (1 - halus(6.2, 6.45, t)), h = halus(3.3, 3.7, t) * (1 - halus(5.6, 6.1, t)); if (s) a.taruh(t < 3.85 ? 'tc' : 'tg', t < 3.85 ? 'tusuk-cilok' : 'tusuk-cilok-digigit', { di: 'barangKiri', pos: [0, 0, 0.01], rot: [0, 0, 1.02 * h], skala: s }); const m = jendela(3.9, 5.7, t); a.tambah('kepala', { pos: [0, 0.007 * m * S(t * 2 * PI * 3), 0], skala: [1 + 0.012 * m * S(t * 2 * PI * 3), 1 - 0.016 * m * S(t * 2 * PI * 3), 1] }) } },
    senang: tetap(P(1).senang, 0.3, 1.8, (a, t) => { lenting(a, t, [[0.2, 0.68, 0.16], [0.85, 1.33, 0.16]]); a.taruh('tc', 'tusuk-cilok', { di: 'barangKiri', pos: [0, 0, 0.03], rot: [0, 0, -0.2 + 0.25 * S(t * 2 * PI * 2.5)], skala: 1.1 * muncul(0.05, 0.25, t) * (1 - halus(1.55, 1.75, t)) }) }, { kunci: [[0, null], [0.3, dg(P(1).senang, p => p.gerak('badan', { rot: [0, 0, -0.06] })), LUWES], [1.5, dg(P(1).senang, p => p.gerak('badan', { rot: [0, 0, -0.06] }))], [1.8, null]] }),
    sedih: { lama: 2.8, kunci: [[0, null], [0.4, P(1).sedih], [2.5, P(1).sedih], [2.8, null]], wajah: [[0, 'netral'], [0.6, 'takut'], [1, 'sedih'], [2.6, 'netral']], tiap(a, t) { const s = muncul(0, 0.2, t) * (1 - halus(2.5, 2.7, t)); a.taruh(t < 0.6 ? 'tc' : 'ts', t < 0.6 ? 'tusuk-cilok' : 'tusuk-cilok-sisa', { di: 'barangKiri', pos: [0, 0, 0.01], rot: [0.3, 0, -1.2], skala: s }); const k = (t - 0.6) / 0.4; if (k > 0 && k < 1) a.taruh('cb', 'cilok', { pos: [campur(0.76, 0.56, k), 0.72 - 0.67 * k * k, campur(0.34, 0.5, k)] }); if (k >= 1) { const j = jendela(1, 1.25, t, 0.1); a.taruh('cj', 'cilok-jatuh', { pos: [0.56, 0, 0.5], skala: (1 - halus(2.5, 2.75, t)) * (1 + 0.2 * j) }) } } },
    takut: takut(P(1).takut, 1.6, (a, t) => gemetar(a, t)),
    khas: { lama: 3, kunci: [[0, null], [0.32, K.cAncang], [0.52, K.cSiap, LUWES], [2.1, K.cSiap], [2.3, K.cBangga, LUWES], [2.75, K.cBangga], [3, null]], tiap(a, t) {
      // lompat, lempar tiga tusuk, tangkap satu per satu, lalu dipamerkan sebagai kipas
      lenting(a, t, [[0.42, 1.12, 0.4], [2.18, 2.5, 0.12]])
      const L = 0.55, T = [1.45, 1.7, 1.95], X = [0.5, 0.62, 0.74], raih = [0.46, 0.53, 0.6], i = T.findIndex(x => t < x), ujung = [-0.38, 0, 0.38]
      if (t > 1.15 && i >= 0) { const d = i ? T[i - 1] : 1.15, k = halus(d, T[i] - 0.05, t); a.raih('Kiri', [campur(i ? raih[i - 1] : 0.42, raih[i], k), 1.3 + 0.04 * k, 0.18]) }
      for (let j = 0; j < 3; j++) {
        const n = 'tc' + j, s = 1.1 * muncul(0.02, 0.22, t) * (1 - halus(2.72, 2.95, t))
        if (t < L || t >= T[j]) a.taruh(n, 'tusuk-cilok', { di: 'barangKiri', pos: [0, 0, 0.03 + 0.012 * j], rot: [0, 0, ujung[j]], skala: s })
        else { const k = (t - L) / (T[j] - L); a.taruh(n, 'tusuk-cilok', { pos: [campur(0.42, raih[j], k) + (X[j] - 0.42) * S(k * PI), 1.62 * (1 - k) + 1.33 * k + 4 * (0.72 + 0.12 * j) * k * (1 - k), 0.24 + 0.05 * j], rot: [0, 0, ujung[j] - 4 * PI * halus(0.08, 0.95, k)], skala: s }) }
      }
    } },
  },
  { // Pace Papua: ketukan 120 per menit
    menunggu: { lama: 4, ulang: true, kunci: [[0, P(2).menunggu]], tiap(a, t) { const b = abs(S(t * 2 * PI)), y = 0.5 * PI * t; a.tambah('kepala', { rot: [-0.14 + 0.22 * (1 - b), 0, 0.09 * S(y)] }); a.tambah('badan', { rot: [0, 0, 0.022 * S(y)], skala: [1, 1 - 0.012 * (1 - b), 1] })
      ;['not-tunggal', 'kunci-g', 'not-ganda', 'not-tunggal'].forEach((n, i) => { const k = (t / 4 * 1 + i / 4) % 1, x = [-0.4, 0.02, 0.4, -0.12][i]; a.taruh('nt' + i, n, { pos: [x * (0.6 + 0.6 * k) + 0.05 * S(k * 4 * PI + i), 1.62 + 0.62 * k, 0.05], rot: [0, 0, 0.18 * S(k * 4 * PI + i)], skala: 0.95 * muncul(0, 0.14, k) * (1 - halus(0.8, 1, k)) }) }) } },
    senang: tetap(P(2).senang, 0.25, 1.8, (a, t) => { const k = jendela(0.1, 1.65, t), w = S(t * 2 * PI * 2.5); a.tambah('badan', { rot: [0, 0.12 * k * w, -0.1 - 0.02 + 0.13 * k * w], pos: [0, 0.03 * k * abs(w), 0] }); a.tambah('kepala', { rot: [0, 0, 0.16 - 0.14 * k * w] }); a.tambah('lenganKanan', { rot: [0, 0, 0.18 * k * w] }); a.tambah('lenganKiri', { rot: [0, 0, 0.18 * k * w] }) }),
    sedih: { lama: 2.8, kunci: [[0, null], [0.4, P(2).sedih], [0.7, K.pElus], [1, P(2).sedih], [1.3, K.pElus], [2.4, K.pElus], [2.8, null]], tiap(a, t) { const tarik = jendela(1.2, 1.7, t), hembus = halus(1.65, 1.9, t) * (1 - halus(2.3, 2.7, t)); a.tambah('badan', { skala: [1 + 0.02 * tarik, 1 + 0.03 * tarik - 0.05 * hembus, 1 + 0.02 * tarik] }); a.tambah('kepala', { rot: [0.1 * hembus - 0.1 * tarik, 0, 0] }); const k = (t - 1.65) / 0.8; if (k > 0 && k < 1) a.taruh('hn', 'hembusan-napas', { pos: [0.08 + 0.2 * k, 1.08 + 0.05 * k, 0.4 + 0.2 * k], rot: [0, -0.6, 0], skala: (0.35 + 0.75 * k) * (1 - halus(0.65, 1, k)) }) } },
    takut: takut(P(2).takut, 1.6, (a, t) => gemetar(a, t)),
    khas: { lama: 3, kunci: [[0, null], [0.3, K.pTifa], [2.7, K.pTifa], [3, null]], tiap(a, t) {
      const s = muncul(0.05, 0.3, t) * (1 - halus(2.7, 2.92, t)), m = jendela(0.2, 2.75, t, 0.15), f = 4, u = (t - 0.4) * f, kiri = abs(S(u * PI / 2)), kanan = abs(C(u * PI / 2))
      lenting(a, t, [[0.55, 0.97, 0.18], [1.05, 1.47, 0.18], [1.55, 1.97, 0.18], [2.05, 2.55, 0.26]])
      a.taruh('tf', 'tifa', { di: 'badan', pos: [0.02, 0.62, 0.62], rot: [0.28, 0.3, 0.06], skala: s })
      a.raih('Kanan', campur3([-0.465, 0.5, 0.03], [-0.17, 0.95 + 0.2 * kanan, 0.46], m)); a.raih('Kiri', campur3([0.225, 0.835, 0.315], [0.19, 0.95 + 0.2 * kiri, 0.46], m)); a.tambah('kepala', { rot: [-0.05 + 0.08 * S(u * PI), 0, 0.1 * S(u * PI / 2) * m] })
      for (let i = 0; i < 8; i++) { const k = (t - 0.55 - i * 0.25) / 0.55; if (k <= 0 || k >= 1) continue; for (const x of [-1, 1]) a.taruh('gb' + x + i, 'gelombang-bunyi', { pos: [x * (0.34 + 0.6 * k), 1.12 + 0.35 * k, 0.55], rot: x > 0 ? [0, 0, 0.45] : [0, PI, 0.45], skala: (0.35 + 0.75 * k) * (1 - halus(0.6, 1, k)) }) }
    } },
  },
  { // Mbok Jamu
    menunggu: { lama: 5, ulang: true, kunci: [[0, null], [0.6, null], [1.1, P(3).menunggu], [4, P(3).menunggu], [4.6, null], [5, null]], wajah: [[0, 'netral'], [1, 'lirik-kanan'], [3.9, 'senang'], [4.6, 'netral']], tiap(a, t) { napas(a, t, 5); const m = jendela(1.1, 4, t); if (m > 0) { const q = (t - 1.1) * 2 * PI / 0.95, n = floor((t - 1.1) / 0.95), x = [-0.1, 0.06, -0.02][n % 3] * m; a.raih('Kanan', campur3([-0.592, 0.6, 0.15], [-0.46 + x, 0.86 - 0.055 * S(q), 0.28 + x * 0.6], halus(0.75, 1.15, t) * (1 - halus(4, 4.5, t)))); a.tambah('botol', { rot: [0, 0.05 * m * S(q), 0.03 * m * S(q + 1)] }) } } },
    senang: tetap(dg(P(3).senang, p => { p.gerak('bakul', {}); p.gerak('botol', {}) }), 0.25, 1.8, (a, t) => { lenting(a, t, [[0.2, 0.6, 0.12], [0.75, 1.15, 0.12]]); const k = jendela(0.15, 1.65, t), w = S(t * 2 * PI * 4); a.tambah('bakul', { rot: [0, 0, 0.13 * k * w], pos: [0, 0.03 * k, 0] }); a.tambah('botol', { rot: [0, 0, -0.1 * k * S(t * 2 * PI * 4 - 0.9)], pos: [0, 0.03 * k * abs(w), 0] }); a.tambah('lenganKanan', { rot: [0, 0, 0.1 * k * w] }); a.taruh('gg', 'garis-getar', { pos: [-0.86, 0.78 + 0.02 * w, 0.25], rot: [0, 0, 0.2], skala: 0.8 * k }) }),
    sedih: { lama: 2.4, kunci: [[0, null], [0.35, p => { p.wajah('sedih'); p.gerak('kepala', { rot: [0.12, 0, 0] }) }], [0.95, P(3).sedih, JATUH], [2.1, P(3).sedih], [2.4, null]], tiap: (a, t) => a.tambah('badan', { skala: [1, 1 - 0.03 * jendela(0.9, 2.2, t, 0.3), 1] }) },
    takut: takut(P(3).takut, 2, (a, t) => { gemetar(a, t, 0.7, 0.72, 1.35); if (t > 0.08) a.tutup('barangKiri'); const b = muncul(0.12, 0.38, t), s = max(0.12, b); if (t > 0.08) a.taruh('pt', 'payung-terbuka', { di: 'badan', pos: [0.1, 0.62 + 0.025 * S(t * 2 * PI * 0.5), 0.52], rot: [1.4 * halus(0.05, 0.3, t), 0, 0.02 * S(t * 2 * PI * 7.5)], skala: [s, 1, s] }) }),
    khas: { lama: 3, kunci: [[0, null], [0.4, K.mAngkat, LUWES], [2.6, K.mAngkat], [3, null]], tiap(a, t) {
      if (t > 0.15 && t < 2.8) a.tutup('botol'); lenting(a, t, [[1.75, 2.15, 0.16]]); const e = halus(0.15, 0.8, t) * (1 - halus(2.35, 2.8, t))
      if (t > 0.15 && t < 2.8) for (let i = 0; i < 7; i++) {
        const b = i < 6 ? i * PI / 3 + 0.35 : 0, q = i < 6 ? 0.1 : 0, asal = [-0.435 + C(b) * q, 0.575, 0.25 + S(b) * q], w = i / 7 * 2 * PI + 0.25 + t * 2.6, x = S(w) * 1.05, z = C(w) * 1.05, y = 0.85 - 0.3 * C(w) + 0.06 * S(t * 6 + i), pos = campur3(asal, [x, y, z], e); pos[1] += 0.55 * S(e * PI)
        a.taruh('bj' + i, 'botol-jamu-' + (i + 1), { pos, rot: [0, 0, -0.25 * S(w) * e] })
        for (const [n, s0] of [[0, 0.95], [1, 1.75]]) { const k = (t - s0 - i * 0.03) / 0.6; if (k > 0 && k < 1) a.taruh('pj' + n + i, 'percikan-jamu', { pos: [pos[0] + 0.03 * S(w), pos[1] + 0.17, pos[2]], rot: [0, i, -0.2 * S(w)], skala: [0.62 * muncul(0, 0.4, k) * (1 - halus(0.7, 1, k)) + 0.003, 0.75 * muncul(0, 0.35, k) * (1 - halus(0.6, 1, k)) + 0.003, 0.62 * muncul(0, 0.4, k) * (1 - halus(0.7, 1, k)) + 0.003] }) }
      }
    } },
  },
  { // Uni Padang
    menunggu: { lama: 4, ulang: true, kunci: [[0, P(4).menunggu]], wajah: [[0, 'netral'], [1.2, 'lirik-kiri'], [2.8, 'netral']], tiap(a, t) { const w = S(t * PI); napas(a, t, 4); a.tambah('badan', { rot: [0, 0, 0.03 * w] }); a.raih('Kiri', [0.52 + 0.06 * w, 0.68 + 0.03 * abs(w), 0.24]); a.taruh('us', 'ujung-selendang', { di: 'barangKiri', pos: [0, 0, 0.02], rot: [0.1, 0.4, 0.05 - 0.45 * S(t * PI - 0.7)] }) } },
    senang: tetap(dg(P(4).senang, p => { p.gerak('badan', {}); p.gerak('kepala', {}) }), 0.25, 2, (a, t) => { const k = jendela(0.15, 1.8, t), q = 0.5 + 0.5 * C((t - 0.3) * 2 * PI * 4); a.tambah('badan', { rot: [0, k * PI / 2 * S(halus(0.2, 1.8, t) * 2 * PI), 0] }); lenting(a, t, [[0.3, 0.7, 0.1], [0.8, 1.2, 0.1], [1.3, 1.7, 0.1]]); if (t > 0.2 && t < 1.7) { const x = 0.06 + 0.13 * (1 - q); a.raih('Kanan', [-x, 0.93, 0.44]); a.raih('Kiri', [x, 0.93, 0.44]) } a.tambah('kepala', { rot: [0, 0, 0.07 * S(t * 2 * PI * 2) * k] }) }),
    sedih: { lama: 2.8, kunci: [[0, null], [0.45, P(4).sedih], [0.8, K.uUsap], [1.15, P(4).sedih], [1.5, K.uUsap], [1.85, P(4).sedih], [2.4, P(4).sedih], [2.8, null]], tiap: (a, t) => { a.tambah('badan', { skala: [1, 1 - 0.025 * jendela(0.3, 2.6, t), 1], pos: [0, 0.006 * S(t * 2 * PI * 4) * jendela(0.6, 2.3, t), 0] }); a.taruh('us', 'ujung-selendang', { di: 'barangKiri', pos: [0, 0.05, 0.05], rot: [-0.1, 0.3, 0.12 * S(t * 9)], skala: 0.9 * muncul(0.1, 0.35, t) * (1 - halus(2.45, 2.7, t)) }) } },
    takut: takut(dg(P(4).takut, p => p.gerak('topi', {})), 1.6, (a, t) => { gemetar(a, t, 0.8, 0.62); const m = halus(0.1, 0.4, t), w = 0.17 * S((t - 0.4) * 2 * PI / 0.8); a.tambah('topi', { rot: [0, 0, m * w], pos: [-0.08 * m * w, 0.01, 0] }); if (t > 0.3) { a.raih('Kanan', [-0.42, 1.35 - 0.4 * w, 0.14]); a.raih('Kiri', [0.42, 1.35 + 0.4 * w, 0.14]) } }),
    khas: { lama: 3, kunci: [[0, null], [0.35, P(4).khas], [2.65, P(4).khas], [3, null]], tiap(a, t) { const m = jendela(0.2, 2.8, t, 0.25), w = S((t - 0.3) * 2 * PI / 1.2); a.tambah('badan', { rot: [0, 4 * PI * halus(0.25, 2.75, t), 0.04 * w * m], pos: [0, 0.03 * abs(w) * m, 0] }); if (t > 0.35 && t < 2.65) { a.raih('Kanan', [-0.6, 1.12 + 0.14 * w, 0.16]); a.raih('Kiri', [0.6, 1.12 - 0.14 * w, 0.16]) } for (const [x, s] of [[1, 'Kanan'], [-1, 'Kiri']]) { a.B['barang' + s].quaternion.copy(a.B['tangan' + s].getWorldQuaternion(new THREE.Quaternion()).invert().multiply(a.B.badan.getWorldQuaternion(new THREE.Quaternion()))); a.taruh('pr' + s, 'piring-tari', { di: 'barang' + s, pos: [0, 0.07, 0], rot: [0.3, 0, x * (0.12 + 0.22 * w * x)], skala: 1.1 * muncul(0.15, 0.4, t) * (1 - halus(2.6, 2.85, t)), ubah: g => g.rotateY(t * 14) }) } } },
  },
  { // Bang Ojek
    menunggu: { lama: 5, ulang: true, kunci: [[0, null], [0.6, null], [1, P(5).menunggu], [3.8, P(5).menunggu], [4.3, null], [5, null]], wajah: [[0, 'netral'], [0.9, 'lirik-kanan'], [3.9, 'netral']], tiap(a, t) { napas(a, t, 5); const m = jendela(1, 3.8, t); a.tambah('barangKanan', { rot: [0, 0, 0.22 * m * S((t - 1) * 2 * PI / 1.4)] }); a.tambah('kepala', { rot: [0.05 * m * S(t * 2 * PI / 1.4), 0, 0.05 * m * S((t - 1) * 2 * PI / 1.4)] }) } },
    senang: tetap(P(5).senang, 0.25, 1.8, (a, t) => { const k = jendela(0.15, 1.65, t); a.tambah('kepala', { rot: [0.17 * k * S(t * 2 * PI * 4), 0, 0] }); lenting(a, t, [[0.3, 0.7, 0.13], [0.9, 1.3, 0.13]]); a.tambah('lenganKanan', { rot: [0, 0, 0.12 * k * S(t * 2 * PI * 2)] }) }),
    sedih: { lama: 2.4, kunci: [[0, null], [0.35, p => { p.wajah('sedih'); p.gerak('kepala', { rot: [0.05, 0, 0] }) }], [0.95, P(5).sedih, JATUH], [2.1, P(5).sedih], [2.4, null]], tiap: (a, t) => a.tambah('badan', { skala: [1, 1 - 0.03 * jendela(0.9, 2.2, t, 0.3), 1] }) },
    takut: takut(P(5).takut, 1.6, (a, t) => { gemetar(a, t, 1.6, 0.56, 0.95); a.B.visor.visible = t > 0.04; a.tambah('visor', { rot: [-1.25 * (1 - pantul(halus(0.04, 0.34, t))), 0, 0] }) }),
    khas: { lama: 3, kunci: [[0, null], [0.12, null], [0.5, K.oNaik], [2.35, K.oNaik], [2.75, null], [3, null]], wajah: [[0, 'senang'], [2.8, 'netral']], tiap(a, t) {
      // Bang Ojek melompat, motor meluncur ke bawahnya, roda depan terangkat, turun, lalu motor pergi
      const s = muncul(0.02, 0.3, t) * (1 - halus(2.72, 2.95, t)), z = -2.6 * (1 - halus(0, 0.6, t)) + 0.12 * S(t * 2 * PI * 1.2) * jendela(1.1, 2.3, t), pergi = 2.6 * halus(2.38, 2.9, t)
      const w = 0.62 * halus(0.95, 1.3, t) * (1 - halus(2.05, 2.35, t)) + 0.05 * S(t * 15) * jendela(1.25, 2.1, t), r = 0.3375, XB = 0.75, getar = 0.006 * S(t * 60) * jendela(0.45, 2.7, t)
      const poros = new THREE.Vector3(0, r + getar, z - XB), q = E([-w, 0, 0]), dari = v => new THREE.Vector3(...v).applyQuaternion(q).add(poros)
      a.tutup('barangKanan'); if (t < 0.3 || t > 2.65) for (const o of a.B.barangKanan.children) o.visible = true
      a.taruh('mt', 'motor-ojek', { skala: s, ubah: g => { g.position.copy(dari([0, -r, XB])); g.position.z += pergi; g.quaternion.copy(q).multiply(E([0, -PI / 2, 0])) } })
      const naik = halus(0.25, 0.62, t) * (1 - halus(2.42, 2.78, t)), duduk = dari([0, 0.5, 0.42]), b = a.B.badan, y = b.position.y; b.position.set(0, y, 0).lerp(duduk, naik); b.position.y += lambung(0.12, 0.66, t, 0.95) + lambung(2.38, 2.82, t, 0.75); b.quaternion.slerp(q.clone().multiply(E([0.2 * jendela(0.8, 2.4, t), 0, 0])), naik)
    } },
  },
  { // Gek Penari
    menunggu: { lama: 5, ulang: true, kunci: [[0, P(6).menunggu]], wajah: [[0, 'lirik-kanan'], [1.4, 'nikmat'], [1.6, 'lirik-kiri'], [3.4, 'nikmat'], [3.6, 'lirik-kanan']], tiap(a, t) { napas(a, t, 5); a.tambah('barangKanan', { rot: [0.16 * S(t * 2 * PI * 1.6), 0, 0.2 * S(t * 2 * PI * 1.6)] }); a.tambah('tanganKanan', { rot: [0, 0.1 * S(t * 2 * PI * 1.6), 0] }); a.tambah('kepala', { rot: [0, 0.1 * S(t * 2 * PI / 5), 0.05 * S(t * 2 * PI / 2.5)], pos: [0.012 * S(t * 2 * PI / 2.5), 0, 0] }) } },
    senang: tetap(dg(P(6).senang, p => { p.gerak('badan', {}); p.gerak('kepala', {}) }), 0.25, 1.8, (a, t) => { const k = jendela(0.1, 1.65, t), w = S(t * 2 * PI * 1.9); a.tambah('badan', { rot: [0, 0.18 * k * w, 0.11 * k * w], pos: [0.04 * k * w, 0.03 * k * abs(w), 0] }); a.tambah('kepala', { rot: [0, 0, -0.15 * k * w] }); a.tambah('barangKanan', { rot: [0, 0, 0.2 * k * w] }) }),
    sedih: tetap(dg(P(6).sedih, p => p.raih('Kanan', [-0.05, 1.05, 0.46], { barang: [0.12, 0, -0.55] })), 0.45, 2.4, (a, t) => { const m = jendela(0.4, 2.1, t); a.tambah('badan', { skala: [1, 1 - 0.025 * m, 1], pos: [0, 0.006 * S(t * 2 * PI * 4) * m, 0] }); a.tambah('barangKanan', { rot: [0.05 * m * S(t * 6), 0, 0] }) }),
    takut: takut(P(6).takut, 1.6, (a, t) => { gemetar(a, t, 0.5, 0.6, 1.5); if (t > 0.06) { a.tutup('barangKanan'); const m = halus(0.2, 0.4, t), k = m * (0.5 - 0.5 * C((t - 0.4) * 2 * PI * 2.5)); a.raih('Kanan', campur3([-0.3, 1.02, 0.42], [-0.22, 0.86, 0.56], k)); a.taruh('kt', 'kipas-tertutup', { di: 'barangKanan', pos: [0, 0, 0.02], rot: [campur(0.1, 1.35, k), 0, 0], skala: 1.05 * muncul(0.06, 0.2, t) }) } }),
    khas: { lama: 3, kunci: [[0, null], [0.35, K.gPutar], [2.65, K.gPutar], [3, null]], tiap(a, t) { const m = jendela(0.2, 2.85, t, 0.3), y = 4 * PI * halus(0.2, 2.8, t); a.tambah('badan', { rot: [0, y, 0.05 * m], pos: [0, 0.05 * m, 0] }); a.tambah('barangKanan', { rot: [0, 0, 0.35 * S(t * 2 * PI * 1.2) * m] }); a.taruh('sm', 'selendang-melingkar', { pos: [0, 0.42 + 0.1 * S(t * 2 * PI / 1.3), 0], rot: [0.09 * S(t * 4), 2.4 + y * 1.5, 0.09 * C(t * 4)], skala: 1.05 * muncul(0.25, 0.65, t) * (1 - halus(2.55, 2.85, t)) }) } },
  },
  { // Bu Klotok
    menunggu: { lama: 4, ulang: true, kunci: [[0, P(7).menunggu]], wajah: [[0, 'netral'], [1.4, 'lirik-kiri'], [3, 'netral']], tiap(a, t) { napas(a, t, 4); const w = S(t * 2 * PI / 4); a.tambah('badan', { rot: [0, 0, 0.025 * w] }); a.tambah('kepala', { rot: [0, 0.12 * w, 0.03 * w] }) } },
    senang: tetap(dg(P(7).senang, p => p.gerak('badan', {})), 0.25, 1.8, (a, t) => { const k = jendela(0.2, 1.65, t), w = S(t * 2 * PI * 2.5); lenting(a, t, [[0.22, 0.6, 0.12], [0.76, 1.14, 0.12], [1.2, 1.55, 0.1]]); if (t > 0.25 && t < 1.5) a.raih('Kanan', [-0.66, 1 + 0.11 * w * k, 0.2]); a.tambah('kepala', { rot: [0, 0, 0.05 * w * k] }) }),
    sedih: { lama: 2.4, kunci: [[0, null], [0.35, p => { p.wajah('sedih'); p.gerak('kepala', { rot: [0.14, 0, 0] }) }], [0.95, P(7).sedih, JATUH], [2.1, P(7).sedih], [2.4, null]], tiap: (a, t) => a.tambah('badan', { skala: [1, 1 - 0.03 * jendela(0.9, 2.2, t, 0.3), 1] }) },
    takut: takut(P(7).takut, 1.6, (a, t) => { gemetar(a, t, 0.8, 0.74, 0.5); if (t > 0.05) { a.tutup('barangKanan'); const k = pantul(halus(0.05, 0.4, t)); a.taruh('dy', '=barangKanan', { pos: campur3([-0.5, 0.68, 0.24], [-0.78, 0.09, 0.62], k), rot: [0, 0.5 * k, PI / 2 * k] }) } }),
    khas: { lama: 3, kunci: [[0, null], [0.4, K.kDayung], [2.65, K.kDayung], [3, null]], tiap(a, t) {
      // perahu muncul di bawahnya, mendayung satu lingkaran, lalu menghilang
      const s = muncul(0.05, 0.4, t) * (1 - halus(2.7, 2.95, t)), w = 2 * PI * halus(0.4, 2.7, t), R = 0.55 * jendela(0.3, 2.8, t, 0.4), x = R * (C(w) - 1) + 0, z = R * S(w), g = 0.03 * S(t * 2 * PI * 1.3), q = E([g, -w, 0.03 * S(t * 2 * PI * 0.9)]), pusat = new THREE.Vector3(x, 0, z), d = (t - 0.4) * 2 * PI / 0.75
      a.taruh('ok', 'ombak-kecil', { pos: [x, 0, z], rot: [0, -PI / 2 - w, 0], skala: s }); a.taruh('ph', 'perahu-klotok', { skala: s, ubah: o => { o.position.copy(pusat).y += -0.02 + 0.02 * S(t * 2 * PI * 1.3); o.quaternion.copy(q).multiply(E([0, -PI / 2, 0])) } })
      const m = halus(0.05, 0.35, t) * (1 - halus(2.7, 2.95, t)), b = a.B.badan, di = new THREE.Vector3(0, 0.33, 0.36).applyQuaternion(q).add(pusat); b.position.lerp(di, m); b.position.y += lambung(0, 0.35, t, 0.2); b.quaternion.slerp(q, m)
      if (t > 0.4 && t < 2.65) { a.raih('Kanan', [-0.52, 0.74 + 0.09 * S(d), 0.32 + 0.14 * C(d)], { barang: [0.5 * C(d), 0, -0.4] }); a.raih('Kiri', [-0.05, 0.95 + 0.05 * S(d), 0.47]) } a.tambah('badan', { rot: [0.07 * C(d) * m, 0, 0] })
    } },
  },
  { // Mama Papeda
    menunggu: { lama: 4, ulang: true, kunci: [[0, dg(P(8).menunggu, p => { p.gerak('badan', {}); p.gerak('topi', {}) })]], wajah: [[0, 'netral'], [1, 'lirik-kanan'], [2.2, 'lirik-kiri'], [3.4, 'netral']], tiap(a, t) { const w = S(t * PI), l = S(t * PI - 0.6); a.tambah('badan', { rot: [0, 0, 0.05 * w] }); a.tambah('kepala', { rot: [0, 0, -0.04 * w] }); a.tambah('topi', { rot: [0, 0, 0.08 * l] }); a.raih('Kanan', [-0.272 - 0.05 * l, 1.685 - 0.03 * l, 0.178]); a.raih('Kiri', [0.6, 0.82 + 0.12 * w, 0.1]) } },
    senang: tetap(dg(P(8).senang, p => { p.gerak('badan', {}); p.gerak('kepala', {}); p.gerak('pisang', {}) }), 0.25, 1.8, (a, t) => { const k = jendela(0.1, 1.65, t), w = S(t * 2 * PI * 2); a.tambah('badan', { rot: [0, 0, 0.09 * k * w], pos: [0, 0.04 * k * abs(w), 0] }); a.tambah('kepala', { rot: [0, 0, -0.07 * k * w] }); a.tambah('pisang', { pos: [0, 0.15 * k * abs(C(t * 2 * PI * 2)), 0], rot: [0, 0.2 * k * w, 0.1 * k * w] }) }),
    sedih: tetap(P(8).sedih, 0.5, 2.4, (a, t) => { const m = jendela(0.4, 2.1, t); a.tambah('badan', { skala: [1, 1 - 0.03 * m, 1] }); a.tambah('topi', { rot: [0, 0, 0.02 * m * S(t * 5)] }) }),
    takut: takut(dg(P(8).takut, p => { p.gerak('badan', {}); p.gerak('topi', {}) }), 1.8, (a, t) => { gemetar(a, t, 0.6, 0.64, 0.7); const m = halus(0.05, 0.4, t), w = S((t - 0.4) * 2 * PI / 0.9), q = 0.26 * m * w; a.tambah('topi', { rot: [0, 0, q], pos: [-0.08 * q, 0.02 * abs(w), 0] }); a.tambah('badan', { rot: [0, 0, -0.3 * q] }); a.tambah('pisang', { rot: [0, 0, 0.12 * m * S((t - 0.4) * 2 * PI / 0.9 - 0.8)] }); if (t > 0.3) { a.raih('Kanan', [-0.29 - 0.28 * q, 1.7 - 0.3 * q, 0.17]); a.raih('Kiri', [0.42, 1.26 + 0.3 * q, 0.17]) } }),
    khas: { lama: 3, kunci: [[0, null], [0.55, null], [0.8, K.mmLepas, LUWES], [2.1, K.mmLepas], [2.35, null], [3, null]], wajah: [[0, 'senang'], [2.85, 'netral']], tiap(a, t) {
      // empat lompatan; bakul terlempar di lompatan kedua, melayang, lalu mendarat lagi di kepala
      const L = [[0.12, 0.48, 0.16], [0.6, 1, 0.28], [1.1, 1.5, 0.22], [1.6, 2, 0.22]]; lenting(a, t, L); const badan = L.reduce((s, [p, q, h]) => s + lambung(p, q, t, h), 0), A = 0.68, Z = 2.22, k = (t - A) / (Z - A), y = k > 0 && k < 1 ? 4 * 0.85 * k * (1 - k) : 0
      a.tambah('topi', { pos: [0, max(0, y - badan * (k > 0 && k < 1 ? 1 : 0)), 0], rot: [0, k > 0 && k < 1 ? 2 * PI * halus(0, 1, k) : 0, 0.12 * S(max(0, min(1, k)) * 2 * PI)] }); a.tambah('pisang', { pos: [0, lambung(0.85, 1.55, t, 0.14) + lambung(1.55, 2.3, t, 0.1) + lambung(2.34, 2.6, t, 0.06), 0] }); const j = jendela(2.2, 2.45, t, 0.1); a.tambah('badan', { skala: [1 + 0.06 * j, 1 - 0.1 * j, 1 + 0.06 * j] })
    } },
  },
  { // Bokem: selalu berteriak
    menunggu: { lama: 9, ulang: true, kunci: [[0, null], [0.5, null], [0.95, K.bIsap], [4.9, K.bIsap], [5.35, null], [5.6, null], [5.95, K.bEjek, LUWES], [8, K.bEjek], [8.4, null], [9, null]], wajah: [[0, 'netral'], [0.8, 'isap'], [5.1, 'netral'], [5.75, 'ejek'], [8.15, 'netral']], tiap(a, t) {
      napas(a, t, 9)
      // tiga sedotan panjang; es turun sedikit tiap sedotan lalu penuh lagi saat plastik diturunkan
      let hisap = 0, isi = 1; for (const s of [1.1, 2.35, 3.6]) { hisap += jendela(s, s + 1, t, 0.18); isi -= 0.13 * halus(s, s + 1, t) } isi += 0.39 * halus(4.95, 5.7, t)
      isiPlastik(a, isi, 0.03 * hisap * S(t * 2 * PI * 5)); a.tambah('kepala', { skala: [1 - 0.022 * hisap, 1 + 0.012 * hisap, 1], rot: [0.03 * hisap * S(t * 2 * PI * 2.5), 0, 0] })
      const m = jendela(5.9, 8.1, t, 0.2); if (m > 0.01) { a.taruh('ld', 'lidah', { di: 'kepala', pos: [0, 0.205, 0.335], rot: [0.12 * S(t * 2 * PI * 4), 0.32 * S(t * 2 * PI * 2), 0.2 * S(t * 2 * PI * 2)], skala: [max(1e-3, m), max(1e-3, m), max(1e-3, m * (1 + 0.12 * S(t * 2 * PI * 4)))] }); a.tambah('badan', { rot: [0, 0, 0.05 * m * S(t * 2 * PI)] }); a.tambah('kepala', { rot: [0, 0, 0.07 * m * S(t * 2 * PI * 2)] }); a.raih('Kiri', [campur(0.465, 0.54, m) + 0.035 * m * S(t * 2 * PI * 4), campur(0.52, 1.16, m) + 0.05 * m * C(t * 2 * PI * 4), campur(0.03, 0.16, m)]) }
    } },
    senang: tetap(P(9).senang, 0.25, 2.3, (a, t) => {
      // tiga lompatan, tiap lompatan satu putaran penuh; es tertinggal ke atas saat jatuh dan ke bawah saat naik
      const L = [[0.25, 0.75, 0.3], [0.87, 1.37, 0.34], [1.49, 1.99, 0.3]]; lenting(a, t, L); let putar = 0, laju = 0
      for (const [p, q] of L) { putar += 2 * PI * halus(p - 0.02, q + 0.02, t); if (t > p && t < q) laju = C((t - p) / (q - p) * PI) } const mendarat = L.reduce((s, [, q]) => s + jendela(q - 0.01, q + 0.13, t, 0.06), 0)
      a.tambah('badan', { rot: [0, putar, 0] }); const m = jendela(0.1, 2.2, t); a.raih('Kanan', [-0.53, campur(0.82, 1.06, m) - 0.17 * m * laju - 0.1 * mendarat, 0.24]); a.tambah('barangKanan', { pos: [0, -0.02 * laju, 0], rot: [0.35 * laju, 0, 0.3 * m * S(t * 2 * PI * 1.6)] }); isiPlastik(a, 1, -0.18 * laju - 0.2 * mendarat); a.raih('Kiri', [0.5, campur(0.6, 1.2, m) + 0.1 * m * laju, 0.14])
    }),
    sedih: { lama: 3, kunci: [[0, null], [0.35, P(9).sedih, LUWES], [2.65, P(9).sedih], [3, null]], wajah: [[0, 'sedih'], [0.3, 'nangis'], [2.75, 'sedih'], [2.95, 'netral']], tiap(a, t) {
      const m = jendela(0.4, 2.6, t, 0.22), r = S(t * 2 * PI * 7), q = S(t * 2 * PI * 1.6); a.tambah('kepala', { rot: [0.035 * m * r, 0, 0.07 * m * q], skala: [1, 1 + 0.02 * m * r, 1] }); a.tambah('badan', { skala: [1, 1 + 0.018 * m * r, 1] })
      for (const s of [-1, 1]) { const y0 = 1.44
        if (m > 0.02) a.taruh('pc' + s, 'pancuran-air', { pos: [s * 0.13, y0, 0.2], rot: [0, s < 0 ? PI : 0, 0], skala: [m * (1 + 0.05 * S(t * 31)), max(1e-3, m * (1 + 0.03 * S(t * 37 + s))), s < 0 ? -m : m].map((v, i) => i === 2 ? abs(v) : v) })
        for (let j = 0; j < 6; j++) { const u = (t * 1.7 + j / 6 + (s > 0 ? 0.08 : 0)) % 1, w = 0.72 + 0.09 * (j % 3); if (t < 0.5 || t > 2.62) break; a.taruh('ta' + s + j, 'tetes-air', { pos: [s * (0.15 + w * u), max(0.04, y0 + 1.42 * u - 2.8 * u * u), 0.2 + 0.05 * (j % 3)], rot: [0, 0, s * (0.7 + 1.9 * u)], skala: 1.05 * muncul(0, 0.12, u) * (1 - halus(0.93, 1, u)) }) }
        const g = halus(0.8, 2.3, t) * (1 - halus(2.65, 2.95, t)); if (g > 0.01) a.taruh('gn' + s, 'genangan-air', { pos: [s * 0.72, 0, 0.3], rot: [0, s < 0 ? PI : 0, 0], skala: 1.1 * g }) }
    } },
    takut: takut(P(9).takut, 1.8, (a, t) => {
      gemetar(a, t, 0.8, 0.62, 0.62); const m = halus(0.2, 0.4, t), r = S(t * 2 * PI * 9); a.tambah('kepala', { rot: [0.025 * m * r, 0, 0], skala: [1, 1 + 0.02 * m * r, 1] }); a.tambah('barangKanan', { rot: [0.12 * m * r, 0, 0.1 * m * S(t * 2 * PI * 11)] }); gelombang(a, t, 0.3, 99, { umur: 0.9, jeda: 0.3, jauh: 0.5, besar: 1.05 })
      // satu tetes di mata kanannya: menggantung, lalu meluncur di pipi
      const u = ((t - 0.4) % 1.8 + 1.8) % 1.8; if (t > 0.4) { const j = halus(0.75, 1.55, u); a.taruh('tm', 'tetes-air', { di: 'kepala', pos: [-0.155 - 0.05 * j, 0.33 - 0.21 * j, 0.325 - 0.045 * j], rot: [0, -0.45, 0], skala: 1.15 * muncul(0, 0.4, u) * (1 - halus(1.55, 1.75, u)) }) }
    }),
    khas: { lama: 3, kunci: [[0, null], [0.25, K.bIsap], [0.8, K.bPenuh], [0.95, K.bPenuh], [1.12, K.bAncang], [1.22, P(9).khas, LUWES], [2.4, P(9).khas], [2.6, K.bBangga, LUWES], [2.82, K.bBangga], [3, null]], wajah: [[0, 'netral'], [0.2, 'isap'], [0.72, 'kembung'], [1.16, 'teriak'], [2.46, 'senang'], [2.94, 'netral']], tiap(a, t) {
      // es disedot sampai habis, pipi penuh, lalu teriakan: cincin suara, badan bergetar, topi terlempar dan jatuh lagi di kepala
      const isi = 1 - 0.99 * halus(0.25, 0.85, t) + 0.99 * muncul(2.62, 2.85, t); isiPlastik(a, isi); a.tambah('kepala', { rot: [0.04 * jendela(0.25, 0.85, t) * S(t * 2 * PI * 5), 0, 0] })
      const m = jendela(1.18, 2.4, t, 0.08), r = S(t * 2 * PI * 13); a.tambah('badan', { pos: [0.012 * m * r, 0, 0], skala: [1, 1 + 0.015 * m * S(t * 2 * PI * 17), 1] }); a.tambah('kepala', { skala: [1 + 0.02 * m * r, 1 + 0.03 * m * S(t * 2 * PI * 11), 1] })
      gelombang(a, t, 1.18, 2.2, { umur: 0.8, jeda: 0.2, jauh: 1, besar: 1.75 })
      const k = (t - 1.18) / 1.3; if (k > 0 && k < 1) a.tambah('topi', { pos: [0.12 * S(k * PI), 4 * 0.85 * k * (1 - k), -0.1 * S(k * PI)], rot: [0.5 * S(k * 2 * PI), 4 * PI * halus(0, 1, k), 0.35 * S(k * 3 * PI)] }); const j = jendela(2.46, 2.66, t, 0.08); a.tambah('kepala', { skala: [1 + 0.05 * j, 1 - 0.07 * j, 1 + 0.05 * j] })
      const g = floor(t * 12) % 2; if (m > 0.05) for (const s of [-1, 1]) a.taruh('gk' + s, 'garis-getar', { pos: [s * (0.66 + 0.03 * g), 0.3, 0.15], rot: [0, s > 0 ? PI : 0, 0], skala: 1.2 * m })
    } },
  },
]

// Duel: badan condong ke lawan, dua kepalan memukul bergantian, kaki menghentak, dan uap keluar dari kepala. Berulang sampai duel selesai; tiap karakter punya tempo sendiri.
const ngotot = tempo => {
  const lama = 1.2 / tempo, F = lama / 2, pose = p => { p.wajah('ngotot'); p.gerak('badan', { rot: [0.15, 0, 0] }); p.gerak('kepala', { rot: [-0.06, 0, 0], pos: [0, 0, 0.03] }); p.raih('Kanan', [-0.4, 0.92, 0.44]); p.raih('Kiri', [0.4, 0.68, 0.44]) }
  return { lama: 0.3 + lama * 2, dari: 0.3, ulang: true, kunci: [[0, null], [0.3, pose, LUWES]], tiap(a, t) {
    const w = t - 0.3, k = halus(0.05, 0.3, t), q = ((w % F) + F) % F / F, sisi = Math.floor(w / F) % 2 ? 1 : -1, hentak = q < 0.45 ? S(q / 0.45 * PI) : 0, x = C(w / lama * 2 * PI)
    a.raih('Kanan', [-0.4, 0.8 + 0.14 * k * x, 0.44 + 0.08 * k * x]); a.raih('Kiri', [0.4, 0.8 - 0.14 * k * x, 0.44 - 0.08 * k * x])
    a.tambah('badan', { pos: [0, 0.055 * k * hentak, 0], rot: [0.05 * k * hentak, 0, 0.055 * k * sisi * hentak], skala: [1 + 0.03 * k * (1 - hentak), 1 - 0.045 * k * (1 - hentak), 1 + 0.03 * k * (1 - hentak)] })
    a.tambah('kepala', { rot: [0.05 * k * S(w / F * 2 * PI), 0.035 * k * S(t * 2 * PI * 9), 0] })
    for (const [i, s] of [-1, 1].entries()) { const u = ((w / lama + i * 0.5) % 1 + 1) % 1; a.taruh('uap' + i, 'hembusan-napas', { pos: [s * (0.44 + 0.2 * u), 1.36 + 0.28 * u, 0], rot: [0, s < 0 ? PI : 0, 0.5 * s], skala: 1.15 * k * muncul(0, 0.25, u) * (1 - halus(0.65, 1, u)) }) }
  } }
}
GERAK.forEach((g, i) => { g.ngotot = ngotot([1, 1.15, 0.9, 1.05, 1.1, 1.2, 1.1, 0.95, 0.9, 1.25][i]) })

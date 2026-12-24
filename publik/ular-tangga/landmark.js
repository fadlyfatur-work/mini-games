// Sepuluh landmark daerah, dibentuk mengikuti bangunan, perahu, alat musik, dan hewan aslinya.
// Satuan bebas: papan menskalakan tiap landmark agar masuk wadahnya. Depan = +Z.
import * as THREE from 'three'
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js'
import { Bentuk, V, acak, halus } from './bentuk.js'

const PI = Math.PI, campur = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t)))
const kanvas = (w, h, gambar) => { const c = document.createElement('canvas'); c.width = w; c.height = h; gambar(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }

function alat(g, { vinyl, tubeGeo, curveSamples }) {
  const bahan = new Map(), mat = (col, o = {}) => { const k = col + JSON.stringify(o); if (!bahan.has(k)) bahan.set(k, vinyl(col, { clearcoat: 0.2, roughness: 0.55, ...o })); return bahan.get(k) }
  const titik = vinyl('#FFFFFF', { clearcoat: 0.12, roughness: 0.62, vertexColors: true })
  const put = (geo, col, pos = [0, 0, 0], { rot, scl, garis } = {}) => {
    const m = new THREE.Mesh(geo, col.isMaterial ? col : mat(col)); m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scl) m.scale.set(...scl)
    m.castShadow = m.receiveShadow = true; if (garis === 0) m.userData.tanpaGaris = true; else if (garis) m.userData.garisMaks = garis
    g.add(m); return m
  }
  const kotak = (w, h, d, r = 0.012) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
  const batang = (a, b, r, r2 = r, seg = 14) => { const A = V(...a), d = V(...b).sub(A), G = new THREE.CylinderGeometry(r2, r, d.length(), seg); G.translate(0, d.length() / 2, 0); G.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); G.translate(...a); return G }
  const putar = (pts, seg = 48, licin = true) => new THREE.LatheGeometry(licin ? new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(pts.length * 8).map(v => new THREE.Vector2(Math.max(0, v.x), v.y)) : pts.map(([x, y]) => new THREE.Vector2(x, y)), seg)
  return {
    put, mat, kotak, batang, putar,
    bentuk: (B, o) => put(B.geo(), titik, [0, 0, 0], o),
    box: (w, h, d, pos, col, r, o) => put(kotak(w, h, d, r), col, pos, o),
    tiang: (a, b, r, col, r2, o) => put(batang(a, b, r, r2), col, [0, 0, 0], o),
    bola: (r, pos, col, scl, o) => put(new THREE.SphereGeometry(r, 28, 18), col, pos, { scl, ...o }),
    lathe: (pts, col, pos, o = {}) => put(putar(pts, o.seg, o.licin), col, pos, o),
    selang: (pts, col, { n = 48, rs = 20, uLen, ...o } = {}) => put(tubeGeo(curveSamples(pts, n), { RS: rs, CAP: 6, upFrames: true, ...(uLen ? { uLen: () => uLen } : {}) }), col, [0, 0, 0], o),
  }
}
const cincinPersegi = (w, d, y) => [[-w, d], [w, d], [w, -d], [-w, -d], [-w, d]].map(([x, z]) => V(x, y, z)).reverse()   // berlawanan arah jarum jam dari atas

// ---------- Danau Toba: kaldera bertebing, Pulau Samosir di tengah, Pusuk Buhit, rumah bolon di tepi ----------
function toba(k) {
  const nr = 34, na = 110, AIR = 0.12, P = []
  const tinggi = (x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x), depan = halus(0.05, 0.75, z / Math.max(r, 1e-6))
    const punggung = 0.75 + 0.18 * Math.sin(a * 7 + 0.6) + 0.12 * Math.sin(a * 13 + 2) + 0.07 * Math.sin(a * 23)
    let h = 0.06 + halus(0.68, 0.84, r + 0.025 * Math.sin(a * 9)) * (0.47 - 0.36 * depan) * punggung * (1 - 0.8 * halus(0.86, 1, r)) + 0.05 * halus(0.68, 0.74, r)
    h = Math.max(h, 0.62 * Math.exp(-((x + 0.7) ** 2 + (z + 0.12) ** 2) / 0.022))                       // Pusuk Buhit
    const c = Math.cos(0.5), s = Math.sin(0.5), u = (x - 0.04) * c + (z + 0.06) * s, v = -(x - 0.04) * s + (z + 0.06) * c
    const e = Math.hypot(u / 0.47, v / 0.27) + 0.05 * Math.sin(Math.atan2(v, u) * 5)
    return Math.max(h, 0.06 + 0.1 * halus(1.05, 0.88, e) + 0.17 * halus(0.8, 0.35, Math.hypot((u + 0.05) / 0.45, (v + 0.06) / 0.24)) * (0.85 + 0.15 * Math.sin(u * 22)))   // Samosir
  }
  for (let i = 0; i <= nr; i++) { const r = Math.pow(i / nr, 0.85); P.push(Array.from({ length: na + 1 }, (_, j) => { const a = -(j % na) / na * 2 * PI, x = Math.cos(a) * r, z = Math.sin(a) * r; return V(x, tinggi(x, z), z) })) }
  P.push(P[nr].map(p => V(p.x * 0.985, 0, p.z * 0.985))); P.push(P[nr].map(() => V(0, 0, 0)))
  const B = new Bentuk().kisi(P, (i, j) => {
    const p = P[Math.min(i, nr)][j], q = P[Math.max(0, Math.min(i, nr) - 1)][j], curam = Math.abs(p.y - q.y) / Math.max(0.01, p.distanceTo(q))
    if (i > nr) return new THREE.Color('#7A5B3A')
    if (p.y < AIR + 0.018) return new THREE.Color('#E3CF95')
    return campur('#86C455', '#3F8B3E', (p.y - 0.16) / 0.26).lerp(new THREE.Color('#A98B5C'), 0.75 * halus(0.72, 0.92, curam))
  }, { balik: true })
  k.bentuk(B, { garis: 0.02 })
  k.put(new THREE.CircleGeometry(0.8, 72), k.mat('#38A3DB', { roughness: 0.25, clearcoat: 0.9 }), [0, AIR, 0], { rot: [-PI / 2, 0, 0], garis: 0 })
  for (const [x, z, s] of [[0.24, -0.1, 1], [0.32, -0.02, 0.8], [-0.28, 0.02, 0.9], [-0.2, -0.16, 0.8], [0.75, -0.3, 1.1], [0.6, -0.56, 1.1], [0.2, -0.82, 1.2], [-0.35, -0.75, 1.1], [0.85, 0.12, 0.9], [-0.82, 0.3, 0.9]])
    k.lathe([[0.055, 0], [0.042, 0.06], [0.044, 0.06], [0.026, 0.12], [0.03, 0.12], [0, 0.2]].map(([a, b]) => [a * s, b * s]), '#2F6F38', [x, tinggi(x, z) - 0.01, z], { licin: false, seg: 10, garis: 0.009 })
  // rumah bolon di Samosir, atapnya melengkung dan condong ke depan
  const y0 = tinggi(0.05, 0.13)
  for (const x of [-0.07, 0.07]) for (const z of [0.08, 0.2]) k.tiang([0.03 + x, y0 - 0.05, z], [0.03 + x, y0 + 0.07, z], 0.012, '#5A3B22', 0.012, { garis: 0.006 })
  k.box(0.2, 0.09, 0.18, [0.03, y0 + 0.1, 0.14], '#A8382A', 0.01, { garis: 0.009 }); k.box(0.21, 0.018, 0.19, [0.03, y0 + 0.075, 0.14], '#F2EBDD', 0.006, { garis: 0 })
  const A = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * 2 - 1, z = 0.14 + t * 0.2, yb = y0 + 0.13 + 0.06 * t * t, yp = y0 + 0.24 + 0.14 * Math.pow(Math.abs(t), 1.8), w = 0.135 - 0.02 * t * t; A.push([V(0.03 + w, yb, z), V(0.03 + w * 0.42, yb + (yp - yb) * 0.45, z), V(0.03, yp, z), V(0.03 - w * 0.42, yb + (yp - yb) * 0.45, z), V(0.03 - w, yb, z), V(0.03 + w, yb, z)]) }
  k.bentuk(tutup(new Bentuk().kisi(A, '#4A3628', { licin: false }), A, '#C8472F'), { garis: 0.012 })
  // solu (perahu) di danau
  k.bola(0.1, [0.16, AIR + 0.014, 0.52], '#B5532F', [1, 0.3, 0.34], { garis: 0.01 }); k.bola(0.08, [0.16, AIR + 0.032, 0.52], '#5A3B22', [1, 0.16, 0.26], { garis: 0 })
  k.tiang([0.1, AIR + 0.03, 0.52], [0.1, AIR + 0.2, 0.52], 0.006, '#5A3B22', 0.006, { garis: 0.004 }); k.box(0.09, 0.03, 0.008, [0.148, AIR + 0.185, 0.52], '#D8332B', 0.003, { garis: 0.005 }); k.box(0.09, 0.03, 0.008, [0.148, AIR + 0.155, 0.52], '#FFFFFF', 0.003, { garis: 0.005 })
}
// tutup kedua ujung kisi memanjang (irisan tertutup) dengan bidang rata
function tutup(B, P, col, terbalik = false) {
  for (const [r, balik] of [[P[0], true], [P.at(-1), false]]) { const c = r.slice(0, -1).reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / (r.length - 1)); B.kisi([r, r.map(() => c)], col, { licin: false, balik: balik !== terbalik }) }
  return B
}

// ---------- Rumah Gadang: badan melebar ke atas, dinding berukir, atap ijuk bertingkat dengan gonjong runcing ----------
let UKIR = null
const ukiran = () => UKIR ??= kanvas(1024, 256, (g, w, h) => {
  g.fillStyle = '#7E2A1E'; g.fillRect(0, 0, w, h)
  const pita = (y, t) => { g.fillStyle = '#D9A132'; g.fillRect(0, y, w, t); g.fillStyle = '#2B1B14'; for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, y + t - 3); g.lineTo(x + 12, y + 3); g.lineTo(x + 24, y + t - 3); g.fill() } }
  pita(0, 26); pita(h - 26, 26)
  const n = 9, s = w / n
  for (let i = 0; i < n; i++) {
    const x = i * s
    g.fillStyle = '#B5432C'; g.fillRect(x + 6, 32, s - 12, h - 64)
    g.strokeStyle = '#E8BE55'; g.lineWidth = 5; g.strokeRect(x + 9, 35, s - 18, h - 70)
    if (i % 2) { g.fillStyle = '#2B1B14'; g.fillRect(x + 28, 56, s - 56, h - 112); g.fillStyle = '#3F7A4A'; g.fillRect(x + 20, 56, 12, h - 112); g.fillRect(x + s - 32, 56, 12, h - 112); g.strokeStyle = '#F0D28A'; g.lineWidth = 4; g.strokeRect(x + 28, 56, s - 56, h - 112) }
    else for (const y of [78, 128, 178]) for (const [r, c] of [[25, '#F0CB6A'], [18, '#3F7A4A'], [11, '#F0CB6A'], [5, '#7E2A1E']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x + s / 2 - r * 1.35, y); g.lineTo(x + s / 2, y - r); g.lineTo(x + s / 2 + r * 1.35, y); g.lineTo(x + s / 2, y + r); g.fill() }
  }
})
function atapGonjong(k, { L, D, ye, ym, yu, pos = [0, 0, 0], rot = 0, dari = -1 }) {
  const P = [], n = 44
  for (let i = 0; i <= n; i++) {
    const u = dari + (1 - dari) * i / n, q = Math.abs(u), naik = Math.pow(q, 2.7), r = ym + (yu - ym) * naik
    const susut = q < 0.62 ? 1 : 0.03 + 0.97 * Math.pow(Math.cos((q - 0.62) / 0.38 * PI / 2), 1.25), e = Math.min(r - 0.012, ye + (r - ye) * (0.1 * q * q + 0.9 * Math.pow(halus(0.62, 1, q), 1.2))), d = D * susut, x = u * L, c = r - e
    P.push([V(x, e, d), V(x, e + c * 0.2, d * 0.72), V(x, e + c * 0.52, d * 0.38), V(x, r - c * 0.06, d * 0.08), V(x, r, 0), V(x, r - c * 0.06, -d * 0.08), V(x, e + c * 0.52, -d * 0.38), V(x, e + c * 0.2, -d * 0.72), V(x, e, -d), V(x, e - 0.02 * susut, 0), V(x, e, d)])
  }
  const B = new Bentuk().kisi(P, (i, j) => campur('#4A382C', '#2F231C', 0.5 + 0.5 * Math.sin(i * 2.4)).lerp(new THREE.Color('#6A5340'), j === 4 ? 0.7 : 0), { balik: true }); tutup(B, P, '#7E2A1E', true)
  const m = k.bentuk(B, { garis: 0.014 }); m.position.set(...pos); m.rotation.y = rot
  for (const s of dari < -0.5 ? [-1, 1] : [1]) { const p = V(s * L, yu, 0).applyAxisAngle(V(0, 1, 0), rot); k.tiang([p.x + pos[0], p.y + pos[1] - 0.03, p.z + pos[2]], [p.x + pos[0] + s * 0.02 * Math.cos(rot), p.y + pos[1] + 0.08, p.z + pos[2] - s * 0.02 * Math.sin(rot)], 0.016, '#E2C07A', 0.003, { garis: 0.007 }) }
}
function badanMiring(k, w0, d0, w1, d1, h, pos, material) {
  const G = new THREE.BoxGeometry(1, 1, 1), p = G.attributes.position
  for (let i = 0; i < p.count; i++) { const atas = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (atas ? w1 : w0), p.getY(i) * h + h / 2, p.getZ(i) * (atas ? d1 : d0)) }
  G.computeVertexNormals(); return k.put(G, material, pos, { garis: 0.012 })
}
function gadang(k) {
  for (let i = 0; i < 7; i++) for (const z of [-0.16, 0, 0.16]) { const x = -0.51 + i * 0.17; k.tiang([x, 0.02, z], [x * 1.02, 0.2, z], 0.018, '#6B4526', 0.018, { garis: 0.007 }); k.lathe([[0.034, 0], [0.024, 0.03], [0, 0.03]], '#A79F92', [x, 0, z], { licin: false, seg: 10, garis: 0 }) }
  k.box(1.14, 0.035, 0.42, [0, 0.19, 0], '#5A3823', 0.01)
  const U = k.mat('#FFFFFF', { map: ukiran() })
  badanMiring(k, 1.08, 0.38, 1.24, 0.44, 0.27, [0, 0.2, 0], U)
  atapGonjong(k, { L: 0.86, D: 0.31, ye: 0.45, ym: 0.62, yu: 1.12 })
  atapGonjong(k, { L: 0.54, D: 0.23, ye: 0.6, ym: 0.78, yu: 1.3 })
  // serambi depan dengan gonjongnya sendiri dan tangga batu
  for (const x of [-0.13, 0.13]) for (const z of [0.24, 0.42]) k.tiang([x, 0.0, z], [x, 0.47, z], 0.018, '#8E3A26', 0.018, { garis: 0.007 })
  k.box(0.32, 0.03, 0.24, [0, 0.19, 0.33], '#5A3823', 0.008)
  badanMiring(k, 0.3, 0.06, 0.32, 0.06, 0.1, [0, 0.2, 0.42], U).scale.set(1, 0.7, 1)
  k.box(0.13, 0.2, 0.02, [0, 0.31, 0.215], '#2B1B14', 0.006, { garis: 0 })
  atapGonjong(k, { L: 0.42, D: 0.21, ye: 0.44, ym: 0.56, yu: 0.86, pos: [0, 0, 0.12], rot: -PI / 2, dari: -0.1 })
  for (let i = 0; i < 4; i++) k.box(0.18, 0.05 * (4 - i), 0.05, [0, 0.025 * (4 - i), 0.47 + i * 0.045], '#B8AF9F', 0.006, { garis: 0.007 })
}

// ---------- Monas: lapangan, cawan persegi yang melebar, tugu lancip, pelataran puncak, lidah api emas ----------
function lepasPersegi(k, prof, col, o) {   // prof: [setengah lebar, y]; empat sisi licin ke atas, sudut tajam
  const c = new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(prof.length * 6), B = new Bentuk()
  for (let s = 0; s < 4; s++) B.kisi(c.map(p => [-1, 1].map(t => V(t * p.x, p.y, p.x).applyAxisAngle(V(0, 1, 0), s * PI / 2))), col)
  for (const [p, balik] of [[c[0], true], [c.at(-1), false]]) { const r = cincinPersegi(p.x, p.x, p.y); B.kisi([r.map(() => V(0, p.y, 0)), r], col, { licin: false, balik: !balik }) }
  return k.bentuk(B, o)
}
function monas(k) {
  k.box(1.0, 0.05, 1.0, [0, 0.025, 0], '#7FBF5A', 0.02)
  k.box(1.004, 0.012, 0.2, [0, 0.05, 0], '#E9DFC8', 0.004, { garis: 0 }); k.box(0.2, 0.012, 1.004, [0, 0.0505, 0], '#E9DFC8', 0.004, { garis: 0 })
  k.box(0.66, 0.05, 0.66, [0, 0.07, 0], '#D8CFBE', 0.01); k.box(0.52, 0.05, 0.52, [0, 0.11, 0], '#E9E3D6', 0.01)
  const PUTIH = '#F7F4EC'
  lepasPersegi(k, [[0.11, 0.12], [0.115, 0.17], [0.15, 0.23], [0.23, 0.285], [0.3, 0.31]], PUTIH, { garis: 0.014 })
  k.box(0.62, 0.05, 0.62, [0, 0.33, 0], PUTIH, 0.008, { garis: 0.014 })
  k.box(0.56, 0.012, 0.56, [0, 0.358, 0], '#CFC6B4', 0.004, { garis: 0 })
  lepasPersegi(k, [[0.17, 0.355], [0.125, 0.4], [0.098, 0.5], [0.082, 0.7], [0.07, 1.0], [0.062, 1.24]], PUTIH, { garis: 0.014 })
  lepasPersegi(k, [[0.062, 1.23], [0.085, 1.255], [0.115, 1.27], [0.115, 1.31]], PUTIH, { garis: 0.012 })
  k.box(0.17, 0.03, 0.17, [0, 1.32, 0], '#C98A2B', 0.008, { garis: 0.008 })
  // lidah api: kuncup berlekuk yang terpilin
  const P = [], pr = [[0.05, 0], [0.1, 0.05], [0.118, 0.11], [0.1, 0.19], [0.06, 0.27], [0.025, 0.33], [0.002, 0.37]], c = new THREE.SplineCurve(pr.map(p => new THREE.Vector2(...p))).getPoints(30)
  for (const p of c) P.push(Array.from({ length: 41 }, (_, j) => { const a = -(j % 40) / 40 * 2 * PI, r = p.x * (1 + 0.13 * Math.sin(6 * a + p.y * 16)); return V(Math.cos(a) * r + 0.03 * p.y, 1.33 + p.y, Math.sin(a) * r) }))
  k.bentuk(new Bentuk().kisi(P, (i, j) => campur('#E79A1C', '#FFD85A', i / 30)), { garis: 0.014 })
  for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) k.bola(0.055, [x, 0.09, z], '#3F8B3E', [1, 0.9, 1], { garis: 0.012 })
}

// ---------- Angklung: rangka bambu tipis, tiga tabung dengan lidah terbelah, tabung dasar, ikatan rotan ----------
function angklung(k) {
  const BAMBU = '#E4BE68', TUA = '#B98A3E', ROTAN = '#7A4A26', ikat = (x, y, r = 0.034) => k.lathe([[r * 0.8, -0.022], [r, -0.016], [r, 0.016], [r * 0.8, 0.022]], ROTAN, [x, y, 0], { licin: false, seg: 14, garis: 0.006 })
  const lebar = 1.16
  k.put(k.batang([-lebar / 2, 0.085, 0], [lebar / 2, 0.085, 0], 0.07, 0.07, 28), TUA)
  for (const x of [-0.58, -0.17, 0.17, 0.58]) k.put(new THREE.TorusGeometry(0.071, 0.009, 8, 28), '#8F6420', [x * 0.97, 0.085, 0], { rot: [0, PI / 2, 0], garis: 0 })
  const TIANG = [[-0.53, 1.34], [-0.17, 1.3], [0.15, 1.27], [0.42, 0.92], [0.54, 0.92]]
  for (const [x, h] of TIANG) k.tiang([x, 0.1, 0], [x, h, 0], 0.021, BAMBU, 0.019, { garis: 0.009 })
  k.tiang([-0.58, 0.72, 0], [0.59, 0.72, 0], 0.018, BAMBU, 0.018, { garis: 0.008 }); k.tiang([-0.58, 1.2, 0], [0.2, 1.2, 0], 0.018, BAMBU, 0.018, { garis: 0.008 })
  for (const [x, h] of TIANG) { ikat(x, 0.72); if (h > 1.2) ikat(x, 1.2); ikat(x, 0.17, 0.036) }
  for (const [x, r, h] of [[-0.35, 0.115, 1.0], [-0.01, 0.1, 0.82], [0.285, 0.085, 0.62]]) {
    const y0 = 0.2, t = h * 0.46
    k.lathe([[0, y0], [r * 0.85, y0], [r, y0 + 0.02], [r, y0 + t - 0.01], [r * 0.93, y0 + t], [0, y0 + t]], BAMBU, [x, 0, 0], { licin: false, seg: 36, garis: 0.013 })
    for (const y of [y0 + 0.05, y0 + t * 0.72]) k.put(new THREE.TorusGeometry(r, 0.008, 8, 36), '#9A6E28', [x, y, 0], { rot: [PI / 2, 0, 0], garis: 0 })
    // lidah: setengah tabung terbuka ke depan, ujungnya membulat
    const s = new THREE.Shape(), ri = r * 0.76; s.absarc(0, 0, r, PI, 2 * PI, false); s.absarc(0, 0, ri, 2 * PI, PI, true)
    const G = new THREE.ExtrudeGeometry(s, { depth: h - t, bevelEnabled: false, curveSegments: 24 }); G.rotateX(-PI / 2); const p = G.attributes.position
    for (let i = 0; i < p.count; i++) { const f = p.getY(i) / (h - t), w = p.getX(i) / r; if (f > 0.5) p.setY(i, p.getY(i) - 0.16 * r * w * w * 2); else if (f < 0.5) p.setY(i, p.getY(i) - 0.01) }
    G.rotateY(PI); G.computeVertexNormals(); k.put(G, '#EFD08A', [x, y0 + t, 0], { garis: 0.012 })
    for (const sx of [-1, 1]) k.box(0.022, 0.12, 0.05, [x + sx * r * 0.62, 0.17, 0], TUA, 0.006, { garis: 0.006 })
  }
}

// ---------- Candi Borobudur: undakan persegi berlekuk, teras bundar, stupa berlubang, stupa induk ----------
let TERAWANG = null
const terawang = () => TERAWANG ??= kanvas(256, 128, (g, w, h) => {
  g.fillStyle = '#C6BFB2'; g.fillRect(0, 0, w, h); g.fillStyle = '#5B544B'
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { const x = (i + (j % 2 ? 1 : 0.5)) * w / 10, y = 40 + j * 26; g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 8, y); g.lineTo(x, y + 11); g.lineTo(x - 8, y); g.fill() }
})
function borobudur(k) {
  const lekuk = s => { const a = s, b = s * 0.86, c = s * 0.62, d = s * 0.42, q = [[a, d], [b, d], [b, c], [c, c], [c, b], [d, b], [d, a]], sh = new THREE.Shape(); let m = true
    // tepi berlekuk: sudut masuk dua kali di tiap pojok, sisi tengah menonjol
    for (let t = 0; t < 4; t++) for (const [x, z] of q) { const cs = Math.cos(t * PI / 2), sn = Math.sin(t * PI / 2), X = x * cs - z * sn, Z = x * sn + z * cs; m ? sh.moveTo(X, Z) : sh.lineTo(X, Z); m = false } return sh }
  const lapis = (s, y, h, col, garis = 0.012) => { const G = new THREE.ExtrudeGeometry(lekuk(s), { depth: h, bevelEnabled: false }); G.rotateX(-PI / 2); k.put(G, col, [0, y, 0], { garis }) }
  const stupaKecil = (B, x, y, z, s) => B.tambah(k.putar([[0.052, 0], [0.056, 0.012], [0.05, 0.03], [0.046, 0.06], [0.03, 0.085], [0.012, 0.094], [0.01, 0.13], [0, 0.14]], 12, false), '#FFFFFF', { pos: [x, y, z], scl: [s, s, s] })
  let y = 0; const hias = new Bentuk()
  ;[[0.78, 0.07], [0.7, 0.095], [0.61, 0.09], [0.52, 0.085], [0.435, 0.08]].forEach(([s, h], i) => {
    lapis(s, y, h - 0.005, i % 2 ? '#A8A094' : '#B4ACA0'); lapis(s * 1.022, y + h - 0.022, 0.022, '#CBC4B8', 0.007); lapis(s * 1.012, y + h * 0.36, 0.014, '#8E867A', 0); y += h
    if (i) for (let t = 0; t < 4; t++) for (const u of [-0.86, -0.42, 0.42, 0.86]) { const w = Math.abs(u) > 0.5 ? 0.6 : 0.97, p = V(u * s * 0.96, 0, w * s).applyAxisAngle(V(0, 1, 0), t * PI / 2); if (Math.abs(u) < 0.5) stupaKecil(hias, p.x * 0.97, y, p.z * 0.97, 0.5) }
  })
  k.put(hias.geo(), '#CBC4B8', [0, 0, 0], { garis: 0.004 })
  const S = new Bentuk()
  for (const [r, n, rs] of [[0.375, 14, 0.325], [0.27, 9, 0.215]]) {
    k.lathe([[0, 0], [r, 0], [r, 0.035], [r * 1.03, 0.038], [r * 1.03, 0.052], [0, 0.052]], '#BDB6AA', [0, y, 0], { licin: false, seg: 56, garis: 0.01 }); y += 0.052
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * PI; stupaKecil(S, Math.cos(a) * rs, y, Math.sin(a) * rs, 1) }
  }
  k.put(S.geo(), k.mat('#FFFFFF', { map: terawang() }), [0, 0, 0], { garis: 0.008 })
  k.lathe([[0, 0], [0.165, 0], [0.168, 0.03], [0.15, 0.035], [0.156, 0.06], [0, 0.06]], '#B4ACA0', [0, y, 0], { licin: false, seg: 48, garis: 0.01 })
  k.lathe([[0.13, 0.05], [0.142, 0.09], [0.138, 0.16], [0.11, 0.225], [0.055, 0.265], [0, 0.272]], '#CFC8BC', [0, y, 0], { garis: 0.012 })
  k.box(0.09, 0.05, 0.09, [0, y + 0.285, 0], '#B4ACA0', 0.006, { garis: 0.009 })
  k.lathe([[0.034, 0.3], [0.036, 0.33], [0.024, 0.42], [0.01, 0.52], [0, 0.56]], '#BDB6AA', [0, y, 0], { garis: 0.009 })
  // tangga di keempat sisi, menanjak sampai teras bundar
  for (let t = 0; t < 4; t++) {
    const P = []; for (let i = 0; i <= 14; i++) { const f = i / 14, z = 0.86 - 0.44 * f, yy = 0.43 * f; P.push([z, yy]) }
    const sh = new THREE.Shape(); sh.moveTo(0.4, 0); sh.lineTo(0.87, 0); P.forEach(([z, yy], i) => { sh.lineTo(z, yy); if (i < 14) sh.lineTo(z, yy + 0.43 / 14) }); sh.lineTo(0.4, 0)
    const G = new THREE.ExtrudeGeometry(sh, { depth: 0.13, bevelEnabled: false }); G.translate(0, 0, -0.065); G.rotateY(t * PI / 2); k.put(G, '#D6CFC3', [0, 0, 0], { garis: 0.008 })
  }
}

// ---------- lambung kayu: irisan membulat dari buritan ke haluan ----------
// pita: warna menurut tinggi relatif (0 = lunas, 1 = bibir)
function lambung(k, { L, B, H, haluan, buritan, ekor = 0.75, runcing = 0.5, pita, geladak }) {
  const n = 40, m = 24, P = [], naik = t => H + haluan * Math.pow(Math.max(0, (t - 0.45) / 0.55), 2.2) + buritan * Math.pow(Math.max(0, (0.45 - t) / 0.45), 2), lebar = t => B * (t < runcing ? ekor + (1 - ekor) * halus(0, runcing, t) : Math.sqrt(Math.max(0, 1 - Math.pow((t - runcing) / (1 - runcing), 2.3))) * 0.985 + 0.015)
  const lunas = t => Math.pow(Math.max(0, (t - 0.72) / 0.28), 2) * naik(1) * 0.62 + Math.pow(Math.max(0, (0.18 - t) / 0.18), 2) * H * 0.35
  for (let i = 0; i <= n; i++) { const t = i / n, x = -L / 2 + L * t + 0.05 * L * Math.pow(t, 8), top = naik(t), bot = lunas(t), b = lebar(t), r = []; for (let j = 0; j <= m; j++) { const f = (j / m - 0.5) * PI; r.push(V(x, top - (top - bot) * Math.pow(Math.cos(f), 0.6), b * Math.sign(Math.sin(f)) * Math.pow(Math.abs(Math.sin(f)), 0.75))) } P.push(r) }
  const rel = (i, j) => (P[i][j].y - lunas(i / n)) / (naik(i / n) - lunas(i / n)), warna = (i, j) => { const h = (rel(i, j) + rel(i, Math.min(m, j + 1))) / 2; return new THREE.Color(pita.find(([b]) => h <= b)[1]) }
  const C = new Bentuk().kisi(P, warna, { balik: true }); C.kisi([P[0].map(() => V(-L / 2, (naik(0) + lunas(0)) / 2, 0)), P[0]], pita.at(-1)[1], { licin: false, balik: true })
  const turun = 0.03, D = P.map((r, i) => [r[0], r[0].clone().add(V(0, 0.012, 0.02 * Math.min(1, lebar(i / n) / 0.03))), V(r[0].x, r[0].y - turun, Math.min(0, r[0].z + 0.022)), V(r[m].x, r[m].y - turun, Math.max(0, r[m].z - 0.022)), r[m].clone().add(V(0, 0.012, -0.02 * Math.min(1, lebar(i / n) / 0.03))), r[m]])
  C.kisi(D, (i, j) => new THREE.Color(j === 2 ? geladak : pita.at(-1)[1]), { licin: false })
  k.bentuk(C, { garis: 0.014 }); return { naik: x => naik((x + L / 2) / L), lebar: x => lebar((x + L / 2) / L) }
}

// ---------- Perahu klotok Kalimantan: lambung ramping, kabin bawah, geladak atas terbuka beratap ----------
function klotok(k) {
  const h = lambung(k, { L: 1.5, B: 0.2, H: 0.17, haluan: 0.15, buritan: 0.04, ekor: 0.7, runcing: 0.45, geladak: '#C89458', pita: [[0.3, '#A8402E'], [0.78, '#2C86A6'], [9, '#F6F1E4']] })
  k.box(0.92, 0.17, 0.3, [-0.17, 0.25, 0], '#F6F1E4', 0.012)
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = -0.53 + i * 0.18; k.box(0.125, 0.085, 0.012, [x, 0.265, s * 0.151], '#2C86A6', 0.006, { garis: 0 }); k.box(0.095, 0.06, 0.012, [x, 0.265, s * 0.155], '#2B3F4C', 0.004, { garis: 0 }) }
  k.box(0.03, 0.13, 0.1, [0.29, 0.24, 0.05], '#8A5A2E', 0.006, { garis: 0.006 })
  k.box(1.04, 0.026, 0.4, [-0.16, 0.345, 0], '#C89458', 0.008, { garis: 0.01 })
  // geladak atas: tiang, pagar, atap terpal hijau
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) k.tiang([-0.64 + i * 0.19, 0.35, s * 0.185], [-0.64 + i * 0.19, 0.62, s * 0.185], 0.011, '#F6F1E4', 0.011, { garis: 0.007 })
    for (const y of [0.4, 0.45]) k.tiang([-0.66, y, s * 0.185], [0.33, y, s * 0.185], 0.008, '#8A5A2E', 0.008, { garis: 0.005 })
  }
  for (const y of [0.4, 0.45]) k.tiang([0.31, y, -0.185], [0.31, y, 0.185], 0.008, '#8A5A2E', 0.008, { garis: 0.005 })
  const A = []; for (let i = 0; i <= 1; i++) { const x = i ? 0.38 : -0.72, r = []; for (let j = 0; j <= 12; j++) { const z = 0.235 * (1 - j / 6); r.push(V(x, 0.615 + 0.06 * (1 - (z / 0.235) ** 2), z)) } for (let j = 12; j >= 0; j--) { const z = 0.235 * (1 - j / 6); r.push(V(x, 0.59 + 0.055 * (1 - (z / 0.235) ** 2), z)) } r.push(r[0].clone()); A.push(r) }
  k.bentuk(tutup(new Bentuk().kisi(A, (i, j) => new THREE.Color(j < 12 && Math.floor(j / 2) % 2 ? '#F1C94A' : '#3E9A4F'), { licin: false, balik: true }), A, '#3E9A4F', true), { garis: 0.012 })
  k.box(0.2, 0.17, 0.27, [-0.55, 0.44, 0], '#D9B27A', 0.01, { garis: 0.009 })   // dapur di buritan
  k.box(0.26, 0.03, 0.12, [0.05, 0.41, 0], '#8A5A2E', 0.006, { garis: 0.007 }); k.box(0.2, 0.05, 0.08, [0.05, 0.38, 0], '#6B4526', 0.006, { garis: 0 })   // meja
  // haluan: tangga kecil dan bendera merah putih
  k.tiang([0.42, h.naik(0.42) - 0.03, 0.06], [0.33, 0.36, 0.06], 0.009, '#6B4526', 0.009, { garis: 0.005 }); k.tiang([0.42, h.naik(0.42) - 0.03, -0.04], [0.33, 0.36, -0.04], 0.009, '#6B4526', 0.009, { garis: 0.005 })
  for (const f of [0.25, 0.5, 0.75]) k.tiang([0.42 - 0.09 * f, 0.18 + 0.18 * f, 0.06], [0.42 - 0.09 * f, 0.18 + 0.18 * f, -0.04], 0.007, '#6B4526', 0.007, { garis: 0 })
  bendera(k, [0.62, h.naik(0.62) - 0.03, 0], 0.3)
  for (const x of [-0.35, 0.1]) k.put(new THREE.TorusGeometry(0.036, 0.015, 10, 22), '#F07A2A', [x + 0.09, 0.41, 0.2], { garis: 0.006 })
}
// Perahu klotok kecil berawak satu untuk gerakan khas Bu Klotok: haluan di +X, geladak terbuka, atap terpal di buritan.
export function perahuKecil(g, kit) {
  const k = alat(g, kit), h = lambung(k, { L: 2.7, B: 0.55, H: 0.36, haluan: 0.3, buritan: 0.08, ekor: 0.72, runcing: 0.45, geladak: '#C89458', pita: [[0.3, '#A8402E'], [0.78, '#2C86A6'], [9, '#F6F1E4']] })
  for (let i = 0; i < 7; i++) k.box(0.02, 0.012, 0.8, [-0.35 + i * 0.16, 0.338, 0], '#A87740', 0.004, { garis: 0 })   // sambungan papan geladak
  for (const x of [-1.15, -0.45]) for (const s of [-1, 1]) k.tiang([x, 0.33, s * 0.33], [x, 1.12, s * 0.33], 0.022, '#F6F1E4', 0.022, { garis: 0.01 })
  for (const s of [-1, 1]) k.tiang([-1.15, 0.66, s * 0.33], [-0.45, 0.66, s * 0.33], 0.016, '#8A5A2E', 0.016, { garis: 0.008 })
  const A = []; for (const x of [-1.28, -0.32]) { const r = [], z = j => 0.44 * (1 - j / 6); for (let j = 0; j <= 12; j++) r.push(V(x, 1.1 + 0.13 * (1 - (z(j) / 0.44) ** 2), z(j))); for (let j = 12; j >= 0; j--) r.push(V(x, 1.055 + 0.12 * (1 - (z(j) / 0.44) ** 2), z(j))); r.push(r[0].clone()); A.push(r) }
  k.bentuk(tutup(new Bentuk().kisi(A, (i, j) => new THREE.Color(j < 12 && Math.floor(j / 2) % 2 ? '#F1C94A' : '#3E9A4F'), { licin: false, balik: true }), A, '#3E9A4F', true), { garis: 0.014 })
  k.box(0.3, 0.2, 0.3, [-0.85, 0.44, 0], '#D9B27A', 0.02, { garis: 0.012 }); for (const [z, c] of [[-0.07, '#F2B632'], [0.06, '#E2552B']]) k.bola(0.075, [-0.85, 0.58, z], c, [1, 0.9, 1], { garis: 0.01 })   // peti buah
  bendera(k, [1.12, h.naik(1.12) - 0.04, 0], 0.5, 1.5)
  return g
}
function bendera(k, [x, y, z], t, s = 1) {
  k.tiang([x, y, z], [x, y + t, z], 0.008, '#6B4526', 0.007, { garis: 0.006 })
  k.box(0.13 * s, 0.043 * s, 0.01, [x - 0.068 * s, y + t - 0.022 * s, z], '#D8332B', 0.003, { garis: 0.006 }); k.box(0.13 * s, 0.043 * s, 0.01, [x - 0.068 * s, y + t - 0.065 * s, z], '#FFFFFF', 0.003, { garis: 0.006 })
}

// ---------- Candi bentar Bali: dua belahan simetris bertingkat, sisi dalam rata, bata merah dan batu paras ----------
function bentar(k) {
  const BATA = '#B9552F', TUA = '#9A4325', PARAS = '#C4BBAB', DLM = 0.085
  for (const s of [-1, 1]) {
    const blok = (w, h, d, y, col, garis = 0.011, r = 0.008) => k.box(w, h, d, [s * (DLM + w / 2), y + h / 2, 0], col, r, { garis })
    blok(0.62, 0.07, 0.5, 0, PARAS); blok(0.57, 0.05, 0.45, 0.07, TUA)
    // badan: panel bata berbingkai paras
    blok(0.46, 0.36, 0.36, 0.12, BATA); blok(0.5, 0.035, 0.4, 0.13, PARAS, 0.008)
    for (const z of [-1, 1]) { k.box(0.3, 0.24, 0.02, [s * (DLM + 0.23), 0.31, z * 0.182], PARAS, 0.006, { garis: 0.006 }); k.box(0.24, 0.18, 0.02, [s * (DLM + 0.23), 0.31, z * 0.19], TUA, 0.005, { garis: 0 }); k.lathe([[0, 0], [0.05, 0.004], [0.036, 0.02], [0, 0.028]], '#E5B43C', [s * (DLM + 0.23), 0.31, z * 0.198], { licin: false, seg: 8, rot: [z * PI / 2, 0, 0], garis: 0.004 }) }
    k.box(0.02, 0.24, 0.24, [s * (DLM + 0.468), 0.31, 0], PARAS, 0.005, { garis: 0.006 })
    // tingkat atap mengecil, tiap tingkat berpelipit paras dan bertanduk di sudut
    let y = 0.48, w = 0.52
    for (let i = 0; i < 6; i++) {
      const d = w * 0.8, h = 0.1 - i * 0.008
      blok(w, 0.032, d, y, PARAS, 0.009); blok(w * 0.95, 0.02, d * 0.95, y + 0.032, TUA, 0); y += 0.05
      for (const [a, b] of [[1, 1], [1, -1], [0.02, 1], [0.02, -1]]) { const x0 = s * (DLM + w * (a > 0.5 ? 0.95 : 0.09)), z0 = b * d * 0.44; k.tiang([x0, y - 0.01, z0], [x0 + (a > 0.5 ? s * 0.022 : 0), y + 0.068 - i * 0.005, z0 + b * 0.016], 0.024 - i * 0.002, PARAS, 0.003, { garis: 0.006 }) }
      w *= 0.79; blok(w * 0.88, h, w * 0.7, y, i % 2 ? TUA : BATA, 0.009); y += h
    }
    blok(0.1, 0.03, 0.1, y, PARAS, 0.007); k.tiang([s * (DLM + 0.045), y + 0.02, 0], [s * (DLM + 0.03), y + 0.17, 0], 0.035, PARAS, 0.004, { garis: 0.008 })
    // tembok sayap yang lebih rendah
    k.box(0.2, 0.26, 0.2, [s * 0.78, 0.13, 0], BATA, 0.008, { garis: 0.01 }); k.box(0.24, 0.035, 0.25, [s * 0.78, 0.275, 0], PARAS, 0.006, { garis: 0.008 }); k.tiang([s * 0.78, 0.29, 0], [s * 0.78, 0.4, 0], 0.06, PARAS, 0.006, { garis: 0.008 }); k.box(0.22, 0.05, 0.23, [s * 0.78, 0.025, 0], PARAS, 0.006, { garis: 0.007 })
    // tedung (payung upacara) kuning putih
    const tx = s * 0.36, tz = 0.4
    k.tiang([tx, 0, tz], [tx, 0.62, tz], 0.011, '#8A5A2E', 0.011, { garis: 0.006 }); k.lathe([[0.135, 0], [0.13, 0.012], [0.07, 0.07], [0, 0.11]], '#F4C531', [tx, 0.52, tz], { licin: false, seg: 24, garis: 0.009 }); k.lathe([[0.122, 0], [0.133, -0.045], [0.137, -0.045], [0.128, 0]], '#FFFFFF', [tx, 0.522, tz], { licin: false, seg: 24, garis: 0.005 })
  }
  for (let i = 0; i < 4; i++) k.box(0.36 - i * 0.05, 0.03, 0.56 - i * 0.1, [0, 0.015 + i * 0.03, 0.14 - i * 0.04], i % 2 ? '#B0A797' : PARAS, 0.004, { garis: 0.007 })
}

// ---------- Kapal pinisi: lambung kayu, anjungan panjang, dua tiang, tujuh layar ----------
function pinisi(k) {
  const h = lambung(k, { L: 1.24, B: 0.165, H: 0.17, haluan: 0.17, buritan: 0.11, ekor: 0.7, runcing: 0.42, geladak: '#C89458', pita: [[0.42, '#5E3A20'], [0.62, '#9A6235'], [0.74, '#F6F1E4'], [9, '#7A4A28']] })
  const GAR = { garis: 0.006 }, KAYU = '#6B4526'
  k.box(0.3, 0.1, 0.22, [-0.4, 0.26, 0], '#E9D3A4', 0.01, { garis: 0.009 }); k.box(0.34, 0.022, 0.26, [-0.4, 0.32, 0], '#8A5A2E', 0.006, { garis: 0.007 })
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(0.05, 0.045, 0.01, [-0.49 + i * 0.09, 0.265, s * 0.112], '#3D5468', 0.004, { garis: 0 })
  k.box(0.16, 0.06, 0.14, [0.05, 0.2, 0], '#8A5A2E', 0.008, { garis: 0.007 })
  const HX = 0.62, HY = h.naik(0.6), UJ = [0.98, HY + 0.13, 0]
  k.tiang([HX - 0.14, HY - 0.04, 0], UJ, 0.02, KAYU, 0.011, { garis: 0.009 })
  const M1 = 0.2, M2 = -0.2, T1 = 1.32, T2 = 1.16
  k.tiang([M1, 0.14, 0], [M1, T1, 0], 0.02, KAYU, 0.011, { garis: 0.009 }); k.tiang([M2, 0.14, 0], [M2, T2, 0], 0.018, KAYU, 0.01, { garis: 0.009 })
  // layar: empat sudut (a bawah depan, b bawah belakang, c atas belakang, d atas depan), menggembung ke +Z
  const layar = (a, b, c, d, gembung = 0.05) => {
    const n = 10, F = [], R = [], t = 0.007
    for (let i = 0; i <= n; i++) { const f = [], r = []; for (let j = 0; j <= n; j++) { const u = j / n, v = i / n, p = [0, 1].map(o => (a[o] * (1 - u) + b[o] * u) * (1 - v) + (d[o] * (1 - u) + c[o] * u) * v), z = gembung * Math.sin(PI * u) * Math.sin(PI * (0.15 + v * 0.75)), e = i % n && j % n ? t : 0; f.push(V(p[0], p[1], z + e)); r.push(V(p[0], p[1], z - e)) } F.push(f); R.push(r) }
    const w = i => new THREE.Color(i % 3 === 2 ? '#EADFC6' : '#FFFBEF')
    k.bentuk(new Bentuk().kisi(F, w, { balik: true }).kisi(R, w), { garis: 0.009 })
  }
  layar([M1 - 0.02, 0.36], [M1 - 0.33, 0.38], [M1 - 0.27, 0.98], [M1 - 0.02, 0.84]); layar([M2 - 0.02, 0.38], [M2 - 0.42, 0.42], [M2 - 0.34, 0.88], [M2 - 0.02, 0.76])
  k.tiang([M1, 0.35, 0], [M1 - 0.35, 0.37, 0], 0.01, KAYU, 0.007, GAR); k.tiang([M1, 0.83, 0], [M1 - 0.29, 1.0, 0], 0.009, KAYU, 0.006, GAR)
  k.tiang([M2, 0.37, 0], [M2 - 0.44, 0.41, 0], 0.01, KAYU, 0.007, GAR); k.tiang([M2, 0.75, 0], [M2 - 0.36, 0.9, 0], 0.009, KAYU, 0.006, GAR)
  layar([M1 - 0.02, 0.88], [M1 - 0.25, 1.01], [M1 - 0.015, T1 - 0.04], [M1 - 0.012, T1 - 0.05], 0.025); layar([M2 - 0.02, 0.8], [M2 - 0.31, 0.91], [M2 - 0.015, T2 - 0.04], [M2 - 0.012, T2 - 0.05], 0.025)
  // tiga layar depan (cocor) dari tiang utama ke anjungan
  for (const [x, y0, atas, blk] of [[0.95, UJ[1] - 0.005, 1.22, 0.62], [0.8, HY + 0.075, 1.06, 0.47], [0.65, HY + 0.03, 0.9, 0.31]]) { layar([x, y0], [blk, y0 + 0.02], [M1 + 0.035, atas], [M1 + 0.045, atas + 0.005], 0.035); k.tiang([x + 0.01, y0 - 0.01, 0], [M1, atas + 0.03, 0], 0.004, KAYU, 0.004, { garis: 0 }) }
  k.tiang([M1, T1 - 0.02, 0], [M2, T2 - 0.02, 0], 0.004, KAYU, 0.004, { garis: 0 }); k.tiang([M2, T2 - 0.02, 0], [-0.62, h.naik(-0.6), 0], 0.004, KAYU, 0.004, { garis: 0 })
  bendera(k, [-0.6, h.naik(-0.6) - 0.03, 0], 0.24, 0.9)
  return -0.16   // geser supaya anjungan ikut masuk wadah
}

// ---------- Komodo: badan panjang rendah, ekor tebal, kaki mengangkang bercakar, lidah kuning bercabang ----------
let KULIT = null
const kulitKomodo = () => KULIT ??= (() => { const t = kanvas(1024, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); for (const [a, c] of [[0, '#BDB08C'], [0.16, '#A89B78'], [0.3, '#7F7658'], [0.5, '#5F5A45'], [0.7, '#7F7658'], [0.84, '#A89B78'], [1, '#BDB08C']]) gr.addColorStop(a, c)
  g.fillStyle = gr; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? 'rgba(60,54,38,.28)' : 'rgba(200,186,146,.2)'; g.beginPath(); g.ellipse((i + 0.5) / 26 * w, h / 2 + (acak(i) - 0.5) * 30, 13, 62 + acak(i, 2) * 22, (acak(i, 4) - 0.5) * 0.5, 0, 7); g.fill() }
  for (let y = 6, b = 0; y < h; y += 9, b++) for (let x = b % 2 * 6; x < w; x += 12) { g.fillStyle = `rgba(${acak(x, y) > 0.5 ? '232,220,184' : '40,36,26'},.22)`; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill() }
}); t.wrapS = THREE.RepeatWrapping; return t })()
function komodo(k) {
  const K = k.mat('#FFFFFF', { map: kulitKomodo(), roughness: 0.75, clearcoat: 0.05 }), KAKI = '#7F7658'
  k.selang([[0.66, 0.285, 0.1, 0.05], [0.56, 0.285, 0.085, 0.072], [0.45, 0.265, 0.05, 0.07], [0.34, 0.24, 0.02, 0.09], [0.18, 0.225, -0.01, 0.13], [-0.02, 0.22, -0.02, 0.145], [-0.2, 0.21, 0, 0.12], [-0.34, 0.18, 0.03, 0.088], [-0.5, 0.13, 0.03, 0.066], [-0.66, 0.085, -0.05, 0.05], [-0.76, 0.055, -0.2, 0.036], [-0.76, 0.034, -0.36, 0.024], [-0.68, 0.02, -0.47, 0.012]], K, { n: 90, rs: 28, uLen: 1.9, garis: 0.014 }).scale.set(1, 0.94, 1)
  // kepala: tengkorak lebar pipih, moncong panjang membulat, garis mulut, lubang hidung
  k.bola(1, [0.6, 0.285, 0.095], '#756D52', [0.13, 0.068, 0.088], { rot: [0, -0.16, 0], garis: 0.012 })
  k.bola(1, [0.735, 0.262, 0.118], '#7F7658', [0.125, 0.05, 0.066], { rot: [0, -0.16, 0], garis: 0.012 })
  const arah = V(Math.cos(0.16), 0, Math.sin(0.16)), sisi = V(-Math.sin(0.16), 0, Math.cos(0.16)), di = (a, b, y) => V(0.6, y, 0.095).addScaledVector(arah, a).addScaledVector(sisi, b)
  const mulut = []; for (let i = 0; i <= 20; i++) { const t = i / 20 * 2 - 1, p = di(0.258 - 0.23 * Math.pow(Math.abs(t), 2.4), 0.071 * Math.sign(t) * Math.pow(Math.abs(t), 0.7), 0.25 + 0.016 * t * t); mulut.push([p.x, p.y, p.z, 0.0065]) }
  k.selang(mulut, '#3A2A1E', { n: 40, rs: 8, garis: 0 })
  for (const s of [-1, 1]) {
    const m = di(0.035, s * 0.07, 0.325), v = di(0.055, s * 0.088, 0.33), n = di(0.225, s * 0.034, 0.287)
    k.bola(0.03, m.toArray(), '#6A6249', [1.25, 0.8, 0.9], { garis: 0.007 }); k.bola(0.021, v.toArray(), '#F3D98A', undefined, { garis: 0.004 }); k.bola(0.013, v.clone().addScaledVector(sisi, s * 0.011).addScaledVector(arah, 0.006).toArray(), '#20160F', undefined, { garis: 0 })
    k.bola(0.009, n.toArray(), '#2B1F16', undefined, { garis: 0 })
  }
  const L0 = di(0.24, 0, 0.246), L1 = di(0.35, 0.012, 0.212)
  k.selang([[...L0.toArray(), 0.009], [...di(0.3, 0.004, 0.234).toArray(), 0.009], [...L1.toArray(), 0.008]], '#F0C04A', { n: 10, rs: 10, garis: 0.005 })
  for (const s of [-1, 1]) { const u = di(0.41, 0.012 + s * 0.028, 0.196); k.tiang(L1.toArray(), u.toArray(), 0.008, '#F0C04A', 0.003, { garis: 0.004 }) }
  // lipatan kulit leher dan kaki berotot dengan cakar
  for (const [x, z, r] of [[0.43, 0.045, 0.071], [0.385, 0.033, 0.079]]) k.put(new THREE.TorusGeometry(r, 0.008, 8, 28), '#5F5A45', [x, 0.243, z], { rot: [0, PI / 2 - 0.25, 0], garis: 0 })
  for (const [x, s, maju] of [[0.25, 1, 0.07], [0.22, -1, 0.0], [-0.16, 1, -0.02], [-0.18, -1, 0.06]]) {
    const depan = x > 0, bahu = [x, 0.225, s * 0.075], siku = [x + (depan ? -0.05 : 0.07) + maju * 0.4, 0.16, s * 0.235], perg = [x + maju, 0.045, s * 0.265]
    k.selang([[...bahu, depan ? 0.062 : 0.075], [(bahu[0] + siku[0]) / 2, 0.205, s * 0.17, depan ? 0.054 : 0.064], [...siku, 0.043], [(siku[0] + perg[0]) / 2 + 0.005, 0.1, s * 0.262, 0.036], [...perg, 0.033]], KAKI, { n: 24, rs: 16, garis: 0.011 })
    k.bola(1, [perg[0] + 0.025, 0.026, perg[2] + s * 0.004], KAKI, [0.055, 0.026, 0.042], { garis: 0.009 })
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.42 + s * -0.2 * -1, x0 = perg[0] + 0.05, z0 = perg[2] + s * 0.004 + Math.sin(a) * 0.03; k.tiang([x0, 0.022, z0], [x0 + 0.045 * Math.cos(a), 0.016, z0 + 0.045 * Math.sin(a)], 0.014, KAKI, 0.01, { garis: 0.005 }); k.tiang([x0 + 0.04 * Math.cos(a), 0.019, z0 + 0.04 * Math.sin(a)], [x0 + 0.078 * Math.cos(a), 0.004, z0 + 0.078 * Math.sin(a)], 0.009, '#2B1F16', 0.002, { garis: 0 }) }
  }
}

// ---------- Honai Papua: dinding papan bundar, atap jerami tebal berlapis seperti jamur, pintu rendah ----------
function honai(k) {
  const papan = new Bentuk(), n = 26
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, h = 0.5 + 0.02 * acak(i); if (Math.abs(Math.atan2(Math.sin(a - PI / 2), Math.cos(a - PI / 2))) < 0.2) continue; papan.tambah(k.kotak(0.094, h, 0.04, 0.008), campur('#7A4C2A', '#A06A3C', acak(i, 7)), { pos: [Math.cos(a) * 0.4, h / 2, Math.sin(a) * 0.4], rot: [0, PI / 2 - a, 0] }) }
  k.bentuk(papan, { garis: 0.008 }); k.lathe([[0.37, 0], [0.37, 0.52]], '#3A2618', [0, 0, 0], { licin: false, garis: 0 })
  for (const y of [0.11, 0.27]) k.put(new THREE.TorusGeometry(0.425, 0.014, 10, 60, 2 * PI - 0.44), '#5A3820', [0, y, 0], { rot: [PI / 2, 0, PI / 2 + 0.22], garis: 0.008 })
  k.box(0.17, 0.34, 0.03, [0, 0.17, 0.385], '#24170F', 0.006, { garis: 0 })
  for (const s of [-1, 1]) k.tiang([s * 0.095, 0, 0.42], [s * 0.095, 0.36, 0.42], 0.018, '#5A3820', 0.018, { garis: 0.007 }); k.tiang([-0.125, 0.355, 0.425], [0.125, 0.355, 0.425], 0.018, '#5A3820', 0.018, { garis: 0.007 })
  k.box(0.2, 0.03, 0.1, [0, 0.015, 0.47], '#8A7B66', 0.008, { garis: 0.008 })
  // atap: empat lapis jerami; tepi bawah tiap lapis berjumbai
  const m = 132, P = [], tanda = [], NAIK = 0.17, kubah = y => 0.585 * Math.pow(Math.max(0, 1 - Math.pow((y - 0.27) / 0.66, 2.1)), 0.62), helai = (j, s) => acak(j % m, s)
  const baris = (r, y, jumbai, t) => { P.push(Array.from({ length: m + 1 }, (_, j) => { const a = -(j % m) / m * 2 * PI, q = helai(j, 1 + Math.round(t * 3)); return V(Math.cos(a) * r * (1 + jumbai * 0.05 * (q - 0.5)), y + NAIK - jumbai * 0.055 * q, Math.sin(a) * r * (1 + jumbai * 0.05 * (q - 0.5))) })); tanda.push(t) }
  baris(0.3, 0.34, 0, 0); baris(0.54, 0.29, 0.6, 0.02)
  const LAP = [0.27, 0.45, 0.61, 0.75, 0.93]
  for (let l = 0; l < 4; l++) for (let i = 0; i <= 5; i++) { const f = i / 5, y = LAP[l] + (LAP[l + 1] - LAP[l]) * f; if (l && !i) baris(kubah(y) + 0.004, y + 0.012, 0.3, l + 0.01); baris(kubah(y) + 0.034 * (1 - f), y, i ? 0.12 : 1, l + 0.15 + f * 0.8) }
  k.bentuk(new Bentuk().kisi(P, (i, j) => { const t = tanda[i], f = t - Math.floor(t); return campur('#8E6A34', '#D9B468', 0.15 + 0.6 * f + 0.45 * (helai(j, 3) - 0.3)).multiplyScalar(t < 0.1 ? 0.5 : f < 0.1 ? 0.6 : 1) }), { garis: 0.014 })
  k.lathe([[0.13, 1.05], [0.1, 1.09], [0.045, 1.13], [0.065, 1.2], [0, 1.17]], '#A57F42', [0, 0, 0], { licin: false, seg: 14, garis: 0.009 })
}

export const NAMA_LANDMARK = { sumut: 'danau-toba', sumbar: 'rumah-gadang', jakarta: 'monas', jabar: 'angklung', jateng: 'stupa-borobudur', kalimantan: 'perahu-klotok', bali: 'candi-bentar', sulsel: 'kapal-pinisi', ntt: 'komodo', papua: 'honai' }
const BUAT = { sumut: toba, sumbar: gadang, jakarta: monas, jabar: angklung, jateng: borobudur, kalimantan: klotok, bali: bentar, sulsel: pinisi, ntt: komodo, papua: honai }
export function buatLandmark(daerah, g, kit) {
  const geser = BUAT[daerah](alat(g, kit)); if (geser) for (const o of g.children) o.position.x += geser
  return g
}

// Setelah garis tepi dan bayangan warna dipasang, mesh berbahan sama digabung supaya papan tetap ringan.
export function satukan(g) {
  g.updateMatrixWorld(true)
  const inv = g.matrixWorld.clone().invert(), per = new Map(), M = new THREE.Matrix4(), hasil = []
  for (const o of [...g.children]) if (o.isMesh && !o.userData.garis) { if (!per.has(o.material)) per.set(o.material, []); per.get(o.material).push(o) }
  for (const [mat, list] of per) {
    const peta = !!mat.map, d = { position: [], normal: [], ...(peta ? { uv: [] } : {}), color: [] }, v = V(0, 0, 0), K = new THREE.Matrix3()
    for (const o of list) {
      M.multiplyMatrices(inv, o.matrixWorld); K.getNormalMatrix(M); const a = o.geometry.attributes, ix = o.geometry.index, n = ix ? ix.count : a.position.count
      for (let i = 0; i < n; i++) { const q = ix ? ix.getX(i) : i; v.fromBufferAttribute(a.position, q).applyMatrix4(M); d.position.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, q).applyMatrix3(K).normalize(); d.normal.push(v.x, v.y, v.z); if (peta) d.uv.push(a.uv.getX(q), a.uv.getY(q)); for (let c = 0; c < 4; c++) d.color.push(a.color ? a.color.array[q * 4 + c] : 255) }
      g.remove(o)
    }
    // titik yang sama persis dipakai bersama supaya berkas GLB kecil
    const peta2 = new Map(), idx = [], out = { position: [], normal: [], uv: [], color: [] }
    for (let i = 0; i < d.position.length / 3; i++) {
      const p = d.position.slice(i * 3, i * 3 + 3), q = d.normal.slice(i * 3, i * 3 + 3), u = peta ? d.uv.slice(i * 2, i * 2 + 2) : [], c = d.color.slice(i * 4, i * 4 + 4), key = p.map(x => Math.round(x * 1e5)) + '|' + q.map(x => Math.round(x * 500)) + '|' + u.map(x => Math.round(x * 4096)) + '|' + c
      let j = peta2.get(key); if (j === undefined) { j = out.position.length / 3; peta2.set(key, j); out.position.push(...p); out.normal.push(...q); out.uv.push(...u); out.color.push(...c) } idx.push(j)
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(out.position, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(out.normal, 3)); if (peta) G.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2))
    G.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(out.color), 4, true)); G.setIndex(idx)
    const m = new THREE.Mesh(G, mat); m.castShadow = m.receiveShadow = true; m.userData.tag = list[0].userData.tag; g.add(m); hasil.push(m)
  }
  return hasil
}

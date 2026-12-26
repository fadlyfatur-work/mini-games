// Benda tambahan untuk animasi (lihat animasi.md). Satuannya sama dengan karakter: tinggi karakter sekitar 1,55.
// Titik nol tiap benda ada di tempat ia dipegang atau di pusatnya, supaya bisa langsung ditempel atau diputar.
import * as THREE from 'three'
import { K, vinyl, canvasTex } from './kartu.js'
import { portal } from './alat-bentuk.js'
import { buatDaya } from './daya.js'
import { perahuKecil } from './landmark.js'
import { botolJamu, ISI_JAMU, songket, batik, permukaan, visorHelm } from './karakter.js'
import { kartunkan, kartunkanRangka } from './finishing.js'

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), halus = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const MERAH = '#E8453C', EMAS = '#F2B632', BIRU = '#3B86C6'
const rata = (pts, tebal, b = 0.012) => { const g = new THREE.ExtrudeGeometry(pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: tebal - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 24 }); g.translate(0, 0, -(tebal / 2 - b)); return g }
const kaca = (color, opacity, o = {}) => ({ mat: { transparent: true, opacity, roughness: 0.1, clearcoat: 1, ...o } })

// ---------- Mang Cilok ----------
const kuah = canvasTex(256, 128, (g, w, h) => {   // bakso ikan berlumur bumbu kacang di bagian atas
  g.fillStyle = '#EBDDBF'; g.fillRect(0, 0, w, h); g.fillStyle = '#D9692A'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 58); for (let i = 0; i <= 8; i++) g.quadraticCurveTo((i + 0.25) * w / 8, 58 + (i % 2 ? 34 : 14), (i + 1) * w / 8, 58); g.lineTo(w, 0); g.fill()
  g.fillStyle = '#F2A24A'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 61) % w, 8 + (i * 23) % 44, 2.4, 0, 2 * PI); g.fill() }
})
const butirCilok = (k, y, r = 0.052, gigit = false) => {
  const G = new THREE.SphereGeometry(r, 40, 28)
  if (gigit) {   // bekas gigitan: cekungan bulat di kanan atas
    const p = G.attributes.position, v = V(0, 0, 0), n = V(0.72, 0.5, 0.48).normalize(), R = r * 0.86
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const h = v.dot(n); v.addScaledVector(n, -h); const l = v.length(); if (h > 0 && l < R) v.addScaledVector(n, Math.min(h, r * 1.05 - Math.sqrt(R * R - l * l))); else v.addScaledVector(n, h); p.setXYZ(i, v.x, v.y, v.z) } G.computeVertexNormals()
  }
  k.put(G, vinyl('#FFFFFF', { map: kuah, roughness: 0.35 }), [0, y, 0])
}
const tusuk = (k, y0, y1) => { k.cap([0, y0, 0], [0, y1, 0], 0.0095, '#D9AE6B'); k.cone(0.0095, 0.03, [0, y1 + 0.018, 0], [0, 1, 0], '#C79651') }
const tusukCilok = n => g => { const k = K(g); tusuk(k, -0.09, 0.4); for (let i = 0; i < n; i++) butirCilok(k, 0.33 - i * 0.098) }

// ---------- not balok ----------
const kepalaNot = (k, x, y, c) => k.sph(0.062, [x, y, 0], c, [1.25, 0.86, 0.75], { rot: [0, 0, 0.4], mat: { clearcoat: 0.9 } })
const kilat = { mat: { clearcoat: 0.9, clearcoatRoughness: 0.15 } }

// ---------- kipas Gek Penari yang tertutup: bilah bertumpuk, warna sama dengan kipas yang terbuka ----------
function kipasTutup(g) {
  const k = K(g); for (let i = 0; i < 7; i++) { const q = k.box(0.042, 0.3, 0.0085, [0, 0.12, (i - 3) * 0.0082], i === 0 || i === 6 ? '#141216' : i % 2 ? '#3B3540' : '#26222A', 0.004); q.rotation.z = (i - 3) * 0.012 }
  k.sph(0.0125, [0, -0.012, 0.031], '#E3B23C'); k.sph(0.0125, [0, -0.012, -0.031], '#E3B23C'); k.box(0.046, 0.02, 0.064, [0, 0.215, 0], '#E3B23C', 0.006)
}

// ---------- payung Mbok Jamu yang terbuka: warna sama dengan payung tertutupnya ----------
const kainPayung = canvasTex(2048, 512, (g, w, h) => {
  const N = 12; for (let i = 0; i < N; i++) { g.fillStyle = i % 2 ? '#D23B33' : '#DF4A40'; g.fillRect(i * w / N, 0, w / N + 1, h) }
  g.fillStyle = '#F6D98B'; g.fillRect(0, h * 0.8, w, h * 0.055); g.fillRect(0, h * 0.9, w, h * 0.022); g.fillRect(0, h * 0.2, w, h * 0.025)
  for (let i = 0; i < N; i++) { const x = (i + 0.5) * w / N, y = h * 0.55; g.fillStyle = '#F6D98B'; for (let n = 0; n < 6; n++) { const a = n * PI / 3; g.beginPath(); g.ellipse(x + Math.cos(a) * 26, y + Math.sin(a) * 19, 15, 9, a, 0, 2 * PI); g.fill() } g.fillStyle = '#A92822'; g.beginPath(); g.arc(x, y, 11, 0, 2 * PI); g.fill() }
  g.fillStyle = '#A92822'; for (let i = 0; i < N; i++) g.fillRect(i * w / N - 4, 0, 8, h)
})
function payungTerbuka(g) {   // titik nol di pegangan, puncak ke +Y
  const k = K(g), N = 12, R = 0.56, Y = 0.46, tinggi = t => Y + 0.2 * (1 - t ** 2.1)
  const kubah = (u, v, d) => { const a = u * 2 * PI, l = Math.abs(((u * N) % 1) * 2 - 1), q = R * v * (1 - 0.035 * (1 - l * l) * v), y = tinggi(v) - 0.028 * (1 - l * l) * v * v - d; return V(Math.sin(a) * q, y, Math.cos(a) * q) }
  k.put(permukaan((u, v) => v < 0.5 ? kubah(u, 1 - Math.max(0.002, v * 2), 0) : kubah(u, Math.max(0.002, v * 2 - 1), 0.012), 144, 48), vinyl('#FFFFFF', { map: kainPayung, roughness: 0.55, clearcoat: 0.2, side: THREE.DoubleSide }))
  // garis tepi tambahan: bidang dua sisi tidak mendapat garis otomatis
  const tepi = Array.from({ length: 96 }, (_, i) => kubah(i / 96, 1, 0.006)); k.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tepi, true), 288, 0.011, 8, true), '#A92822')
  for (let i = 0; i < N; i++) { const a = i / N, p = kubah(a, 0.96, 0.02), q = kubah(a, 0.45, 0.022); k.cap([0, Y - 0.06, 0], [q.x, q.y, q.z], 0.005, '#C9A15A'); k.cap([q.x, q.y, q.z], [p.x, p.y, p.z], 0.005, '#C9A15A') }
  k.cap([0, -0.12, 0], [0, tinggi(0) + 0.05, 0], 0.0125, '#6B4220'); k.sph(0.022, [0, tinggi(0) + 0.055, 0], '#D5D9DC'); k.cap([0, Y - 0.08, 0], [0, Y - 0.04, 0], 0.022, '#8B5A2B')
  k.taper([[0, -0.12, 0], [0, -0.19, 0], [0.028, -0.222, 0], [0.056, -0.19, 0]], 0.0165, 0.0135, '#8B5A2B')
}

// ---------- jamu: percikan melengkung empat warna ----------
function percikanJamu(g) {
  const k = K(g), W = ['#F0A11F', '#9CB53A', '#D9682A', '#E9C22F', '#C4541F']
  const o = { mat: { roughness: 0.15, clearcoat: 1 } }
  W.forEach((c, i) => {
    const s = i - 2, x = s * 0.16, y = 0.5 - s * s * 0.055, z = 0.05 * (i % 2 ? 1 : -1), pts = Array.from({ length: 9 }, (_, j) => { const t = j / 8; return [x * t * (1.1 + 0.5 * t), y * (1 - (1 - t) ** 2.2) - Math.abs(s) * 0.07 * t ** 3, z * t] })
    k.taper(pts, 0.007, 0.026, c, o); k.sph(0.034, pts.at(-1), c, [1, 1, 1], o)
    for (const [f, q, r] of [[1.18, 1.16, 0.02], [0.82, 1.24, 0.014]]) k.sph(r, [pts.at(-1)[0] * f + 0.02 * (s || 1), pts.at(-1)[1] * q, z * 1.4], c, [1, 1.25, 1], o)
  })
}

// ---------- piring tari piring: motif Minang, titik nol di dasar piring ----------
const motifPiring = canvasTex(1024, 512, (g, w, h) => {   // v = 1 di tengah atas, menuju dasar di v = 0
  g.fillStyle = '#FBF7EC'; g.fillRect(0, 0, w, h); g.fillStyle = MERAH; g.fillRect(0, h * 0.125, w, 9); g.fillRect(0, h * 0.31, w, 9); g.fillRect(0, h * 0.35, w, 4)
  for (let i = 0; i < 16; i++) { const x = (i + 0.5) * w / 16, y = h * 0.225; g.fillStyle = EMAS; g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x + 24, y); g.lineTo(x, y + 34); g.lineTo(x - 24, y); g.fill(); g.fillStyle = MERAH; g.beginPath(); g.arc(x, y, 8, 0, 2 * PI); g.fill() }
})
const piring = g => K(g).put(new THREE.LatheGeometry([[0.001, 0], [0.075, 0], [0.09, 0.012], [0.15, 0.034], [0.19, 0.055], [0.196, 0.062], [0.19, 0.067], [0.145, 0.048], [0.09, 0.03], [0.001, 0.026]].map(q => new THREE.Vector2(...q)), 72), vinyl('#FFFFFF', { map: motifPiring, clearcoat: 1, clearcoatRoughness: 0.08, roughness: 0.2 }))

// ---------- ombak kecil di sekeliling perahu, dengan buih ----------
function ombak(g) {
  const k = K(g), N = 160, M = 26, bentuk = (u, v) => { const a = u * 2 * PI, q = 1 + 0.2 * v, l = Math.sin(a * 11) * 0.5 + Math.sin(a * 5 + 1) * 0.5; return V(Math.cos(a) * 1.75 * q * (0.62 + 0.38 * v), 0.07 + 0.045 * l * halus(0.2, 0.6, v) * (1 - halus(0.85, 1, v)) - 0.07 * halus(0.86, 1, v), Math.sin(a) * 1.1 * q * (0.3 + 0.7 * v)) }
  const air = canvasTex(1024, 256, (c, w, h) => { const l = c.createLinearGradient(0, h, 0, 0); l.addColorStop(0, '#2E86B8'); l.addColorStop(0.7, '#55B4D8'); l.addColorStop(1, '#8FD6EA'); c.fillStyle = l; c.fillRect(0, 0, w, h); c.strokeStyle = '#F4FCFF'; c.lineCap = 'round'; for (const [y, t] of [[0.12, 16], [0.42, 7], [0.66, 5]]) { c.lineWidth = t; for (let i = 0; i < 11; i++) { const x = (i + y) * w / 11; c.beginPath(); c.moveTo(x, y * h + 8); c.quadraticCurveTo(x + 24, y * h - 12, x + 52, y * h + 8); c.stroke() } } })
  const geo = permukaan((u, v) => bentuk(1 - u, v), N, M), n = geo.attributes.normal
  if (n.getY(Math.floor(n.count / 2)) < 0) { geo.setIndex([...geo.index.array].reverse()); geo.computeVertexNormals() }
  k.put(geo, vinyl('#FFFFFF', { map: air, roughness: 0.2, clearcoat: 1 }))
  const alas = k.put(new THREE.CircleGeometry(1, 64), '#2E86B8', [0, 0.066, 0], { rot: [-PI / 2, 0, 0], scl: [1.12, 0.36, 1] }); alas.userData.tanpaGaris = true
  for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI, p = bentuk(a / (2 * PI), 0.8); k.sph(0.036 + 0.016 * (i % 3), [p.x, p.y + 0.02, p.z], '#F4FCFF', [1.3, 0.75, 1.1]) }
}

// ---------- lengkung datar: gelombang bunyi, cincin, dan garis getar ----------
const busur = (r, t, a0, a1, col, o = {}) => (k, pos = [0, 0, 0]) => { const p = Array.from({ length: 41 }, (_, i) => { const a = a0 + (a1 - a0) * i / 40; return [Math.cos(a) * r, Math.sin(a) * r, 0].map((x, j) => x + pos[j]) }); return k.taper(p, t, t, col, { mat: { clearcoat: 0.7 }, ...o }) }
const cincin = (warna, bidik) => g => { const k = K(g); k.ring(0.56, 0.032, [0, 0.034, 0], warna, [PI / 2, 0, 0]); if (!bidik) return void k.ring(0.68, 0.014, [0, 0.018, 0], '#FFFFFF', [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.cap([Math.cos(a) * 0.4, 0.034, Math.sin(a) * 0.4], [Math.cos(a) * 0.74, 0.034, Math.sin(a) * 0.74], 0.03, warna) } }

const daya = buatDaya({ K, canvasTex })
const kecilkan = (buat, s, hapus) => g => { const q = new THREE.Group(); q.scale.setScalar(s); g.add(q); buat(q); if (hapus) q.remove(q.getObjectByName(hapus)); return q }
const kertas = lengkung => g => {
  const tx = canvasTex(360, 480, (c, w, h) => { c.fillStyle = '#FFFDF4'; c.fillRect(0, 0, w, h); c.fillStyle = '#245745'; c.fillRect(40, 44, 190, 24); c.fillStyle = '#9DB2BE'; for (let i = 0; i < 7; i++) c.fillRect(40, 108 + i * 40, i % 3 === 2 ? 190 : 280, 11); c.strokeStyle = '#D9302C'; c.lineWidth = 9; c.beginPath(); c.arc(270, 408, 36, 0, 2 * PI); c.stroke(); c.strokeStyle = '#2E1F16'; c.lineWidth = 9; c.strokeRect(4, 4, w - 8, h - 8) })
  const m = K(g).put(new THREE.PlaneGeometry(0.21, 0.28, 16, 20), vinyl('#FFFFFF', { map: tx, side: THREE.DoubleSide, roughness: 0.8, clearcoat: 0 })), p = m.geometry.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.105, y = p.getY(i) / 0.14; p.setZ(i, lengkung * (0.045 * Math.cos(x * 1.5 + y * 0.7) + 0.02 * Math.sin(y * 3))) } m.geometry.computeVertexNormals()
}

export const PROPERTI = {
  // karakter
  'kertas-1': kertas(1), 'kertas-2': kertas(-1.2),
  'tusuk-cilok': tusukCilok(3), 'tusuk-cilok-sisa': g => { const k = K(g); tusuk(k, -0.09, 0.4); butirCilok(k, 0.232); butirCilok(k, 0.134) },
  'tusuk-cilok-digigit': g => { const k = K(g); tusuk(k, -0.09, 0.4); butirCilok(k, 0.33, 0.052, true); butirCilok(k, 0.232); butirCilok(k, 0.134) },
  'cilok': g => butirCilok(K(g), 0),
  'cilok-jatuh': g => { const k = K(g); butirCilok(k, 0.052); k.sph(0.09, [0.02, 0.004, 0.01], '#D9692A', [1.15, 0.12, 0.95], { mat: { roughness: 0.15, clearcoat: 1 } }); for (const [x, z, r] of [[-0.12, 0.05, 0.02], [0.14, -0.04, 0.016], [0.1, 0.09, 0.012]]) k.sph(r, [x, 0.004, z], '#D9692A', [1, 0.3, 1]) },
  'not-tunggal': g => { const k = K(g); kepalaNot(k, 0, 0, MERAH); k.cap([0.068, 0.02, 0], [0.068, 0.3, 0], 0.0145, MERAH, kilat); k.taper([[0.068, 0.3, 0], [0.12, 0.235, 0], [0.165, 0.185, 0], [0.15, 0.11, 0]], 0.022, 0.007, MERAH, kilat) },
  'not-ganda': g => { const k = K(g); kepalaNot(k, -0.11, -0.015, BIRU); kepalaNot(k, 0.13, 0.025, BIRU); k.cap([-0.042, 0, 0], [-0.042, 0.27, 0], 0.0145, BIRU, kilat); k.cap([0.198, 0.04, 0], [0.198, 0.31, 0], 0.0145, BIRU, kilat); k.put(rata([[-0.058, 0.24], [0.214, 0.283], [0.214, 0.345], [-0.058, 0.302]], 0.045), BIRU, [0, 0, 0], kilat) },
  'kunci-g': g => { const k = K(g); k.taper([[-0.045, -0.2, 0], [-0.03, -0.24, 0], [0.02, -0.225, 0], [0.03, -0.15, 0], [-0.005, 0.08, 0], [-0.02, 0.2, 0], [0.03, 0.285, 0], [0.066, 0.21, 0], [0.01, 0.1, 0], [-0.085, 0.0, 0], [-0.07, -0.105, 0], [0.02, -0.135, 0], [0.095, -0.07, 0], [0.065, 0.015, 0], [-0.005, 0.01, 0], [-0.028, -0.05, 0]], 0.02, 0.014, EMAS, kilat); k.sph(0.03, [-0.045, -0.2, 0], EMAS, [1, 1, 0.8], kilat) },
  'tifa': g => {
    const k = K(g), H = 0.62, rr = t => 0.075 + 0.055 * Math.abs(2 * t - 1.08) ** 1.5
    const ukir = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#6E3B1C'; c.fillRect(0, 0, w, h); const jalur = (y, t, a, b) => { c.fillStyle = a; c.fillRect(0, y * h, w, t * h); c.fillStyle = b; const n = 14; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(i * w / n, (y + t) * h); c.lineTo((i + 0.5) * w / n, y * h + 6); c.lineTo((i + 1) * w / n, (y + t) * h); c.fill() } }; jalur(0.14, 0.09, '#F4E7CB', '#A8301F'); jalur(0.76, 0.09, '#F4E7CB', '#1D1B1E'); c.strokeStyle = '#F4E7CB'; c.lineWidth = 15; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = (i + 0.5) * w / 6; c.beginPath(); for (let j = 0; j <= 40; j++) { const t = j / 40, a = t * 4 * PI, q = 58 * (1 - t); c.lineTo(x + Math.cos(a) * q, h * 0.5 + Math.sin(a) * q * 1.5) } c.stroke() } })
    const pf = [[0.001, 0], [rr(0) - 0.03, 0]]; for (let i = 0; i <= 28; i++) pf.push([rr(i / 28), 0.004 + (H - 0.004) * i / 28]); pf.push([0.001, H]); const G = new THREE.LatheGeometry(pf.map(q => new THREE.Vector2(...q)), 64); k.put(G, vinyl('#FFFFFF', { map: ukir, roughness: 0.6 }), [0, -H / 2, 0])
    const R = rr(1); k.disc(R + 0.006, 0.045, [0, H / 2 - 0.022, 0], '#E9D3A6', 0.014); k.ring(R + 0.007, 0.0125, [0, H / 2 - 0.03, 0], '#A8301F'); k.ring(rr(0) + 0.002, 0.012, [0, -H / 2 + 0.03, 0], '#3E1F0E')
    k.taper([[R * 0.86, 0.17, 0], [R + 0.075, 0.1, 0], [R + 0.075, -0.06, 0], [0.07, -0.1, 0]], 0.017, 0.017, '#6E3B1C')   // gagang ukir di sisi
    for (let i = 0; i < 9; i++) { const a = i * 2 * PI / 9; k.sph(0.0115, [Math.cos(a) * (R + 0.004), H / 2 - 0.058, Math.sin(a) * (R + 0.004)], '#F4E7CB') }
  },
  'gelombang-bunyi': g => { const k = K(g); [[0.18, EMAS], [0.31, '#F58B3C'], [0.44, MERAH]].forEach(([r, c], i) => busur(r, 0.02 - i * 0.002, -0.75, 0.75, c)(k)) },
  'hembusan-napas': g => { const k = K(g); for (const [x, y, r] of [[0, 0, 0.035], [0.075, 0.018, 0.05], [0.16, -0.004, 0.062], [0.13, 0.065, 0.045], [0.235, 0.035, 0.05], [0.29, -0.01, 0.03]]) k.sph(r, [x, y, 0], '#EAF4FA', [1, 0.9, 0.9]) },
  'payung-terbuka': payungTerbuka,
  ...Object.fromEntries(ISI_JAMU.concat([['#C4541F', '#F4F0E6']]).map(([isi, tutup], i) => ['botol-jamu-' + (i + 1), g => { const add = (geo, c, x = 0, y = 0, z = 0) => K(g).put(geo, typeof c === 'string' ? c : vinyl('#FFFFFF', c), [x, y, z]); botolJamu(add, 0, -0.14, 0, isi, tutup) }])),
  'percikan-jamu': percikanJamu,
  'ujung-selendang': g => {   // ujung kain songket yang dipegang Uni Padang; titik nol di genggaman
    const k = K(g), tx = canvasTex(512, 768, (c, w, h) => { songket(c, w, h, 8, 13); c.fillStyle = '#7F2010'; c.fillRect(0, 0, 26, h); c.fillRect(w - 26, 0, 26, h); c.fillRect(0, h - 110, w, 110); c.fillStyle = '#EBB945'; c.fillRect(0, h - 100, w, 12); c.fillRect(0, h - 22, w, 10); for (let i = 0; i < 10; i++) { c.beginPath(); c.moveTo((i + 0.5) * w / 10, h - 82); c.lineTo((i + 0.9) * w / 10, h - 56); c.lineTo((i + 0.5) * w / 10, h - 30); c.lineTo((i + 0.1) * w / 10, h - 56); c.fill() } })
    const kain = (x, t, d) => { const l = 0.035 + 0.075 * halus(0, 0.7, t); return V(x * l, 0.035 - 0.3 * t, 0.018 * Math.cos(x * 5) * t + 0.03 * Math.sin(t * PI) + d) }
    k.put(permukaan((u, v) => { const l = u * 2, a = l <= 1; return kain((a ? l : 2 - l) * 2 - 1, v, a ? 0.009 : -0.009) }, 56, 40), vinyl('#FFFFFF', { map: tx, roughness: 0.6 }))
    for (let i = 0; i < 9; i++) { const p = kain(i / 4 - 1, 1, 0); k.cap([p.x * 0.96, p.y, p.z], [p.x, p.y - 0.045, p.z], 0.0065, '#C22A1A') }
  },
  'piring-tari': piring,
  'visor-helm': g => { const c = new THREE.Group(); g.add(c); const add = (geo, s) => K(c).put(geo, vinyl(s.color || s, typeof s === 'string' ? {} : s)); visorHelm(add); const b = new THREE.Box3().setFromObject(c).getCenter(V(0, 0, 0)); c.position.sub(b) },
  // Bokem. Gelombang menghadap +z dari mulut; pancuran memancar ke +x dan jatuh di x = 0,62.
  ...Object.fromEntries([EMAS, '#F58B3C', MERAH].map((c, i) => ['gelombang-teriak-' + (i + 1), g => K(g).ring(0.5, 0.0155, [0, 0, 0], c, [0, 0, 0])])),
  'pancuran-air': g => { const k = K(g), jalur = (a, b, z) => Array.from({ length: 15 }, (_, i) => { const u = i / 14; return [a * u, b * u - (b + 1.42) * u * u, z * u] }); k.taper(jalur(0.62, 1.25, 0.1), 0.022, 0.038, '#7CC8F2', { mat: { roughness: 0.12, clearcoat: 1 } }); k.taper(jalur(0.44, 0.9, 0.2), 0.017, 0.028, '#A9DDF8', { mat: { roughness: 0.12, clearcoat: 1 } }) },
  'tetes-air': g => { const k = K(g); k.put(new THREE.LatheGeometry([[0.0005, 0.1], [0.008, 0.075], [0.022, 0.04], [0.034, 0.008], [0.036, -0.012], [0.027, -0.032], [0.0005, -0.043]].reverse().map(q => new THREE.Vector2(...q)), 24), '#7CC8F2', [0, 0, 0], { mat: { roughness: 0.1, clearcoat: 1 } }); k.sph(0.009, [-0.013, 0.004, 0.031], '#FFFFFF') },
  'genangan-air': g => { const k = K(g), biru = { mat: { roughness: 0.08, clearcoat: 1 } }; k.sph(0.2, [0, 0.004, 0], '#7CC8F2', [1, 0.05, 0.72], biru); k.sph(0.11, [0.15, 0.003, 0.07], '#7CC8F2', [1, 0.07, 0.7], biru); k.sph(0.06, [-0.03, 0.012, -0.03], '#D8F1FD', [1.3, 0.06, 0.5]) },
  'lidah': g => { const k = K(g), c = { mat: { roughness: 0.3, clearcoat: 0.8 } }; k.taper([[0, 0, -0.03], [0, -0.012, 0.035], [0, -0.05, 0.07], [0, -0.1, 0.082]], 0.036, 0.042, '#EE6A6E', c); k.taper([[0, 0.034, 0.01], [0, 0.012, 0.062], [0, -0.05, 0.113]], 0.006, 0.006, '#C2464E') },
  'garis-getar': g => { const k = K(g); for (const s of [0, 1]) { const x = s * 0.075, h = 0.13 - s * 0.03; k.taper([[x, -h, 0], [x + 0.03, -h * 0.5, 0], [x - 0.012, 0, 0], [x + 0.03, h * 0.5, 0], [x, h, 0]], 0.0125, 0.0125, '#2E1F16').m.userData.tanpaGaris = true } },
  'motor-ojek': kecilkan(daya.ojek, 1.25, 'helm'),
  'kipas-tertutup': kipasTutup,
  'selendang-melingkar': g => {
    const tx = canvasTex(1024, 128, (c, w, h) => { batik(c, 0, 0, w, h, 0.5); c.fillStyle = '#E3B23C'; c.fillRect(0, 0, w, 12); c.fillRect(0, h - 12, w, 12) })
    const pita = (t, x, d) => { const a = -0.6 + t * 1.86 * PI, q = 0.52 + 0.16 * t, l = 0.075 * Math.min(1, t * 9 + 0.15, (1 - t) * 6 + 0.35), y = 0.02 + 0.2 * Math.sin(t * PI * 1.6) + 0.12 * t; return V(Math.sin(a) * (q + d + 0.03 * x), y + x * l, Math.cos(a) * (q + d + 0.03 * x)) }
    K(g).put(permukaan((u, v) => { const l = v * 2, a = l <= 1; return pita(u, (a ? l : 2 - l) * 2 - 1, a ? 0.008 : -0.008) }, 160, 20), vinyl('#FFFFFF', { map: tx, side: THREE.DoubleSide, roughness: 0.7 }))
  },
  'perahu-klotok': g => perahuKecil(g, { vinyl }),
  'ombak-kecil': ombak,
  // kartu, kotak "?", dan serangan
  'portal-merah': portal('#F0584E', '#B3262B', '#5A1024'),
  'portal-biru': portal('#4FA3E3', '#1F5FA8', '#14285A'),
  'portal-ungu': portal('#C46BF2', '#7A2FB8', '#33115E'),
  'huruf-z': g => { const k = K(g), z = s => [[-0.5, 0.5], [0.5, 0.5], [0.5, 0.26], [-0.1, -0.26], [0.5, -0.26], [0.5, -0.5], [-0.5, -0.5], [-0.5, -0.26], [0.1, 0.26], [-0.5, 0.26]].map(p => p.map(x => x * s)).reverse(); for (const [s, x, y, c] of [[0.13, -0.13, -0.13, '#8FC5EE'], [0.18, 0.03, 0.05, '#5FA8E0'], [0.24, 0.25, 0.29, '#3B86C6']]) k.put(rata(z(s), 0.05), c, [x, y, 0], { rot: [0, 0, 0.12], ...kilat }) },
  'kerbau-lari': g => { daya.kerbau(g, true) },   // bagiannya bernama: tubuh, badan, kepala, napas, ekor, paha-*, betis-*
  // bantal dan selimut kartu Ketiduran tanpa gulingnya, karena karakter yang tidur di sana; panjang ke +X, kepala di -X
  'bantal': g => { const q = new THREE.Group(); daya.ketiduran(q); g.add(...q.children.slice(2, 4)) },
  'selimut': g => { const q = new THREE.Group(); daya.ketiduran(q); g.add(...q.children.slice(q.children.findIndex(m => m.material.map?.image.width === 1024 && m.material.map.image.height === 512))) },
  'mata-intip': g => {   // mata dengan kelopak; kelopak bernama supaya bisa berkedip
    const k = K(g), kc = { mat: { roughness: 0.15, clearcoat: 1 } }, tx = canvasTex(512, 512, (c, w) => { const m = w / 2; c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, w); for (const [r, f] of [[150, '#1F5FA8'], [138, '#3B86C6'], [74, '#1B1420']]) { c.fillStyle = f; c.beginPath(); c.arc(m, m, r, 0, 2 * PI); c.fill() } c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(m - 48, m - 52, 34, 0, 2 * PI); c.fill() })
    const bola = k.sph(0.2, [0, 0, 0], '#FFFFFF', [1.35, 1, 0.5], kc), uv = bola.geometry.attributes.uv, p = bola.geometry.attributes.position; bola.material = vinyl('#FFFFFF', { map: tx, roughness: 0.15, clearcoat: 1 })
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.4 * 1.35, 0.5 + p.getY(i) / 0.4)
    const l = new THREE.Group(); l.name = 'kelopak'; g.add(l); const kulit = new THREE.SphereGeometry(0.212, 48, 24, 0, 2 * PI, 0, PI * 0.36); K(l).put(kulit, vinyl('#F2B632', { side: THREE.DoubleSide }), [0, 0, 0], { scl: [1.35, 1, 0.54] })
    for (const s of [-1, 0, 1]) k.taper([[s * 0.13, 0.17 - Math.abs(s) * 0.03, 0.03], [s * 0.17, 0.235 - Math.abs(s) * 0.03, 0.07]], 0.013, 0.006, '#2E1F16')
  },
  'jejak-kaki': g => { const k = K(g); for (const [s, z] of [[-1, 0.12], [1, -0.12]]) { k.sph(0.1, [s * 0.1, 0.012, z], '#FFD43B', [0.62, 0.12, 1], { mat: { emissive: '#E08A00', emissiveIntensity: 0.55 } }); for (let i = 0; i < 4; i++) k.sph(0.024, [s * 0.1 + (i - 1.5) * 0.034, 0.012, z - 0.125 + Math.abs(i - 1.5) * 0.012], '#FFD43B', [1, 0.4, 1.1], { mat: { emissive: '#E08A00', emissiveIntensity: 0.55 } }) } },
  'joran': g => {   // pegangan di titik nol, ujung joran di atas; talinya digambar adegan
    const k = K(g); k.taper([[0, -0.1, 0], [0, 0.6, 0], [0, 1.2, 0]], 0.028, 0.012, '#D9A44A'); k.taper([[0, -0.12, 0], [0, 0.12, 0]], 0.036, 0.034, '#8A5A2B')
    for (const y of [0.35, 0.65, 0.92]) k.ring(0.026 - y * 0.008, 0.007, [0, y, 0], '#B27C2E', [PI / 2, 0, 0]); k.sph(0.05, [0.05, 0.2, 0], '#3A3540', [0.7, 1, 1])
  },
  'butiran-emas': g => { const k = K(g); for (let i = 0; i < 46; i++) { const a = i * 2.4, t = i / 46, q = 0.12 + 0.2 * ((i * 0.61) % 1), s = 0.016 + 0.02 * ((i * 0.37) % 1) * (1 - 0.5 * t); const m = k.box(2 * s, 2 * s, 2 * s, [Math.cos(a) * q, 0.03 + t * 0.85, Math.sin(a) * q], i % 4 ? (i % 3 ? '#F2B632' : '#FFD75E') : '#FFF3C4', s * 0.4, { mat: { clearcoat: 1 } }); m.rotation.set(i, i * 1.7, i * 0.6) } },
  'cincin-giliran': cincin(EMAS), 'cincin-bidik': cincin('#E1261C', true),
  'petir': g => K(g).put(rata([[0.1, 1.5], [0.34, 1.5], [0.18, 1.02], [0.36, 1.02], [0.08, 0.5], [0.22, 0.5], [-0.14, 0], [-0.02, 0.4], [-0.18, 0.4], [-0.02, 0.86], [-0.2, 0.86]].reverse(), 0.1, 0.02), '#FFD43B', [0, 0, 0], { mat: { clearcoat: 1, emissive: '#7A5200' } }),
}
for (const [n, buat] of Object.entries(PROPERTI)) PROPERTI[n] = g => { buat(g); if (g.userData.bagian) { kartunkanRangka(g); delete g.userData.bagian } else kartunkan(g) }
export const properti = n => { const g = new THREE.Group(); g.name = n; PROPERTI[n](g); return g }

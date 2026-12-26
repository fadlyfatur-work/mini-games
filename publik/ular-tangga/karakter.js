// Sepuluh karakter Ular Tangga Nusantara (desain yang disetujui di karakter.html, gaya kartun).
// Dipakai papan-kartun.html sebagai bidak dan kartu.html sebagai gambar. Bahan dibuat oleh pemanggil,
// supaya karakter mengikuti gaya vinil papan.
import * as THREE from 'three'

const P = Math.PI
// Bagian yang bisa digerakkan sendiri saat animasi. Tiap mesh mencatat bagiannya; SENDI menyimpan titik putarnya.
// "Kanan" dan "Kiri" menurut karakter: tangan kanan ada di x negatif.
let BAGIAN = 'badan', SENDI = {}
const bagian = (nama, sendi) => { BAGIAN = nama; if (sendi) SENDI[nama] = sendi.clone() }
const INDUK = { kepala: 'badan', topi: 'kepala', pet: 'topi', visor: 'topi', pisang: 'topi', bakul: 'badan', botol: 'bakul', kumis: 'kepala', selendang: 'badan', lenganKanan: 'badan', tanganKanan: 'lenganKanan', barangKanan: 'tanganKanan', isiEs: 'barangKanan', kantongEs: 'barangKanan', lenganKiri: 'badan', tanganKiri: 'lenganKiri', barangKiri: 'tanganKiri' }
const HY = 1.27 // pusat kepala
const HR = 0.28 // jari-jari kepala

// Profil badan berbentuk lonceng, dihaluskan dengan spline
const prof = new THREE.SplineCurve([
  [0, 0], [0.43, 0], [0.455, 0.03], [0.44, 0.1], [0.39, 0.33], [0.31, 0.6], [0.22, 0.84], [0.16, 0.96], [0.12, 1.02], [0, 1.05],
].map(a => new THREE.Vector2(a[0], a[1]))).getPoints(90).map(p => new THREE.Vector2(Math.max(0, p.x), Math.max(0, p.y)))
function idxAt(y) { for (let j = 6; j < prof.length; j++) if (prof[j].y >= y) return j; return prof.length - 1 }
const vAt = y => idxAt(y) / (prof.length - 1)
const Y = (y, h) => (1 - vAt(y)) * h

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
function bandAt(g, w, h, y, px, color) { g.fillStyle = color; g.fillRect(0, Y(y, h) - px / 2, w, px) }

// ---------- helm full face klasik (Bang Ojek): cangkang, dagu berventilasi, karet hitam, dan pet ----------
const rad = d => d * P / 180, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const arahHelm = (az, el) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
const HELM = new THREE.Vector3(0.335, 0.35, 0.36), HELM_Y = HY + 0.005, HELM_DAGU = 0.44, HELM_BAWAH = -0.35
// titik di permukaan helm untuk satu arah; bagian depan bawah didorong ke depan menjadi pelindung dagu
function titikHelm(d, tebal = 0) {
  const p = d.clone().multiply(HELM).addScaledVector(d, tebal); if (d.y < 0) p.y = d.y * HELM_DAGU
  p.z += (0.12 * sm(-0.1, -0.45, d.y) + 0.09 * sm(-0.42, -0.8, d.y)) * sm(0.1, 0.62, d.z)
  p.y = Math.max(p.y, HELM_BAWAH); p.y += HELM_Y; return p
}
function permukaan(f, nu, nv) {
  const pos = [], uv = [], idx = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  // jahitan u = 0 dan u = 1 memakai normal yang sama bila titiknya berimpit
  const n = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3()
  for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; v.fromArray(pos, a * 3); w.fromArray(pos, b * 3); if (v.distanceTo(w) < 1e-6) { v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z) } }
  return g
}
function helmFullFace(add, warna) {
  const KARET = '#1E1E20', LOGAM = '#D5D9DC'
  // tepi bukaan wajah: lebar 62 derajat ke samping, cukup tinggi supaya alis sampai mulut terlihat
  const tepi = a => { const c = Math.cos(a), s = Math.sin(a), k = x => Math.sign(x) * Math.abs(x) ** 0.8; return arahHelm(rad(62) * k(c), rad(s > 0 ? 30 : 27) * k(s)) }
  add(permukaan((u, v) => {
    const e = tepi(u * 2 * P), b = Math.acos(e.z), h = Math.hypot(e.x, e.y), t = b + (P - b) * v
    return titikHelm(new THREE.Vector3(e.x / h * Math.sin(t), e.y / h * Math.sin(t), Math.cos(t)))
  }, 128, 56), warna)
  const loop = (f, r, c) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 72 }, (_, i) => f(i / 72 * 2 * P)), true), 144, r, 12, true), c)
  // busa dalam: menutup celah antara tepi helm dan kepala
  add(permukaan((u, v) => { const e = tepi(u * 2 * P); const k = e.clone(); k.y *= k.y < 0 ? 1.75 : 1.3; k.normalize(); return titikHelm(e).lerp(k.multiplyScalar(HR * 0.97).add(new THREE.Vector3(0, HY, 0)), 1 - v) }, 96, 6), '#2B2B2E')
  loop(a => titikHelm(tepi(a)), 0.021, KARET)
  const elBawah = Math.asin(HELM_BAWAH / HELM_DAGU)
  loop(a => titikHelm(arahHelm(a, elBawah)), 0.018, KARET)
  // ventilasi dagu
  for (let i = -2; i <= 2; i++) {
    const a = titikHelm(arahHelm(rad(i * 9), rad(-34 - Math.abs(i)))), b = titikHelm(arahHelm(rad(i * 9.5), rad(-47))), d = b.clone().sub(a)
    const m = add(new THREE.CapsuleGeometry(0.0125, d.length(), 6, 12), KARET); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
  }
  bagian('pet', new THREE.Vector3(0, HELM_Y + 0.12, 0))
  // pet: pita menempel di dahi lalu melengkung ke depan; sisi atas dan bawah satu pelat tertutup
  const pet = (u, v, t) => {
    const az = rad(58) * u, pita = 0.32, el = rad(54 - 16 * Math.min(1, v / pita) - 7 * u * u), p = titikHelm(arahHelm(az, el), 0.008 + t)
    const k = Math.max(0, (v - pita) / (1 - pita)), L = 0.16 * (1 - 0.72 * u ** 4) * k
    p.z += L; p.x += L * 0.22 * u; p.y += L * 0.38 - 0.04 * u * u * k; return p
  }
  const NV = 20
  add(permukaan((u, v) => { const k = v * 2 * NV; return k <= NV ? pet(u * 2 - 1, k / NV, 0.016) : pet(u * 2 - 1, 2 - k / NV, 0) }, 48, 2 * NV), KARET)
  const kancing = (p, d) => { const m = add(new THREE.SphereGeometry(0.024, 24, 16), LOGAM, p.x, p.y, p.z, null, [1, 1, 0.55]); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d) }
  for (const u of [-0.78, 0, 0.78]) { const d = arahHelm(rad(58) * u, rad(47 - 7 * u * u)); kancing(titikHelm(d, 0.026), d) }
  bagian('topi')
  for (const s of [-1, 1]) { const d = arahHelm(s * rad(88), rad(-24)); kancing(titikHelm(d, 0.004), d) }
}

// kaca helm: menutup bukaan wajah saat Bang Ojek takut; warna gelap tembus pandang supaya matanya masih terlihat
function visorHelm(add) {
  const kaca = (u, v, t) => { const az = rad(74) * (u * 2 - 1), k = 1 - 0.1 * (u * 2 - 1) ** 2; return titikHelm(arahHelm(az, rad(34 * k - 66 * k * v)), 0.016 + t) }
  add(permukaan((u, v) => { const k = v * 2; return k <= 1 ? kaca(u, k, 0.008) : kaca(u, 2 - k, 0) }, 48, 48), { color: '#23313F', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.62 })
  const tepi = []; for (let i = 0; i < 80; i++) { const q = i / 20, n = Math.floor(q), f = q - n; tepi.push(n === 0 ? kaca(f, 0, 0.004) : n === 1 ? kaca(1, f, 0.004) : n === 2 ? kaca(1 - f, 1, 0.004) : kaca(0, 1 - f, 0.004)) }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tepi, true), 160, 0.009, 8, true), '#1E1E20')
  add(permukaan((u, v) => kaca(0.24 + 0.09 * v + 0.07 * u, 0.12 + 0.5 * v, 0.0105), 6, 16), { color: '#FFFFFF', transparent: true, opacity: 0.55 })   // kilau
}

// HP di tangan kanan: layar menghadap depan dan menampilkan peta antar
function hpDiTangan(add, kulit) {
  const W = 0.135, T = 0.235, R = 0.022, rot = new THREE.Euler(-0.32, -0.12, 0.1), c = new THREE.Vector3(-0.405, 0.655, 0.105)
  const di = (x, y, z) => new THREE.Vector3(x, y, z).applyEuler(rot).add(c), pasang = (geo, spec, x, y, z) => { const p = di(x, y, z); return add(geo, spec, p.x, p.y, p.z, [rot.x, rot.y, rot.z]) }
  const s = new THREE.Shape(), a = W / 2 - 0.004, b = T / 2 - 0.004
  s.moveTo(-a + R, -b); s.lineTo(a - R, -b); s.absarc(a - R, -b + R, R, -P / 2, 0); s.lineTo(a, b - R); s.absarc(a - R, b - R, R, 0, P / 2); s.lineTo(-a + R, b); s.absarc(-a + R, b - R, R, P / 2, P); s.lineTo(-a, -b + R); s.absarc(-a + R, -b + R, R, P, P * 1.5)
  const badan = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 10 }); badan.translate(0, 0, -0.007)
  pasang(badan, '#26262B', 0, 0, 0)
  const layar = canvasTex(256, 448, (g, w, h) => {
    g.fillStyle = '#DDEBD3'; g.fillRect(0, 0, w, h)
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#FFFFFF'; g.lineWidth = 34
    for (const l of [[0, 130, 256, 90], [0, 300, 256, 330], [70, 0, 90, 448], [190, 0, 176, 448]]) { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke() }
    g.strokeStyle = '#1C8A45'; g.lineWidth = 20; g.beginPath(); g.moveTo(86, 372); g.lineTo(83, 312); g.lineTo(180, 322); g.lineTo(186, 150); g.stroke()
    g.fillStyle = '#1C8A45'; g.beginPath(); g.arc(86, 372, 24, 0, P * 2); g.fill()
    g.fillStyle = '#D93A2F'; g.beginPath(); g.arc(186, 104, 38, P * 0.85, P * 2.15); g.lineTo(186, 164); g.closePath(); g.fill(); g.fillStyle = '#FFF'; g.beginPath(); g.arc(186, 104, 14, 0, P * 2); g.fill()
  })
  pasang(new THREE.PlaneGeometry(W - 0.018, T - 0.022), { map: layar, roughness: 0.3 }, 0, 0, 0.0118)
  pasang(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 20).rotateX(P / 2), '#8C9097', -0.035, 0.085, -0.013)
}

// lambang punggung jaket Bang Ojek: helm di atas roda, nama "OJEK" (rancangan sendiri, bukan merek yang ada)
function logoOjek(g, cx, cy, k) {
  g.save(); g.translate(cx, cy); g.scale(k * 1.14, k)   // 1,14: imbangi tekstur yang memendek ke arah tegak
  g.fillStyle = '#FFF6E0'; g.beginPath(); g.arc(0, -40, 92, 0, P * 2); g.fill()
  g.strokeStyle = '#14532B'; g.lineWidth = 9; g.beginPath(); g.arc(0, -40, 78, 0, P * 2); g.stroke()
  g.fillStyle = '#1C8A45'; g.beginPath(); g.arc(4, -46, 47, P * 0.86, P * 2.12); g.lineTo(40, -8); g.lineTo(-52, -8); g.closePath(); g.fill()
  g.fillStyle = '#14532B'; g.beginPath(); g.roundRect(-58, -54, 62, 27, 12); g.fill(); g.beginPath(); g.moveTo(-76, -76); g.lineTo(-18, -84); g.lineTo(-22, -68); g.closePath(); g.fill()
  g.fillStyle = '#F2B632'; g.beginPath(); g.roundRect(-52, 2, 104, 12, 6); g.fill()
  g.font = '400 92px "Lilita One", "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = '#14532B'; g.strokeText('OJEK', 0, 106); g.fillStyle = '#FFF6E0'; g.fillText('OJEK', 0, 106)
  g.restore()
}

// ---------- penari Bali (Gek Penari): kebaya brokat, kain batik, selendang, rambut panjang terikat, kipas ----------
const TINTA_BATIK = '#2A1710'
function batik(g, x0, y0, w, h, k = 1) {   // dasar oranye, isen titik muda, bunga dan sulur hitam
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.translate(x0, y0)
  g.fillStyle = '#D9862A'; g.fillRect(0, 0, w, h)
  g.strokeStyle = '#EDB45C'; g.lineWidth = 5 * k; g.lineCap = 'round'; g.setLineDash([2 * k, 13 * k])
  for (let x = -h; x < w + h; x += 22 * k) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h * 0.5, h); g.stroke() }
  g.setLineDash([])
  const dx = w / Math.max(1, Math.round(w / (228 * k))), dy = 176 * k
  for (let j = -1; j * dy < h + dy; j++) for (let i = -1; i * dx < w + dx; i++) {
    const s = (i + j) % 2 ? -1 : 1
    g.save(); g.translate((i + (j % 2 ? 0.5 : 0)) * dx, j * dy + 70 * k); g.scale(k * s, k); g.strokeStyle = g.fillStyle = TINTA_BATIK
    g.lineWidth = 7; g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(10, 90, 74, 84, 92, 34); g.stroke()
    for (const [x, y, a] of [[16, 74, 0.7], [48, 84, 2.4], [74, 60, 0.4], [94, 22, 1.9]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(14, 0, 19, 8, 0, 0, P * 2); g.fill(); g.restore() }
    for (let n = 0; n < 7; n++) { const a = n * P * 2 / 7; g.beginPath(); g.ellipse(Math.cos(a) * 24, Math.sin(a) * 24, 17, 10, a, 0, P * 2); g.fill() }
    g.fillStyle = '#EDB45C'; g.beginPath(); g.arc(0, 0, 10, 0, P * 2); g.fill(); g.restore()
  }
  g.restore()
}
function pakaianPenari(g, w, h, kulit) {
  // brokat putih: bunga kecil dan garis renda berwarna gading
  g.strokeStyle = g.fillStyle = '#DDD6C8'; g.lineWidth = 4
  for (let j = 0; j < 14; j++) for (let i = 0; i < 26; i++) {
    const x = (i + (j % 2) * 0.5) * w / 26, y = Y(1.0, h) + j * 58
    for (let n = 0; n < 5; n++) { const a = n * P * 2 / 5 - P / 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 9, 6, a, 0, P * 2); g.stroke() }
    g.beginPath(); g.arc(x, y, 4, 0, P * 2); g.fill(); g.beginPath(); g.arc(x + w / 52, y, 3, 0, P * 2); g.fill()
  }
  // kain batik di bawah tepi kebaya yang berlekuk dan meruncing di depan
  const tepi = x => { const u = x / w - 0.5; return Y(0.43 - 0.1 * Math.exp(-((u / 0.07) ** 2)), h) + 9 * Math.abs(Math.sin(x / w * P * 40)) }
  g.save(); g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, tepi(x)); g.lineTo(w, h); g.closePath(); g.clip()
  batik(g, 0, Y(0.44, h), w, h - Y(0.44, h)); g.restore()
  g.strokeStyle = '#CFC6B4'; g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, tepi(x) - 7); g.stroke()
  // lipatan kain di depan
  g.strokeStyle = 'rgba(74,38,14,.55)'; g.lineWidth = 7; g.beginPath(); g.moveTo(w * 0.53, Y(0.36, h)); g.quadraticCurveTo(w * 0.555, Y(0.2, h), w * 0.545, h); g.stroke()
  batik(g, 0, Y(0.66, h), w, Y(0.59, h) - Y(0.66, h), 0.5)   // selendang pinggang
  g.fillStyle = '#8A4E16'; for (const y of [0.66, 0.59]) g.fillRect(0, Y(y, h) - 3, w, 6)
  // garis leher dan kalung
  const cx = w / 2, a = Y(1.04, h), b = Y(0.83, h)
  g.fillStyle = kulit; g.strokeStyle = '#CFC6B4'; g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 430, a - 60); g.bezierCurveTo(cx - 330, b - 60, cx - 130, b + 22, cx, b - 14); g.bezierCurveTo(cx + 130, b + 22, cx + 330, b - 60, cx + 430, a - 60); g.closePath(); g.fill(); g.stroke()
}
// titik tepat di permukaan badan pada sudut az (0 = depan) dan tinggi y, digeser keluar sejauh t
const diBadan = (az, y, t = 0) => { const j = idxAt(y), a = prof[j - 1], b = prof[j], rr = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y) + t; return new THREE.Vector3(Math.sin(az) * rr, y, Math.cos(az) * rr) }
// garis rambut yang disisir ke belakang: [sudut keliling wajah, sudut dari arah depan]
const GARIS = [[-90, 132], [-45, 116], [-22, 98], [-6, 76], [12, 66], [40, 54], [64, 49], [80, 52], [90, 56]]
const batas = (a, G = GARIS) => { let g = Math.asin(Math.sin(a)) / P * 180, i = 0; while (i < G.length - 2 && G[i + 1][0] < g) i++; const [p, q] = [G[i], G[i + 1]]; return rad(p[1] + (q[1] - p[1]) * (g - p[0]) / (q[0] - p[0])) }
const arahR = (a, b) => V3(Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b))
const V3 = (x, y, z) => new THREE.Vector3(x, y, z)
function perkakas(add) {
  const taruh = (geo, spec, p, q) => { const m = add(geo, spec, p.x, p.y, p.z); if (q) m.quaternion.copy(q); return m }
  const batang = (a, b, r, c) => { const d = b.clone().sub(a); return taruh(new THREE.CapsuleGeometry(r, d.length(), 8, 24), c, a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize())) }
  const bola = (r, c, p, scl) => add(new THREE.SphereGeometry(r, 28, 20), c, p.x, p.y, p.z, null, scl)
  const lenganPendek = (a, siku, t, map, warna, kulit) => {   // lengan baju sampai dekat siku, lalu lengan bawah
    const sisi = a.x < 0 ? 'Kanan' : 'Kiri', lama = BAGIAN; bagian('lengan' + sisi, a); SENDI['barang' + sisi] = t.clone()
    const d = siku.clone().sub(a), n = d.clone().normalize(), L = d.length() * 0.8
    taruh(new THREE.CylinderGeometry(0.088, 0.07, L, 40, 1).translate(0, L / 2, 0), { map }, a, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n)); bola(0.0705, warna, a)
    batang(a.clone().addScaledVector(n, 0.1), siku, 0.05, kulit); bagian('tangan' + sisi, siku); batang(siku, t, 0.047, kulit); bagian(lama)
  }
  const lenganPanjang = (a, siku, t, map, warna, manset, kulit) => {
    const sisi = a.x < 0 ? 'Kanan' : 'Kiri', lama = BAGIAN; bagian('lengan' + sisi, a); SENDI['barang' + sisi] = t.clone()
    const u = t.clone().lerp(siku, 0.26), d = t.clone().sub(siku).normalize(), tab = (p, q, r0, r1) => { const n = q.clone().sub(p), L = n.length(); taruh(new THREE.CylinderGeometry(r1, r0, L, 36, 1).translate(0, L / 2, 0), { map }, p, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n.normalize())) }
    tab(a, siku, 0.074, 0.066); bola(0.0745, warna, a); bola(0.0665, warna, siku); bagian('tangan' + sisi, siku); tab(siku, u, 0.066, 0.058); batang(u, t, 0.04, kulit)
    taruh(new THREE.TorusGeometry(0.055, 0.012, 12, 32), manset, u, new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d)); bola(0.068, kulit, t); bagian(lama)
  }
  return { taruh, batang, bola, lenganPendek, lenganPanjang }
}
function profilBaju(y0, y1) {   // baju longgar: sedikit di luar badan, melebar di tepi bawah
  const rr = y => { const j = idxAt(y), a = prof[j - 1], b = prof[j]; return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y) }, titik = [new THREE.Vector2(rr(y0) - 0.005, y0 + 0.004)]
  for (let i = 0; i <= 48; i++) { const t = i / 48, y = y0 + (y1 - y0) * t; titik.push(new THREE.Vector2(rr(y) + 0.006 + 0.026 * (1 - t) ** 0.7, y)) }
  return titik
}
function penariBali(add, kulit) {
  const PUTIH = '#F6F3EC', RAMBUT = '#1C1412', EMAS = '#E3B23C'
  const { taruh, batang, bola } = perkakas(add)
  // rambut disisir ke belakang dari belahan tengah; dahi, pipi, dan dagu tetap terbuka
  bagian('kepala')
  const luar = d => d.clone().multiplyScalar(0.308).add(V3(0, HY, 0))
  const helai = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = RAMBUT; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { g.fillStyle = i % 3 ? '#322521' : '#4A3830'; g.fillRect((i * 0.618 % 1) * w, 0, 1.5 + i % 3, h) } })
  add(permukaan((u, v) => {
    const a = u * 2 * P - P / 2, b0 = batas(a), naik = Math.min(1, v / 0.12), b = b0 + (P - b0) * Math.max(0, v - 0.12) / 0.88, d = arahR(a, b)
    const belah = Math.exp(-(((a - P / 2) / 0.07) ** 2)) * (1 - sm(1.5, 2.4, b)), ombak = 0.0035 * Math.cos(a * 22) * (1 - sm(2.4, 3.0, b))
    return d.multiplyScalar(HR * 0.985 + (0.026 - 0.02 * belah + ombak) * Math.sin(naik * P / 2)).add(V3(0, HY, 0))
  }, 220, 50), { map: helai })
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.05, 24, 18), kulit, s * 0.276, HY - 0.055, 0.035, [0, s * 0.35, 0], [0.5, 1.15, 0.8])   // telinga
  const jalur = new THREE.CatmullRomCurve3([V3(0, 1.21, -0.27), V3(0, 1.08, -0.335), V3(0, 0.96, -0.315), V3(0, 0.8, -0.33), V3(0, 0.62, -0.385), V3(0, 0.46, -0.44), V3(0, 0.34, -0.475)])
  const tebal = [[0, 0.09], [0.14, 0.052], [0.3, 0.085], [0.55, 0.1], [0.8, 0.075], [0.95, 0.03], [1, 0.002]]
  const jari = v => { let i = 0; while (i < tebal.length - 2 && tebal[i + 1][0] < v) i++; const [a, b] = [tebal[i], tebal[i + 1]]; return a[1] + (b[1] - a[1]) * sm(0, 1, (v - a[0]) / (b[0] - a[0])) }
  add(permukaan((u, v) => { const c = jalur.getPoint(v), k = jari(v), a = -u * 2 * P; return V3(c.x + Math.cos(a) * k * 1.15 * (1 + 0.05 * Math.cos(6 * a)), c.y, c.z + Math.sin(a) * k * 0.62) }, 48, 60), { map: helai })
  add(new THREE.TorusGeometry(0.052, 0.02, 14, 40), EMAS, 0, 1.075, -0.335, [P / 2 - 0.1, 0, 0], [1.15, 0.8, 1])
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.055, 28, 20), '#D9862A', s * 0.075, 1.085, -0.365, [0, 0, s * 0.35], [1.25, 0.75, 0.5])
  // bunga emas di telinga kiri, anting, kalung, dan bros
  const bunga = (p, d, r, c1, c2) => { const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d); for (let i = 0; i < 5; i++) { const a = i * P * 2 / 5 + 0.3, m = taruh(new THREE.SphereGeometry(r, 20, 14), c1, p.clone().add(V3(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15, 0).applyQuaternion(q)), q); m.scale.set(1, 1, 0.45) } bola(r * 0.6, c2, p.clone().addScaledVector(d, r * 0.4)) }
  { const d = arahHelm(rad(70), rad(12)); bunga(luar(d).addScaledVector(d, 0.012), d, 0.036, '#FFF1C9', EMAS) }
  for (const s of [-1, 1]) bola(0.022, EMAS, V3(s * 0.29, HY - 0.13, 0.045))
  bagian('badan'); for (let i = -5; i <= 5; i++) bola(i ? 0.0085 : 0.017, EMAS, diBadan(i * 0.15, 0.905 + i * i * 0.0034, 0.004))
  { const p = diBadan(0.36, 0.77, 0.008), d = V3(p.x, 0.05, p.z).normalize(); bunga(p, d, 0.021, EMAS, '#F8DF92'); for (const [a, y] of [[0.16, 0.785], [0.24, 0.745], [0.54, 0.745]]) bola(0.013, EMAS, diBadan(a, y, 0.004)) }
  // simpul dan juntai selendang di sisi kanan penari
  const kain = canvasTex(256, 512, (g, w, h) => { batik(g, 0, 0, w, h, 0.62); g.strokeStyle = '#2E1F16'; g.lineWidth = 16; g.strokeRect(0, 0, w, h); g.fillStyle = '#2E1F16'; g.fillRect(0, h / 2 - 8, w, 16) })
  const juntai = (az, lebar, y1, miring) => { add(permukaan((u, v) => { const k = v * 2, depan = k <= 1, t = depan ? k : 2 - k, y = 0.625 - (0.625 - y1) * t; return diBadan(az + miring * t + (u - 0.5) * lebar * (1 + 0.5 * t), y - (u - 0.5) * 0.05 * t, (depan ? 0.03 : 0.012) + 0.008 * Math.cos(u * P * 4) * t) }, 24, 40), { map: kain }).userData.tanpaGaris = true }   // tepi gelap sudah digambar di kain
  juntai(-0.62, 0.3, 0.2, -0.04); juntai(-0.8, 0.24, 0.32, -0.16)
  { const p = diBadan(-0.66, 0.625, 0.03); const m = bola(0.052, { map: kain }, p, [1.05, 0.85, 0.7]); m.rotation.y = -0.66 }
  // lengan: kanan memegang kipas, kiri terangkat dengan telapak terbuka
  const bahu = s => V3(s * 0.2, 0.845, 0.01)
  const siku = { k: V3(-0.4, 0.7, 0.05), l: V3(0.4, 0.73, 0.05) }, tangan = { k: V3(-0.45, 0.66, 0.2), l: V3(0.47, 0.93, 0.12) }
  for (const [b, e, t] of [[bahu(-1), siku.k, tangan.k], [bahu(1), siku.l, tangan.l]]) {
    const sisi = b.x < 0 ? 'Kanan' : 'Kiri'; bagian('lengan' + sisi, b); SENDI['barang' + sisi] = t.clone()
    batang(b, e, 0.066, PUTIH); const u = t.clone().lerp(e, 0.34); bagian('tangan' + sisi, e); batang(e, u, 0.058, PUTIH)
    const d = t.clone().sub(e).normalize(); taruh(new THREE.TorusGeometry(0.056, 0.014, 12, 32), '#E4DCCB', u.clone().addScaledVector(d, 0.03), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d))
  }
  bagian('tanganKanan'); bola(0.066, kulit, tangan.k)
  bagian('tanganKiri'); bola(0.066, kulit, tangan.l)
  bagian('barangKanan')
  // kipas hitam berlipit, terbuka dari genggaman ke atas dan ke luar
  const pusat = tangan.k.clone().add(V3(0, 0.005, 0.045)), N = 13, a0 = rad(48), a1 = rad(196), RK = 0.265
  const rusuk = canvasTex(832, 128, (g, w, h) => { g.fillStyle = '#26222A'; g.fillRect(0, 0, w, h); for (let i = 0; i < N; i++) { g.fillStyle = '#3B3540'; g.fillRect((i + 0.5) * w / N, 0, w / N / 2, h) } })
  add(permukaan((u, v) => {
    const k = v * 2, depan = k <= 1, t = depan ? k : 2 - k, a = a1 + (a0 - a1) * u, q = 0.03 + (RK - 0.03) * t, l = Math.abs(((u * N) % 1) * 2 - 1)
    return V3(Math.cos(a) * q, Math.sin(a) * q, (depan ? -0.006 : 0.006) + (l - 0.5) * 0.022 * t).applyEuler(new THREE.Euler(-0.18, 0.16, 0)).add(pusat)
  }, N * 4, 24), { map: rusuk })
  for (const a of [a0, a1]) batang(pusat.clone(), pusat.clone().add(V3(Math.cos(a) * RK, Math.sin(a) * RK, 0).applyEuler(new THREE.Euler(-0.18, 0.16, 0))), 0.0095, '#141216')
  bola(0.011, EMAS, pusat.clone().add(V3(-0.03, 0.012, 0.018)))
}

// ---------- mama penjual pisang (Mama Papeda): baju merah muda, sarung kotak, bakul di kepala, rambut ikal terikat ----------
function tabung(kurva, seg, r, k, nr = 12) {   // pipa lentur; k(t) mengatur tebal sepanjang jalur
  const g = new THREE.TubeGeometry(kurva, seg, r, nr, false), p = g.attributes.position, v = new THREE.Vector3()
  for (let i = 0; i <= seg; i++) { const c = kurva.getPointAt(i / seg), t = k(i / seg); for (let j = 0; j <= nr; j++) { const n = i * (nr + 1) + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(t).add(c); p.setXYZ(n, v.x, v.y, v.z) } }
  return g
}
function gabung(daftar) {
  const pos = [], nor = [], uv = [], idx = []; let n = 0
  for (const g of daftar) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); for (const i of g.index.array) idx.push(i + n); n += g.attributes.position.count }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g
}
function sarungKotak(g, w, h, kulit) {
  g.fillStyle = '#A8242F'; g.fillRect(0, 0, w, h)
  const N = 36, c = w / N, baris = []; for (let y = 0; y < 0.52; y += 0.036) baris.push([Y(y + 0.036, h), Y(y, h)])
  g.fillStyle = 'rgba(92,14,26,.5)'
  for (let i = 0; i < N; i += 2) g.fillRect(i * c, 0, c, h)
  baris.forEach(([a, b], i) => { if (i % 2) g.fillRect(0, a, w, b - a) })
  g.fillStyle = '#F1CFC6'; for (let i = 0; i < N; i++) g.fillRect((i + 0.5) * c - 2.5, 0, 5, h)
  for (const [a, b] of baris) g.fillRect(0, (a + b) / 2 - 2.5, w, 5)
  g.fillStyle = kulit; g.fillRect(0, 0, w, Y(0.9, h))
}
function mamaMaluku(add, kulit) {
  const BAJU = '#EDBBD6', RAMBUT = '#241915', { batang, bola, lenganPendek } = perkakas(add)
  // baju longgar merah muda berbunga kecil, jatuh di atas sarung
  const y0 = 0.42, y1 = 0.99, titik = profilBaju(y0, y1)
  const bunga = (g, x, y, k) => { g.fillStyle = '#C65C98'; for (let n = 0; n < 5; n++) { const a = n * P * 2 / 5 - P / 2; g.beginPath(); g.arc(x + Math.cos(a) * 9 * k, y + Math.sin(a) * 9 * k, 6 * k, 0, P * 2); g.fill() } g.fillStyle = '#FFF3D6'; g.beginPath(); g.arc(x, y, 5 * k, 0, P * 2); g.fill() }
  const kain = (w, h, nx, ny, k) => (g) => { g.fillStyle = BAJU; g.fillRect(0, 0, w, h); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + (j % 2 ? 0.75 : 0.25)) * w / nx, y = (j + 0.5) * h / ny; bunga(g, x, y, k); g.fillStyle = '#FBE6F1'; for (const d of [-1, 1]) { g.beginPath(); g.arc(x + d * w / nx * 0.25, y + h / ny * 0.5 * d, 4 * k, 0, P * 2); g.fill() } } }
  add(new THREE.LatheGeometry(titik, 96, P), { map: canvasTex(2048, 1024, (g, w, h) => {
    kain(w, h, 22, 9, 1.35)(g)
    const cx = w / 2, garis = (c, l) => { g.strokeStyle = c; g.lineWidth = l; g.stroke() }
    g.fillStyle = '#F4D2E4'; g.fillRect(cx - 40, 0, 80, h); g.beginPath(); g.moveTo(cx - 40, 0); g.lineTo(cx - 40, h); g.moveTo(cx + 40, 0); g.lineTo(cx + 40, h); garis('#B9578C', 5)
    g.fillStyle = '#D98AB6'; g.fillRect(0, h - 26, w, 26)
    // leher V dan kerah
    g.fillStyle = kulit; g.beginPath(); g.moveTo(cx - 330, -10); g.lineTo(cx, 250); g.lineTo(cx + 330, -10); g.fill()
    for (const s of [-1, 1]) { g.fillStyle = '#F9E2EE'; g.beginPath(); g.moveTo(cx + s * 330, -10); g.lineTo(cx, 250); g.lineTo(cx + s * 190, 300); g.quadraticCurveTo(cx + s * 420, 170, cx + s * 560, -10); g.closePath(); g.fill(); garis('#B9578C', 6) }
  }) })
  for (const y of [0.79, 0.71, 0.62, 0.53]) { const m = bola(0.016, '#FFF8F1', diBadan(0, y, 0.012 + 0.026 * (1 - (y - y0) / (y1 - y0)) ** 0.7)); m.scale.set(1, 1, 0.5) }
  // lengan: baju sampai siku; tangan kanan naik menopang bakul, tangan kiri turun
  const kainLengan = canvasTex(512, 256, (g, w, h) => { kain(w, h, 5, 3, 1.5)(g); g.fillStyle = '#D98AB6'; g.fillRect(0, 0, w, 20) })
  const BY = 1.6, tKanan = V3(-0.272, 1.685, 0.178), tKiri = V3(0.455, 0.47, 0.07)
  lenganPendek(V3(-0.17, 0.85, 0), V3(-0.47, 1.2, 0.03), tKanan, kainLengan, BAJU, kulit); lenganPendek(V3(0.17, 0.85, 0), V3(0.39, 0.66, 0.02), tKiri, kainLengan, BAJU, kulit)
  bagian('tanganKanan'); bola(0.068, kulit, tKanan)
  const rBakul = y => 0.2 + 0.125 * Math.sin(Math.min(1, (y - BY) / 0.3) * P / 2) ** 0.85   // jari-jari bakul pada ketinggian y
  bagian('tanganKiri'); bola(0.066, kulit, tKiri); bagian('kepala')
  // rambut ikal: lapisan bergelombang di kepala, ikal kecil di pelipis, dan ekor ikal terikat di belakang
  add(permukaan((u, v) => {
    const a = u * 2 * P - P / 2, b0 = batas(a), b = b0 + (P - b0) * Math.max(0, v - 0.1) / 0.9
    const ikal = 0.0095 * Math.cos(a * 15 + 2.2 * Math.sin(b * 7)) * (1 - sm(2.5, 3.05, b))
    return arahR(a, b).multiplyScalar(HR * 0.985 + (0.03 + ikal) * Math.sin(Math.min(1, v / 0.1) * P / 2)).add(V3(0, HY, 0))
  }, 260, 70), RAMBUT)
  const ikal = (a, b, c, lilit, R, r, fase) => {   // satu helai ikal berpilin sepanjang lengkung a-b-c
    const q = new THREE.QuadraticBezierCurve3(a, b, c), pt = []
    for (let i = 0; i <= lilit * 10; i++) { const t = i / (lilit * 10), w = R * Math.sin(Math.min(1, t * 4) * P / 2), f = fase + t * lilit * 2 * P; pt.push(q.getPoint(t).add(V3(Math.cos(f) * w, 0, Math.sin(f) * w))) }
    return tabung(new THREE.CatmullRomCurve3(pt), lilit * 14, r, t => 0.001 + Math.min(1, Math.sin(Math.min(1, t * 8) * P / 2)) * (1 - sm(0.82, 1, t) * 0.98), 8)
  }
  const ekor = []
  for (let i = 0; i < 9; i++) { const x = (i - 4) / 4; ekor.push(ikal(V3(x * 0.03, 1.21, -0.33), V3(x * 0.16, 1.17, -0.46 - 0.03 * (1 - x * x)), V3(x * 0.185, 0.8 + 0.07 * x * x + (i % 2) * 0.035, -0.37 - 0.03 * (i % 2)), 4, 0.03, 0.026, i * 1.7)) }
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) / 1.5; ekor.push(ikal(V3(x * 0.02, 1.215, -0.34), V3(x * 0.12, 1.2, -0.54), V3(x * 0.12, 0.9 + (i % 2) * 0.03, -0.47), 3, 0.03, 0.026, i * 2.1 + 1)) }
  add(gabung(ekor), RAMBUT)
  add(gabung([-1, 1].flatMap(s => [ikal(V3(s * 0.262, 1.37, 0.115), V3(s * 0.315, 1.3, 0.13), V3(s * 0.285, 1.14, 0.115), 3, 0.014, 0.0125, s)])), RAMBUT)
  add(new THREE.TorusGeometry(0.058, 0.026, 14, 40), '#A8242F', 0, 1.205, -0.325, [P / 2 - 1.0, 0, 0])
  for (const s of [-1, 1]) { add(new THREE.SphereGeometry(0.05, 24, 18), kulit, s * 0.276, HY - 0.055, 0.035, [0, s * 0.35, 0], [0.5, 1.15, 0.8]); bola(0.02, '#E3B23C', V3(s * 0.292, HY - 0.125, 0.045)) }
  // alas kain, bakul anyam, dan pisang
  bagian('topi', V3(0, BY - 0.05, 0))
  add(new THREE.TorusGeometry(0.125, 0.045, 16, 56), '#2E8B57', 0, BY - 0.022, 0, [P / 2, 0, 0], [1, 1, 0.8])
  const anyam = canvasTex(1536, 384, (g, w, h) => {
    g.fillStyle = '#6E431C'; g.fillRect(0, 0, w, h); const nx = 48, ny = 11
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i * w / nx, y = j * h / ny, t = (i + j) % 2; g.fillStyle = t ? '#B27A3C' : '#8F5B28'; g.beginPath(); g.roundRect(x + (t ? -3 : 5), y + 3, w / nx + (t ? 6 : -10), h / ny - 6, 9); g.fill(); if (t) { g.fillStyle = '#C99553'; g.fillRect(x + 4, y + 8, w / nx - 8, 6) } }
  })
  const pb = [[0.001, 0], [0.17, 0], [0.195, 0.008]]; for (let i = 1; i <= 24; i++) pb.push([rBakul(BY + i * 0.0125), i * 0.0125])
  add(new THREE.LatheGeometry(pb.map(q => new THREE.Vector2(...q)), 72, P), { map: anyam }, 0, BY, 0)
  add(new THREE.TorusGeometry(0.322, 0.021, 14, 80), '#9A6630', 0, BY + 0.3, 0, [P / 2, 0, 0]); add(new THREE.TorusGeometry(0.2, 0.016, 12, 64), '#7A4C20', 0, BY + 0.012, 0, [P / 2, 0, 0])
  add(new THREE.CylinderGeometry(0.315, 0.315, 0.02, 64), '#5A3616', 0, BY + 0.275, 0)
  const pisang = (az, r0, h0, r1, h1, naik) => { const f = (q, y) => V3(Math.sin(az) * q, BY + 0.3 + y, Math.cos(az) * q); return tabung(new THREE.QuadraticBezierCurve3(f(r0, h0), f((r0 + r1) / 2 + 0.03, Math.max(h0, h1) + naik), f(r1, h1)), 20, 0.045, t => 0.24 + 0.76 * sm(0.06, 0.32, t) * (1 - 0.72 * sm(0.72, 0.97, t)) - 0.23 * sm(0.97, 1, t), 10) }
  const kuning = [], hijau = []
  for (let k = 0; k < 6; k++) for (let i = -1.5; i < 2; i++) kuning.push(pisang(k * P / 3 + 0.26 + i * 0.225, 0.09, 0.055, 0.312 - 0.008 * i * i, 0.016 + 0.01 * (k % 2), 0.07))
  for (let k = 0; k < 4; k++) for (let i = -1; i <= 1; i++) (k === 3 ? hijau : kuning).push(pisang(k * P / 2 + 0.5 + i * 0.32, 0.02, 0.13, 0.205, 0.1, 0.07))
  const kulitPisang = (a, b) => canvasTex(256, 64, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); for (const [t, c] of [[0, '#6B4A1C'], [0.07, '#8A7A2A'], [0.17, a], [0.9, a], [0.955, '#5A3A1A'], [1, '#3A2412']]) l.addColorStop(t, c); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = b; for (const y of [6, 27, 48]) g.fillRect(w * 0.17, y, w * 0.72, 4) })
  bagian('pisang', V3(0, BY + 0.29, 0)); add(gabung(kuning), { map: kulitPisang('#F6C932', '#D9A21E') }); add(gabung(hijau), { map: kulitPisang('#8DB63C', '#6C942A') })
}

// ---------- penjual cilok (Mang Cilok): kaus hitam bersablon, topi pudar, tas pinggang denim, plastik cilok ----------
// noda pudar acak tetapi tetap sama setiap kali digambar
function pudar(g, w, h, n, warna, r, benih = 7) {
  let a = benih; const acak = () => (a = (a * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < n; i++) { const x = acak() * w, y = acak() * h, q = r * (0.5 + acak()); for (const dx of [-w, 0, w]) { const c = g.createRadialGradient(x + dx, y, 0, x + dx, y, q); c.addColorStop(0, warna); c.addColorStop(1, warna.replace(/[\d.]+\)$/, '0)')); g.fillStyle = c; g.fillRect(x + dx - q, y - q, q * 2, q * 2) } }
}
function sablonCilok(g, cx, cy) {   // rancangan sendiri: lambang tusuk cilok di dalam roda gigi
  const PUTIH = '#E6E0D4', MERAH = '#DE5547', GELAP = '#2F2E33'
  g.save(); g.translate(cx, cy); g.scale(1, 1.42); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round'
  g.fillStyle = MERAH; g.font = '700 58px Nunito, sans-serif'; g.fillText('JAJANAN', 0, -190)
  g.strokeStyle = PUTIH; g.lineWidth = 9; g.beginPath(); for (let i = 0; i <= 96; i++) { const a = i * P * 2 / 96, q = 112 + (i % 8 < 4 ? 12 : 0); g.lineTo(Math.cos(a) * q, -45 + Math.sin(a) * q) } g.closePath(); g.stroke()
  g.lineWidth = 5; g.beginPath(); g.arc(0, -45, 92, 0, P * 2); g.stroke()
  g.save(); g.translate(0, -62); g.rotate(-0.6); g.lineWidth = 8; g.beginPath(); g.moveTo(-86, 0); g.lineTo(80, 0); g.stroke()
  for (const x of [-42, 0, 42]) { g.fillStyle = PUTIH; g.beginPath(); g.arc(x, 0, 24, 0, P * 2); g.fill(); g.strokeStyle = GELAP; g.lineWidth = 5; g.stroke(); g.strokeStyle = PUTIH } g.restore()
  g.save(); g.translate(0, 62); g.transform(1, -0.05, -0.22, 1, 0, 0); g.font = '400 150px "Lilita One", sans-serif'
  g.strokeStyle = GELAP; g.lineWidth = 34; g.strokeText('CILOK', 0, 0); g.strokeStyle = MERAH; g.lineWidth = 18; g.strokeText('CILOK', 0, 0); g.fillStyle = PUTIH; g.fillText('CILOK', 0, 0); g.restore()
  g.fillStyle = MERAH; g.font = '700 38px Nunito, sans-serif'; g.fillText('KHAS JAWA BARAT', 8, 158); g.restore()
}
function celanaJeans(g, w, h, kulit, [DASAR, GELAP, LIPAT, SAKU] = ['#3E6796', '#213E60', '#6C94BF', '#34597F']) {
  g.fillStyle = DASAR; g.fillRect(0, 0, w, h); const tebal = w / 1024, y = q => Y(q, h)
  g.strokeStyle = 'rgba(190,212,234,.2)'; g.lineWidth = 1.5 * tebal; for (let i = -h; i < w; i += 7 * tebal) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h * 0.6, 0); g.stroke() }
  for (const x of [0.3, 0.7]) { g.save(); g.translate(x * w, y(0.2)); g.scale(0.6, 1); const c = g.createRadialGradient(0, 0, 0, 0, 0, 190 * tebal); c.addColorStop(0, 'rgba(176,204,230,.7)'); c.addColorStop(1, 'rgba(176,204,230,0)'); g.fillStyle = c; g.fillRect(-200 * tebal, -200 * tebal, 400 * tebal, 400 * tebal); g.restore() }
  const jahit = f => { g.strokeStyle = '#E3A04A'; g.lineWidth = 3 * tebal; g.setLineDash([9 * tebal, 6 * tebal]); g.beginPath(); f(); g.stroke(); g.setLineDash([]) }
  for (const x of [0, 0.25, 0.5, 0.75, 1]) { g.fillStyle = GELAP; g.fillRect(x * w - 4 * tebal, 0, 8 * tebal, h); for (const d of [-9, 9]) jahit(() => { g.moveTo(x * w + d * tebal, 0); g.lineTo(x * w + d * tebal, h) }) }
  g.fillStyle = LIPAT; g.fillRect(0, y(0.055), w, h); g.fillStyle = GELAP; g.fillRect(0, y(0.055) - 2 * tebal, w, 4 * tebal)
  for (const x of [0.1, 0.9]) {   // saku belakang
    const l = 0.055 * w, a = y(0.4), b = y(0.23), c = y(0.19), bentuk = d => { g.moveTo(x * w - l + d, a); g.lineTo(x * w + l - d, a); g.lineTo(x * w + l - d, b - d / 2); g.lineTo(x * w, c - d); g.lineTo(x * w - l + d, b - d / 2); g.closePath() }
    g.fillStyle = SAKU; g.beginPath(); bentuk(0); g.fill(); g.strokeStyle = GELAP; g.lineWidth = 3 * tebal; g.stroke(); jahit(() => bentuk(8 * tebal))
  }
  g.fillStyle = kulit; g.fillRect(0, 0, w, y(0.9))
}
function mangCilok(add, kulit) {
  const KAUS = '#3B3A3F', { taruh, batang, bola, lenganPendek } = perkakas(add), y0 = 0.41, y1 = 0.99
  add(new THREE.LatheGeometry(profilBaju(y0, y1), 96, P), { map: canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = KAUS; g.fillRect(0, 0, w, h); pudar(g, w, h, 70, 'rgba(142,138,142,.2)', 190)
    const cx = w / 2
    g.fillStyle = kulit; g.beginPath(); g.moveTo(cx - 380, -20); g.quadraticCurveTo(cx, 250, cx + 380, -20); g.fill()
    g.strokeStyle = '#28272B'; g.lineWidth = 26; g.beginPath(); g.moveTo(cx - 395, -20); g.quadraticCurveTo(cx, 268, cx + 395, -20); g.stroke()
    sablonCilok(g, cx, 492)
    g.strokeStyle = '#77747A'; g.lineWidth = 4; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(0, h - 34); g.lineTo(w, h - 34); g.stroke(); g.setLineDash([])
  }), roughness: 0.75, clearcoat: 0.1 })
  // tangan kanan memegang leher plastik, tangan kiri santai di samping
  const kainLengan = canvasTex(512, 256, (g, w, h) => { g.fillStyle = KAUS; g.fillRect(0, 0, w, h); pudar(g, w, h, 14, 'rgba(142,138,142,.22)', 110, 5); g.strokeStyle = '#77747A'; g.lineWidth = 5; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(0, 24); g.lineTo(w, 24); g.stroke() })
  const tKanan = V3(-0.45, 0.825, 0.225), tKiri = V3(0.465, 0.52, 0.03)
  lenganPendek(V3(-0.17, 0.85, 0), V3(-0.42, 0.68, 0.03), tKanan, kainLengan, KAUS, kulit); lenganPendek(V3(0.17, 0.85, 0), V3(0.4, 0.69, 0), tKiri, kainLengan, KAUS, kulit)
  bagian('tanganKiri'); bola(0.068, kulit, tKiri)
  // plastik cilok: kuah oranye, bulatan cilok, plastik bening, dan tusuk bambu
  const X = -0.46, Z = 0.275, atas = 0.83, bawah = 0.47
  bagian('tanganKanan'); bola(0.07, kulit, V3(X + 0.008, atas, Z - 0.03)); bagian('barangKanan')
  const rPlastik = t => 0.026 + 0.09 * Math.sin(Math.min(1, t / 0.62) * P / 2) ** 1.6 * (1 - 0.8 * sm(0.72, 1, t))   // t: 0 leher, 1 dasar
  const kantong = (t0, k, n) => permukaan((u, v) => { const t = t0 + (1 - t0) * v, a = -u * 2 * P, q = (v > 0.995 ? 0.001 : rPlastik(t) * k) * (1 + n * Math.cos(a * 7) * (1 - sm(0.1, 0.55, t))); return V3(X + Math.cos(a) * q, atas - 0.03 - (atas - 0.03 - bawah) * t, Z + Math.sin(a) * q) }, 56, 40)
  add(kantong(0.6, 0.93, 0), { color: '#E9772A', roughness: 0.3 })
  const cilok = []
  for (const [t, n, q, f] of [[0.46, 5, 0.05, 0.2], [0.63, 7, 0.079, 0.6], [0.8, 6, 0.066, 0.1], [0.3, 3, 0.022, 0.9]]) for (let i = 0; i < n; i++) { const a = f + i * 2 * P / n; cilok.push(new THREE.SphereGeometry(0.0345, 20, 14).translate(X + Math.cos(a) * q, atas - 0.03 - (atas - 0.03 - bawah) * t, Z + Math.sin(a) * q)) }
  add(gabung(cilok), { map: canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#E3D3B4'; g.fillRect(0, 0, w, h); pudar(g, w, h, 6, 'rgba(233,119,42,.75)', 26, 3) }), roughness: 0.4 })
  const bening = { color: '#EAF4F8', transparent: true, opacity: 0.3, roughness: 0.08, clearcoat: 1, depthWrite: false }
  add(kantong(0, 1.06, 0.12), bening).castShadow = false
  add(permukaan((u, v) => { const a = -u * 2 * P, q = 0.028 + 0.05 * v ** 1.4 * (1 + 0.22 * Math.cos(a * 6)); return V3(X + Math.cos(a) * q, atas + 0.045 + 0.075 * v, Z + Math.sin(a) * q) }, 60, 10), { ...bening, opacity: 0.5, side: THREE.DoubleSide }).castShadow = false
  const kilau = add(permukaan((u, v) => { const t = 0.34 + 0.44 * v, a = P * 0.32 + (u - 0.5) * 0.3 * Math.sin(v * P), q = rPlastik(t) * 1.09; return V3(X - Math.cos(a) * q, atas - 0.03 - (atas - 0.03 - bawah) * t, Z + Math.sin(a) * q) }, 6, 20), { color: '#FFFFFF', transparent: true, opacity: 0.75, side: THREE.DoubleSide }); kilau.castShadow = false
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.35 + 0.65 * (i / 8), d = V3(Math.cos(a) * 0.4 * q - 0.12, 1, Math.sin(a) * 0.34 * q + 0.1).normalize(); batang(V3(X, atas + 0.02, Z).addScaledVector(V3(d.x, 0, d.z), 0.05), V3(X, atas + 0.02, Z).addScaledVector(d, 0.27 + 0.035 * (i % 3)), 0.0068, i % 2 ? '#D9AE6B' : '#C79651') }
  bagian('badan')
  // tas pinggang hitam bertali abu kehijauan: badan melengkung mengikuti pinggang, ritsleting miring, gesper
  const TALI = '#9FAEA3', LOGAM = '#D5D9DC', pinggang = 0.497
  const rLuar = luarBaju(y0, y1)
  const diPinggang = (az, y, t) => V3(Math.sin(az) * (rLuar(y) + t), y, Math.cos(az) * (rLuar(y) + t))
  add(new THREE.LatheGeometry([[-0.004, -0.024], [0.009, -0.022], [0.009, 0.022], [-0.004, 0.024]].map(([a, b]) => new THREE.Vector2(rLuar(pinggang + b) + a, pinggang + b)), 80), { color: TALI, roughness: 0.8, clearcoat: 0 })
  const AZ = 0.5, LB = 0.62, lereng = y => (rLuar(0.3) - rLuar(0.53)) * (y - 0.3) / 0.23   // punggung tas lurus, tidak ikut lekuk tepi kaus
  const titikTas = (q, t) => { const a = Math.abs(q), at = 0.52 + 0.022 * (1 - a ** 2), bw = 0.474 - 0.15 * (1 - a ** 2.2), y = at + (bw - at) * t, d = 0.085 * Math.max(0, 1 - Math.abs(2 * t - 1) ** 3.4) ** 0.55 * Math.max(0, 1 - a ** 3) ** 0.75; return V3(Math.sin(AZ + q * LB) * (rLuar(0.41) - lereng(y) + d - 0.003), y, Math.cos(AZ + q * LB) * (rLuar(0.41) - lereng(y) + d - 0.003)) }
  const zip = q => 0.36 - 0.13 * q   // letak ritsleting depan, miring ke kanan atas
  const kainTas = canvasTex(1024, 512, (g, w, h) => {
    g.translate(0, h); g.scale(1, -1); g.fillStyle = '#29292F'; g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(150,152,166,.16)'; g.lineWidth = 2; for (let i = -h; i < w; i += 9) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke() }
    const garis = (q0, q1, f, c, l, putus) => { g.strokeStyle = c; g.lineWidth = l; g.setLineDash(putus || []); g.beginPath(); for (let i = 0; i <= 30; i++) { const q = q0 + (q1 - q0) * i / 30; g.lineTo((q + 1) / 2 * w, f(q) * h) } g.stroke(); g.setLineDash([]) }
    garis(-0.72, 0.72, () => 0.1, TALI, 26); garis(-0.72, 0.72, () => 0.1, '#3C4640', 7, [7, 5])
    garis(-0.5, 0.62, zip, TALI, 50); garis(-0.5, 0.62, zip, '#3C4640', 13, [9, 6])
    for (const q of [-0.66, 0.72]) { g.strokeStyle = '#6A6B76'; g.lineWidth = 4; g.setLineDash([12, 8]); g.beginPath(); g.moveTo((q + 1) / 2 * w, 0.1 * h); g.quadraticCurveTo((q * 1.06 + 1) / 2 * w, 0.5 * h, (q * 0.92 + 1) / 2 * w, h); g.stroke(); g.setLineDash([]) }
    g.save(); g.translate(w * 0.66, h * 0.62); g.rotate(-0.35); g.strokeStyle = '#E8E8EA'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-66, 0); g.lineTo(66, 0); g.stroke(); g.fillStyle = '#E8E8EA'; for (const x of [-34, 0, 34]) { g.beginPath(); g.ellipse(x, 0, 16, 20, 0, 0, P * 2); g.fill() } g.restore()
  })
  add(permukaan((u, v) => titikTas(u * 2 - 1, v), 64, 32), { map: kainTas, roughness: 0.75, clearcoat: 0.1 })
  const luarTas = (q, t, k) => { const p = titikTas(q, t), n = V3(Math.sin(AZ + q * LB), 0, Math.cos(AZ + q * LB)); return p.addScaledVector(n, k) }
  { const a = luarTas(-0.5, zip(-0.5), 0.01), b = luarTas(-0.5, zip(-0.5) + 0.16, 0.012), c = luarTas(-0.46, zip(-0.5) + 0.42, 0.012); bola(0.0135, LOGAM, a); batang(a, b, 0.006, LOGAM); batang(b, c, 0.0085, '#17171B') }   // kepala ritsleting
  { const n = V3(Math.sin(AZ - 0.78 * LB), 0.1, Math.cos(AZ - 0.78 * LB)).normalize(); taruh(new THREE.TorusGeometry(0.0125, 0.0045, 10, 28), LOGAM, luarTas(-0.76, 0.42, 0.004), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n)) }   // lubang kabel
  { const az = -0.42, q = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), az); taruh(new THREE.BoxGeometry(0.075, 0.06, 0.022), '#1D1D21', diPinggang(az, pinggang, 0.014), q); taruh(new THREE.BoxGeometry(0.022, 0.036, 0.026), '#3A3A41', diPinggang(az, pinggang, 0.017), q) }   // gesper
  bagian('topi', V3(0, HY + 0.1, 0))
  // topi pudar: enam panel, jahitan, bercak luntur, lidah melengkung
  const kainTopi = (panel) => canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#5C5960'; g.fillRect(0, 0, w, h); pudar(g, w, h, 58, 'rgba(192,184,178,.55)', 120, panel ? 21 : 33); pudar(g, w, h, 20, 'rgba(50,46,54,.35)', 80, 17)
    const l = g.createLinearGradient(0, h, 0, 0); l.addColorStop(0, 'rgba(206,196,184,.7)'); l.addColorStop(0.16, 'rgba(196,186,176,0)'); if (!panel) { l.addColorStop(0.36, 'rgba(196,186,176,0)'); l.addColorStop(0.5, 'rgba(214,204,192,.75)'); l.addColorStop(0.64, 'rgba(196,186,176,0)') } g.fillStyle = l; g.fillRect(0, 0, w, h)
    g.lineWidth = 3
    if (panel) for (let i = 0; i < 6; i++) { const x = (i + 0.5) * w / 6; g.strokeStyle = '#37343A'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.strokeStyle = '#AAA29E'; g.setLineDash([10, 8]); for (const d of [-9, 9]) { g.beginPath(); g.moveTo(x + d, 0); g.lineTo(x + d, h); g.stroke() } g.setLineDash([]) }
    else { g.strokeStyle = '#AAA29E'; g.setLineDash([12, 9]); for (const y of [0.24, 0.31, 0.38]) { g.beginPath(); g.moveTo(0, y * h); g.lineTo(w, y * h); g.stroke() } g.setLineDash([]) }
    if (panel) { g.save(); g.translate(w / 2, h * 0.63); g.rotate(-0.42); g.scale(1.25, 1.45); g.strokeStyle = '#D8D0C4'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-74, 0); g.lineTo(72, 0); g.stroke(); g.fillStyle = '#D8D0C4'; for (const x of [-36, 0, 36]) { g.beginPath(); g.ellipse(x, 0, 20, 27, 0, 0, P * 2); g.fill(); g.strokeStyle = '#56535A'; g.lineWidth = 4; g.stroke() } g.restore() }
  })
  const el0 = az => rad(19 + 15 * Math.cos(az)), RT = 0.302   // tepi topi: lebih tinggi di dahi, lebih rendah di tengkuk
  const kubah = (az, v) => { const e = el0(az) + (P / 2 - el0(az)) * v; return arahHelm(az, e).multiplyScalar(RT).multiply(V3(1, 1.08, 1.02)).add(V3(0, HY, 0)) }
  const kubahG = permukaan((u, v) => { const az = (u - 0.5) * 2 * P; if (v < 0.06) return arahHelm(az, el0(az)).multiplyScalar(HR * 0.98).add(V3(0, HY, 0)).lerp(kubah(az, 0), v / 0.06); return kubah(az, (v - 0.06) / 0.94) }, 96, 40)
  kubahG.setIndex([...kubahG.index.array].reverse()); kubahG.computeVertexNormals()
  { const n = kubahG.attributes.normal, u = 97; for (let j = 0; j <= 40; j++) { const a = j * u, b = a + 96, v = V3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z) } }
  const kubahTex = kainTopi(true); add(kubahG, { map: kubahTex, roughness: 0.85, clearcoat: 0 })
  bola(0.02, '#8A8480', V3(0, HY + RT * 1.08 + 0.002, 0), [1, 0.6, 1])
  const lidah = (u, v, t) => { const az = rad(64) * u, p = arahHelm(az, el0(az) + rad(3)).multiplyScalar(RT - 0.002).add(V3(0, HY, 0)), L = 0.185 * (1 - Math.abs(u) ** 2.8) * v; return p.add(V3(L * 0.2 * u, L * 0.2 - 0.035 * u * u * v + t, L)) }
  add(permukaan((u, v) => { const k = v * 2; return k <= 1 ? lidah(u * 2 - 1, k, 0.012) : lidah(u * 2 - 1, 2 - k, 0) }, 48, 32), { map: kainTopi(false), roughness: 0.85, clearcoat: 0 })
  bagian('kepala'); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.055, 24, 18), kulit, s * 0.284, HY - 0.035, 0.02, [0, s * 0.35, 0], [0.5, 1.15, 0.8])   // telinga
}

// ---------- penjual jamu gendong (Mbok Jamu): kebaya biru, kain batik sogan, caping, bakul botol jamu, payung ----------
function batikSogan(g, w, h, kulit) {
  g.fillStyle = '#7B4219'; g.fillRect(0, 0, w, h)
  const N = 26, c = w / N, dy = 0.052
  for (let j = 0; j < 10; j++) for (let i = 0; i <= N; i++) {
    const x = (i + (j % 2) * 0.5) * c, a = Y(j * dy + dy, h), b = Y(j * dy, h), y = (a + b) / 2, k = Math.min(1.5, (b - a) / c)
    g.save(); g.translate(x, y); g.scale(1, k)
    for (let n = 0; n < 4; n++) { g.save(); g.rotate(P / 4 + n * P / 2); g.fillStyle = '#D79A45'; g.beginPath(); g.ellipse(c * 0.33, 0, c * 0.27, c * 0.16, 0, 0, P * 2); g.fill(); g.fillStyle = '#3E1F0E'; g.beginPath(); g.ellipse(c * 0.33, 0, c * 0.15, c * 0.05, 0, 0, P * 2); g.fill(); g.restore() }
    g.fillStyle = '#F1D9A4'; g.beginPath(); g.arc(0, 0, c * 0.07, 0, P * 2); g.fill(); g.restore()
  }
  g.fillStyle = '#3E1F0E'; g.fillRect(0, Y(0.045, h), w, h); g.fillStyle = '#D79A45'; g.fillRect(0, Y(0.045, h), w, 8)
  g.fillStyle = kulit; g.fillRect(0, 0, w, Y(0.9, h))
}
// isi botol dan warna tutupnya
export const ISI_JAMU = [['#F0A11F', '#D63A30'], ['#EADBB4', '#D63A30'], ['#9CB53A', '#2F66C4'], ['#D9682A', '#D63A30'], ['#8A4A20', '#F4F0E6'], ['#E9C22F', '#2F66C4']]
export function botolJamu(add, x, y, z, isi, tutup) {
  const q = 0.043, pf = [[0.001, 0], [q, 0.002], [q, 0.17], [q * 0.92, 0.19], [q * 0.5, 0.222], [q * 0.42, 0.235], [q * 0.42, 0.262]]
  add(new THREE.LatheGeometry(pf.map(a => new THREE.Vector2(...a)), 28), { map: canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#E4EEE6'; g.fillRect(0, 0, w, h); g.fillStyle = isi; g.fillRect(0, h * 0.3, w, h); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(0, h * 0.3, w, 5); g.fillStyle = 'rgba(255,255,255,.6)'; for (const c of [0.05, 0.38, 0.72]) g.fillRect(c * w, h * 0.3, 7, h * 0.4) }), roughness: 0.15, clearcoat: 1 }, x, y, z)
  add(new THREE.CylinderGeometry(q * 0.56, q * 0.56, 0.034, 24), tutup, x, y + 0.274, z)
}
function mbokJamu(add, kulit) {
  const BIRU = '#2F52A6', EMAS = '#E3B23C', { taruh, batang, bola, lenganPanjang } = perkakas(add), y0 = 0.4, y1 = 0.99
  const kembang = (g, x, y, k, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.fillStyle = '#A9BEE8'; for (let n = 0; n < 5; n++) { const b = n * P * 2 / 5; g.beginPath(); g.ellipse(Math.cos(b) * 13, Math.sin(b) * 13, 11, 7, b, 0, P * 2); g.fill() } g.fillStyle = '#F0D48A'; g.beginPath(); g.arc(0, 0, 6, 0, P * 2); g.fill(); g.strokeStyle = '#7F9ADB'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(20, 10); g.quadraticCurveTo(44, 20, 54, 0); g.stroke(); g.fillStyle = '#7F9ADB'; for (const [q, z, c] of [[36, 22, 0.9], [54, 2, -0.8]]) { g.beginPath(); g.ellipse(q, z, 11, 5, c, 0, P * 2); g.fill() } g.restore() }
  const kain = (g, w, h, nx, ny, k) => { g.fillStyle = BIRU; g.fillRect(0, 0, w, h); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) kembang(g, (i + (j % 2 ? 0.7 : 0.2)) * w / nx, (j + 0.5) * h / ny, k, (i * 2 + j) * 1.3) }
  // kebaya
  add(new THREE.LatheGeometry(profilBaju(y0, y1), 96, P), { map: canvasTex(2048, 1024, (g, w, h) => {
    kain(g, w, h, 15, 7, 1.35); const cx = w / 2
    g.fillStyle = '#1E3678'; g.fillRect(0, h - 30, w, 30); g.fillStyle = '#A9BEE8'; g.fillRect(0, h - 36, w, 6)
    g.fillStyle = kulit; g.beginPath(); g.moveTo(cx - 360, -10); g.lineTo(cx, 300); g.lineTo(cx + 360, -10); g.fill()
    g.lineCap = g.lineJoin = 'round'; for (const [c, l] of [['#1E3678', 60], ['#4468BE', 40]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(cx - 372, -20); g.lineTo(cx, 310); g.lineTo(cx + 372, -20); g.moveTo(cx, 310); g.lineTo(cx, h); g.stroke() }
  }) })
  bagian('topi', V3(0, 1.42, 0))
  // caping: kerucut melebar, agak mendongak supaya wajah terlihat, menutupi seluruh rambut
  const caping = add(new THREE.LatheGeometry([[0.001, 0.045], [0.25, 0.035], [0.44, -0.012], [0.468, -0.014], [0.475, 0.002], [0.46, 0.016], [0.4, 0.045], [0.3, 0.1], [0.2, 0.172], [0.1, 0.257], [0.04, 0.312], [0.001, 0.328]].map(q => new THREE.Vector2(...q)), 96, P), { map: canvasTex(2048, 1024, (g, w, h) => {
    const v = i => (1 - i / 11) * h, dasar = v(5)
    g.fillStyle = '#C9A25E'; g.fillRect(0, dasar, w, h - dasar); g.fillStyle = '#2F7D5C'; g.fillRect(0, 0, w, dasar)
    g.lineWidth = 7; for (let i = 0; i < 64; i++) { g.strokeStyle = i % 2 ? '#256A4D' : '#3F9670'; g.beginPath(); g.moveTo(i * w / 64, 0); g.lineTo(i * w / 64, dasar); g.stroke() }
    g.strokeStyle = '#1F5A41'; g.lineWidth = 6; for (const q of [6.7, 7.4, 8.1, 8.8, 9.5, 10.2]) { g.beginPath(); g.moveTo(0, v(q)); g.lineTo(w, v(q)); g.stroke() }
    g.fillStyle = '#3F86BE'; g.fillRect(0, v(6.25), w, v(3) - v(6.25)); g.fillStyle = '#F1E3BE'; g.fillRect(0, v(6.35), w, 16); g.fillStyle = '#8CC0E2'; for (let i = 0; i < 48; i++) g.fillRect((i + 0.2) * w / 48, v(5.8), w / 80, 40)
  }), roughness: 0.75, clearcoat: 0.1 }, 0, 1.415, -0.015, [-0.24, 0, 0])
  caping.updateMatrix(); const diCaping = (x, y, z) => V3(x, y, z).applyMatrix4(caping.matrix); bola(0.022, '#1F5A41', diCaping(0, 0.33, 0))
  bagian('kepala')
  for (const s of [-1, 1]) { add(new THREE.SphereGeometry(0.05, 24, 18), kulit, s * 0.276, HY - 0.055, 0.035, [0, s * 0.35, 0], [0.5, 1.15, 0.8]); bola(0.02, EMAS, V3(s * 0.292, HY - 0.125, 0.045)) }
  // bakul jamu di pinggang kanan, dililit selendang
  const B = V3(-0.435, 0.35, 0.25), TINGGI = 0.23, rB = t => 0.118 + 0.05 * t ** 0.8; bagian('bakul', V3(B.x + 0.12, B.y + TINGGI, B.z - 0.06))
  const anyam = canvasTex(1024, 320, (g, w, h) => {
    g.fillStyle = '#9A6B31'; g.fillRect(0, 0, w, h); const nx = 40, ny = 9
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const t = (i + j) % 2; g.fillStyle = t ? '#E4BE80' : '#C99A56'; g.beginPath(); g.roundRect(i * w / nx + (t ? -2 : 4), j * h / ny + 3, w / nx + (t ? 4 : -8), h / ny - 6, 8); g.fill() }
  })
  const pB = [[0.001, 0], [0.1, 0]]; for (let i = 0; i <= 14; i++) pB.push([rB(i / 14), 0.008 + i / 14 * (TINGGI - 0.008)])
  add(new THREE.LatheGeometry(pB.map(q => new THREE.Vector2(...q)), 56), { map: anyam }, B.x, B.y, B.z)
  add(new THREE.TorusGeometry(rB(1), 0.0165, 12, 56), '#D9AE6B', B.x, B.y + TINGGI, B.z, [P / 2, 0, 0]); add(new THREE.CylinderGeometry(rB(1) - 0.006, rB(1) - 0.006, 0.012, 48), '#5A3A18', B.x, B.y + TINGGI - 0.03, B.z)
  // botol jamu: enam di tepi, satu di tengah
  bagian('botol', V3(B.x, B.y + TINGGI, B.z))
  const botol = (x, z, naik, isi, tutup) => botolJamu(add, x, B.y + 0.085 + naik, z, isi, tutup)
  const ISI = ISI_JAMU
  ISI.forEach(([i, t], n) => { const a = n * P / 3 + 0.35; botol(B.x + Math.cos(a) * 0.1, B.z + Math.sin(a) * 0.1, 0.006 * (n % 2), i, t) }); botol(B.x, B.z, 0.022, '#C4541F', '#F4F0E6')
  // selendang lurik: menyilang dari bahu kiri ke bakul, simpul dan juntai di dada
  const lurik = canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#8F9C86'; g.fillRect(0, 0, w, h); for (const [y, l, c] of [[0, 12, '#4A5647'], [28, 8, '#4A5647'], [46, 5, '#E9E4CF'], [64, 10, '#66745F'], [86, 5, '#E9E4CF'], [98, 8, '#4A5647'], [116, 12, '#4A5647']]) { g.fillStyle = c; g.fillRect(0, y, w, l) } })
  bagian('badan')
  const rLuar = y => diBadan(0, y).z + 0.034 - 0.02 * sm(0.45, 0.95, y), yS = az => 0.69 + 0.2 * Math.sin(az)
  add(permukaan((u, v) => { const az = (u - 0.5) * 2 * P, t = v * 2, luar = t <= 1, k = luar ? t : 2 - t, y = yS(az) + (0.5 - k) * 0.085, q = rLuar(y) + (luar ? 0.014 * Math.sin(k * P) ** 0.5 : -0.006); return V3(Math.sin(az) * q, y, Math.cos(az) * q) }, 120, 16), { map: lurik, roughness: 0.8, clearcoat: 0 })
  bagian('bakul'); add(new THREE.CylinderGeometry(rB(0.62) + 0.009, rB(0.38) + 0.009, 0.055, 56, 1, true), { map: lurik, roughness: 0.8, clearcoat: 0 }, B.x, B.y + TINGGI * 0.5, B.z)
  bagian('badan'); const AS = -0.12, simpul = V3(Math.sin(AS), 0, Math.cos(AS)).multiplyScalar(rLuar(yS(AS)) + 0.02).setY(yS(AS)); { const m = bola(0.05, '#7E8C76', simpul, [1.05, 0.9, 0.7]); m.rotation.y = AS }
  const juntai = (az, lebar, ya, miring) => { add(permukaan((u, v) => { const k = v * 2, depan = k <= 1, t = depan ? k : 2 - k, y = simpul.y - (simpul.y - ya) * t, a = az + miring * t + (u - 0.5) * lebar * (0.55 + 0.65 * t), q = rLuar(y) + (depan ? 0.026 : 0.01) + 0.007 * Math.cos(u * P * 4) * t; return V3(Math.sin(a) * q, y - (u - 0.5) * 0.03 * t, Math.cos(a) * q) }, 24, 30), { map: canvasTex(128, 256, (g, w, h) => { g.save(); g.rotate(P / 2); g.drawImage(lurik.image, 0, 0, 300, 128, 0, -w, h, w); g.restore(); g.fillStyle = '#2E3A2C'; g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h); g.fillRect(0, h / 2 - 5, w, 10) }), roughness: 0.8, clearcoat: 0 }).userData.tanpaGaris = true }
  juntai(AS - 0.07, 0.2, 0.43, -0.05); juntai(AS + 0.09, 0.18, 0.49, 0.08)
  // payung tertutup bersandar di bahu kiri; gagang dipegang tangan kiri
  const sandar = V3(0.3, 0.92, 0.04), arah = V3(0.075, 0.35, -0.28).normalize(), diPayung = t => sandar.clone().addScaledVector(arah, t), qP = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), arah)
  const genggam = diPayung(-0.44); bagian('barangKiri')
  batang(diPayung(-0.56), diPayung(0.45), 0.0115, '#6B4220')
  { const s1 = V3(0, -1, 0).applyQuaternion(qP), s2 = V3(-0.75, 0, 0.66), o = diPayung(-0.56), pt = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * P * 0.95; pt.push(o.clone().addScaledVector(s2, 0.032 * (1 - Math.cos(a))).addScaledVector(s1, 0.036 * Math.sin(a))) } add(tabung(new THREE.CatmullRomCurve3(pt), 24, 0.0155, t => t > 0.97 ? 0.1 : 1), '#8B5A2B') }
  const merah = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#D23B33'; g.fillRect(0, 0, w, h); g.fillStyle = '#A92822'; for (let i = 0; i < 8; i++) g.fillRect((i + 0.5) * w / 8 - 4, 0, 8, h); g.fillStyle = '#F6D98B'; g.fillRect(0, h * 0.05, w, 26); g.fillRect(0, h * 0.13, w, 9) })
  taruh(permukaan((u, v) => { const a = u * 2 * P, q = v < 0.02 ? 0.012 : 0.013 + 0.052 * (1 - v) ** 0.75 * sm(0, 0.05, v) + 0.012 * (1 - v), l = 1 + 0.16 * Math.cos(a * 8) * (1 - v * 0.6); return V3(Math.cos(a) * q * l, -0.3 + 0.72 * v, Math.sin(a) * q * l) }, 96, 40), { map: merah }, sandar, qP)
  taruh(new THREE.TorusGeometry(0.056, 0.0085, 10, 36).rotateX(P / 2), '#F6D98B', diPayung(-0.12), qP); batang(diPayung(0.42), diPayung(0.49), 0.0095, '#D5D9DC')
  bagian('badan')
  // lengan panjang
  const kainLengan = canvasTex(512, 256, (g, w, h) => kain(g, w, h, 4, 3, 1.5))
  const tKanan = V3(-0.592, 0.6, 0.15); lenganPanjang(V3(-0.17, 0.85, 0), V3(-0.46, 0.7, -0.05), tKanan, kainLengan, BIRU, '#1E3678', kulit);
  lenganPanjang(V3(0.17, 0.85, 0), V3(0.42, 0.66, 0.05), genggam, kainLengan, BIRU, '#1E3678', kulit);
}
// jari-jari terluar badan (kaus atau celana) pada ketinggian y
const luarBaju = (y0, y1) => { const rp = profilBaju(y0, y1).slice(1); return y => { if (y <= y0) return diBadan(0, y).z + 0.014; let k = 1; while (k < rp.length - 1 && rp[k].y < y) k++; const a = rp[k - 1], b = rp[k]; return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y) } }

// ---------- Pace Papua: kaus biru, jeans gelap, noken di depan, kalung taring, rambut cornrow pendek, jenggot ----------
function pacePapua(add, kulit) {
  const KAUS = '#2558CC', RAMBUT = '#1B1310', { taruh, batang, bola, lenganPendek } = perkakas(add), y0 = 0.38, y1 = 0.99, rLuar = luarBaju(y0, y1)
  const lipatan = (g, w, h) => { g.fillStyle = KAUS; g.fillRect(0, 0, w, h); pudar(g, w, h, 26, 'rgba(96,144,240,.22)', w * 0.09, 5); pudar(g, w, h, 18, 'rgba(18,40,120,.22)', w * 0.07, 13) }
  add(new THREE.LatheGeometry(profilBaju(y0, y1), 96, P), { map: canvasTex(1024, 512, (g, w, h) => {
    lipatan(g, w, h); const cx = w / 2
    g.fillStyle = kulit; g.beginPath(); g.moveTo(cx - 190, -10); g.quadraticCurveTo(cx, 122, cx + 190, -10); g.fill()
    g.strokeStyle = '#1B429E'; g.lineWidth = 14; g.beginPath(); g.moveTo(cx - 198, -10); g.quadraticCurveTo(cx, 131, cx + 198, -10); g.stroke()
    g.strokeStyle = '#7FA2EE'; g.lineWidth = 2; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(0, h - 17); g.lineTo(w, h - 17); g.stroke()
  }), roughness: 0.75, clearcoat: 0.1 })
  // lengan: kanan santai, kiri terangkat ke dada dengan gelang
  const kainLengan = canvasTex(256, 128, (g, w, h) => { lipatan(g, w, h); g.strokeStyle = '#7FA2EE'; g.lineWidth = 2; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(0, 12); g.lineTo(w, 12); g.stroke() })
  const tKanan = V3(-0.465, 0.5, 0.03), sKiri = V3(0.44, 0.66, 0.1), tKiri = V3(0.225, 0.835, 0.315)
  lenganPendek(V3(-0.17, 0.85, 0), V3(-0.4, 0.68, 0), tKanan, kainLengan, KAUS, kulit); lenganPendek(V3(0.17, 0.85, 0), sKiri, tKiri, kainLengan, KAUS, kulit); bagian('tanganKanan'); bola(0.068, kulit, tKanan); bagian('tanganKiri'); bola(0.07, kulit, tKiri)
  { const d = tKiri.clone().sub(sKiri).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d); [[0.76, 0.0165, '#D32F2F'], [0.655, 0.0135, '#F2C230'], [0.56, 0.0165, '#D32F2F'], [0.455, 0.013, '#1F9A4C'], [0.365, 0.013, '#9A6630']].forEach(([t, k, c]) => taruh(new THREE.TorusGeometry(0.05, k, 12, 36), c, sKiri.clone().lerp(tKiri, t), q)) }
  bagian('badan')
  // noken rajut tergantung di leher, menghadap depan
  const LB = 0.62, titikNoken = (q, t) => { const a = Math.abs(q), at = 0.7 - 0.012 * (1 - a * a), bw = 0.4 + 0.035 * a ** 4, y = at + (bw - at) * t, d = 0.055 * Math.max(0, 1 - Math.abs(2 * t - 1) ** 5) ** 0.5 * Math.max(0, 1 - a ** 5) ** 0.6, az = q * LB * (0.9 + 0.12 * t), rr = rLuar(Math.max(y, y0 + 0.012)) + d - 0.004; return V3(Math.sin(az) * rr, y, Math.cos(az) * rr) }
  const HIJAU = '#1F9A4C', KUNING = '#F4C52B', HITAM = '#1D1B1E', rajut = canvasTex(768, 768, (g, w, h) => {
    g.translate(0, h); g.scale(1, -1); g.fillStyle = '#0F0E10'; g.fillRect(0, 0, w, h)
    const nx = 26, ny = 24, cw = w / nx, ch = h / ny, warna = j => j < 6 ? HITAM : j < 8 ? HIJAU : j < 11 ? KUNING : j < 13 ? HIJAU : HITAM
    for (let j = 0; j < 14; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * cw, y = (j + 0.5) * ch; g.strokeStyle = warna(j); g.lineWidth = cw * 0.36; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - cw * 0.3, y - ch * 0.32); g.lineTo(x, y + ch * 0.3); g.lineTo(x + cw * 0.3, y - ch * 0.32); g.stroke(); if (j < 6) { g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 3; g.stroke() } }
    for (let j = 14; j < 23; j += 2) for (let i = 0; i < nx / 2; i++) { g.fillStyle = i % 2 ? '#E5566B' : '#F08A8F'; g.beginPath(); g.roundRect((i * 2 + 0.55) * cw, j * ch + 5, cw * 0.95, ch * 1.6, 9); g.fill() }
  })
  add(permukaan((u, v) => titikNoken(u * 2 - 1, v), 56, 36), { map: rajut, roughness: 0.9, clearcoat: 0 })
  // tali noken: sisi kanan hijau, sisi kiri hitam, melingkar di belakang leher
  const JALUR = [[0.53, 0.69], [0.57, 0.76], [0.67, 0.845], [0.85, 0.915], [1.25, 0.965], [1.9, 0.985], [2.6, 0.99]], diTali = (az, y) => { const q = rLuar(y) + 0.01; return V3(Math.sin(az) * q, y, Math.cos(az) * q) }
  add(tabung(new THREE.CatmullRomCurve3([...JALUR.map(([a, y]) => diTali(-a, y)), diTali(P, 0.99), ...[...JALUR].reverse().map(([a, y]) => diTali(a, y))]), 120, 0.0215, () => 1), { map: canvasTex(1024, 64, (g, w, h) => { for (let i = 0; i < 128; i++) { const kn = i < 64; g.fillStyle = kn ? (i % 2 ? '#1F9A4C' : '#17803D') : (i % 2 ? '#2B282D' : '#1A181B'); g.fillRect(i * 8, 0, 8, h) } }), roughness: 0.9, clearcoat: 0 })
  // kalung manik dan taring
  const manik = [[], [], []], jalurManik = new THREE.CatmullRomCurve3([[0.62, 0.945], [0.4, 0.88], [0.27, 0.8], [0.18, 0.715], [0.1, 0.635]].map(([a, y]) => V3(a, y, 0)))
  const depan = (az, y) => { let q = rLuar(y); if (y < 0.695) { const t = (0.69 - y) / 0.29; q = Math.max(q, Math.hypot(...['x', 'z'].map(k => titikNoken(az / LB, Math.max(0, t))[k]))) } return q }
  const N = 17; for (const s of [-1, 1]) for (let i = 0; i <= N; i++) { const p = jalurManik.getPointAt(i / N), q = depan(p.x, p.y) + 0.009; manik[i % 4 === 0 ? 2 : i % 2].push(new THREE.SphereGeometry(0.0128, 14, 10).translate(Math.sin(s * p.x) * q, p.y, Math.cos(p.x) * q)) }
  manik.forEach((m, i) => add(gabung(m), ['#EE7A2B', '#222024', '#FFF1D6'][i]).userData.tanpaGaris = true)
  { const pt = []; for (let i = 0; i <= 14; i++) { const a = rad(196 + 168 * i / 14), y = 0.638 + Math.sin(a) * 0.082, az = Math.cos(a) * 0.082 / 0.4 - 0.005; const q = depan(az, y) + 0.016; pt.push(V3(Math.sin(az) * q, y, Math.cos(az) * q)) } add(tabung(new THREE.CatmullRomCurve3(pt), 40, 0.0195, t => 0.12 + 0.88 * Math.sin(P * Math.min(1, 0.06 + t * 0.9)) ** 0.6), '#FBF3DD') }
  bagian('kepala')
  // rambut cornrow: jalur kepang dari dahi ke belakang, ujung pendek di sisi dan tengkuk
  const GP = [[-90, 122], [-55, 114], [-30, 102], [-10, 90], [6, 74], [30, 58], [60, 51], [90, 50]], JLR = 11
  add(permukaan((u, v) => {
    const a = u * 2 * P - P / 2, b0 = batas(a, GP), b = b0 + (P - b0) * Math.max(0, v - 0.05) / 0.95, k = Math.abs(Math.cos(a * JLR)), habis = 1 - sm(2.55, 3.05, b)
    return arahR(a, b).multiplyScalar(HR * 0.985 + (0.008 + 0.034 * k ** 0.6 * (0.86 + 0.14 * Math.cos(b * 46)) * (0.35 + 0.65 * habis)) * Math.sin(Math.min(1, v / 0.05) * P / 2)).add(V3(0, HY, 0))
  }, 264, 84), { map: canvasTex(1408, 512, (g, w, h) => {
    g.fillStyle = RAMBUT; g.fillRect(0, 0, w, h); const n = JLR * 2, c = w / n
    for (let i = 0; i <= n; i++) { g.fillStyle = '#5A3826'; g.fillRect((i + 0.5) * c - 4, 0, 8, h); g.strokeStyle = '#46352D'; g.lineWidth = 4; g.lineCap = 'round'; for (let y = 0; y < h; y += 17) { g.beginPath(); g.moveTo(i * c - c * 0.32, y - 9); g.lineTo(i * c, y); g.lineTo(i * c + c * 0.32, y - 9); g.stroke() } }
  }), roughness: 0.8, clearcoat: 0.1 })
  const ujung = [], gimbal = (p, d, L, r) => { const g = new THREE.CapsuleGeometry(r, L, 5, 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate(p.x + d.x * L / 2, p.y + d.y * L / 2, p.z + d.z * L / 2); ujung.push(g) }
  for (let i = -7; i <= 7; i++) { const a = -P / 2 + i * P / JLR / 2.05; const e = arahR(a, batas(a, GP)); gimbal(e.clone().multiplyScalar(HR + 0.012).add(V3(0, HY, 0)), V3(e.x * 0.55, -0.85, e.z * 0.7 - 0.1), 0.04 + 0.012 * (i & 1), 0.021) }
  add(gabung(ujung), RAMBUT)
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.052, 24, 18), kulit, s * 0.28, HY - 0.035, 0.03, [0, s * 0.35, 0], [0.5, 1.15, 0.8])
  // jenggot keriting dari cambang ke dagu
  const atas = q => { const a = Math.abs(q) * 90; return rad(a < 24 ? -25 : a < 45 ? -25 + (a - 24) * 0.62 : a < 72 ? -12 + (a - 45) * 0.3 : -3.9 + (a - 72) * 0.75) }, bawah = q => { const a = Math.abs(q); return rad(-58 + 50 * a ** 3.2) }
  add(permukaan((u, v) => {
    const q = u * 2 - 1, e = atas(q) + (bawah(q) - atas(q)) * v, az = rad(90) * q, t = Math.max(0, 1 - Math.abs(2 * v - 1) ** 4) ** 0.5 * Math.max(0, 1 - Math.abs(q) ** 6) ** 0.5
    return arahHelm(az, e).multiplyScalar(HR - 0.004 + (0.03 + 0.0065 * Math.cos(u * 74 + 2 * Math.sin(v * 9)) * Math.cos(v * 17)) * t).add(V3(0, HY - 0.012 * t * v, 0))
  }, 150, 34), { color: RAMBUT, roughness: 0.85, clearcoat: 0 })
}
// ---------- pedagang pasar terapung (Bu Klotok): kerudung panjang, topi tanggui, gamis bunga, dayung ----------
function kainBunga(g, w, h, nx, ny, k) {
  g.fillStyle = '#231C2A'; g.fillRect(0, 0, w, h)
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = (i + (j % 2) * 0.5) * w / nx, y = (j + 0.4) * h / ny
    g.save(); g.translate(x, y); g.rotate((i * 5 + j * 3) * 0.7); g.scale(k, k)
    g.fillStyle = '#7D8F5A'; for (const a of [0.5, 2.7, 4.4]) { g.save(); g.rotate(a); g.beginPath(); g.ellipse(38, 0, 15, 7, 0.3, 0, P * 2); g.fill(); g.restore() }
    for (const [q, c] of [[21, '#E46AA2'], [14, '#F6B4D0']]) { g.fillStyle = c; for (let n = 0; n < 5; n++) { const a = n * P * 2 / 5; g.beginPath(); g.ellipse(Math.cos(a) * q * 0.72, Math.sin(a) * q * 0.72, q * 0.62, q * 0.5, a, 0, P * 2); g.fill() } }
    g.fillStyle = '#B02A66'; g.beginPath(); g.arc(0, 0, 5, 0, P * 2); g.fill()
    g.fillStyle = '#F3A3C6'; for (const [u, v] of [[44, 34], [-46, 26], [6, -50]]) { g.beginPath(); g.arc(u, v, 6, 0, P * 2); g.fill() }
    g.restore()
  }
}
function buKlotok(add, kulit) {
  const JILBAB = '#A3215B', { taruh, batang, bola, lenganPanjang } = perkakas(add)
  // kerudung: menutup kepala, membingkai wajah, lalu jatuh panjang di dada dan punggung
  bagian('kepala')
  const bukaan = a => { const v = Math.sin(a); return rad(v > 0 ? 48 - 5 * v * v : 48 - 5 * v * v) }
  const kainJilbab = (gaya) => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = JILBAB; g.fillRect(0, 0, w, h); pudar(g, w, h, 22, 'rgba(214,72,138,.25)', 110, 5); gaya(g, w, h) })
  add(permukaan((u, v) => {
    const a = u * 2 * P - P / 2, b0 = bukaan(a), t = Math.min(1, v / 0.1), b = b0 + (P - b0) * Math.max(0, v - 0.1) / 0.9
    return arahR(a, b).multiplyScalar(HR * 0.985 + 0.036 * Math.sin(t * P / 2) + 0.0035 * Math.cos(a * 5 + b * 7) * sm(0.15, 0.5, v)).add(V3(0, HY, 0))
  }, 112, 56), { map: kainJilbab((g, w, h) => { g.fillStyle = '#7C1444'; g.fillRect(0, h * 0.875, w, h * 0.055); g.strokeStyle = 'rgba(92,12,48,.45)'; g.lineWidth = 5; for (const q of [0.12, 0.24, 0.8, 0.92]) { g.beginPath(); g.moveTo(q * w, h * 0.86); g.quadraticCurveTo((q + 0.03) * w, h * 0.6, (q - 0.02) * w, h * 0.42); g.stroke() } }), roughness: 0.8, clearcoat: 0 })
  bagian('badan')
  const rJ = new THREE.SplineCurve([[1.08, 0.222], [1.03, 0.214], [0.98, 0.224], [0.9, 0.268], [0.8, 0.322], [0.68, 0.372], [0.56, 0.412], [0.44, 0.446]].map(q => new THREE.Vector2(...q))).getPoints(120)
  const rKain = y => { let k = 1; while (k < rJ.length - 1 && rJ[k].x > y) k++; const a = rJ[k - 1], b = rJ[k]; return a.y + (b.y - a.y) * (y - a.x) / (b.x - a.x) }
  const tepi = az => { const c = Math.cos(az); return 0.7 - (c > 0 ? 0.235 : 0.17) * Math.abs(c) ** 1.5 }
  add(permukaan((u, v) => {
    const az = (u - 0.5) * 2 * P, k = Math.min(1, v / 0.94), balik = Math.max(0, v - 0.94) / 0.06, y = 1.08 - (1.08 - tepi(az)) * k + 0.03 * balik
    const lebar = 0.062 * Math.sin(az) ** 2 * sm(1, 0.82, y), lipit = 0.014 * Math.cos(az * 9 + 0.6 * Math.sin(az * 2)) * sm(0.25, 1, k)
    const q = rKain(y) + lebar + lipit - 0.03 * balik; return V3(Math.sin(az) * q, y, Math.cos(az) * q)
  }, 200, 60), { map: kainJilbab((g, w, h) => { g.translate(0, h); g.scale(1, -1); g.strokeStyle = 'rgba(92,12,48,.5)'; g.lineWidth = 5; for (const d of [-1, 1]) for (const [q, y] of [[0.13, 0.62], [0.1, 0.5], [0.065, 0.36]]) { g.beginPath(); g.moveTo(w * (0.5 + d * q), h * 0.04); g.quadraticCurveTo(w * (0.5 + d * q * 0.75), h * y, w * 0.5, h * (y + 0.06)); g.stroke() } g.strokeStyle = '#E58AB4'; g.lineWidth = 4; g.setLineDash([12, 8]); g.beginPath(); g.moveTo(0, h * 0.905); g.lineTo(w, h * 0.905); g.stroke() }), roughness: 0.8, clearcoat: 0 })
  bagian('topi', V3(0, 1.42, -0.03))
  // topi tanggui: kubah lebar bercat biru, bagian dalam anyaman bambu
  const pf = [[0.001, 0.262], [0.18, 0.232], [0.34, 0.148], [0.46, 0.02], [0.5, -0.045], [0.512, -0.048], [0.52, -0.034], [0.483, 0.046], [0.42, 0.122], [0.34, 0.187], [0.25, 0.235], [0.15, 0.268], [0.06, 0.284], [0.001, 0.287]], kv = new THREE.SplineCurve(pf.slice(6).map(q => new THREE.Vector2(...q))).getPoints(26), kd = new THREE.SplineCurve(pf.slice(0, 5).map(q => new THREE.Vector2(...q))).getPoints(14), pr = [...kd, new THREE.Vector2(...pf[5]), ...kv], nd = kd.length
  const topi = add(new THREE.LatheGeometry(pr.map(q => new THREE.Vector2(Math.max(0.001, q.x), q.y)), 96, P), { map: canvasTex(2048, 1024, (g, w, h) => {
    const v = i => (1 - i / (pr.length - 1)) * h, ba = v(nd - 0.5)
    g.fillStyle = '#C79A58'; g.fillRect(0, ba, w, h - ba); g.strokeStyle = '#94682F'; g.lineWidth = 7; for (let i = 0; i < 72; i++) { g.beginPath(); g.moveTo(i * w / 72, ba); g.lineTo(i * w / 72, h); g.stroke() } g.lineWidth = 9; for (let i = 2; i < nd; i += 3) { g.beginPath(); g.moveTo(0, v(i)); g.lineTo(w, v(i)); g.stroke() }
    g.save(); g.beginPath(); g.rect(0, 0, w, ba); g.clip(); g.fillStyle = '#4F9FDC'; g.fillRect(0, 0, w, ba); pudar(g, w, ba, 46, 'rgba(178,220,248,.5)', 130, 9); pudar(g, w, ba, 20, 'rgba(32,92,150,.3)', 90, 3)
    for (let i = 0; i < 40; i++) { const x = i * w / 40; g.strokeStyle = 'rgba(28,84,140,.55)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, ba); g.stroke(); g.strokeStyle = 'rgba(214,238,252,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 8, 0); g.lineTo(x + 8, ba); g.stroke() }
    g.restore(); g.fillStyle = '#8A5A2B'; g.fillRect(0, v(nd + 3.2), w, v(nd - 0.6) - v(nd + 3.2)); g.fillStyle = '#E2BE82'; for (let i = 0; i < 96; i++) g.fillRect((i + 0.2) * w / 96, v(nd + 2.9), 7, v(nd) - v(nd + 2.9))
  }), roughness: 0.7, clearcoat: 0.1 }, 0, 1.395, -0.035, [-0.43, 0, 0.05])
  topi.updateMatrix(); bola(0.024, '#8A5A2B', V3(0, 0.288, 0).applyMatrix4(topi.matrix), [1, 0.6, 1])
  bagian('barangKanan')
  // dayung kayu dua warna, tegak di sisi kanan
  const AZ = rad(-64), n = V3(Math.sin(AZ), 0, Math.cos(AZ)), hadap = V3(-0.42, 0, 0.907), sisi = V3(hadap.z, 0, -hadap.x), poros = n.clone().multiplyScalar(0.555), KAYU = '#A85A2A', TERANG = '#E9CB90', di = y => poros.clone().setY(y)
  batang(di(0.4), di(1.2), 0.0175, '#DDB676')
  const serat = canvasTex(512, 512, (g, w, h) => { g.fillStyle = KAYU; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(96,44,16,.35)'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = i * w / 40; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, h * 0.3, x - 8, h * 0.6, x + 4, h); g.stroke() } g.fillStyle = TERANG; for (const x of [0.25, 0.75]) g.fillRect((x - 0.034) * w, 0, 0.068 * w, h) })
  const bilah = (yA, yB, lebarF, tebalF, nv) => add(permukaan((u, v) => { const a = -u * 2 * P, c = Math.cos(a), d = Math.sin(a), p = x => Math.sign(x) * Math.abs(x) ** 0.8; return di(yA + (yB - yA) * v).addScaledVector(sisi, -p(c) * lebarF(v)).addScaledVector(hadap, -p(d) * tebalF(v)) }, 48, nv), { map: serat, roughness: 0.4, clearcoat: 0.6 })
  bilah(0.56, 0.05, v => v > 0.995 ? 0.001 : 0.0165 + 0.071 * sm(0, 0.72, v) * Math.max(0, 1 - Math.max(0, (v - 0.86) / 0.14) ** 3) ** 0.45, v => v > 0.995 ? 0.001 : 0.0175 - 0.003 * v, 48)
  bilah(1.265, 1.155, v => v < 0.01 ? 0.001 : 0.0175 + 0.036 * (1 - v) ** 1.5, v => v < 0.01 ? 0.001 : 0.0175 + 0.006 * (1 - v), 20)
  bagian('badan')
  // lengan panjang bermotif bunga; tangan kanan menempel di gagang dayung
  const kainLengan = canvasTex(512, 256, (g, w, h) => kainBunga(g, w, h, 4, 3, 1.15)), W = '#231C2A'
  lenganPanjang(V3(-0.17, 0.83, 0), V3(-0.43, 0.6, 0.02), di(0.68).addScaledVector(n, -0.03), kainLengan, W, '#E46AA2', kulit); lenganPanjang(V3(0.17, 0.83, 0), V3(0.415, 0.61, 0.03), V3(0.475, 0.47, 0.13), kainLengan, W, '#E46AA2', kulit)
}
// ---------- Pak RT: seragam hijau tua, badan agak gemuk, peci, kumis tebal, tas kulit selempang, map berkas ----------
function celanaSeragam(g, w, h, kulit) {
  g.fillStyle = '#1E4839'; g.fillRect(0, 0, w, h); pudar(g, w, h, 30, 'rgba(90,150,122,.2)', w * 0.08, 5)
  for (const x of [0, 0.25, 0.5, 0.75, 1]) { g.fillStyle = '#11291F'; g.fillRect(x * w - 4, 0, 8, h) }
  g.strokeStyle = '#6FA08A'; g.lineWidth = 3; g.setLineDash([10, 7]); g.beginPath(); g.moveTo(0, Y(0.045, h)); g.lineTo(w, Y(0.045, h)); g.stroke(); g.setLineDash([])
  g.fillStyle = kulit; g.fillRect(0, 0, w, Y(0.9, h))
}
function pakRT(add, kulit) {
  const HIJAU = '#245745', GELAP = '#133328', MUDA = '#33705A', EMAS = '#E3B23C', KULIT = '#9A5426', { taruh, batang, bola, lenganPendek } = perkakas(add), y0 = 0.35, y1 = 0.99, dasar = luarBaju(y0, y1)
  // permukaan kemeja: perut membulat ke depan
  const rK = (az, y) => dasar(Math.max(y, y0 + 0.012)) + 0.085 * Math.exp(-(((y - 0.56) / 0.2) ** 2)) * (0.62 + 0.38 * Math.cos(az)), diK = (az, y, t = 0) => { const q = rK(az, y) + t; return V3(Math.sin(az) * q, y, Math.cos(az) * q) }
  const putar = (az, miring = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(miring, az, 0, 'YXZ'))
  add(permukaan((u, v) => { const az = (u - 0.5) * 2 * P, k = Math.min(1, v / 0.97), lipat = Math.max(0, v - 0.97) / 0.03; return diK(az, y1 - (y1 - y0) * k + 0.006 * lipat, -0.04 * lipat) }, 112, 60), { map: canvasTex(2048, 1024, (g, w, h) => {
    g.translate(0, h); g.scale(1, -1); g.fillStyle = HIJAU; g.fillRect(0, 0, w, h); pudar(g, w, h, 34, 'rgba(96,160,132,.2)', 170, 5)
    const cx = w / 2, garis = (c, l, putus) => { g.strokeStyle = c; g.lineWidth = l; g.setLineDash(putus || []); g.stroke(); g.setLineDash([]) }
    g.beginPath(); g.moveTo(cx - 34, 0); g.lineTo(cx - 34, h); g.moveTo(cx + 34, 0); g.lineTo(cx + 34, h); garis(GELAP, 5); g.beginPath(); g.moveTo(0, h - 62); g.lineTo(w, h - 62); garis('#6FA08A', 4, [14, 9])
    for (const d of [-1, 1]) {   // saku dada bertutup
      const x = cx + d * 235, y = 330, a = 105, t = 175
      g.beginPath(); g.moveTo(x - a, y); g.lineTo(x + a, y); g.lineTo(x + a, y + t - 26); g.lineTo(x + a - 26, y + t); g.lineTo(x - a + 26, y + t); g.lineTo(x - a, y + t - 26); g.closePath(); g.fillStyle = '#28604C'; g.fill(); garis(GELAP, 6)
      g.beginPath(); g.moveTo(x - a - 6, y - 6); g.lineTo(x + a + 6, y - 6); g.lineTo(x + a + 6, y + 44); g.lineTo(x, y + 72); g.lineTo(x - a - 6, y + 44); g.closePath(); g.fillStyle = MUDA; g.fill(); garis(GELAP, 6)
    }
    g.fillStyle = kulit; g.beginPath(); g.moveTo(cx - 300, -10); g.lineTo(cx, 190); g.lineTo(cx + 300, -10); g.fill()
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(cx + d * 300, -10); g.lineTo(cx, 190); g.lineTo(cx + d * 175, 268); g.lineTo(cx + d * 520, 60); g.lineTo(cx + d * 560, -10); g.closePath(); g.fillStyle = MUDA; g.fill(); garis(GELAP, 7) }
  }), roughness: 0.75, clearcoat: 0.1 })
  for (const y of [0.835, 0.745, 0.65, 0.55, 0.45]) { const m = bola(0.0165, EMAS, diK(0, y, 0.002)); m.scale.set(1, 1, 0.55) }
  for (const d of [-1, 1]) { const az = d * 235 / 2048 * 2 * P; const m = bola(0.0135, EMAS, diK(az, y1 - (y1 - y0) * 0.97 * 382 / 1024 * 1.0, 0.003)); m.scale.set(1, 1, 0.6) }
  // dagu berlipat dan tanda pundak
  bagian('kepala'); add(new THREE.SphereGeometry(1, 40, 24), kulit, 0, 1.03, 0.085, null, [0.165, 0.07, 0.145]); bagian('badan')
  const kainLengan = canvasTex(512, 256, (g, w, h) => { g.fillStyle = HIJAU; g.fillRect(0, 0, w, h); pudar(g, w, h, 12, 'rgba(96,160,132,.2)', 100, 5); g.fillStyle = MUDA; g.fillRect(0, 0, w, 40); g.fillStyle = GELAP; g.fillRect(0, 40, w, 6) })
  // lengan kanan memegang map, lengan kiri bertumpu di tas
  const AT = 1.08, pTas = diK(AT, 0.44, 0.035), tKanan = V3(-0.5, 0.665, 0.29), tKiri = V3(pTas.x * 1.0, 0.585, pTas.z * 0.92)
  lenganPendek(V3(-0.19, 0.85, 0), V3(-0.465, 0.65, 0.04), tKanan, kainLengan, HIJAU, kulit); lenganPendek(V3(0.19, 0.85, 0), V3(0.5, 0.69, 0), tKiri, kainLengan, HIJAU, kulit); bagian('tanganKanan'); bola(0.072, kulit, tKanan); bagian('tanganKiri'); bola(0.072, kulit, tKiri)
  { const s = V3(0.5, 0.69, 0), d = tKiri.clone().sub(s).normalize(); taruh(new THREE.TorusGeometry(0.05, 0.013, 12, 32), EMAS, s.clone().lerp(tKiri, 0.6), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d)) }
  bagian('badan'); for (const d of [-1, 1]) { const q = new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), -d * 0.95), p = V3(d * 0.205, 0.925, 0); taruh(new THREE.BoxGeometry(0.13, 0.016, 0.075), MUDA, p, q); bola(0.0125, EMAS, V3(d * 0.182, 0.972, 0)) }
  bagian('barangKanan')
  // map berkas: empat warna mengipas, paling depan kuning
  const qMap = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, -0.22, 0)), poros = tKanan.clone().add(V3(0, 0.0, 0.03))
  const mapKuning = canvasTex(512, 720, (g, w, h) => { g.fillStyle = '#F8C325'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(170,112,0,.55)'; g.lineWidth = 4; for (const x of [28, 44, 60]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke() } g.strokeStyle = '#4A3508'; g.lineWidth = 6; g.beginPath(); g.roundRect(110, 90, 350, 220, 26); g.stroke(); g.beginPath(); g.roundRect(110, 352, 350, 96, 22); g.stroke(); g.lineWidth = 4; for (const y of [215, 265]) { g.beginPath(); g.moveTo(140, y); g.lineTo(430, y); g.stroke() } g.beginPath(); g.moveTo(140, 415); g.lineTo(430, 415); g.stroke(); g.fillStyle = '#4A3508'; g.textAlign = 'center'; g.font = '400 50px "Lilita One", sans-serif'; g.fillText('DATA WARGA', 285, 165); g.font = '400 96px "Lilita One", sans-serif'; g.fillText('RT', 285, 600) })
  ;[['#58B45A', 0.5], ['#D0446E', 0.31], ['#3F9FD8', 0.13], [null, -0.06]].forEach(([c, a], i) => { const q = qMap.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), a)); taruh(new THREE.BoxGeometry(0.2, 0.285, 0.0085), c || { map: mapKuning, roughness: 0.6, clearcoat: 0.1 }, V3(0, 0.115, 0.013 * i).applyQuaternion(q).add(poros), q) })
  bagian('badan')
  // tas kulit: tali menyilang dari pundak kanan ke pinggul kiri
  const yT = az => 0.7 - 0.215 * Math.sin(az)
  add(permukaan((u, v) => { const az = (u - 0.5) * 2 * P, t = v * 2, luar = t <= 1, k = luar ? t : 2 - t, y = yT(az) + (0.5 - k) * 0.062; return diK(az, y, luar ? 0.006 + 0.012 * Math.sin(k * P) ** 0.4 : -0.006) }, 120, 14), { map: canvasTex(1024, 128, (g, w, h) => { g.fillStyle = KULIT; g.fillRect(0, 0, w, h); g.fillStyle = '#7A3F1A'; g.fillRect(0, 0, w, 8); g.strokeStyle = '#E2B27A'; g.lineWidth = 4; g.setLineDash([12, 8]); for (const y of [h - 14, h / 2 + 12]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() } }), roughness: 0.55 })
  const kotak = (a, b, c, e) => { const q = new THREE.SphereGeometry(1, 48, 32), p = q.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** e; for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * a, f(p.getY(i)) * b, f(p.getZ(i)) * c); q.computeVertexNormals(); return q }
  const qT = putar(AT, -0.12), diTas = (x, y, z) => V3(x, y, z).applyQuaternion(qT).add(pTas), jahit = (g, w, h) => { g.fillStyle = KULIT; g.fillRect(0, 0, w, h); pudar(g, w, h, 14, 'rgba(206,132,74,.45)', 90, 7); pudar(g, w, h, 8, 'rgba(84,40,14,.35)', 80, 3) }
  taruh(kotak(0.135, 0.115, 0.055, 0.35), { map: canvasTex(512, 256, jahit), roughness: 0.55 }, pTas, qT)
  // tutup tas dengan jahitan tepi dan gesper
  taruh(permukaan((u, v) => { const x = (u * 2 - 1), y = 0.118 - 0.15 * v - 0.03 * v * (1 - x * x), z = 0.06 * Math.min(1, v / 0.12) ** 0.5 + 0.006; return V3(x * (0.139 - 0.012 * v ** 4), v < 0.12 ? 0.121 - 0.006 * v / 0.12 : y, z) }, 30, 30), { map: canvasTex(512, 384, (g, w, h) => { jahit(g, w, h); g.fillStyle = '#5E2E10'; g.fillRect(0, 0, w, 14); g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h); g.strokeStyle = '#E2B27A'; g.lineWidth = 4; g.setLineDash([12, 8]); g.strokeRect(28, 32, w - 56, h) }), roughness: 0.55, side: THREE.DoubleSide }, pTas, qT)
  taruh(new THREE.BoxGeometry(0.036, 0.1, 0.012), '#7A3F1A', diTas(0, -0.045, 0.069), qT); taruh(new THREE.TorusGeometry(0.021, 0.006, 8, 4).rotateZ(P / 4), EMAS, diTas(0, -0.055, 0.077), qT)
  // peci hitam dan rambut tipis di bawahnya
  bagian('kepala')
  const GP = [[-90, 112], [-50, 106], [-25, 98], [-8, 88], [10, 76], [40, 62], [90, 60]]
  add(permukaan((u, v) => { const a = u * 2 * P - P / 2, b0 = batas(a, GP), b = b0 + (P - b0) * Math.max(0, v - 0.1) / 0.9; return arahR(a, b).multiplyScalar(HR * 0.985 + 0.018 * Math.sin(Math.min(1, v / 0.1) * P / 2)).add(V3(0, HY, 0)) }, 160, 36), { map: canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#2A2523'; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { g.fillStyle = i % 3 ? '#3E3835' : '#8D8782'; g.fillRect((i * 0.618 % 1) * w, 0, 2, h) } }), roughness: 0.8, clearcoat: 0.1 })
  for (const d of [-1, 1]) add(new THREE.SphereGeometry(0.056, 24, 18), kulit, d * 0.284, HY - 0.045, 0.02, [0, d * 0.35, 0], [0.5, 1.15, 0.8])
  bagian('topi', V3(0, HY + 0.12, -0.02)); add(new THREE.LatheGeometry([[0.262, -0.005], [0.279, 0], [0.281, 0.02], [0.274, 0.19], [0.266, 0.216], [0.25, 0.226], [0.234, 0.22], [0.222, 0.203], [0.12, 0.2], [0.001, 0.2]].map(q => new THREE.Vector2(...q)), 72), { color: '#25252B', roughness: 0.95, clearcoat: 0 }, 0, HY + 0.118, -0.02, [-0.2, 0, 0], [0.98, 1, 1.04])
  bagian('kepala')
  bagian('kumis', V3(0, HY - 0.08, HR))   // kumis tebal menutupi mulut
  const kumis = [-1, 1].map(d => tabung(new THREE.CatmullRomCurve3([[-4, -11.5, 0.014], [9, -13.5, 0.02], [19, -18, 0.016], [28, -22.5, 0.008], [36, -22, 0.004]].map(([a, e, t]) => arahHelm(rad(d * a), rad(e)).multiplyScalar(HR + t).add(V3(0, HY, 0)))), 40, 0.047, t => (0.72 + 0.28 * sm(0, 0.25, t)) * (1 - 0.97 * sm(0.4, 1, t)), 18))
  add(gabung(kumis), { map: canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#241C19'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = i % 4 ? '#3F342E' : '#776C64'; g.lineWidth = 2.5; const y = i * h / 26; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 10, w * 0.6, y - 8, w, y + 4); g.stroke() } }), roughness: 0.8, clearcoat: 0.1 })
}
// ---------- Uni Padang: tengkuluk tanduk, baju kurung beludru kuning emas, songket merah, selendang di bahu kiri ----------
// wajah kalem: kelopak mata sedikit turun, alis landai, senyum tipis tertutup
function wajahKalem(g, cx) {
  const INK = '#22130E'; g.save(); g.lineCap = g.lineJoin = 'round'
  for (const s of [-1, 1]) {
    const x = cx + s * 45, y = 232, ch = g.createRadialGradient(cx + s * 88, 278, 2, cx + s * 88, 278, 30); ch.addColorStop(0, 'rgba(228,100,100,.55)'); ch.addColorStop(1, 'rgba(228,100,100,0)')
    g.fillStyle = ch; g.beginPath(); g.arc(cx + s * 88, 278, 30, 0, P * 2); g.fill()
    const mata = () => { g.beginPath(); g.ellipse(x, y, 27, 28, 0, 0, P * 2) }
    g.save(); mata(); g.clip(); g.fillStyle = '#fff'; g.fillRect(x - 30, y - 30, 60, 60)
    g.fillStyle = '#4A2614'; g.beginPath(); g.ellipse(x - s * 3 + LIRIK, y + 5, 16, 20, 0, 0, P * 2); g.fill(); g.fillStyle = '#160A07'; g.beginPath(); g.ellipse(x - s * 3 + LIRIK, y + 6, 9, 12, 0, 0, P * 2); g.fill()
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - s * 3 + 5 + LIRIK, y - 1, 5, 6, 0, 0, P * 2); g.fill()
    g.fillStyle = '#A9683F'; g.beginPath(); g.moveTo(x - 32, y - 34); g.lineTo(x + 32, y - 34); g.lineTo(x + 32, y - 4); g.quadraticCurveTo(x, y - 19, x - 32, y - 4); g.fill(); g.restore()
    g.strokeStyle = INK; g.lineWidth = 2.5; mata(); g.stroke()
    g.lineWidth = 6; g.beginPath(); g.moveTo(x - 27, y - 6); g.quadraticCurveTo(x, y - 20, x + 27, y - 6); g.stroke()
    g.lineWidth = 4; for (const [a, b, c, d] of [[26, -7, 37, -13], [22, -11, 31, -20]]) { g.beginPath(); g.moveTo(x + s * a, y + b); g.lineTo(x + s * c, y + d); g.stroke() }
    g.strokeStyle = '#3A2218'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - s * 20, y - 43); g.quadraticCurveTo(x + s * 6, y - 53, x + s * 29, y - 40); g.stroke()
  }
  g.strokeStyle = 'rgba(120,62,34,.75)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx - 7, 271); g.quadraticCurveTo(cx, 276, cx + 7, 271); g.stroke()
  const y = 300; g.fillStyle = '#C9434A'; g.beginPath(); g.moveTo(cx - 27, y - 2); g.quadraticCurveTo(cx - 12, y - 8, cx - 6, y - 9); g.quadraticCurveTo(cx, y - 5, cx + 6, y - 9); g.quadraticCurveTo(cx + 12, y - 8, cx + 27, y - 2); g.quadraticCurveTo(cx, y + 23, cx - 27, y - 2); g.fill()
  g.strokeStyle = '#7E1D22'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx - 32, y - 6); g.quadraticCurveTo(cx, y + 11, cx + 32, y - 6); g.stroke(); g.restore()
}
function songket(g, w, h, nx, ny) {   // dasar merah bata, kisi dan bunga benang emas
  g.fillStyle = '#B23A1E'; g.fillRect(0, 0, w, h); const a = w / nx, b = h / ny
  g.strokeStyle = '#DD9A38'; g.lineWidth = Math.max(2, a * 0.045)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + 0.5) * a, y = (j + 0.5) * b, belah = (q, c) => { g.beginPath(); g.moveTo(x, y - b * q); g.lineTo(x + a * q, y); g.lineTo(x, y + b * q); g.lineTo(x - a * q, y); g.closePath(); if (c) { g.fillStyle = c; g.fill() } else g.stroke() }
    belah(0.5); belah(0.27, '#E8B04A'); belah(0.15, '#8A2413')
    g.fillStyle = '#E8B04A'; g.beginPath(); g.arc(i * a, j * b, a * 0.08, 0, P * 2); g.fill()
  }
}
function uniPadang(add, kulit) {
  const KUNING = '#CF961E', EMAS = '#EBB945', MERAH = '#B23A1E', { taruh, lenganPanjang } = perkakas(add), y0 = 0.36, y1 = 0.965, dasar = luarBaju(y0, y1)
  const beludru = (w, h, n, r) => canvasTex(w, h, (g) => { g.fillStyle = KUNING; g.fillRect(0, 0, w, h); pudar(g, w, h, n, 'rgba(250,208,96,.4)', r, 4); pudar(g, w, h, n, 'rgba(140,88,8,.28)', r * 0.8, 9) })
  add(new THREE.LatheGeometry(profilBaju(y0, y1), 96, P), { map: canvasTex(2048, 1024, (g, w, h) => { g.fillStyle = KUNING; g.fillRect(0, 0, w, h); pudar(g, w, h, 30, 'rgba(250,208,96,.4)', 170, 4); pudar(g, w, h, 24, 'rgba(140,88,8,.28)', 130, 9); g.fillStyle = '#A87210'; g.fillRect(0, h - 44, w, 6) }), roughness: 0.8, clearcoat: 0 })
  // kedua tangan bertaut tenang di depan perut
  const kain = beludru(512, 256, 12, 90), SA = V3(0.17, 0.85, 0), SB = V3(0.45, 0.66, 0.13)
  lenganPanjang(V3(-0.17, 0.85, 0), V3(-0.45, 0.66, 0.13), V3(-0.05, 0.625, 0.45), kain, KUNING, EMAS, kulit); lenganPanjang(SA, SB, V3(0.062, 0.575, 0.445), kain, KUNING, EMAS, kulit)
  // kalung manik merah tiga untai, diselingi manik emas
  const manik = [], emas = []
  for (const [yb, q] of [[0.93, 0.0145], [0.865, 0.0165], [0.785, 0.019]]) {
    const di = az => { const c = Math.max(0, Math.cos(az)), y = 0.995 - (0.995 - yb) * c ** 1.4, R = dasar(y) + q * 0.7; return V3(Math.sin(az) * R, y, Math.cos(az) * R) }
    const A = yb > 0.9 ? P : rad(98), garis = new THREE.CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => di(-A + i * 2 * A / 160))), n = Math.floor(garis.getLength() / (q * 1.95))
    garis.getSpacedPoints(n).slice(0, -1).forEach((t, i) => (i % 5 === 2 ? emas : manik).push(new THREE.SphereGeometry(q, 14, 10).translate(t.x, t.y, t.z)))
  }
  add(gabung(manik), '#C42A1C').userData.tanpaGaris = true; add(gabung(emas), EMAS).userData.tanpaGaris = true
  bagian('selendang', V3(0.2, 0.97, 0))
  // selendang songket di bahu kiri: jatuh ke depan dan ke belakang, ujungnya berumbai
  const jalur = new THREE.CatmullRomCurve3([[31, 0.47], [34, 0.62], [40, 0.78], [52, 0.91], [88, 0.99], [126, 0.91], [140, 0.78], [147, 0.62], [150, 0.47]].map(([a, y]) => { const R = dasar(y); return V3(Math.sin(rad(a)) * R, y, Math.cos(rad(a)) * R) }))
  const luar = (q, t) => {   // dorong titik ke luar baju dan lengan atas
    const d = SB.clone().sub(SA), k = Math.max(0, Math.min(1, q.clone().sub(SA).dot(d) / d.lengthSq())), s0 = SA.clone().addScaledVector(d, k), e = q.clone().sub(s0), L = e.length(), rl = 0.074 + t
    if (L < rl && k < 0.5) q.copy(s0).addScaledVector(e, rl / L)
    const R = Math.hypot(q.x, q.z), m = dasar(Math.max(y0 + 0.012, Math.min(y1 - 0.002, q.y))) + t; if (R < m) { q.x *= m / R; q.z *= m / R } return q
  }
  const kainDi = (x, v, t) => {
    const c = jalur.getPoint(v), T = jalur.getTangent(v), h = V3(c.x, 0, c.z).normalize(), N = h.addScaledVector(V3(0, 1, 0), 0.5 + 0.9 * sm(0.75, 0.97, c.y)).normalize(), B = N.cross(T).normalize()
    return luar(c.addScaledVector(B, x * (0.1 - 0.034 * sm(0.8, 0.97, c.y))), t + 0.026 * sm(0.72, 0.84, c.y) + 0.005 * Math.cos(x * 8) * (1 - sm(0.7, 0.95, c.y)))
  }
  add(permukaan((u, v) => { const l = u * 2, atas = l <= 1, k = atas ? l : 2 - l; return kainDi(k * 2 - 1, v, 0.004 + (atas ? 0.015 * Math.sin(k * P) ** 0.3 : 0)) }, 72, 110), { map: canvasTex(1024, 2048, (g, w, h) => {
    songket(g, w, h, 14, 34); for (const x of [0, w / 2 - 40, w / 2, w - 40]) { g.fillStyle = '#7F2010'; g.fillRect(x, 0, 40, h); g.fillStyle = EMAS; g.fillRect(x + 15, 0, 10, h) }
    for (const y of [0, h - 150]) { g.fillStyle = '#7F2010'; g.fillRect(0, y, w, 150); g.fillStyle = EMAS; g.fillRect(0, y + 12, w, 12); g.fillRect(0, y + 126, w, 12); for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo((i + 0.5) * w / 16, y + 38); g.lineTo((i + 0.9) * w / 16, y + 75); g.lineTo((i + 0.5) * w / 16, y + 112); g.lineTo((i + 0.1) * w / 16, y + 75); g.fill() } }
  }), roughness: 0.6, clearcoat: 0.15 })
  const rumbai = []
  for (const v of [0, 1]) for (let i = 0; i < 13; i++) { const a = kainDi((i / 12 * 2 - 1) * 0.93, v, 0.012), b = luar(a.clone().add(V3(0, -0.082, 0)), 0.014), d = b.clone().sub(a), L = d.length(); rumbai.push(new THREE.CylinderGeometry(0.0095, 0.0045, L, 10).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z)) }
  add(gabung(rumbai), '#C22A1A')
  bagian('kepala')
  // rambut hanya tampak sedikit di pelipis; selebihnya tertutup kain
  const GK = [[-90, 137], [-45, 124], [-22, 108], [-6, 88], [12, 76], [40, 61], [90, 58]]
  const cangkang = (G, tebal) => permukaan((u, v) => { const a = u * 2 * P - P / 2, b0 = batas(a, G), b = b0 + (P - b0) * Math.max(0, v - 0.08) / 0.92; return arahR(a, b).multiplyScalar(HR * 0.985 + tebal * Math.sin(Math.min(1, v / 0.08) * P / 2)).add(V3(0, HY, 0)) }, 128, 40)
  add(cangkang(GARIS, 0.016), '#241A18')
  add(cangkang(GK, 0.034), { map: canvasTex(2048, 1024, (g, w, h) => { g.fillStyle = MERAH; g.fillRect(0, 0, w, h); pudar(g, w, h, 26, 'rgba(226,110,58,.3)', 150, 5); g.strokeStyle = 'rgba(110,26,10,.5)'; g.lineWidth = 7; for (const q of [0.03, 0.12, 0.2, 0.3, 0.38, 0.47]) { g.beginPath(); g.moveTo(q * w, h * 0.86); g.quadraticCurveTo((q + 0.02) * w, h * 0.6, (q - 0.015) * w, h * 0.4); g.stroke() } g.fillStyle = '#7F2010'; g.fillRect(0, h * 0.87, w, h * 0.06); g.fillStyle = EMAS; g.fillRect(0, h * 0.89, w, h * 0.02) }), roughness: 0.6, clearcoat: 0.15 })
  bagian('topi', V3(0, 1.38, 0))
  // tengkuluk tanduk: kain terlipat melebar ke samping, ujungnya runcing naik seperti atap gonjong
  const LT = 0.52, bulat = (q, e) => Math.sign(q) * Math.abs(q) ** e
  const tanduk = (x, th, t) => {
    const k = Math.min(1, Math.abs(x) / LT), yT = 1.625 + 0.125 * k ** 1.35, yB = 1.355 + 0.375 * sm(0, 1, Math.max(0, (k - 0.4) / 0.6)) ** 0.9, tutup = Math.sqrt(1 - k ** 30), hz = (0.305 * (1 - k ** 1.35) + 0.006) * tutup
    return V3(x, (yT + yB) / 2 + ((yT - yB) / 2 * tutup + t) * bulat(Math.sin(th), 0.8), (hz + t) * bulat(Math.cos(th), 0.8) - 0.012)
  }
  add(permukaan((u, v) => tanduk((v * 2 - 1) * LT, u * 2 * P, 0), 80, 110), { map: canvasTex(1024, 2048, (g, w, h) => { songket(g, w, h, 16, 34); for (const y of [0, h - 46]) { g.fillStyle = EMAS; g.fillRect(0, y, w, 46) } }), roughness: 0.6, clearcoat: 0.15 })
  // lidah kain di dahi berbingkai renda emas
  add(permukaan((u, v) => { const l = u * 2, atas = l <= 1, k = atas ? l : 2 - l, th = rad(118 - 146 * v); return tanduk((k * 2 - 1) * (0.185 - 0.03 * v), th, (atas ? 0.016 * Math.sin(k * P) ** 0.3 * Math.min(1, v / 0.04, (1 - v) / 0.04) ** 0.5 : 0) - 0.002) }, 60, 60), { map: canvasTex(1024, 1024, (g, w, h) => {
    g.translate(0, h); g.scale(1, -1); const L = w / 2; g.fillStyle = '#D9A32B'; g.fillRect(0, 0, w, h)
    g.fillStyle = MERAH; g.beginPath(); g.moveTo(L * 0.2, 0); g.lineTo(L * 0.8, 0); g.lineTo(L * 0.8, h * 0.66); g.lineTo(L * 0.5, h * 0.8); g.lineTo(L * 0.2, h * 0.66); g.fill()
    for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) { const x = L * (0.3 + i * 0.2), y = h * (0.05 + j * 0.115); g.fillStyle = EMAS; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + 30, y); g.lineTo(x, y + 40); g.lineTo(x - 30, y); g.fill(); g.fillStyle = '#7F2010'; g.beginPath(); g.arc(x, y, 9, 0, P * 2); g.fill() }
    g.strokeStyle = '#7F2010'; g.lineWidth = 7; const gigi = (n, f) => { g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...f(i / n, i % 2)); g.stroke() }
    gigi(26, (t, o) => [L * (o ? 0.05 : 0.13), t * h * 0.9]); gigi(26, (t, o) => [L * (o ? 0.95 : 0.87), t * h * 0.9]); gigi(18, (t, o) => [L * t, h * (o ? 0.965 : 0.9)])
  }), roughness: 0.5, clearcoat: 0.3 })
}
// ---------- Bokem: anak SD, kemeja putih keluar sebelah, dasi dan topi merah, es cekek di tangan kanan ----------
export const BOKEM_Y = 1.335, BOKEM_R = 0.345   // kepala lebih besar daripada karakter lain
function kepalaBokem() {   // pipi tembam: melebar di bawah garis mata
  const q = new THREE.SphereGeometry(BOKEM_R, 64, 48), p = q.attributes.position
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / BOKEM_R, k = Math.exp(-(((y + 0.36) / 0.34) ** 2)), z = p.getZ(i); p.setXYZ(i, p.getX(i) * (1 + 0.1 * k), p.getY(i) * 0.95, z * (z > 0 ? 1 + 0.03 * k : 1)) }
  return q
}
function lambangEmas(g, x, y, r) {   // buku terbuka di atas perisai; rancangan sendiri, bukan lambang resmi
  g.save(); g.translate(x, y); g.scale(r / 50, r / 50); g.lineJoin = g.lineCap = 'round'
  g.beginPath(); g.moveTo(-42, -40); g.quadraticCurveTo(0, -56, 42, -40); g.quadraticCurveTo(48, 22, 0, 54); g.quadraticCurveTo(-48, 22, -42, -40); g.closePath(); g.fillStyle = '#F2B632'; g.fill(); g.strokeStyle = '#7A4A08'; g.lineWidth = 6; g.stroke()
  g.fillStyle = '#FFFDF4'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(s * 14, -26, s * 30, -18); g.lineTo(s * 27, 14); g.quadraticCurveTo(s * 13, 8, 0, 20); g.closePath(); g.fill(); g.lineWidth = 4; g.stroke() }
  g.restore()
}
function bokem(add, kulit) {
  const PUTIH = '#F8F6F0', LIPAT = '#B7BFCB', MERAH = '#C9252D', TUA = '#8E141C', { taruh, batang, bola, lenganPendek } = perkakas(add), y1 = 0.99, dasar = luarBaju(0.35, y1)
  // kemeja: masuk ke celana di sisi kanan, keluar di sisi kiri
  const keluar = az => sm(0.12, 0.6, az) * (1 - sm(1.9, 2.5, az)), hem = az => 0.478 - 0.135 * keluar(az)
  const diK = (az, y, t = 0) => { const q = dasar(y) + t; return V3(Math.sin(az) * q, y, Math.cos(az) * q) }
  add(permukaan((u, v) => { const az = (u - 0.5) * 2 * P, k = Math.min(1, v / 0.97), lipat = Math.max(0, v - 0.97) / 0.03, b = keluar(az), dekat = sm(0.8, 1, k); return diK(az, y1 - (y1 - hem(az)) * k + 0.006 * lipat, dekat * (0.02 * b - 0.012 * (1 - b)) + 0.008 * b * dekat * Math.sin(az * 17) - 0.03 * lipat) }, 128, 60), { map: canvasTex(2048, 1024, (g, w, h) => {
    g.translate(0, h); g.scale(1, -1); g.fillStyle = PUTIH; g.fillRect(0, 0, w, h); pudar(g, w, h, 26, 'rgba(170,182,204,.2)', 150, 5)
    const cx = w / 2, garis = (c, l, putus) => { g.strokeStyle = c; g.lineWidth = l; g.setLineDash(putus || []); g.stroke(); g.setLineDash([]) }
    g.beginPath(); g.moveTo(cx + 38, 0); g.lineTo(cx + 38, h); garis(LIPAT, 5); g.beginPath(); g.moveTo(0, h - 58); g.lineTo(w, h - 58); garis(LIPAT, 4, [14, 9])
    { const x = cx + 250, y = 330, a = 100, t = 180; g.beginPath(); g.moveTo(x - a, y); g.lineTo(x + a, y); g.lineTo(x + a, y + t - 36); g.lineTo(x, y + t); g.lineTo(x - a, y + t - 36); g.closePath(); g.fillStyle = '#FFFFFF'; g.fill(); garis(LIPAT, 6); g.beginPath(); g.moveTo(x - a, y + 30); g.lineTo(x + a, y + 30); garis(LIPAT, 4, [12, 8]); lambangEmas(g, x, y + 92, 48) }   // saku berlambang
    { const x = cx - 255, y = 352; g.fillStyle = '#FFFFFF'; g.fillRect(x - 118, y - 30, 236, 60); g.beginPath(); g.rect(x - 118, y - 30, 236, 60); garis('#3A3F4A', 5); g.fillStyle = '#23262E'; g.font = '800 46px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BOKEM', x, y + 3) }   // tanda nama
    g.fillStyle = kulit; g.beginPath(); g.moveTo(cx - 250, -10); g.lineTo(cx, 150); g.lineTo(cx + 250, -10); g.fill()
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(cx + d * 250, -10); g.lineTo(cx, 150); g.lineTo(cx + d * 190, 262); g.lineTo(cx + d * 500, 70); g.lineTo(cx + d * 540, -10); g.closePath(); g.fillStyle = '#FFFFFF'; g.fill(); garis('#8F99A8', 7) }
  }), roughness: 0.75, clearcoat: 0.1 })
  // sabuk hitam bergesper
  add(new THREE.LatheGeometry([[-0.012, -0.026], [0.016, -0.024], [0.016, 0.02], [-0.012, 0.022]].map(([a, b]) => new THREE.Vector2(dasar(0.35) - (dasar(0.35) - diBadan(0, 0.47).z) + a, 0.47 + b)), 96), { color: '#26242A', roughness: 0.45 })
  { const r = diBadan(0, 0.47).z + 0.016; taruh(new THREE.BoxGeometry(0.075, 0.052, 0.014), '#E3B23C', V3(-0.02, 0.468, r + 0.002)); taruh(new THREE.BoxGeometry(0.046, 0.028, 0.016), '#26242A', V3(-0.02, 0.468, r + 0.003)) }
  // dasi: penampang tertutup yang mengikuti dada, ujungnya lancip
  const lebar = t => t < 0.86 ? 0.021 + 0.043 * t / 0.86 : 0.064 * (1 - (t - 0.86) / 0.14) + 0.001, kainDasi = canvasTex(256, 512, (g, w, h) => { g.fillStyle = MERAH; g.fillRect(0, 0, w, h); lambangEmas(g, w * 0.25, h * 0.32, 26) })
  add(permukaan((u, v) => { const k = u * 2, x = k <= 1 ? k * 2 - 1 : 3 - k * 2, y = 0.875 - 0.31 * v, q = dasar(y), a = x * lebar(v) / q; return diK(a, y, k <= 1 ? 0.022 + 0.008 * (1 - x * x) : 0.002) }, 40, 40), { map: kainDasi, roughness: 0.6 })
  { const p = diK(0, 0.893, 0.02); const m = taruh(new THREE.CylinderGeometry(0.036, 0.021, 0.056, 4, 1).rotateY(P / 4), MERAH, p, new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.42, 0, 0))); m.scale.set(1, 1, 0.62) }
  // lengan: tangan kanan memegang leher plastik es, tangan kiri berjam tangan
  const kainLengan = canvasTex(512, 256, (g, w, h) => { g.fillStyle = PUTIH; g.fillRect(0, 0, w, h); pudar(g, w, h, 10, 'rgba(170,182,204,.25)', 90, 5); g.strokeStyle = LIPAT; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 34); g.lineTo(w, 34); g.stroke() })
  const X = -0.455, Z = 0.265, atas = 0.82, bawah = 0.47, tKanan = V3(-0.45, 0.82, 0.225), sKiri = V3(0.4, 0.69, 0), tKiri = V3(0.465, 0.52, 0.03)
  lenganPendek(V3(-0.17, 0.85, 0), V3(-0.42, 0.68, 0.03), tKanan, kainLengan, PUTIH, kulit); lenganPendek(V3(0.17, 0.85, 0), sKiri, tKiri, kainLengan, PUTIH, kulit)
  bagian('tanganKiri'); bola(0.07, kulit, tKiri)
  { const d = tKiri.clone().sub(sKiri).normalize(), p = sKiri.clone().lerp(tKiri, 0.58), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d), luar = V3(0.62, 0.1, 0.78); luar.addScaledVector(d, -luar.dot(d)).normalize(); taruh(new THREE.TorusGeometry(0.047, 0.013, 12, 32), '#23232A', p, q); const qj = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), luar); taruh(new THREE.CylinderGeometry(0.036, 0.036, 0.022, 28), '#23232A', p.clone().addScaledVector(luar, 0.056), qj); taruh(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 28), '#DDEBEF', p.clone().addScaledVector(luar, 0.058), qj) }   // jam tangan
  bagian('tanganKanan'); bola(0.072, kulit, V3(X + 0.006, atas, Z - 0.032))
  // es cekek: plastik bening, es serut merah muda, karet gelang, sedotan. Isi dan plastiknya bisa mengecil sendiri saat disedot.
  const dasarEs = atas - 0.03, tinggi = dasarEs - bawah, rPlastik = t => 0.024 + 0.094 * Math.sin(Math.min(1, t / 0.62) * P / 2) ** 1.5 * (1 - 0.72 * sm(0.74, 1, t))
  const kantong = (t0, k, n) => permukaan((u, v) => { const t = t0 + (1 - t0) * v, a = -u * 2 * P, q = (v > 0.995 || (t0 > 0.1 && v < 0.005) ? 0.001 : rPlastik(t) * k) * (1 + n * Math.cos(a * 7) * (1 - sm(0.1, 0.55, t))); return V3(X + Math.cos(a) * q, dasarEs - tinggi * t, Z + Math.sin(a) * q) }, 56, 40)
  bagian('isiEs', V3(X, bawah + 0.004, Z)); add(kantong(0.36, 0.93, 0), { map: canvasTex(512, 256, (g, w, h) => {   // butiran es serut
    g.fillStyle = '#F27FA6'; g.fillRect(0, 0, w, h); let a = 9; const acak = () => (a = (a * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 150; i++) { const x = acak() * w, y = acak() * h, r = 9 + acak() * 13; g.fillStyle = i % 3 ? '#FFC4D8' : '#FFEAF1'; g.beginPath(); for (let j = 0; j < 5; j++) { const q = j / 5 * 2 * P + i; g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r * 0.8) } g.closePath(); g.fill(); g.strokeStyle = 'rgba(198,58,108,.5)'; g.lineWidth = 2; g.stroke() }
  }), roughness: 0.25, clearcoat: 1 })
  const bening = { color: '#EAF4F8', transparent: true, opacity: 0.32, roughness: 0.08, clearcoat: 1, depthWrite: false }
  bagian('kantongEs', V3(X, dasarEs, Z)); add(kantong(0, 1.06, 0.12), bening).castShadow = false
  add(permukaan((u, v) => { const t = 0.34 + 0.44 * v, a = P * 0.32 + (u - 0.5) * 0.3 * Math.sin(v * P), q = rPlastik(t) * 1.09; return V3(X - Math.cos(a) * q, dasarEs - tinggi * t, Z + Math.sin(a) * q) }, 6, 20), { color: '#FFFFFF', transparent: true, opacity: 0.75, side: THREE.DoubleSide }).castShadow = false
  bagian('barangKanan'); add(permukaan((u, v) => { const a = -u * 2 * P, q = 0.027 + 0.042 * v ** 1.4 * (1 + 0.22 * Math.cos(a * 6)); return V3(X + Math.cos(a) * q, atas + 0.045 + 0.05 * v, Z + Math.sin(a) * q) }, 60, 10), { ...bening, opacity: 0.55, side: THREE.DoubleSide }).castShadow = false
  for (const [d, r] of [[0.05, 0.03], [0.063, 0.029]]) taruh(new THREE.TorusGeometry(r, 0.0065, 10, 28).rotateX(P / 2), '#F2B632', V3(X, atas + d - 0.004, Z))   // karet gelang
  batang(V3(X, atas - 0.05, Z), V3(X + 0.012, atas + 0.2, Z - 0.03), 0.0135, '#3C8FD0'); for (const t of [0.12, 0.155, 0.19]) taruh(new THREE.TorusGeometry(0.0125, 0.0045, 8, 20).rotateX(P / 2), '#FFFFFF', V3(X + 0.012 * (t + 0.05) / 0.25, atas + t, Z - 0.03 * (t + 0.05) / 0.25))
  // topi SD miring, lidahnya menoleh sedikit ke kiri
  bagian('topi', V3(0, BOKEM_Y + 0.13, 0))
  const RT = BOKEM_R * 1.075, el0 = az => rad(17 + 16 * Math.cos(az)), miring = new THREE.Matrix4().makeTranslation(0, BOKEM_Y, 0).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, 0.3, -0.13, 'ZYX'))), pusat = v => v.applyMatrix4(miring)
  const kubah = (az, v) => arahHelm(az, el0(az) + (P / 2 - el0(az)) * v).multiplyScalar(RT).multiply(V3(1, 1, 1.02))
  const kubahG = permukaan((u, v) => { const az = (u - 0.5) * 2 * P; if (v < 0.06) return pusat(arahHelm(az, el0(az)).multiplyScalar(BOKEM_R * 0.96).lerp(kubah(az, 0), v / 0.06)); return pusat(kubah(az, (v - 0.06) / 0.94)) }, 96, 40)
  kubahG.setIndex([...kubahG.index.array].reverse()); kubahG.computeVertexNormals()
  { const n = kubahG.attributes.normal, u = 97; for (let j = 0; j <= 40; j++) { const a = j * u, b = a + 96, v = V3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z) } }
  add(kubahG, { map: canvasTex(2048, 1024, (g, w, h) => { g.fillStyle = MERAH; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const x = (i + 0.5) * w / 6; g.strokeStyle = TUA; g.lineWidth = 6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.strokeStyle = '#EE7A78'; g.lineWidth = 4; g.setLineDash([16, 12]); for (const d of [-16, 16]) { g.beginPath(); g.moveTo(x + d, 0); g.lineTo(x + d, h); g.stroke() } g.setLineDash([]) } g.save(); g.translate(w / 2, h * 0.62); g.scale(1.25, 1.5); lambangEmas(g, 0, 0, 88); g.restore() }), roughness: 0.8, clearcoat: 0.05 })
  bola(0.024, TUA, pusat(V3(0, RT + 0.002, 0)), [1, 0.6, 1])
  const lidah = (u, v, t) => { const az = rad(62) * u, p = arahHelm(az, el0(az) + rad(3)).multiplyScalar(RT - 0.002), L = 0.2 * (1 - Math.abs(u) ** 2.8) * v; return pusat(p.add(V3(L * 0.2 * u, L * 0.26 - 0.04 * u * u * v + t, L))) }
  add(permukaan((u, v) => { const k = v * 2; return k <= 1 ? lidah(u * 2 - 1, k, 0.014) : lidah(u * 2 - 1, 2 - k, 0) }, 48, 32), { map: canvasTex(1024, 512, (g, w, h) => { g.fillStyle = MERAH; g.fillRect(0, 0, w, h); g.strokeStyle = '#EE7A78'; g.lineWidth = 5; g.setLineDash([16, 12]); for (const y of [0.22, 0.3, 0.38]) { g.beginPath(); g.moveTo(0, h * (1 - y)); g.lineTo(w, h * (1 - y)); g.stroke() } g.setLineDash([]) }), roughness: 0.8, clearcoat: 0.05 })
  bagian('kepala'); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.068, 24, 18), kulit, s * 0.36, BOKEM_Y - 0.035, 0.015, [0, s * 0.35, 0], [0.55, 1.1, 0.85])   // telinga
}
function celanaMerah(g, w, h, kulit) {
  g.fillStyle = '#B4222B'; g.fillRect(0, 0, w, h); pudar(g, w, h, 28, 'rgba(226,92,92,.22)', w * 0.09, 5); const t = w / 1024
  for (const x of [0, 0.25, 0.5, 0.75, 1]) { g.fillStyle = '#74121A'; g.fillRect(x * w - 4 * t, 0, 8 * t, h) }
  g.strokeStyle = '#E27A78'; g.lineWidth = 3 * t; g.setLineDash([11 * t, 8 * t]); g.beginPath(); g.moveTo(0, Y(0.045, h)); g.lineTo(w, Y(0.045, h)); g.stroke(); g.setLineDash([])
  g.fillStyle = kulit; g.fillRect(0, 0, w, Y(0.9, h))
}

const HAIR = '#1d140e'

// Badan: lathe dengan phiStart = PI, jadi u = 0.5 adalah sisi depan
export const CHARS = [
  { name: 'Pak RT', area: 'Jawa Tengah', col: '#1E4839', skin: '#BC8156', hair: { c: '#2A2523', f: 0.24, b: 0.5 }, muka: wajahRT, lenganSendiri: true,
    pat(g, w, h) { celanaSeragam(g, w, h, this.skin) },
    gear(add) { pakRT(add, this.skin) } },
  { name: 'Mang Cilok', area: 'Jawa Barat', col: '#3E6796', skin: '#C08150', hair: { c: HAIR, f: 0.26, b: 0.54 }, muka: wajahCeria, lenganSendiri: true,
    pat(g, w, h) { celanaJeans(g, w, h, this.skin) },
    gear(add) { mangCilok(add, this.skin) } },
  { name: 'Pace Papua', area: 'Papua', col: '#3A4252', skin: '#74452C', hair: { c: '#1B1310', f: 0.2, b: 0.5 }, muka: wajahPace, lenganSendiri: true,
    pat(g, w, h) { celanaJeans(g, w, h, this.skin, ['#3A4252', '#1E232E', '#5C677C', '#313846']) },
    gear(add) { pacePapua(add, this.skin) } },
  { name: 'Mbok Jamu', area: 'Yogyakarta', col: '#7B4219', skin: '#B27C52', hair: { c: HAIR, f: 0.25, b: 0.56 }, scale: 0.92, muka: wajahMbok, res: 2048, lenganSendiri: true,
    pat(g, w, h) { batikSogan(g, w, h, this.skin) },
    gear(add) { mbokJamu(add, this.skin) } },
  { name: 'Uni Padang', area: 'Sumatera Barat', col: '#B23A1E', skin: '#CF9A6C', hair: { c: '#241A18', f: 0.3, b: 0.6 }, scale: 0.92, muka: wajahKalem, res: 2048, lenganSendiri: true,
    pat(g, w, h) { songket(g, w, h, 46, 32); bandAt(g, w, h, 0.05, 70, '#7F2010'); bandAt(g, w, h, 0.05, 26, '#EBB945'); g.fillStyle = this.skin; g.fillRect(0, 0, w, Y(0.9, h)) },
    gear(add) { uniPadang(add, this.skin) } },
  { name: 'Bang Ojek', area: 'Jakarta', col: '#25A050', skin: '#B9825A', hair: { c: HAIR, f: 0.28, b: 0.46 }, muka: wajahCeria, res: 2048,
    pat(g, w, h) {
      bandAt(g, w, h, 0.17, 44, '#E4E8E6')
      g.fillStyle = '#14532B'; g.fillRect(0.5 * w - 6, Y(0.95, h), 12, Y(0.05, h) - Y(0.95, h))
      // punggung ada di sambungan tekstur (u = 0 dan u = 1), jadi logo digambar di kedua tepi
      for (const x of [0, w]) logoOjek(g, x, Y(0.54, h), 1.75)
    },
    visor: true,
    gear(add) { bagian('topi', new THREE.Vector3(0, HELM_Y, 0)); helmFullFace(add, '#1F7A3E'); bagian('barangKanan', new THREE.Vector3(-0.355, 0.545, 0)); hpDiTangan(add, this.skin) } },
  { name: 'Gek Penari', area: 'Bali', col: '#F6F3EC', skin: '#D09A6C', hair: { c: '#1C1412', f: 0.2, b: 0.5 }, scale: 0.85, muka: wajahPenari, res: 2048, lenganSendiri: true,
    pat(g, w, h) { pakaianPenari(g, w, h, this.skin) },
    gear(add) { penariBali(add, this.skin) } },
  { name: 'Bu Klotok', area: 'Kalimantan', col: '#231C2A', skin: '#C28A5E', hair: { c: '#7C1444', f: 0.1, b: 0.5 }, scale: 0.92, muka: wajahMbok, res: 2048, lenganSendiri: true,
    pat(g, w, h) { kainBunga(g, w, h, 18, 13, 1.35); bandAt(g, w, h, 0.05, 60, '#A3215B'); bandAt(g, w, h, 0.068, 12, '#F6B4D0') },
    gear(add) { buKlotok(add, this.skin) } },
  { name: 'Mama Papeda', area: 'Maluku', col: '#A8242F', skin: '#8A5636', hair: { c: '#241915', f: 0.2, b: 0.5 }, scale: 0.9, muka: wajahMama, res: 2048, lenganSendiri: true,
    pat(g, w, h) { sarungKotak(g, w, h, this.skin) },
    gear(add) { mamaMaluku(add, this.skin) } },
  { name: 'Bokem', area: 'Se-Indonesia', col: '#B4222B', skin: '#C4895C', hair: { c: '#1B1310', f: 0.27, b: 0.56 }, scale: 0.79, muka: wajahBokem, lenganSendiri: true, kepala: kepalaBokem, kepalaY: BOKEM_Y, poni: true,
    pat(g, w, h) { celanaMerah(g, w, h, this.skin) },
    gear(add) { bokem(add, this.skin) } },
]

// wajah Mama Papeda: wajah ceria yang sama, ditambah pipi merona dan bulu mata
function wajahMama(g, cx, o, lembut) {
  for (const s of [-1, 1]) { const x = cx + s * 104, ch = g.createRadialGradient(x, 272, 2, x, 272, 30); ch.addColorStop(0, 'rgba(226,96,104,.7)'); ch.addColorStop(1, 'rgba(226,96,104,0)'); g.fillStyle = ch; g.beginPath(); g.arc(x, 272, 30, 0, P * 2); g.fill() }
  wajahCeria(g, cx, o, lembut)
  g.strokeStyle = '#20130D'; g.lineWidth = 4.5; for (const s of [-1, 1]) for (const [a, b, c, d] of [[70, 208, 83, 199], [74, 219, 88, 214]]) { g.beginPath(); g.moveTo(cx + s * a, b); g.lineTo(cx + s * c, d); g.stroke() }
}

// wajah Pace Papua: tatapan tenang, alis tebal, kumis menyambung ke jenggot, bibir sedikit tersenyum
function wajahPace(g, cx) {
  const INK = '#160D09', RAMBUT = '#1B1310'; g.lineCap = g.lineJoin = 'round'
  for (const s of [-1, 1]) {
    const x = cx + s * 45, y = 232, mata = () => { g.beginPath(); g.moveTo(x - 27, y + 3); g.quadraticCurveTo(x - 14, y - 19, x, y - 19); g.quadraticCurveTo(x + 14, y - 19, x + 27, y + 3); g.quadraticCurveTo(x, y + 27, x - 27, y + 3); g.closePath() }
    g.save(); mata(); g.clip(); g.fillStyle = '#fff'; g.fillRect(x - 30, y - 30, 60, 60); g.fillStyle = '#3B1E11'; g.beginPath(); g.arc(x + LIRIK, y, 15.5, 0, P * 2); g.fill(); g.fillStyle = '#0D0705'; g.beginPath(); g.arc(x + LIRIK, y, 9, 0, P * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 5 + LIRIK, y - 6, 4.5, 0, P * 2); g.fill(); g.restore()
    g.strokeStyle = INK; g.lineWidth = 2.5; mata(); g.stroke(); g.lineWidth = 6.5; g.beginPath(); g.moveTo(x - 28, y + 3); g.quadraticCurveTo(x - 14, y - 20, x, y - 20); g.quadraticCurveTo(x + 14, y - 20, x + 28, y + 3); g.stroke()
    g.strokeStyle = RAMBUT; g.lineWidth = 11; g.beginPath(); g.moveTo(x - s * 25, y - 34); g.quadraticCurveTo(x + s * 4, y - 45, x + s * 30, y - 33); g.stroke()
  }
  g.strokeStyle = 'rgba(40,20,12,.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 15, 266); g.quadraticCurveTo(cx - 9, 274, cx, 271); g.quadraticCurveTo(cx + 9, 274, cx + 15, 266); g.stroke()
  g.strokeStyle = RAMBUT; g.lineWidth = 13; g.beginPath(); g.moveTo(cx - 50, 326); g.quadraticCurveTo(cx - 54, 296, cx - 32, 290); g.quadraticCurveTo(cx - 14, 283, cx, 288); g.quadraticCurveTo(cx + 14, 283, cx + 32, 290); g.quadraticCurveTo(cx + 54, 296, cx + 50, 326); g.stroke()
  const y = 306; g.fillStyle = '#A85F50'; g.beginPath(); g.moveTo(cx - 34, y - 5); g.quadraticCurveTo(cx - 12, y - 9, cx, y - 5); g.quadraticCurveTo(cx + 12, y - 9, cx + 34, y - 5); g.quadraticCurveTo(cx, y + 26, cx - 34, y - 5); g.fill()
  g.strokeStyle = '#4A1F18'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 39, y - 10); g.quadraticCurveTo(cx - 34, y - 3, cx - 28, y - 1); g.quadraticCurveTo(cx, y + 9, cx + 28, y - 1); g.quadraticCurveTo(cx + 34, y - 3, cx + 39, y - 10); g.stroke()
}

function wajahRT(g, cx, o) { wajahCeria(g, cx, o, 'kumis') }
function wajahMbok(g, cx, o) { wajahMama(g, cx, o, true) }

// wajah penari: melirik ke arah kipas, alis melengkung, bulu mata lentik, senyum tipis berbibir merah
function wajahPenari(g, cx) {
  const INK = '#22130E'; g.lineCap = g.lineJoin = 'round'
  for (const s of [-1, 1]) {
    const x = cx + s * 47, y = 238
    const ch = g.createRadialGradient(cx + s * 80, 284, 2, cx + s * 80, 284, 28); ch.addColorStop(0, 'rgba(232,96,110,.7)'); ch.addColorStop(1, 'rgba(232,96,110,0)')
    g.fillStyle = ch; g.beginPath(); g.arc(cx + s * 80, 284, 28, 0, P * 2); g.fill()
    const mata = () => { g.beginPath(); g.moveTo(x - 28, y + 4); g.quadraticCurveTo(x - 4, y - 28, x + 28, y + 2); g.quadraticCurveTo(x, y + 25, x - 28, y + 4); g.closePath() }
    g.save(); mata(); g.clip(); g.fillStyle = '#fff'; g.fillRect(x - 30, y - 30, 60, 60)
    g.fillStyle = '#3A1D10'; g.beginPath(); g.arc(x + (LIRIK ? LIRIK * 1.4 : -10), y - 1, 14, 0, P * 2); g.fill(); g.fillStyle = '#120907'; g.beginPath(); g.arc(x - 1 + (LIRIK ? LIRIK * 1.4 : -10), y - 1, 8, 0, P * 2); g.fill()
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 4 + (LIRIK ? LIRIK * 1.4 : -10), y - 7, 4.5, 0, P * 2); g.fill(); g.restore()
    g.strokeStyle = INK; g.lineWidth = 2; mata(); g.stroke()
    g.lineWidth = 6.5; g.beginPath(); g.moveTo(x - 28, y + 4); g.quadraticCurveTo(x - 4, y - 29, x + 28, y + 2); g.stroke()
    g.lineWidth = 5; g.beginPath(); g.moveTo(x + s * 26, y + 1); g.lineTo(x + s * 37, y - 9); g.stroke(); g.lineWidth = 3.5; g.beginPath(); g.moveTo(x + s * 20, y - 7); g.lineTo(x + s * 29, y - 17); g.stroke()
    g.lineWidth = 6; g.beginPath(); g.moveTo(x - s * 22, y - 31); g.quadraticCurveTo(x + s * 8, y - 48, x + s * 34, y - 29); g.stroke()
  }
  g.strokeStyle = 'rgba(120,62,34,.75)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx - 8, 274); g.quadraticCurveTo(cx, 280, cx + 8, 274); g.stroke()
  const y = 301; g.fillStyle = '#D3303A'; g.beginPath(); g.moveTo(cx - 33, y - 3); g.quadraticCurveTo(cx - 15, y - 9, cx - 7, y - 11); g.quadraticCurveTo(cx, y - 6, cx + 7, y - 11); g.quadraticCurveTo(cx + 15, y - 9, cx + 33, y - 3); g.quadraticCurveTo(cx, y + 32, cx - 33, y - 3); g.fill()
  g.strokeStyle = '#7E1420'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx - 38, y - 7); g.quadraticCurveTo(cx - 34, y - 2, cx - 28, y); g.quadraticCurveTo(cx, y + 9, cx + 28, y); g.quadraticCurveTo(cx + 34, y - 2, cx + 38, y - 7); g.stroke()
  g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(cx + 5, y + 11, 8, 2.6, 0, 0, P * 2); g.fill()
}

// wajah ceria: mata lonjong besar, alis melengkung, dan senyum lebar terbuka
function wajahCeria(g, cx, o, lembut) {   // lembut: senyum lebar tanpa mulut terbuka
  g.save(); g.translate(cx, 266); g.scale(1.22, 1.02); g.translate(-cx, -260)   // penuhi bukaan helm
  const INK = '#20130D'; g.lineCap = g.lineJoin = 'round'
  for (const s of [-1, 1]) {
    const x = cx + s * 37, y = 224
    g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 4
    g.beginPath(); g.ellipse(x, y, 24, 33, 0, 0, P * 2); g.fill(); g.stroke()
    g.fillStyle = INK; g.beginPath(); g.ellipse(x - s * 4 + LIRIK, y + 6, 14, 22, 0, 0, P * 2); g.fill()
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - s * 4 + LIRIK, y - 3, 5, 8, 0, 0, P * 2); g.fill()
    g.lineWidth = 8; g.beginPath(); g.moveTo(x - s * 14, 180); g.quadraticCurveTo(x + s * 6, 168, x + s * 25, 185); g.stroke()
    g.lineWidth = 4; g.beginPath(); g.moveTo(x - s * 14, 261); g.quadraticCurveTo(x + s * 8, 247, x + s * 30, 256); g.stroke()
    g.beginPath(); g.moveTo(cx + s * 78, 276); g.quadraticCurveTo(cx + s * 76, 268, cx + s * 68, 266); g.stroke()
  }
  if (lembut === 'kumis') return g.restore()   // mulut tertutup kumis
  if (lembut) {
    g.beginPath(); g.moveTo(cx - 64, 274); g.quadraticCurveTo(cx, 312, cx + 64, 274); g.quadraticCurveTo(cx, 346, cx - 64, 274); g.closePath()
    g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.restore(); return
  }
  const mulut = () => { g.beginPath(); g.moveTo(cx - 74, 272); g.quadraticCurveTo(cx, 294, cx + 74, 272); g.bezierCurveTo(cx + 62, 358, cx - 62, 358, cx - 74, 272); g.closePath() }
  g.save(); mulut(); g.clip()
  g.fillStyle = '#4A1612'; g.fillRect(cx - 90, 260, 180, 100)
  g.fillStyle = '#E8615A'; g.beginPath(); g.ellipse(cx - 15, 344, 24, 17, 0, 0, P * 2); g.ellipse(cx + 15, 344, 24, 17, 0, 0, P * 2); g.fill()
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx - 80, 262); g.lineTo(cx + 80, 262); g.lineTo(cx + 66, 292); g.quadraticCurveTo(cx, 322, cx - 66, 292); g.closePath(); g.fill()
  g.restore(); g.strokeStyle = INK; g.lineWidth = 5; mulut(); g.stroke(); g.restore()
}

// ---------- wajah untuk animasi ----------
// Wajah biasa digambar fungsi `muka` tiap karakter. Ekspresi lain memakai bentuk yang sama dengan ciri tiap karakter (gaya).
let LIRIK = 0
const GAYA = new Map([
  [wajahCeria, { ceria: true }], [wajahRT, { ceria: true, kumis: true, alis: 11 }], [wajahMbok, { ceria: true, pipi: true, lentik: true }], [wajahMama, { ceria: true, pipi: true, lentik: true }],
  [wajahBokem, { ceria: true, pipi: true, ompong: true }], [wajahPace, { jenggot: true, alis: 11 }], [wajahKalem, { pipi: true, lentik: true, bibir: '#C9434A', alis: 6 }], [wajahPenari, { pipi: true, lentik: true, bibir: '#D3303A', alis: 6 }],
])
export const EKSPRESI = ['netral', 'senang', 'sedih', 'takut', 'ngotot', 'tidur', 'nikmat', 'lirik-kiri', 'lirik-kanan']   // Mang Cilok punya satu lagi: 'kunyah'
function wajahEkspresi(g, cx, o, e) {
  const G = { alis: 8, ...GAYA.get(o.muka) }, INK = '#20130D', C = G.ceria, ex = G.ompong ? 41 : C ? 37 : 45, ey = C ? 224 : 233, rx = G.ompong ? 29 : C ? 24 : 27, ry = G.ompong ? 36 : C ? 32 : 26, T = C ? 178 : 190
  const my = G.kumis ? 336 : C ? 298 : 306, m = G.kumis ? 30 : C ? 62 : 34
  g.save(); if (C) { g.translate(cx, 266); g.scale(1.22, 1.02); g.translate(-cx, -260) }
  g.lineCap = g.lineJoin = 'round'
  const lengkung = (a, b, c, d, u, v, l, w = INK) => { g.strokeStyle = w; g.lineWidth = l; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, u, v); g.stroke() }
  const tetes = (x, y, r) => { g.beginPath(); g.moveTo(x, y - r * 1.9); g.bezierCurveTo(x + r * 0.4, y - r, x + r, y - r * 0.4, x + r, y + r * 0.15); g.arc(x, y + r * 0.15, r, 0, P); g.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.4, y - r, x, y - r * 1.9); g.closePath(); g.fillStyle = '#8ED2F6'; g.fill(); g.strokeStyle = '#2C6E9C'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.1, r * 0.2, r * 0.38, 0.3, 0, P * 2); g.fill() }
  if (G.pipi || e === 'senang' || e === 'ngotot') for (const s of [-1, 1]) { const x = cx + s * (ex + 40), y = ey + 46, r = 27, c = g.createRadialGradient(x, y, 2, x, y, r); c.addColorStop(0, 'rgba(230,92,100,.7)'); c.addColorStop(1, 'rgba(230,92,100,0)'); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, P * 2); g.fill() }
  for (const s of [-1, 1]) {
    const x = cx + s * ex, bulu = y => { if (G.lentik) for (const [a, b] of [[8, -6], [4, -13]]) lengkung(x + s * (rx - 2), y, x + s * (rx + a * 0.6), y + b * 0.4, x + s * (rx + a + 3), y + b, 4) }
    const bola = (kx, ky) => { g.beginPath(); g.ellipse(x, ey, rx * kx, ry * ky, 0, 0, P * 2) }
    if (e === 'senang') { lengkung(x - rx, ey + 10, x, ey - ry * 1.35, x + rx, ey + 10, 9); bulu(ey + 6); lengkung(x - s * 15, T - 8, x + s * 6, T - 22, x + s * 27, T - 3, G.alis) }
    if (e === 'tidur' || e === 'nikmat') { lengkung(x - rx, ey + 2, x, ey + ry * 0.95, x + rx, ey + 2, 8); bulu(ey + 8); lengkung(x - s * 15, T + 5, x + s * 6, T - 5, x + s * 26, T + 8, G.alis) }
    if (e === 'sedih') {
      g.save(); bola(1, 1); g.clip(); g.fillStyle = '#fff'; g.fillRect(x - 40, ey - 50, 80, 100)
      g.fillStyle = INK; g.beginPath(); g.ellipse(x - s * 2, ey + ry * 0.36, rx * 0.62, ry * 0.6, 0, 0, P * 2); g.fill()
      g.fillStyle = '#fff'; for (const [a, b, r] of [[5, 0.08, 5.5], [-6, 0.62, 3.5]]) { g.beginPath(); g.arc(x - s * 2 + a, ey + ry * b, r, 0, P * 2); g.fill() }
      g.fillStyle = o.skin; g.beginPath(); g.moveTo(x - s * 40, ey - 60); g.lineTo(x + s * 40, ey - 60); g.lineTo(x + s * 40, ey + ry * 0.06); g.lineTo(x - s * 40, ey - ry * 0.98); g.closePath(); g.fill(); g.restore()
      g.save(); bola(1.08, 1.08); g.clip(); lengkung(x - s * 34, ey - ry * 0.92, x, ey - ry * 0.45, x + s * 34, ey - ry * 0.02, 7); g.restore()
      g.save(); g.beginPath(); g.moveTo(x - s * 44, ey - ry * 1.02); g.lineTo(x + s * 44, ey + ry * 0.12); g.lineTo(x + s * 44, ey + 70); g.lineTo(x - s * 44, ey + 70); g.closePath(); g.clip(); bola(1, 1); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.restore()
      bulu(ey + ry * 0.05); lengkung(x - s * 17, T - 9, x + s * 4, T - 3, x + s * 25, T + 13, G.alis)
    }
    if (e === 'ngotot') {   // mata melotot dengan kelopak miring ke dalam, alis tebal menukik ke pangkal hidung
      g.save(); bola(1.08, 1.02); g.clip(); g.fillStyle = '#fff'; g.fillRect(x - 40, ey - 50, 80, 100)
      g.fillStyle = INK; g.beginPath(); g.ellipse(x - s * 5, ey + ry * 0.16, rx * 0.5, ry * 0.5, 0, 0, P * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - s * 5 + 4, ey + ry * 0.02, 4.5, 0, P * 2); g.fill()
      g.fillStyle = o.skin; g.beginPath(); g.moveTo(x - s * 40, ey - 60); g.lineTo(x + s * 40, ey - 60); g.lineTo(x + s * 40, ey - ry * 1.15); g.lineTo(x - s * 40, ey + ry * 0.05); g.closePath(); g.fill(); g.restore()
      g.save(); g.beginPath(); g.moveTo(x - s * 44, ey + ry * 0.1); g.lineTo(x + s * 44, ey - ry * 1.2); g.lineTo(x + s * 44, ey + 70); g.lineTo(x - s * 44, ey + 70); g.closePath(); g.clip(); bola(1.08, 1.02); g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke(); g.restore()
      bulu(ey - ry * 0.5); lengkung(x - s * 25, ey - ry * 0.2, x - s * 2, ey - ry * 0.72, x + s * 31, ey - ry * 1.28, G.alis + 6)
    }
    if (e === 'takut') {
      bola(1.12, 1.1); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke()
      g.fillStyle = INK; g.beginPath(); g.arc(x - s * 2, ey + 2, 8.5, 0, P * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - s * 2 + 3, ey - 1, 2.8, 0, P * 2); g.fill()
      bulu(ey - ry * 0.4); lengkung(x - s * 14, T - 22, x + s * 6, T - 22, x + s * 27, T - 4, G.alis)
    }
  }
  if (!C || G.lentik) lengkung(cx - 7, C ? 266 : 273, cx, C ? 271 : 278, cx + 7, C ? 266 : 273, 3.5, 'rgba(110,56,32,.75)')
  if (G.jenggot) { g.strokeStyle = '#1B1310'; g.lineWidth = 13; g.beginPath(); g.moveTo(cx - 50, 330); g.quadraticCurveTo(cx - 54, 296, cx - 32, 288); g.quadraticCurveTo(cx - 14, 280, cx, 285); g.quadraticCurveTo(cx + 14, 280, cx + 32, 288); g.quadraticCurveTo(cx + 54, 296, cx + 50, 330); g.stroke() }
  if (e === 'senang') {
    const t = my - m * 0.36, b = my + m * 0.72, mulut = () => { g.beginPath(); g.moveTo(cx - m, t); g.quadraticCurveTo(cx, t + m * 0.3, cx + m, t); g.bezierCurveTo(cx + m * 0.82, b + m * 0.24, cx - m * 0.82, b + m * 0.24, cx - m, t); g.closePath() }
    g.save(); mulut(); g.clip(); g.fillStyle = '#4A1612'; g.fillRect(cx - m, t - 5, 2 * m, 2 * m); g.fillStyle = '#E8615A'; g.beginPath(); g.ellipse(cx, b + m * 0.12, m * 0.5, m * 0.34, 0, 0, P * 2); g.fill()
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx - m, t - 4); g.lineTo(cx + m, t - 4); g.lineTo(cx + m * 0.8, t + m * 0.3); g.quadraticCurveTo(cx, t + m * 0.62, cx - m * 0.8, t + m * 0.3); g.closePath(); g.fill(); if (G.ompong) ompong(g, cx - 15, t - 2, 32); g.restore()
    mulut(); if (G.bibir) { g.strokeStyle = G.bibir; g.lineWidth = 9; g.stroke() } g.strokeStyle = G.bibir ? '#7E1420' : INK; g.lineWidth = G.bibir ? 2.5 : 5; g.stroke()
  }
  if (e === 'sedih') { const w = m * 0.62, y = my + (G.jenggot || G.kumis ? 0 : 6); if (G.bibir) lengkung(cx - w, y + 7, cx, y - 15, cx + w, y + 7, 12, G.bibir); lengkung(cx - w, y + 8, cx, y - 15, cx + w, y + 8, G.bibir ? 3 : 6, G.jenggot ? '#7A3A30' : INK); if (!G.jenggot) lengkung(cx - w * 0.3, y + 16, cx, y + 11, cx + w * 0.3, y + 16, 3.5, 'rgba(110,56,32,.7)') }
  if (e === 'ngotot') {   // gigi terkatup rapat, sudut mulut ditarik ke bawah
    const w = m * (C && !G.kumis ? 0.72 : 0.95), h = G.kumis ? 9 : 17, mulut = () => { g.beginPath(); g.moveTo(cx - w, my + h * 0.7); g.quadraticCurveTo(cx - w * 0.85, my - h, cx, my - h); g.quadraticCurveTo(cx + w * 0.85, my - h, cx + w, my + h * 0.7); g.quadraticCurveTo(cx + w * 0.9, my + h * 1.15, cx + w * 0.6, my + h); g.quadraticCurveTo(cx, my + h * 0.7, cx - w * 0.6, my + h); g.quadraticCurveTo(cx - w * 0.9, my + h * 1.15, cx - w, my + h * 0.7); g.closePath() }
    mulut(); g.fillStyle = '#fff'; g.fill(); g.save(); mulut(); g.clip(); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - w, my + 1); g.quadraticCurveTo(cx, my - 4, cx + w, my + 1); g.stroke(); for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(cx - w + i * w / 3, my - 24); g.lineTo(cx - w + i * w / 3, my + 24); g.stroke() } g.restore()
    mulut(); if (G.bibir) { g.strokeStyle = G.bibir; g.lineWidth = 7; g.stroke() } g.strokeStyle = G.bibir ? '#7E1420' : INK; g.lineWidth = G.bibir ? 2.5 : 5; g.stroke()
  }
  if (e === 'takut') {
    const w = m * 0.74, h = G.kumis ? 9 : 14, mulut = () => { g.beginPath(); g.moveTo(cx - w, my + 5); g.quadraticCurveTo(cx - w * 0.9, my - h, cx - w * 0.5, my - h + 3); g.quadraticCurveTo(cx - w * 0.25, my - h - 4, cx, my - h + 2); g.quadraticCurveTo(cx + w * 0.25, my - h - 4, cx + w * 0.5, my - h + 3); g.quadraticCurveTo(cx + w * 0.9, my - h, cx + w, my + 5); g.quadraticCurveTo(cx + w * 0.8, my + h + 3, cx + w * 0.4, my + h); g.quadraticCurveTo(cx, my + h + 5, cx - w * 0.4, my + h); g.quadraticCurveTo(cx - w * 0.8, my + h + 3, cx - w, my + 5); g.closePath() }
    mulut(); g.fillStyle = '#fff'; g.fill(); g.save(); mulut(); g.clip(); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 10; i++) g.lineTo(cx - w + i * w / 5, my + (i % 2 ? 3 : -2)); g.stroke(); for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(cx - w + i * w * 0.4, my - 20); g.lineTo(cx - w + i * w * 0.4, my + 20); g.stroke() } g.restore()
    mulut(); if (G.bibir) { g.strokeStyle = G.bibir; g.lineWidth = 7; g.stroke() } g.strokeStyle = G.bibir ? '#7E1420' : INK; g.lineWidth = G.bibir ? 2.5 : 5; g.stroke()
    tetes(cx + ex + rx + 15, ey - 2, 9)
  }
  if (e === 'nikmat') { if (G.bibir) lengkung(cx - m * 0.8, my - 3, cx, my + m * 0.55, cx + m * 0.8, my - 3, 11, G.bibir); lengkung(cx - m * 0.85, my - 5, cx, my + m * 0.55, cx + m * 0.85, my - 5, G.bibir ? 3 : 6, G.jenggot ? '#7A3A30' : INK) }
  if (e === 'tidur') { g.beginPath(); g.ellipse(cx, my, 10, 8, 0, 0, P * 2); g.fillStyle = '#4A1612'; g.fill(); g.strokeStyle = G.bibir || INK; g.lineWidth = 5; g.stroke() }
  if (e === 'sedih') tetes(cx + ex + 6, ey + ry + 17, 10)
  g.restore()
}
function wajahKunyah(g, cx, o) {   // Mang Cilok mengunyah: pipi kiri menggembung, mulut rapat
  wajahCeria(g, cx, o, 'kumis'); g.save(); g.translate(cx, 266); g.scale(1.22, 1.02); g.translate(-cx, -260); g.lineCap = 'round'
  const x = cx + 48, y = 296, c = g.createRadialGradient(x - 5, y - 8, 3, x, y, 28); c.addColorStop(0, 'rgba(255,214,176,.75)'); c.addColorStop(1, 'rgba(255,214,176,0)'); g.fillStyle = c; g.beginPath(); g.arc(x, y, 28, 0, P * 2); g.fill()
  g.strokeStyle = '#20130D'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 25, -0.9, 1.7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 34, 294); g.quadraticCurveTo(cx - 16, 308, cx, 298); g.quadraticCurveTo(cx + 14, 290, cx + 24, 302); g.stroke()
  g.fillStyle = '#E9772A'; for (const [a, b, r] of [[-38, 306, 4], [-30, 314, 3]]) { g.beginPath(); g.arc(cx + a, b, r, 0, P * 2); g.fill() } g.restore()
}

// ---------- wajah Bokem ----------
const skalaCeria = (g, cx) => { g.translate(cx, 266); g.scale(1.22, 1.02); g.translate(-cx, -260) }
const ompong = (g, x, y, h) => { g.fillStyle = '#4A1612'; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.lineTo(x + 8, y + h); g.lineTo(x - 8, y + h); g.closePath(); g.fill() }   // satu gigi atas tanggal
const merona = (g, x, y, r) => { const c = g.createRadialGradient(x, y, 2, x, y, r); c.addColorStop(0, 'rgba(230,92,100,.6)'); c.addColorStop(1, 'rgba(230,92,100,0)'); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, P * 2); g.fill() }
function wajahBokem(g, cx, o) {
  const INK = '#20130D'; g.save(); skalaCeria(g, cx); g.lineCap = g.lineJoin = 'round'
  for (const s of [-1, 1]) {
    const x = cx + s * 41, y = 230; merona(g, cx + s * 80, 276, 27)
    g.beginPath(); g.ellipse(x, y, 29, 37, 0, 0, P * 2); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke()
    g.fillStyle = INK; g.beginPath(); g.ellipse(x - s * 5 + LIRIK, y + 5, 18, 26, 0, 0, P * 2); g.fill(); g.fillStyle = '#fff'; for (const [a, b, r] of [[5, -6, 7], [-6, 14, 3.5]]) { g.beginPath(); g.arc(x - s * 5 + LIRIK + a, y + b, r, 0, P * 2); g.fill() }
    g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(x - s * 16, 183 - (s > 0 ? 6 : 0)); g.quadraticCurveTo(x + s * 4, 172 - (s > 0 ? 10 : 0), x + s * 25, 184 - (s > 0 ? 6 : 0)); g.stroke()
  }
  g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 8, 264); g.quadraticCurveTo(cx, 273, cx + 8, 264); g.stroke()
  const mulut = () => { g.beginPath(); g.moveTo(cx - 47, 288); g.quadraticCurveTo(cx, 304, cx + 51, 283); g.bezierCurveTo(cx + 42, 348, cx - 36, 350, cx - 47, 288); g.closePath() }
  g.save(); mulut(); g.clip(); g.fillStyle = '#4A1612'; g.fillRect(cx - 60, 270, 120, 90); g.fillStyle = '#E8615A'; g.beginPath(); g.ellipse(cx, 342, 24, 14, 0, 0, P * 2); g.fill()
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx - 60, 270); g.lineTo(cx + 60, 270); g.lineTo(cx + 48, 303); g.quadraticCurveTo(cx, 320, cx - 46, 304); g.closePath(); g.fill(); ompong(g, cx - 12, 280, 40); g.restore()
  g.lineWidth = 5; mulut(); g.stroke(); g.restore()
}
// teriak: mata terpejam rapat; nangis: mulut melebar; jerit: mata melotot; isap: menyedot; kembung: pipi penuh; ejek: menjulurkan lidah (lidahnya benda 3D)
export const WAJAH_BOKEM = ['teriak', 'nangis', 'jerit', 'isap', 'kembung', 'ejek']
function wajahBocil(g, cx, o, e) {
  const INK = '#20130D', garis = (l, ...t) => { g.strokeStyle = INK; g.lineWidth = l; g.beginPath(); g.moveTo(...t[0]); for (const q of t.slice(1)) q.length > 2 ? g.quadraticCurveTo(...q) : g.lineTo(...q); g.stroke() }
  const bola = (x, y, rx, ry, px, py, r) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, P * 2); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke(); g.save(); g.clip(); g.fillStyle = INK; g.beginPath(); g.arc(x + px, y + py, r, 0, P * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px + r * 0.3, y + py - r * 0.35, r * 0.32, 0, P * 2); g.fill(); g.restore() }
  g.save(); skalaCeria(g, cx); g.lineCap = g.lineJoin = 'round'
  if (e !== 'isap') for (const s of [-1, 1]) merona(g, cx + s * 80, 272, 26)
  for (const s of [-1, 1]) {
    const x = cx + s * 41, y = 226
    if (e === 'teriak') { garis(9, [x + s * 23, y - 15], [x - s * 14, y + 1], [x + s * 23, y + 17]); garis(10, [x - s * 20, y - 24], [x + s * 4, y - 40, x + s * 28, y - 45]) }
    if (e === 'nangis') { garis(9, [x - 24, y + 2], [x, y + 26, x + 24, y + 2]); garis(5, [x + s * 23, y + 5], [x + s * 32, y + 1]); garis(9, [x - s * 20, y - 42], [x + s * 2, y - 36, x + s * 25, y - 20]) }
    if (e === 'jerit') { bola(x, y, 31, 38, -s * 2, 2, 9); garis(8, [x - s * 16, y - 55], [x + s * 4, y - 61, x + s * 26, y - 46]) }
    if (e === 'isap') { bola(x, y, 28, 35, -s * 9, 13, 17); g.save(); g.beginPath(); g.ellipse(x, y, 30.5, 37.5, 0, 0, P * 2); g.clip(); g.fillStyle = o.skin; g.fillRect(x - 34, y - 44, 68, 32); g.restore(); garis(7, [x - 28, y - 12], [x, y - 18, x + 28, y - 12]); garis(8, [x - s * 14, y - 44], [x + s * 6, y - 54, x + s * 26, y - 42]) }
    if (e === 'kembung') { bola(x, y - 6, 29, 34, 0, 2, 14); garis(9, [x - s * 20, y - 38], [x + s * 4, y - 50, x + s * 27, y - 52]) }
  }
  if (e === 'ejek') {   // satu mata mengecil, satu alis naik
    garis(10, [cx - 68, 232], [cx - 41, 202, cx - 14, 232]); garis(9, [cx - 64, 190], [cx - 42, 184, cx - 18, 197])
    bola(cx + 41, 226, 29, 35, -5, 5, 16); g.save(); g.beginPath(); g.ellipse(cx + 41, 226, 31.5, 37.5, 0, 0, P * 2); g.clip(); g.fillStyle = o.skin; g.fillRect(cx, 180, 80, 34); g.restore(); garis(7, [cx + 13, 214], [cx + 41, 207, cx + 69, 214]); garis(9, [cx + 20, 172], [cx + 42, 156, cx + 66, 172])
  }
  const mulut = (bentuk, gigi, lidah) => {
    g.save(); bentuk(); g.clip(); g.fillStyle = '#4A1612'; g.fillRect(cx - 100, 240, 200, 180); g.fillStyle = '#E8615A'; g.beginPath(); g.ellipse(cx - lidah[1] * 0.45, lidah[0], lidah[1] * 0.62, lidah[2], 0, 0, P * 2); g.ellipse(cx + lidah[1] * 0.45, lidah[0], lidah[1] * 0.62, lidah[2], 0, 0, P * 2); g.fill()
    if (gigi) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx - 90, gigi - 40); g.lineTo(cx + 90, gigi - 40); g.lineTo(cx + 80, gigi - 5); g.quadraticCurveTo(cx, gigi + 9, cx - 80, gigi - 5); g.closePath(); g.fill(); ompong(g, cx - 15, gigi - 40, 46) }
    g.restore(); g.strokeStyle = INK; g.lineWidth = 6; bentuk(); g.stroke()
  }
  const anakLidah = (y, h) => { g.strokeStyle = '#C94A48'; g.lineWidth = 9; g.beginPath(); g.moveTo(cx, y); g.lineTo(cx, y + h); g.stroke() }
  if (e === 'teriak') { mulut(() => { g.beginPath(); g.moveTo(cx - 60, 274); g.quadraticCurveTo(cx, 250, cx + 60, 274); g.bezierCurveTo(cx + 78, 352, cx + 46, 396, cx, 396); g.bezierCurveTo(cx - 46, 396, cx - 78, 352, cx - 60, 274); g.closePath() }, 288, [388, 34, 30]); anakLidah(300, 14) }
  if (e === 'nangis') { mulut(() => { g.beginPath(); g.moveTo(cx - 44, 278); g.quadraticCurveTo(cx, 262, cx + 44, 278); g.quadraticCurveTo(cx + 70, 318, cx + 74, 350); g.quadraticCurveTo(cx + 52, 366, cx + 36, 354); g.quadraticCurveTo(cx + 18, 342, cx, 354); g.quadraticCurveTo(cx - 18, 366, cx - 36, 354); g.quadraticCurveTo(cx - 56, 344, cx - 74, 350); g.quadraticCurveTo(cx - 70, 318, cx - 44, 278); g.closePath() }, 288, [350, 32, 22]) }
  if (e === 'jerit') { mulut(() => { g.beginPath(); g.ellipse(cx, 326, 44, 56, 0, 0, P * 2); g.closePath() }, 288, [376, 26, 24]); anakLidah(296, 14) }
  if (e === 'isap') { g.beginPath(); g.ellipse(cx, 298, 15, 13, 0, 0, P * 2); g.fillStyle = '#C9675C'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.beginPath(); g.arc(cx, 298, 6, 0, P * 2); g.fillStyle = '#4A1612'; g.fill(); for (const s of [-1, 1]) garis(4.5, [cx + s * 50, 272], [cx + s * 36, 292, cx + s * 46, 316]) }
  if (e === 'kembung') { for (const s of [-1, 1]) { const x = cx + s * 58, c = g.createRadialGradient(x - 8, 278, 3, x, 292, 36); c.addColorStop(0, 'rgba(255,224,196,.85)'); c.addColorStop(1, 'rgba(236,110,110,.35)'); g.fillStyle = c; g.beginPath(); g.arc(x, 292, 34, 0, P * 2); g.fill(); g.strokeStyle = INK; g.lineWidth = 5.5; g.beginPath(); g.arc(x, 292, 34, s > 0 ? -1.1 : P - 1.9, s > 0 ? 1.9 : P + 1.1); g.stroke() } garis(7, [cx - 13, 300], [cx, 291, cx + 13, 300]); garis(4, [cx - 8, 310], [cx, 306, cx + 8, 310]) }
  if (e === 'ejek') mulut(() => { g.beginPath(); g.moveTo(cx - 62, 272); g.quadraticCurveTo(cx, 296, cx + 66, 264); g.bezierCurveTo(cx + 56, 346, cx - 50, 350, cx - 62, 272); g.closePath() }, 292, [338, 30, 22])
  g.restore()
}

export function headTex(o, e, kali = o.muka ? 2 : 1) {   // wajah berdetail digambar dua kali lebih rapat
  return canvasTex(1024 * kali, 512 * kali, (g, w, h) => {
    g.scale(kali, kali); w /= kali; h /= kali
    g.fillStyle = o.skin; g.fillRect(0, 0, w, h)
    g.fillStyle = o.hair.c
    for (let x = 0; x < w; x++) {
      let d = Math.abs(x / w - 0.25); d = Math.min(d, 1 - d)
      // Rambut turun bertahap dari dahi ke belakang; di sisi kepala tetap di atas garis mata
      const s = Math.min(1, Math.max(0, (d - 0.18) / 0.17)), s2 = s * s * (3 - 2 * s)
      g.fillRect(x, 0, 1.5, (o.hair.f + (o.hair.b - o.hair.f) * s2) * h)
    }
    const cx = 0.25 * w, ey = h * 0.47
    if (o.poni) for (const [x, a, b] of [[-118, 26, 204], [-92, 22, 196], [-66, 20, 186], [104, 24, 196]]) { g.beginPath(); g.moveTo(cx + x - a, 130); g.quadraticCurveTo(cx + x - a * 0.4, b - 14, cx + x + a * 0.35, b); g.quadraticCurveTo(cx + x + a * 0.7, b - 26, cx + x + a, 130); g.closePath(); g.fill() }
    if (o.muka) {
      if (e === 'kunyah') return wajahKunyah(g, cx, o)
      if (WAJAH_BOKEM.includes(e)) return wajahBocil(g, cx, o, e)
      if (['senang', 'sedih', 'takut', 'ngotot', 'tidur', 'nikmat'].includes(e)) return wajahEkspresi(g, cx, o, e)
      LIRIK = e === 'lirik-kiri' ? 9 : e === 'lirik-kanan' ? -9 : 0; o.muka(g, cx, o); LIRIK = 0; return
    }
    for (const s of [-1, 1]) {
      const ch = g.createRadialGradient(cx + s * 96, 290, 2, cx + s * 96, 290, 26)
      ch.addColorStop(0, 'rgba(237,120,160,0.95)'); ch.addColorStop(1, 'rgba(237,120,160,0)')
      g.fillStyle = ch; g.beginPath(); g.arc(cx + s * 96, 290, 26, 0, P * 2); g.fill()
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx + s * 58, ey, 17, 14, 0, 0, P * 2); g.fill()
      g.fillStyle = '#1a120c'; g.beginPath(); g.arc(cx + s * 58 + 2, ey + 1, 8.5, 0, P * 2); g.fill()
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + s * 58 + 5, ey - 3, 3, 0, P * 2); g.fill()
    }
    const my = 268
    g.strokeStyle = '#3a1f14'; g.lineWidth = 6; g.lineCap = 'round'
    g.beginPath(); g.arc(cx, my, 24, 0.18 * P, 0.82 * P); g.stroke()
  })
}

// buildChar(o, mat): mat(spec) -> Material; spec berupa warna '#rrggbb' atau parameter bahan.
// rangka: true menyusun mesh ke dalam bagian bersendi (lihat INDUK) untuk animasi. Posisi diamnya sama persis.
//   root.userData.bagian = { badan, kepala, topi, ... }, root.userData.sendi = titik putar, root.userData.wajah(nama) mengganti ekspresi
export function buildChar(o, mat, { rangka = false, wajahKali } = {}) {
  const root = new THREE.Group(); BAGIAN = 'badan'; SENDI = { badan: new THREE.Vector3(), kepala: new THREE.Vector3(0, 1.02, 0) }
  const add = (geo, spec, x = 0, y = 0, z = 0, rot = null, scl = null) => {
    const m = new THREE.Mesh(geo, mat(spec))
    m.position.set(x, y, z); if (rot) m.rotation.set(...rot); if (scl) m.scale.set(...scl)
    m.castShadow = m.receiveShadow = true; m.userData.bagian = BAGIAN; root.add(m)
    return m
  }
  const bodyMap = canvasTex(o.res || 1024, o.res || 1024, (g, w, h) => { g.fillStyle = o.col; g.fillRect(0, 0, w, h); o.pat(g, w, h) }), headMap = headTex(o, undefined, wajahKali)
  add(new THREE.LatheGeometry(prof, 96, P), { map: bodyMap })
  bagian('kepala'); const kepala = add(o.kepala?.() ?? new THREE.SphereGeometry(HR, 64, 48), { map: headMap }, 0, o.kepalaY ?? HY, 0)
  if (!o.lenganSendiri) for (const s of [-1, 1]) {
    bagian(s < 0 ? 'lenganKanan' : 'lenganKiri', new THREE.Vector3(s * 0.252, 0.814, 0)); SENDI[s < 0 ? 'barangKanan' : 'barangKiri'] = new THREE.Vector3(s * 0.355, 0.545, 0)
    add(new THREE.CapsuleGeometry(0.065, 0.24, 8, 24), o.col, s * 0.29, 0.7, 0, [0, 0, s * 0.32])
    add(new THREE.SphereGeometry(0.08, 32, 24), o.skin, s * 0.355, 0.545, 0)
  }
  bagian('badan'); o.gear(add)
  if (rangka) {
    if (o.visor) { bagian('visor', new THREE.Vector3(0, HELM_Y, 0)); visorHelm(add) }
    susun(root)
    // satu tekstur per ekspresi, dibuat saat pertama dipakai lalu disimpan; wajahKali 1 cukup untuk ukuran bidak
    const simpanan = { netral: headMap }
    Object.defineProperty(root.userData, 'kepala', { value: kepala, enumerable: false })
    root.userData.wajah = nama => { kepala.material.map = simpanan[nama] ??= headTex(o, nama, wajahKali) }
  }
  BAGIAN = 'badan'; root.scale.setScalar(o.scale || 1)
  return root
}
function susun(root) {
  const G = {}, sendi = SENDI, ada = new Set(root.children.map(m => m.userData.bagian)); for (const s of ['Kanan', 'Kiri']) ada.add('barang' + s)
  const buat = n => {
    if (G[n]) return G[n]
    let i = INDUK[n]; while (i && i !== 'badan' && !ada.has(i)) i = INDUK[i]   // Bang Ojek tidak bersiku: barang langsung ikut lengan
    const g = G[n] = new THREE.Group(), p = i ? buat(i) : root; g.name = n; g.position.copy(sendi[n]); if (i) g.position.sub(sendi[i]); g.userData.awal = g.position.clone(); p.add(g); return g
  }
  const mesh = [...root.children]; buat('badan'); for (const n of ada) buat(n)
  for (const m of mesh) { const n = m.userData.bagian; m.position.sub(sendi[n]); G[n].add(m) }
  if (G.visor) G.visor.visible = false
  root.userData.bagian = G; root.userData.sendi = sendi
}
export { permukaan, perkakas, tabung, gabung, canvasTex, V3, batik, songket, visorHelm }

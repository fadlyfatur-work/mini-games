// Bentuk pohon mengikuti dua gambar acuan: pohon bercabang dengan dua gumpal daun poligon rendah, dan palem
// berdaun lebar bergerigi (daun muda hijau di atas, daun tua kekuningan di bawah) dengan batang putih.
// Satuan: tinggi pohon kira-kira 1,95; palem 2,2. Pusat batang di x = z = 0, tanah di y = 0.
import * as THREE from 'three'
import { Bentuk, V, acak, halus } from './bentuk.js'

// gumpal daun: permukaan luar gabungan beberapa elips dilihat dari titik tengah, sisi datar
function gumpal(B, c, bola, { nt = 9, na = 16, seed = 1, col = '#FFFFFF' } = {}) {
  const P = []
  for (let i = 0; i <= nt; i++) {
    const th = i / nt * Math.PI, baris = []
    for (let j = 0; j <= na; j++) {
      const jj = j % na, kutub = i === 0 || i === nt, a = (kutub ? 0 : (jj + (i % 2 ? 0.35 : 0)) / na) * 2 * Math.PI, jr = kutub ? 0 : jj, t2 = kutub ? th : th + (acak(i + seed * 9, jj) - 0.5) * 0.12
      const d = V(Math.sin(t2) * Math.cos(a), Math.cos(t2), Math.sin(t2) * Math.sin(a)); let r = 0
      for (const [x, y, z, rx, ry, rz] of bola) {   // jarak keluar terjauh sepanjang arah d
        const o = V(-x / rx, -y / ry, -z / rz), e = V(d.x / rx, d.y / ry, d.z / rz), A = e.dot(e), b = o.dot(e), D = b * b - A * (o.dot(o) - 1)
        if (D > 0) r = Math.max(r, (-b + Math.sqrt(D)) / A)
      }
      r *= 0.96 + 0.08 * acak(i * 3 + seed, jr * 5)
      baris.push(V(c[0] + d.x * r, c[1] + d.y * r, c[2] + d.z * r))
    }
    P.push(baris)
  }
  // sisi bawah lebih gelap, puncak lebih terang; sedikit beda antarsisi seperti acuan
  const dasar = new THREE.Color(col)
  B.kisi(P, (i, j) => dasar.clone().multiplyScalar((1 - 0.42 * halus(0.5, 0.95, (i + 0.5) / nt)) * (0.92 + 0.08 * acak(i + seed, j))), { licin: false })
}

// tebal = garis tepi untuk salinan di latar papan (satuan bentuk ini)
const selesai = (batang, tajuk) => { const o = { batang: batang.geo(), tajuk: tajuk.geo() }; for (const g of Object.values(o)) g.userData.tebal = 0.018; return o }

export function pohonRindang(cermin = 1) {
  const batang = new Bentuk(), tajuk = new Bentuk(), m = cermin, t = pts => batang.tabung(pts.map(([x, y, z, r]) => [x * m, y, z, r]), '#FFFFFF', { rs: 8, n: 7 })
  t([[0, 0, 0, 0.135], [0, 0.06, 0, 0.1], [-0.01, 0.3, 0, 0.088], [0, 0.56, 0, 0.092]])
  t([[0, 0.48, 0, 0.08], [-0.13, 0.66, 0.05, 0.062], [-0.27, 0.8, 0.1, 0.056], [-0.36, 1.2, 0.14, 0.045]])
  t([[-0.24, 0.78, 0.09, 0.05], [-0.42, 0.78, 0.13, 0.044], [-0.6, 0.86, 0.17, 0.042], [-0.62, 1.15, 0.18, 0.036]])
  t([[0, 0.48, 0, 0.082], [0.09, 0.7, -0.05, 0.066], [0.18, 1.0, -0.1, 0.058], [0.26, 1.5, -0.14, 0.045]])
  t([[0.16, 0.95, -0.09, 0.05], [0.33, 0.98, -0.14, 0.044], [0.46, 1.08, -0.18, 0.04], [0.52, 1.4, -0.2, 0.034]])
  gumpal(tajuk, [-0.36 * m, 1.24, 0.16], [[0, 0, 0, 0.36, 0.24, 0.36], [0.13 * m, 0.13, 0.02, 0.31, 0.27, 0.34], [-0.21 * m, 0.05, -0.04, 0.28, 0.22, 0.3], [-0.44 * m, -0.1, 0, 0.27, 0.13, 0.27], [0.42 * m, -0.05, 0.05, 0.26, 0.2, 0.28], [-0.08 * m, -0.08, 0.35, 0.33, 0.16, 0.22], [0.14 * m, -0.07, -0.33, 0.32, 0.16, 0.22]], { seed: 2 })
  gumpal(tajuk, [0.34 * m, 1.56, -0.18], [[0, 0, 0, 0.34, 0.23, 0.34], [-0.1 * m, 0.13, 0, 0.29, 0.25, 0.32], [0.2 * m, 0.05, 0.03, 0.25, 0.21, 0.27], [0.42 * m, -0.03, 0.02, 0.23, 0.17, 0.25], [-0.36 * m, -0.09, -0.02, 0.27, 0.14, 0.26], [0, -0.08, -0.31, 0.32, 0.15, 0.21], [0.04 * m, -0.07, 0.29, 0.3, 0.15, 0.21]], { seed: 7 })
  return selesai(batang, tajuk)
}

// Dua jenis pohon hutan lain dengan kerangka ukuran yang sama (ujung cabang di y = 1,24; jangkauan tajuk paling jauh sekitar 1).
export function pohonBanir() {   // pohon tinggi berakar banir, tajuk bertingkat tiga
  const batang = new Bentuk(), tajuk = new Bentuk(), t = (p, n = 7) => batang.tabung(p, '#FFFFFF', { rs: 8, n })
  t([[0, 0, 0, 0.12], [0, 0.3, 0, 0.095], [0.01, 0.8, 0, 0.075], [0, 1.6, 0, 0.055]])
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.3 * acak(k, 2), l = 0.3 + 0.1 * acak(k, 6), c = Math.cos(a), s = Math.sin(a); t([[0.03 * c, 0.52 + 0.1 * acak(k, 1), 0.03 * s, 0.045], [0.1 * c, 0.24, 0.1 * s, 0.052], [0.2 * c, 0.08, 0.2 * s, 0.044], [l * c, 0.012, l * s, 0.02]]) }
  t([[0, 0.72, 0, 0.05], [0.2, 0.86, 0.1, 0.042], [0.45, 1.12, 0.2, 0.032]]); t([[0, 0.88, 0, 0.048], [-0.2, 1.02, 0.08, 0.04], [-0.44, 1.32, 0.14, 0.03]]); t([[0, 1.0, 0, 0.045], [0.05, 1.12, -0.2, 0.036], [0.08, 1.36, -0.42, 0.028]])
  const g = (c, r, h, seed) => gumpal(tajuk, c, [[0, 0, 0, r, h, r], [r * 0.5, -0.02, r * 0.25, r * 0.6, h * 0.8, r * 0.6], [-r * 0.45, 0, -r * 0.35, r * 0.62, h * 0.85, r * 0.6], [-r * 0.1, 0.02, r * 0.55, r * 0.55, h * 0.75, r * 0.5]], { seed, nt: 7, na: 13 })
  g([0.5, 1.2, 0.22], 0.4, 0.2, 3); g([-0.48, 1.42, 0.16], 0.4, 0.2, 5); g([0.08, 1.46, -0.46], 0.38, 0.19, 8); g([0.02, 1.86, 0.02], 0.5, 0.26, 12)
  return selesai(batang, tajuk)
}
export function pohonBeringin() {   // beringin: batang berpilin, tajuk lebar, akar gantung sampai tanah
  const batang = new Bentuk(), tajuk = new Bentuk(), t = (p, rs = 7, n = 7) => batang.tabung(p, '#FFFFFF', { rs, n })
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, q = (b, r) => [r * Math.cos(a + b), r * Math.sin(a + b)], [x0, z0] = q(0, 0.27), [x1, z1] = q(0.3, 0.13), [x2, z2] = q(0.8, 0.1), [x3, z3] = q(1.1, 0.32), [x4, z4] = q(1.2, 0.62); t([[x0, 0.01, z0, 0.03], [x1, 0.14, z1, 0.07], [x2, 0.52, z2, 0.072], [x3, 0.86, z3, 0.055], [x4, 1.2, z4, 0.036]], 7, 9) }
  for (let k = 0; k < 10; k++) { const a = k * 2.39996 + 0.5, r = 0.36 + 0.42 * acak(k, 9), x = r * Math.cos(a), z = r * Math.sin(a), y = k % 3 === 2 ? 0.45 + 0.2 * acak(k, 3) : 0; t([[x, 1.16, z, 0.013], [x + 0.05 * (acak(k, 4) - 0.5), 0.7, z + 0.04, 0.009], [x * 0.94, y, z * 0.94, y ? 0.004 : 0.015]], 5, 5) }
  gumpal(tajuk, [0, 1.26, 0], [[0, 0, 0, 0.62, 0.26, 0.62], [0.55, -0.03, 0.12, 0.4, 0.21, 0.42], [-0.5, -0.02, 0.28, 0.42, 0.22, 0.42], [-0.3, 0, -0.52, 0.44, 0.21, 0.4], [0.28, 0, -0.55, 0.4, 0.22, 0.38], [0.15, -0.02, 0.58, 0.42, 0.21, 0.38]], { seed: 4, nt: 9, na: 20 })
  gumpal(tajuk, [0.06, 1.56, -0.04], [[0, 0, 0, 0.5, 0.26, 0.48], [0.3, -0.04, 0.2, 0.3, 0.2, 0.3], [-0.32, -0.03, -0.1, 0.32, 0.2, 0.34]], { seed: 9, nt: 8, na: 15 })
  return selesai(batang, tajuk)
}

export const TAJUK_KAMBOJA = [[0.5, 1.02, 0.18], [-0.34, 1.1, 0.42], [-0.42, 1.0, -0.36], [0.28, 1.12, -0.46]]
export function pohonKamboja() {
  const batang = new Bentuk(), tajuk = new Bentuk()
  batang.tabung([[0, 0, 0, 0.16], [0, 0.06, 0, 0.12], [0.02, 0.4, 0, 0.1]], '#FFFFFF', { n: 5 })
  TAJUK_KAMBOJA.forEach(([x, y, z], k) => {
    batang.tabung([[0.01, 0.3, 0, 0.085], [x * 0.35, 0.52, z * 0.35, 0.072], [x * 0.8, 0.66, z * 0.8, 0.06], [x, y, z, 0.045]], '#FFFFFF', { n: 7 })
    gumpal(tajuk, [x, y, z], [[0, 0, 0, 0.45, 0.24, 0.45], [0.2, -0.03, 0.16, 0.24, 0.17, 0.24], [-0.22, -0.03, -0.1, 0.24, 0.17, 0.24]], { seed: 11 + k, nt: 7, na: 12 })
  })
  return selesai(batang, tajuk)
}

// satu daun palem: pelepah melengkung di bidang (r, y), melebar lalu meruncing, tepi bergerigi
function daun(B, yaw, jalur, lebar, warna, puntir = 0) {
  const c = new THREE.CatmullRomCurve3(jalur.map(([r, y]) => V(r, y, 0)), false, 'centripetal'), n = 13, ATAS = [], BAWAH = []
  const putar = p => p.clone().applyAxisAngle(V(0, 1, 0), yaw)
  for (let i = 0; i <= n; i++) for (const gigi of i === n ? [0] : [0, 1]) {
    const t = Math.min(1, (i + gigi * 0.74) / n), p = c.getPoint(t), T = c.getTangent(t), N = V(-T.y, T.x, 0)
    const bentuk = (0.28 + 0.72 * halus(0, 0.35, t)) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 3.4))) * (gigi ? 1.12 : 0.86)
    const w = lebar * bentuk, s = puntir * t
    const sisi = k => p.clone().addScaledVector(N, -0.32 * w).add(V(0, k * w * s, k * w)), tulang = p.clone().addScaledVector(N, 0.1 * lebar * (1 - t))
    const e = 0.02 * (1 - 0.7 * t)
    ATAS.push([sisi(-1), p.clone().addScaledVector(N, -0.02 * w).add(V(0, -0.5 * w * s, -0.55 * w)), tulang, p.clone().addScaledVector(N, -0.02 * w).add(V(0, 0.5 * w * s, 0.55 * w)), sisi(1)].map(putar))
    BAWAH.push([sisi(-1), p.clone().addScaledVector(N, -0.02 * w - e).add(V(0, -0.5 * w * s, -0.55 * w)), tulang.clone().addScaledVector(N, -e * 1.4), p.clone().addScaledVector(N, -0.02 * w - e).add(V(0, 0.5 * w * s, 0.55 * w)), sisi(1)].map(putar))
  }
  const m = ATAS.length - 1, col = (i, j) => warna(i / m, Math.abs(j - 2) / 2)
  B.kisi(ATAS, col); B.kisi(BAWAH, (i, j) => col(i, j).clone().multiplyScalar(0.72), { balik: true })
}
export function pohonPalem() {
  const B = new Bentuk(), H = '#3FAE2C', C = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t)))
  B.tambah(new THREE.SphereGeometry(1, 20, 10, 0, 2 * Math.PI, 0, Math.PI / 2), '#8A6A34', { scl: [0.19, 0.09, 0.19] })
  // batang putih bercincin tipis, ujungnya hijau muda di bawah tajuk
  const cincin = []; for (let k = 0; k <= 26; k++) { const t = k / 26; cincin.push([0, 0.05 + 1.47 * t, 0, (0.082 - 0.03 * t) * (k % 2 ? 1 : 0.955)]) }
  B.tabung(cincin, i => C('#F1EFEA', '#B9D27C', (i / 26 - 0.66) / 0.14), { rs: 14, licin: true })
  // daun tua: kekuningan, menggantung paling bawah
  for (let k = 0; k < 6; k++) { const h = acak(k, 3); daun(B, k / 6 * 6.283 + 0.25, [[0.03, 1.4], [0.22, 1.5 + 0.03 * h], [0.45, 1.42], [0.59, 1.2], [0.6, 0.98 - 0.07 * h]], 0.1, (t, e) => C('#A9C65A', '#D8CB92', 0.25 + h * 0.5 + e * 0.4 + t * 0.2), (h - 0.5) * 0.3) }
  // daun dewasa: melengkung ke samping
  for (let k = 0; k < 7; k++) { const h = acak(k, 5); daun(B, k / 7 * 6.283, [[0.03, 1.48], [0.24, 1.74 + 0.05 * h], [0.5, 1.82 + 0.03 * h], [0.72, 1.68], [0.8, 1.42 - 0.06 * h]], 0.108, (t, e) => C('#2F8F24', '#58C93C', 0.25 + t * 0.35 + e * 0.35), (h - 0.5) * 0.25) }
  // daun muda: tegak, ujung menekuk keluar
  for (let k = 0; k < 5; k++) { const h = acak(k, 8); daun(B, k / 5 * 6.283 + 0.45, [[0.02, 1.5], [0.1, 1.8], [0.23, 2.02 + 0.06 * h], [0.4, 2.12 + 0.04 * h], [0.52, 2.04]], 0.085, (t, e) => C(H, '#66D84A', t * 0.5 + e * 0.3)) }
  daun(B, 1.1, [[0, 1.5], [0.02, 1.8], [0.04, 2.05], [0.1, 2.22]], 0.09, (t, e) => C(H, '#70DE52', t * 0.5 + e * 0.3))
  const g = B.geo(); g.userData.tebal = 0.008; return g   // daun tipis: garis tepi ikut tipis
}

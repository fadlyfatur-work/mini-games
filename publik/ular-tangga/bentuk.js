// Pembuat bentuk kecil untuk landmark dan pohon: bidang kisi, tabung, dan gabungan beberapa bentuk
// menjadi satu geometri berwarna titik (COLOR_0), jadi satu pohon atau satu atap cukup satu mesh.
import * as THREE from 'three'
export const V = (x, y, z) => new THREE.Vector3(x, y, z)
export const halus = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const acak = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s) }   // 0..1, selalu sama
const W = new Map(), warna = c => c.isColor ? c : W.get(c) || (W.set(c, new THREE.Color(c)), W.get(c))

export class Bentuk {
  pos = []; nor = []; col = []; uv = []
  titik(p, n, c, u = 0, v = 0) { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); c = warna(c); this.col.push(c.r * 255, c.g * 255, c.b * 255, 255); this.uv.push(u, v) }
  // P[i][j]: kisi titik; sisi luar = arah j x arah i. warna: satu warna atau (i, j) => warna.
  // licin: normal dirata-rata antartitik; bila tidak, tiap segi empat datar (gaya poligon rendah).
  kisi(P, warna, { licin = true, balik = false } = {}) {
    const n = P.length, m = P[0].length, col = typeof warna === 'function' ? warna : () => warna, N = P.map(b => b.map(() => V(0, 0, 0)))
    const bidang = (i, j) => { const f = P[i][j + 1].clone().sub(P[i + 1][j]).cross(P[i + 1][j + 1].clone().sub(P[i][j])); return balik ? f.negate() : f }
    const rata = []
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const f = bidang(i, j); rata.push(f); for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) N[a][b].add(f) }
    if (licin) for (let i = 0; i < n; i++) if (P[i][0].distanceToSquared(P[i][m - 1]) < 1e-12) { N[i][0].add(N[i][m - 1]); N[i][m - 1].copy(N[i][0]) }   // keliling tertutup
    for (const b of N) for (const x of b) x.normalize()
    for (let i = 0, k = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++, k++) {
      const f = rata[k].clone().normalize(), sudut = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], c0 = licin ? null : col(i, j)
      for (const t of [[0, 1, 2], [0, 2, 3]]) {
        const s = (balik ? t : [...t].reverse()).map(x => sudut[x]), [a, b, c] = s.map(([p, q]) => P[p][q])
        if (b.clone().sub(a).cross(c.clone().sub(a)).lengthSq() < 1e-16) continue
        for (const [p, q] of s) this.titik(P[p][q], licin ? N[p][q] : f, c0 || col(p, q), q / (m - 1), 1 - p / (n - 1))
      }
    }
    return this
  }
  // tabung bersisi rs dari titik [x, y, z, r]; ujung ditutup rata
  tabung(pts, col, { rs = 8, n = 0, licin = false } = {}) {
    let S = pts.map(p => ({ p: V(p[0], p[1], p[2]), r: p[3] }))
    if (n) { const c = new THREE.CatmullRomCurve3(S.map(s => s.p), false, 'centripetal'); S = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, f = t * (pts.length - 1), k = Math.min(Math.floor(f), pts.length - 2); return { p: c.getPoint(t), r: pts[k][3] + (pts[k + 1][3] - pts[k][3]) * (f - k) } }) }
    let N = null; const P = []
    const cincin = (s, T, r) => { if (!N) { N = Math.abs(T.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0) } N = N.clone().addScaledVector(T, -T.dot(N)).normalize(); const B = T.clone().cross(N); return Array.from({ length: rs + 1 }, (_, j) => { const a = (j % rs) / rs * 2 * Math.PI; return s.p.clone().addScaledVector(N, r * Math.cos(a)).addScaledVector(B, r * Math.sin(a)) }) }
    S.forEach((s, i) => { const T = S[Math.min(S.length - 1, i + 1)].p.clone().sub(S[Math.max(0, i - 1)].p).normalize(); P.push(cincin(s, T, s.r)) })
    this.kisi(P, col, { licin })
    this.kisi([P[0].map(() => S[0].p), P[0]], col, { licin: false }); this.kisi([P.at(-1), P.at(-1).map(() => S.at(-1).p)], col, { licin: false })
    return this
  }
  // masukkan geometri three yang sudah jadi
  tambah(geo, col, { pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1] } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv
    const M = new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(...scl)), K = new THREE.Matrix3().getNormalMatrix(M), a = V(0, 0, 0), b = V(0, 0, 0)
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(M); b.fromBufferAttribute(q, i).applyMatrix3(K).normalize(); this.titik(a, b, col, u ? u.getX(i) : 0, u ? u.getY(i) : 0) }
    return this
  }
  geo() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.col), 4, true))
    g.userData.warna = true; return g   // warna titik milik bentuk; bayangan kartun mengalikannya, bukan menimpanya
  }
}

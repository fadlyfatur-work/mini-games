// Benda power-up yang bentuknya khusus: kulit pisang, tempat tidur, kerbau, kardus mudik, suntikan, motor ojek, panah tukar.
// Dipakai kartu.js. y ke atas, lantai di y = 0. K: alat bentuk dari kartu.js; canvasTex: pembuat tekstur kanvas.
import * as THREE from 'three'
import { V, halus, Bentuk } from './bentuk.js'

const PI = Math.PI
// normal halus pada lengkung, tetap tegas di sudut yang lebih tajam dari `sudut`
function haluskan(geo, sudut = 0.7) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, muka = [], peta = new Map(), kunci = [], a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0)
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
    const n = b.clone().sub(a).cross(c.clone().sub(a)); muka.push({ n, u: n.clone().normalize() })
    for (const v of [a, b, c]) { const k = [v.x, v.y, v.z].map(x => Math.round(x * 1e4)).join(); kunci.push(k); if (!peta.has(k)) peta.set(k, []); peta.get(k).push(i / 3) }
  }
  const nor = new Float32Array(p.count * 3), batas = Math.cos(sudut)
  for (let i = 0; i < p.count; i++) {
    const f = muka[Math.floor(i / 3)], n = V(0, 0, 0)
    for (const j of peta.get(kunci[i])) if (muka[j].u.dot(f.u) > batas) n.add(muka[j].n)
    n.normalize().toArray(nor, i * 3)
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g
}
// pelat tebal dari garis samping [x, y]; lengkung: garis dihaluskan
function pelat(pts, lebar, b = 0.03, { lengkung = true, n = 72 } = {}) {
  const P = lengkung ? new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), true, 'centripetal').getPoints(n).slice(0, -1) : pts.map(([x, y]) => V(x, y, 0))
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(p.x, p.y))), { depth: lebar - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 5, curveSegments: 1 })
  g.translate(0, 0, -(lebar / 2 - b)); return haluskan(g)
}

export function buatDaya({ K, canvasTex }) {
  const kain = (map, o = {}) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.65, clearcoat: 0.12, envMapIntensity: 0.55, ...o })
  const kaca = o => new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1, ...o })

  // ---------- tekstur ----------
  // separuh kiri: kulit luar kuning; separuh kanan: sisi dalam krem berserat. v = 1 di pangkal, 0 di ujung
  const texPisang = canvasTex(1024, 1024, (g, w, h) => {
    const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#C9CC4A'); a.addColorStop(0.12, '#F6D33C'); a.addColorStop(0.86, '#F8CF35'); a.addColorStop(0.95, '#B98A2C'); a.addColorStop(1, '#5E3F20')
    g.fillStyle = a; g.fillRect(0, 0, w / 2, h)
    for (const x of [0.13, 0.25, 0.37]) { g.fillStyle = x === 0.25 ? 'rgba(170, 120, 20, .5)' : 'rgba(190, 140, 20, .28)'; g.fillRect(w * x - 5, 0, 10, h) }
    g.fillStyle = 'rgba(112, 70, 28, .8)'
    for (const [x, y, r, s] of [[0.09, 0.34, 11, 2.2], [0.31, 0.42, 14, 1.8], [0.19, 0.55, 9, 2.6], [0.4, 0.6, 12, 2], [0.29, 0.7, 10, 2.4], [0.11, 0.74, 13, 1.7], [0.43, 0.3, 8, 2], [0.33, 0.24, 7, 2]]) { g.beginPath(); g.ellipse(w * x, h * y, r, r * s, 0.1, 0, 2 * PI); g.fill() }
    const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#F3E3A4'); b.addColorStop(0.3, '#FFF6D6'); b.addColorStop(0.9, '#FBEBB4'); b.addColorStop(1, '#C9A15A')
    g.fillStyle = b; g.fillRect(w / 2, 0, w / 2, h)
    g.fillStyle = 'rgba(214, 178, 96, .45)'; for (let i = 1; i < 8; i++) g.fillRect(w * (0.5 + i / 16) - 3, 0, 6, h)
  })
  const texBantal = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#FFF6E6'; g.fillRect(0, 0, w, h); g.fillStyle = '#A9CDE8'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 32, 9, 0, 2 * PI); g.fill() } })
  const texGuling = canvasTex(128, 1024, (g, w, h) => {
    g.fillStyle = '#FFF0D2'; g.fillRect(0, 0, w, h)
    for (const [y, t, c] of [[0.1, 46, '#E2685A'], [0.1, 14, '#FFF0D2'], [0.2, 16, '#E2685A']]) for (const s of [y, 1 - y]) { g.fillStyle = c; g.fillRect(0, h * s - t / 2, w, t) }
  })
  const texSelimut = canvasTex(1024, 512, (g, w, h) => {   // selimut lurik: garis membujur
    const c = ['#3F6FA8', '#F4EBD8', '#3F6FA8', '#2C5080', '#3F6FA8', '#F2B632', '#3F6FA8', '#2C5080'], t = [58, 16, 20, 40, 20, 12, 20, 40]; let x = -20, i = 0
    while (x < w) { g.fillStyle = c[i % 8]; g.fillRect(x, 0, t[i % 8] + 1, h); x += t[i++ % 8] }
  })
  const texTulisan = canvasTex(512, 320, (g, w, h) => {
    g.fillStyle = '#5A3A1E'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h / 2); g.rotate(-0.05); g.font = '92px "Lilita One"'; g.fillText('OLEH-', 0, -46); g.fillText('OLEH', 0, 50); g.restore()
  })
  const texPelatNomor = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.fillStyle = '#20160F'; g.font = '78px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OJEK', w / 2, h / 2 + 5) })
  const texHP = canvasTex(128, 224, (g, w, h) => {   // peta dan rute
    g.fillStyle = '#DDEFD6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#FFFFFF'; g.lineWidth = 12; for (const [a, b, c, d] of [[0, 60, 128, 90], [0, 160, 128, 140], [40, 0, 50, 224], [100, 0, 90, 224]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke() }
    g.strokeStyle = '#2F9E4F'; g.lineWidth = 12; g.beginPath(); g.moveTo(48, 200); g.lineTo(46, 152); g.lineTo(94, 143); g.lineTo(96, 60); g.stroke(); g.fillStyle = '#E2483C'; g.beginPath(); g.arc(96, 52, 14, 0, 2 * PI); g.fill()
  })

  // ---------- benda ----------
  return {
    // kulit pisang tergeletak: pangkal di atas, empat belahan terkulai, dua di antaranya menggulung memperlihatkan sisi dalam
    tersandung(g) {
      const k = K(g), kulit = new THREE.MeshPhysicalMaterial({ map: texPisang, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.55 })
      const belah = (arah, jalur, L = 1) => {
        const kurva = new THREE.CatmullRomCurve3(jalur.map(([r, y]) => V(r * L, y, 0)), false, 'centripetal'), n = 56, m = 12, P = [], ca = Math.cos(arah), sa = Math.sin(arah)
        for (let i = 0; i <= n; i++) {
          const t = i / n, c = kurva.getPointAt(t), T = kurva.getTangentAt(t), N = V(-T.y, T.x, 0), S = T.clone().cross(N)
          const lebar = (0.085 + 0.1 * halus(0, 0.4, t)) * Math.sqrt(Math.max(0.02, 1 - ((t - 0.42) / 0.6) ** 4 * (t > 0.42 ? 1 : 0))) * (1 - 0.6 * halus(0.55, 1, t)), tebal = 0.02 + 0.006 * Math.sin(PI * t), cekung = 0.75 - 0.35 * t
          const ring = [], titik = (u, d) => { const a = u * cekung * 1.5, p = c.clone().addScaledVector(S, lebar * Math.sin(a) / Math.sin(cekung * 1.5)).addScaledVector(N, lebar * (Math.cos(a) - 1) * 0.8 - d); return V(p.x * ca - p.z * sa, Math.max(0.004, p.y), p.x * sa + p.z * ca) }
          for (let j = 0; j <= m; j++) ring.push(titik(-1 + 2 * j / m, 0))
          for (let j = 0; j <= m; j++) ring.push(titik(1 - 2 * j / m, tebal))
          ring.push(ring[0].clone()); P.push(ring)
        }
        const b = new Bentuk().kisi(P, '#FFFFFF'), rata = V(0, 0, 0); for (const p of P[n]) rata.add(p); rata.multiplyScalar(1 / P[n].length)
        b.kisi([P[n], P[n].map(() => rata)], '#6B4A2B'); k.put(b.geo(), kulit)
      }
      const turun = [[0.035, 0.5], [0.1, 0.475], [0.2, 0.38], [0.31, 0.21], [0.43, 0.07], [0.58, 0.035], [0.74, 0.06], [0.84, 0.13]]
      const gulung = [...turun.slice(0, 6), [0.72, 0.06], [0.81, 0.17], [0.79, 0.3], [0.69, 0.35]]   // ujungnya menggulung naik: sisi dalam terlihat
      belah(2.25, turun, 0.98)
      belah(0.8, gulung, 1)
      belah(-0.7, turun, 1.02)
      belah(3.85, gulung, 0.95)
      k.lathe([[0, 0.4], [0.1, 0.42], [0.098, 0.48], [0.07, 0.54], [0.045, 0.59], [0, 0.6]], [0, 0, 0], '#E3CF42')
      k.taper([[0, 0.56, 0], [0.005, 0.66, 0], [0.04, 0.75, 0.01]], 0.043, 0.036, '#B9B43C')
      k.cap([0.038, 0.745, 0.01], [0.05, 0.775, 0.012], 0.042, '#5E3F20')
    },

    // guling tidur di atas bantal yang melesak, separuh badannya tertutup selimut
    ketiduran(g) {
      const k = K(g), R = 0.17, sumbu = x => 0.2 + 0.13 * halus(-0.2, -0.62, x) * 0 + 0.13 * (1 - halus(-0.62, -0.15, x))
      const X0 = -0.9, X1 = 0.8, G = []
      for (let i = 0; i <= 80; i++) {
        const x = X0 + (X1 - X0) * i / 80, e = Math.min(x - X0, X1 - x), r = R * Math.sqrt(Math.max(1e-6, 1 - (1 - Math.min(1, e / 0.13)) ** 2.6)), y = sumbu(x)
        G.push(Array.from({ length: 49 }, (_, j) => { const a = (j % 48) / 48 * 2 * PI; return V(x, y + r * Math.cos(a), r * Math.sin(a)) }))
      }
      k.put(new Bentuk().kisi(G, '#FFFFFF').geo(), kain(texGuling)); k.sph(0.035, [X0 - 0.005, sumbu(X0), 0], '#E2685A', [0.6, 1, 1])
      // bantal: menggembung, melesak di bawah guling, kedua sisinya menekuk naik
      const A = 0.36, C = 0.6, cx = -0.6, n = 48, atas = [], bawah = [], tepi = []
      for (let i = 0; i <= n; i++) {
        const a = [], b = []
        for (let j = 0; j <= n; j++) {
          const u = -1 + 2 * i / n, v = -1 + 2 * j / n, x = cx + A * u * (1 - 0.09 * (1 - v * v)), z = C * v * (1 - 0.07 * (1 - u * u)), f = Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4)))
          const jepit = 0.09 + 0.07 * Math.abs(v) ** 3, d = Math.abs(z), y = Math.min(jepit + 0.24 * f * (0.8 + 0.35 * halus(0.08, 0.27, d) * (1 - halus(0.3, 0.58, d))), d < R + 0.015 ? sumbu(x) - Math.sqrt(Math.max(0, (R + 0.015) ** 2 - d * d)) + halus(0.12, R + 0.015, d) * 0.02 : 9)
          a.push(V(x, Math.max(jepit * (1 - f) + 0.03 * f, y), z)); b.push(V(x, jepit * (1 - f) ** 1.5, z))
        }
        atas.push(a); bawah.push(b)
      }
      const s = kain(texBantal); k.put(new Bentuk().kisi(atas, '#FFFFFF').kisi(bawah, '#FFFFFF', { balik: true }).geo(), s)
      for (let i = 0; i < n; i++) tepi.push(atas[i][0]); for (let j = 0; j < n; j++) tepi.push(atas[n][j]); for (let i = n; i > 0; i--) tepi.push(atas[i][n]); for (let j = n; j >= 0; j--) tepi.push(atas[0][j])
      k.taper(tepi.filter((_, i) => i % 4 === 0).map(p => [p.x, Math.max(0.018, p.y), p.z]), 0.018, 0.018, '#6FA8D6')
      // selimut: mengikuti punggung guling lalu jatuh ke lantai dengan lipatan
      const S0 = -0.05, S1 = 1.06, H = sumbu(0.5) + R + 0.03, lebar = 0.56
      const kain3 = (x, w) => {
        const z = lebar * w * (1 + 0.03 * Math.sin(x * 9) * Math.abs(w)), d = Math.abs(z), kaki = 1 - halus(0.76, 1.0, x), lantai = 0.03 + 0.022 * (1 + Math.sin(x * 17 + 2.2 * Math.sign(w))) * halus(0.24, 0.42, d)
        return V(x + 0.03 * Math.sin(w * 7) * halus(0.8, 1.06, x), Math.max(lantai, lantai + (H - 0.03) * (1 - halus(0.13, 0.4, d)) * kaki), z)
      }
      const T = [], ni = 72, nj = 72
      for (let i = 0; i <= ni; i++) { const x = S0 + (S1 - S0) * i / ni, b = Array.from({ length: nj + 1 }, (_, j) => kain3(x, -1 + 2 * j / nj)); T.push([V(b[0].x, 0.004, b[0].z), ...b, V(b[nj].x, 0.004, b[nj].z)]) }
      T.push(T[ni].map(p => V(p.x, 0.004, p.z)))
      k.put(new Bentuk().kisi(T, '#FFFFFF').geo(), kain(texSelimut, { clearcoat: 0.05 }))
      k.taper(Array.from({ length: 33 }, (_, j) => { const p = kain3(S0, -1 + j / 16); return [p.x, p.y + 0.008, p.z] }), 0.034, 0.034, '#F4EBD8')
    },

    // kerbau marah menyeruduk: alis turun, mata merah, gigi rapat, napas menyembur
    // lari: badan, kepala, ekor, napas, dan kaki (paha + betis) menjadi bagian terpisah yang bisa digerakkan; kakinya lebih panjang supaya derapnya terbaca
    kerbau(g, lari = false) {
      const NAIK = lari ? 0.12 : 0, bagian = {}, buat = (n, x, y, z, induk) => { const q = new THREE.Group(); q.name = n; q.position.set(x, y, z); induk.add(q); return bagian[n] = q }
      const tubuh = lari ? new THREE.Group() : g; if (lari) { tubuh.name = 'tubuh'; g.add(tubuh); g.userData.bagian = bagian }
      const k = K(lari ? buat('badan', 0, NAIK, 0, tubuh) : g), A = '#56525F', B = '#8F8A97', H = '#EBDDBE', kuku = '#2A2430'
      k.sph(0.5, [-0.08, 0.62, 0], A, [1.12, 0.74, 0.74]); k.sph(0.36, [0.26, 0.76, 0], A, [1, 0.92, 1]); k.sph(0.33, [-0.42, 0.66, 0], A, [0.95, 1, 1])
      const kaki = (x, z, x1, y1, x2, y2) => { k.taper([[x, 0.52, z], [x1, y1, z], [x2, y2, z]], 0.115, 0.075, A); k.cap([x2, y2 - 0.03, z], [x2 + 0.012, y2 - 0.075, z], 0.082, kuku) }
      if (lari) for (const [n, x, z] of [['depan-kanan', 0.3, 0.2], ['depan-kiri', 0.3, -0.2], ['belakang-kanan', -0.45, 0.2], ['belakang-kiri', -0.45, -0.2]]) {
        const paha = buat('paha-' + n, x, 0.62, z, tubuh), betis = buat('betis-' + n, 0, -0.27, 0, paha)
        K(paha).taper([[0, 0.06, 0], [0.01, -0.12, 0], [0, -0.27, 0]], 0.13, 0.092, A); const b = K(betis); b.sph(0.092, [0, 0, 0], A); b.taper([[0, 0, 0], [0.004, -0.09, 0], [0, -0.19, 0]], 0.09, 0.075, A); b.cap([0, -0.215, 0], [0.012, -0.265, 0], 0.082, kuku)
      } else { kaki(0.3, 0.2, 0.52, 0.44, 0.5, 0.26); kaki(0.22, -0.2, 0.24, 0.32, 0.2, 0.16); kaki(-0.42, 0.2, -0.5, 0.34, -0.42, 0.16); kaki(-0.5, -0.2, -0.62, 0.34, -0.66, 0.18) }
      const kp = lari ? buat('kepala', 0.68, 0.76 + NAIK, 0, tubuh) : new THREE.Group(); kp.position.set(0.68, 0.76 + NAIK, 0); kp.rotation.z = -0.22; tubuh.add(kp); const q = K(kp), n = lari ? K(buat('napas', 0.46, -0.1, 0, kp)) : q, nx = lari ? 0.46 : 0, ny = lari ? 0.1 : 0
      q.sph(0.27, [0, 0, 0], A, [1.05, 0.98, 0.92]); q.sph(0.21, [0.24, -0.13, 0], B, [0.92, 0.82, 1.06])
      for (const s of [1, -1]) {
        q.sph(0.085, [0.185, 0.085, 0.125 * s], '#FFFFFF', [0.8, 1, 0.95]); q.sph(0.047, [0.243, 0.07, 0.118 * s], '#D9302C', [0.5, 1, 1]); q.sph(0.024, [0.264, 0.068, 0.116 * s], '#1B120D', [0.5, 1, 1])
        q.cap([0.285, 0.105, 0.035 * s], [0.175, 0.205, 0.225 * s], 0.036, '#26212B')   // alis turun ke tengah
        q.cap([0.29, 0.06, 0.028 * s], [0.27, 0.17, 0.03 * s], 0.012, '#26212B')   // kerut dahi
        q.sph(0.036, [0.42, -0.085, 0.085 * s], '#26212B', [0.5, 1, 0.85])
        q.taper([[-0.02, 0.16, 0.16 * s], [-0.06, 0.19, 0.36 * s], [-0.08, 0.3, 0.55 * s], [-0.02, 0.46, 0.62 * s], [0.06, 0.6, 0.56 * s]], 0.085, 0.018, H, { ease: t => t * t })
        q.sph(0.1, [-0.08, 0.03, 0.31 * s], A, [0.5, 0.55, 1.25])
for (const [x, y, z, r] of [[0.5, -0.11, 0.16, 0.034], [0.56, -0.1, 0.25, 0.05], [0.64, -0.09, 0.4, 0.1], [0.58, -0.13, 0.5, 0.08], [0.7, -0.04, 0.51, 0.09], [0.66, -0.15, 0.6, 0.062], [0.76, -0.13, 0.42, 0.066]]) n.sph(r, [x - nx, y + ny, z * s], '#FFFFFF')   // napas menyembur
      }
      q.box(0.05, 0.085, 0.24, [0.405, -0.215, 0], '#26212B', 0.024, { rot: [0, 0, -0.25] })   // gigi rapat
      for (let i = 0; i < 4; i++) q.box(0.03, 0.058, 0.044, [0.425, -0.215, -0.075 + i * 0.05], '#FFFFFF', 0.01, { rot: [0, 0, -0.25] })
      const e = lari ? K(buat('ekor', -0.7, 0.78 + NAIK, 0, tubuh)) : k, ex = lari ? 0.7 : 0, ey = lari ? -0.78 : 0
      e.taper([[-0.7 + ex, 0.78 + ey, 0], [-0.88 + ex, 0.9 + ey, 0.02], [-1.0 + ex, 0.82 + ey, 0.05], [-1.06 + ex, 0.92 + ey, 0.07]], 0.032, 0.02, A); e.sph(0.055, [-1.08 + ex, 0.97 + ey, 0.075], kuku, [0.8, 1.4, 0.8])
      if (!lari) for (const [x, z, s] of [[-0.82, 0.28, 0.1], [-1.0, 0.06, 0.08], [-1.14, 0.26, 0.055], [-0.92, -0.24, 0.07]]) k.sph(s, [x, s * 0.7, z], '#D9C9A6', [1, 0.7, 1])   // debu
    },

    // oleh-oleh mudik: kardus diikat tali plastik dan rantang nasi bersusun
    pulang(g) {
      const k = K(g), kr = '#CB9A5E', raf = '#2F7BD6', mt = { roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2 }, w = 0.92, h = 0.62, d = 0.6, cx = -0.2
      const kd = { mat: { roughness: 0.85, clearcoat: 0 } }
      k.box(w, h, d, [cx, h / 2, 0], kr, 0.02, kd)
      for (const s of [1, -1]) k.box(w + 0.015, 0.018, d / 2 - 0.004, [cx, h + 0.008, s * (d / 4 + 0.003)], '#D8AC72', 0.006, kd)   // dua tutup kardus
      k.box(w + 0.02, 0.008, 0.11, [cx, h + 0.02, 0], '#EBD9AE', 0.003); for (const s of [1, -1]) k.box(0.008, 0.16, 0.11, [cx + s * (w / 2 + 0.006), h - 0.07, 0], '#EBD9AE', 0.003)   // lakban
      const tulis = k.put(new THREE.PlaneGeometry(0.52, 0.325), new THREE.MeshPhysicalMaterial({ map: texTulisan, transparent: true, roughness: 0.85, envMapIntensity: 0.55 }), [cx - 0.15, 0.29, d / 2 + 0.004]); tulis.castShadow = false
      const xt = cx + 0.2, y = h + 0.05
      for (const e of [-0.014, 0.014]) { k.box(0.018, h + 0.055, d + 0.03, [xt + e, h / 2 + 0.014, 0], raf, 0.008, { mat: mt }); k.box(w + 0.035, h + 0.065, 0.018, [cx, h / 2 + 0.018, e], raf, 0.008, { mat: mt }) }
      k.sph(0.042, [xt, y + 0.005, 0], raf, [1, 0.75, 1], { mat: mt })   // simpul pita
      for (const [a, l] of [[0.5, 0.2], [3.5, 0.2]]) { const c = Math.cos(a), n = Math.sin(a), u = (r, q, t) => [xt + r * c - q * n, y + t, r * n + q * c]; k.taper([u(0, 0, 0), u(l * 0.6, 0.06, 0.1), u(l, 0.02, 0.09), u(l * 0.95, -0.05, 0.04), u(l * 0.5, -0.04, 0.02), u(0, 0, 0)], 0.013, 0.013, raf, { mat: mt }) }
      for (const [a, l] of [[1.9, 0.26], [2.5, 0.2], [5.1, 0.24], [5.7, 0.18]]) k.taper([[xt, y, 0], [xt + l * 0.5 * Math.cos(a), y + 0.035, l * 0.5 * Math.sin(a)], [xt + l * Math.cos(a), y - 0.012, l * Math.sin(a)]], 0.013, 0.007, raf, { mat: mt })
      // rantang: empat susun bersaput enamel, dijepit rangka dengan pegangan kayu
      const ran = new THREE.Group(); ran.position.set(0.58, 0, 0.2); g.add(ran); const r = K(ran), em = { mat: { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 } }, bs = { mat: { roughness: 0.25, metalness: 0.35 } }, Rr = 0.19, t = 0.135
      for (let i = 0; i < 4; i++) { r.disc(Rr, t - 0.008, [0, 0.015 + i * t, 0], i % 2 ? '#FFF6E6' : '#3C9A57', 0.028, em); r.ring(Rr + 0.002, 0.013, [0, 0.015 + i * t + t - 0.018, 0], i % 2 ? '#3C9A57' : '#FFF6E6') }
      const yt = 0.015 + 4 * t
      r.lathe([[0, 0], [Rr + 0.005, 0], [Rr, 0.025], [0.12, 0.062], [0.04, 0.075], [0, 0.076]], [0, yt - 0.006, 0], '#3C9A57', em); r.sph(0.034, [0, yt + 0.09, 0], '#FFF6E6', [1, 0.85, 1], em)
      for (const s of [1, -1]) { r.box(0.016, yt + 0.1, 0.05, [s * (Rr + 0.022), (yt + 0.1) / 2 + 0.005, 0], '#C6C9CE', 0.006, bs); r.sph(0.024, [s * (Rr + 0.03), yt + 0.08, 0], '#9EA2A8', [0.6, 1, 1], bs) }
      r.box(2 * Rr + 0.06, 0.014, 0.05, [0, 0.008, 0], '#C6C9CE', 0.005, bs)
      r.taper([[-Rr - 0.026, yt + 0.08, 0], [-Rr - 0.015, yt + 0.18, 0], [-0.1, yt + 0.25, 0], [0.1, yt + 0.25, 0], [Rr + 0.015, yt + 0.18, 0], [Rr + 0.026, yt + 0.08, 0]], 0.014, 0.014, '#C6C9CE', bs)
      r.cap([-0.075, yt + 0.256, 0], [0.075, yt + 0.256, 0], 0.032, '#9C6236')
    },

    // suntikan berisi cairan penawar berwarna pekat
    penawar(g) {
      const s = new THREE.Group(); g.add(s); const k = K(s), L = '#6A1296', P = '#F4F7FA', R = 0.16, logam = { mat: { roughness: 0.2, metalness: 0.4 } }
      const silinder = (r, y0, y1, bahan, r2 = r) => k.put(new THREE.CylinderGeometry(r2, r, y1 - y0, 56), bahan, [0, (y0 + y1) / 2, 0])
      silinder(0.006, -0.98, -0.56, '#C9D0D8', 0.014)   // jarum
      silinder(0.032, -0.58, -0.44, '#F2B632', 0.05); k.lathe([[0, -0.47], [0.06, -0.47], [0.075, -0.43], [R + 0.012, -0.39], [R + 0.014, -0.35], [0, -0.35]], [0, 0, 0], P)
      const isi = silinder(R, -0.36, 0.2, new THREE.MeshPhysicalMaterial({ color: L, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.8 })); isi.userData.garisMaks = 0.012
      silinder(R - 0.012, 0.2, 0.225, '#26212B'); silinder(R - 0.03, 0.225, 0.265, '#3A3540'); silinder(R - 0.012, 0.265, 0.3, '#26212B')   // karet pendorong
      for (const a of [0, PI / 2]) k.box(0.15, 0.62, 0.03, [0, 0.6, 0], P, 0.008, { rot: [0, a + 0.5, 0] })
      k.disc(0.155, 0.045, [0, 0.9, 0], P, 0.018)
      const tabung = k.put(new THREE.CylinderGeometry(R, R, 0.36, 56, 1, true), kaca({ color: '#DDF1FB', transparent: true, opacity: 0.28 }), [0, 0.38, 0]); tabung.castShadow = false
      k.ring(R - 0.002, 0.013, [0, 0.55, 0], P); k.box(0.56, 0.045, 0.2, [0, 0.575, 0], P, 0.02)   // sayap pegangan
      for (let i = 0; i < 9; i++) { const u = i % 2 ? 0.55 : 0.95; const m = k.put(new THREE.TorusGeometry(R + 0.002, 0.0065, 8, 24, u), '#FFFFFF', [0, -0.28 + i * 0.09, 0], { rot: [PI / 2, 0, PI / 2 - 0.75] }); m.userData.tanpaGaris = true; m.castShadow = false }   // garis takaran
      k.cap([-0.112, -0.26, 0.112], [-0.112, 0.08, 0.112], 0.012, '#C98BE6').userData.tanpaGaris = true   // kilau cairan
      const tetes = k.lathe([[0, -0.085], [0.045, -0.07], [0.06, -0.03], [0.045, 0.015], [0.015, 0.07], [0, 0.095]], [0, 0, 0], L, { mat: { roughness: 0.12, clearcoat: 1 } })
      s.rotation.set(0, 0, -0.72); s.position.y = 1.02; s.updateMatrix()
      const u = V(0, -0.98, 0).applyMatrix4(s.matrix); s.remove(tetes); g.add(tetes); tetes.position.set(u.x - 0.02, u.y - 0.13, u.z)
    },

    // motor matik pengojek dengan helm hijau di jok dan ponsel peta di setang
    ojek(g) {
      const k = K(g), M = '#E0452F', G = '#33303A', S = '#C3C7CD', kil = { mat: { clearcoat: 0.9, clearcoatRoughness: 0.12, roughness: 0.35 } }, besi = { mat: { roughness: 0.25, metalness: 0.3 } }, r = 0.27, XB = -0.6, XD = 0.62
      for (const x of [XB, XD]) {
        k.ring(r - 0.062, 0.062, [x, r, 0], '#26232B', [0, 0, 0]); k.ring(r - 0.115, 0.018, [x, r, 0], S, [0, 0, 0]); k.disc(0.05, 0.11, [x, r, -0.055], S, 0.015, { rot: [PI / 2, 0, 0], ...besi })
        for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5 + 0.3; k.cap([x + 0.03 * Math.cos(a), r + 0.03 * Math.sin(a), 0], [x + 0.15 * Math.cos(a), r + 0.15 * Math.sin(a), 0], 0.018, S, besi) }
      }
      const busur = (x, r0, r1, a0, a1, l, c) => { const p = []; for (let i = 0; i <= 20; i++) { const a = a0 + (a1 - a0) * i / 20; p.push([x + r1 * Math.cos(a), r + r1 * Math.sin(a)]) } for (let i = 20; i >= 0; i--) { const a = a0 + (a1 - a0) * i / 20; p.push([x + r0 * Math.cos(a), r + r0 * Math.sin(a)]) } return k.put(pelat(p, l, 0.012, { lengkung: false }), c, [0, 0, 0], kil) }
      busur(XD, 0.29, 0.33, 0.35, 2.75, 0.17, M); busur(XB, 0.3, 0.335, 1.9, 3.0, 0.15, G)   // spatbor
      for (const z of [0.095, -0.095]) k.cap([XD, r, z], [0.5, 0.64, z], 0.024, S, besi)   // garpu depan
      k.put(pelat([[-0.98, 0.735], [-0.7, 0.72], [-0.35, 0.67], [-0.08, 0.64], [-0.03, 0.5], [-0.08, 0.3], [-0.24, 0.3], [-0.4, 0.44], [-0.62, 0.56], [-0.86, 0.64]], 0.3, 0.024), M, [0, 0, 0], kil)   // bodi belakang
      for (const s of [1, -1]) k.put(pelat([[-0.86, 0.69], [-0.5, 0.645], [-0.2, 0.6], [-0.24, 0.55], [-0.55, 0.605]], 0.02, 0.006), '#FFF3DC', [0, 0, s * 0.15]).userData.tanpaGaris = true   // lis samping
      k.put(pelat([[-0.95, 0.79], [-0.72, 0.85], [-0.5, 0.82], [-0.38, 0.765], [-0.14, 0.76], [-0.05, 0.7], [-0.1, 0.65], [-0.5, 0.69], [-0.9, 0.735]], 0.27, 0.022), '#2B2832', [0, 0, 0], { mat: { roughness: 0.6, clearcoat: 0.2 } })   // jok
      k.put(pelat([[-0.14, 0.31], [0.1, 0.27], [0.36, 0.28], [0.42, 0.22], [0.3, 0.185], [-0.1, 0.2], [-0.2, 0.25]], 0.3, 0.025), G)   // pijakan kaki
      k.put(pelat([[0.3, 0.24], [0.4, 0.24], [0.5, 0.42], [0.55, 0.62], [0.53, 0.82], [0.47, 0.93], [0.39, 0.93], [0.42, 0.74], [0.4, 0.52]], 0.36, 0.024), M, [0, 0, 0], kil)   // tameng depan
      k.put(pelat([[0.3, 0.3], [0.37, 0.5], [0.4, 0.72], [0.38, 0.86], [0.355, 0.74], [0.335, 0.52], [0.27, 0.32]], 0.29, 0.005), G)   // sisi dalam tameng
      for (const s of [1, -1]) k.sph(0.05, [0.545, 0.72, 0.115 * s], '#FFA62B', [0.45, 0.7, 1], { mat: { clearcoat: 1, roughness: 0.15 } })   // lampu sein
      k.put(pelat([[0.33, 0.95], [0.4, 0.91], [0.52, 0.93], [0.565, 1.0], [0.51, 1.08], [0.4, 1.1], [0.33, 1.04]], 0.27, 0.035), M, [0, 0, 0], kil)   // kepala setang
      k.sph(0.075, [0.545, 1.0, 0], '#FFF0B0', [0.5, 0.85, 1.25], { mat: { clearcoat: 1, roughness: 0.1 } })
      for (const s of [1, -1]) {
        k.cap([0.42, 1.03, 0.1 * s], [0.36, 1.05, 0.26 * s], 0.02, S, besi); k.cap([0.36, 1.05, 0.25 * s], [0.325, 1.05, 0.39 * s], 0.031, '#26232B'); k.cap([0.42, 1.045, 0.24 * s], [0.4, 1.045, 0.37 * s], 0.011, S)
        k.cap([0.38, 1.06, 0.21 * s], [0.4, 1.22, 0.27 * s], 0.011, '#26232B'); k.sph(0.075, [0.4, 1.27, 0.29 * s], '#26232B', [0.3, 0.72, 1.05]); k.sph(0.064, [0.387, 1.27, 0.29 * s], '#CFEAF7', [0.25, 0.7, 1.02], { mat: { roughness: 0.05, clearcoat: 1 } })   // spion
      }
      const hp = new THREE.Group(); hp.position.set(0.36, 1.16, 0.0); hp.rotation.set(0, -PI / 2, 0); hp.rotateX(-0.45); g.add(hp); const q = K(hp)
      q.box(0.115, 0.19, 0.02, [0, 0, 0], '#26232B', 0.01); q.put(new THREE.PlaneGeometry(0.095, 0.166), new THREE.MeshPhysicalMaterial({ map: texHP, roughness: 0.3, envMapIntensity: 0.55 }), [0, 0, 0.0112]).userData.tanpaGaris = true
      k.cap([0.4, 1.07, 0], [0.375, 1.13, 0], 0.014, '#26232B')
      k.put(pelat([[-0.2, 0.33], [-0.3, 0.4], [-0.52, 0.36], [-0.66, 0.31], [-0.64, 0.2], [-0.46, 0.17], [-0.24, 0.19]], 0.13, 0.03), '#8C8F96', [0, 0, -0.14], besi)   // mesin
      k.taper([[-0.2, 0.24, 0.13], [-0.36, 0.2, 0.17], [-0.5, 0.26, 0.18]], 0.024, 0.03, S, besi); k.taper([[-0.48, 0.26, 0.18], [-0.7, 0.33, 0.185], [-0.94, 0.4, 0.185]], 0.052, 0.06, G); k.cap([-0.6, 0.312, 0.2], [-0.82, 0.375, 0.2], 0.046, S, besi); k.disc(0.03, 0.02, [-0.985, 0.415, 0.185], '#8C8F96', 0.006, { rot: [0, 0, PI / 2 - 0.25] })   // knalpot
      k.cap([-0.6, 0.29, 0.12], [-0.68, 0.6, 0.12], 0.024, '#F2B632')   // peredam kejut
      k.box(0.05, 0.075, 0.2, [-0.985, 0.685, 0], '#D9302C', 0.02, { mat: { clearcoat: 1, roughness: 0.15 } })   // lampu rem
      k.put(pelat([[-0.86, 0.6], [-1.0, 0.44], [-0.97, 0.42], [-0.8, 0.58]], 0.13, 0.01, { lengkung: false }), G)
      const pn = k.put(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshPhysicalMaterial({ map: texPelatNomor, roughness: 0.4, envMapIntensity: 0.55 }), [-0.99, 0.52, 0], { rot: [0, -PI / 2, 0] }); pn.userData.tanpaGaris = true; k.box(0.012, 0.115, 0.215, [-0.98, 0.52, 0], '#26232B', 0.004)
      for (const s of [1, -1]) k.taper([[-0.6, 0.76, 0.15 * s], [-0.85, 0.82, 0.155 * s], [-1.03, 0.85, 0.1 * s], [-1.05, 0.855, 0]], 0.017, 0.017, S, besi)   // pegangan belakang
      k.cap([-0.24, 0.24, 0.1], [-0.3, 0.02, 0.24], 0.016, G)   // standar samping
      // helm hijau: batok, garis putih, kaca, dan tali
      const he = new THREE.Group(); he.name = 'helm'; he.position.set(-0.4, 0.98, 0); he.rotation.z = 0.08; g.add(he); const j = K(he), hijau = '#22A150'
      j.sph(0.215, [0, 0, 0], hijau, [1.08, 0.98, 1], { mat: { clearcoat: 1, clearcoatRoughness: 0.08, roughness: 0.3 } }); j.put(new THREE.CylinderGeometry(0.205, 0.19, 0.13, 48), hijau, [-0.012, -0.095, 0], { scl: [1.06, 1, 1], mat: { clearcoat: 1, clearcoatRoughness: 0.08, roughness: 0.3 } })
      j.ring(0.193, 0.014, [-0.012, -0.16, 0], '#26232B', [PI / 2, 0, 0])
      const kc = new THREE.SphereGeometry(0.228, 40, 20, PI - 1.05, 2.1, 1.2, 0.82); j.put(kc, new THREE.MeshPhysicalMaterial({ color: '#25364A', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1 }), [0.012, 0, 0], { scl: [1.06, 1, 1] })
      j.box(0.13, 0.022, 0.3, [0.2, 0.095, 0], hijau, 0.01, { rot: [0, 0, -0.18], mat: { clearcoat: 1, roughness: 0.3 } })   // pet helm
      const lis = new THREE.TorusGeometry(0.214, 0.011, 10, 40, 1.9); for (const z of [0.045, -0.045]) j.put(lis, '#FFFFFF', [0, 0, z], { rot: [0, 0, 1.05], scl: [1.07, 0.97, 1] })
      for (const s of [1, -1]) j.sph(0.03, [0.06, 0.03, 0.218 * s], '#FFFFFF', [1, 1, 0.4])
    },

    // dua panah berlawanan arah
    tukar(g) {
      const k = K(g), p = [[-0.62, 0.115], [0.12, 0.115], [0.12, 0.27], [0.62, 0], [0.12, -0.27], [0.12, -0.115], [-0.62, -0.115]], geo = pelat(p, 0.2, 0.045, { lengkung: false }), o = { mat: { clearcoat: 0.7, clearcoatRoughness: 0.15 } }
      k.put(geo, '#E8453C', [0.1, 0.92, 0], o); k.put(geo, '#3B86C6', [-0.1, 0.29, 0], { ...o, rot: [0, PI, 0] })
    },
  }
}
export const ARAH_DAYA = { tersandung: [0.25, 0.55, 1], ketiduran: [-0.35, 0.75, 1], kerbau: [1, 0.3, 0.72], pulang: [0.3, 0.4, 1], penawar: [0.1, 0.12, 1], ojek: [0.5, 0.28, 1], tukar: [0.25, 0.22, 1] }
